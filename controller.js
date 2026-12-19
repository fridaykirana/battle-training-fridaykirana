// fridaykirana — battle.training Armor controller v4 (Season 3 aware, Season 2 safe)
// v4 changes after losing sets m_47279f5fc6e5 (city: hider wedged on a building
// for 831 blocked ticks) and m_c74d18bd8dae (scouts abandoned the flanks and
// the enemy missile carrier was never hunted):
//  - Corner-safe 4-neighbour path following (no diagonal corner cutting).
//  - Scout flank discipline + scout-duel survival retreat.
//  - Missile carrier is top focus priority under missile threat; support (or
//    a lone MBT with a lead) hunts it to a firing point.
//  - Missile-hit relocation alternates hide spots even when no true shadow
//    exists, instead of holding still.
// v3 changes after losing set m_b9fdfa804000 to a drone+missile combo:
//  - Missile-lock evasion: a unit spotted by an enemy drone while a missile
//    carrier is alive relocates to a shadow spot (no LOS from drone height),
//    breaking the 50-tick lock; a missile hit triggers immediate relocation.
//  - Patrol scout stages on our side until the centre opens and treats an
//    enemy drone as a flee trigger while the missile threat lives.
//  - Support MBT no longer stacks into the centre on drone contacts (drones
//    cannot contest in S3) and hunts the missile carrier to a firing point.
//  - Farmer scout intercepts a nearby enemy drone (scout guns are anti-air).
//  - Hider/support roles swap when the hider is badly hurt.
// Draft: 2 MBT + 2 scout (12 pts).
// Doctrine:
//  - MBT-1 hides inside the centre radius behind cover: contests the centre
//    without being seen, so the enemy scores nothing there.
//  - Scout-1 farms our flank. Scout-2 farms the enemy flank and patrols the
//    centre ring to evict a hidden contester when the centre is contested
//    but no enemy is visible.
//  - MBT-2 supports the centre from a firing spot and evicts enemy scouts
//    farming our flank.
//  - Anti-bait targeting: heavy/high-damage kinds first, scouts last.
//  - Anti-phalanx: scouts flee heavies early; outnumbered MBTs reverse out
//    facing the enemy (front armour), firing on the move.
//  - Protect-the-lead: with a big points lead, damaged units retreat and
//    hide dispersed; one surviving unit wins on points, a wipe loses.
// Movement follows BFS distance fields computed in hello(). All numbers come
// from h.rules at runtime.

const FP = 65536;
const FULL = 4096;

let R = null, MAP = null, SIDE = 0, W = 0, H = 0;
let PASS = null;
let FIELDS = [];
let SPAWN_FIELD = null;
let OBJS = [];
let SPAWN = [0, 0], ENEMY_SPAWN = [0, 0];
let CENTRE_OPENS = 0, CENTRE_IDX = 0, OWN_FLANK = -1, FOE_FLANK = -1;
let HIDE_SPOTS = [];      // per objective: [{x,y}...] cover tiles inside radius
let SHADOW_SPOTS = [];    // per objective: tiles hidden even from drone height
let SUPPORT_SPOT = null;  // MBT-2 firing spot outside centre, own side
let LAST_HP = new Map();  // unit id -> hp last tick (missile-hit detection)
let MISSILE_HIT_TICK = -9999;
let SAW_MISSILE = false;   // a missile carrier has been spotted at least once
let SAW_DRONE = false;     // an enemy drone has been spotted at least once
let MEM = new Map();
let ROLES = new Map();    // unit id -> "hider"|"support"|"farmer"|"patrol"|"other"
let USTATE = new Map();   // unit id -> {blockedUntil, patrolIdx, fleeUntil, evictUntil}
let SUM_W = 0;

function dist(ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
function angleTo(ax, ay, bx, by) { return Math.round((Math.atan2(by - ay, bx - ax) / (2 * Math.PI)) * FULL) & (FULL - 1); }
function angDiff(a, b) { let d = (b - a) & (FULL - 1); return d > FULL / 2 ? d - FULL : d; }
function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function tileOf(x, y) { return [clamp(Math.floor(x / FP), 0, W - 1), clamp(Math.floor(y / FP), 0, H - 1)]; }
function groundAt(x, y) { const t = tileOf(x, y); const i = t[1] * W + t[0]; return MAP.ground ? (MAP.ground[i] || 0) : (MAP.heights[i] || 0); }

function buildPassable() {
  PASS = new Uint8Array(W * H);
  const ts = R.terrainSpeed;
  for (let i = 0; i < W * H; i++) {
    const c = MAP.terrain[i];
    PASS[i] = ts ? ((ts[c] ?? 0) > 0 ? 1 : 0) : (c === 2 || c === 4 || c === 6 || c === 8 ? 0 : 1);
  }
}

function bfsField(sx, sy) {
  const field = new Int32Array(W * H).fill(-1);
  let start = -1;
  outer: for (let r = 0; r <= 6; r++) {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const x = sx + dx, y = sy + dy;
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      if (PASS[y * W + x]) { start = y * W + x; break outer; }
    }
  }
  if (start < 0) return field;
  const q = new Int32Array(W * H);
  let qh = 0, qt = 0;
  q[qt++] = start; field[start] = 0;
  while (qh < qt) {
    const cur = q[qh++];
    const cx = cur % W, cy = (cur / W) | 0;
    const d = field[cur] + 1;
    if (cx > 0 && field[cur - 1] < 0 && PASS[cur - 1]) { field[cur - 1] = d; q[qt++] = cur - 1; }
    if (cx < W - 1 && field[cur + 1] < 0 && PASS[cur + 1]) { field[cur + 1] = d; q[qt++] = cur + 1; }
    if (cy > 0 && field[cur - W] < 0 && PASS[cur - W]) { field[cur - W] = d; q[qt++] = cur - W; }
    if (cy < H - 1 && field[cur + W] < 0 && PASS[cur + W]) { field[cur + W] = d; q[qt++] = cur + W; }
  }
  return field;
}

function fieldAt(field, x, y) { const t = tileOf(x, y); const v = field[t[1] * W + t[0]]; return v < 0 ? 9999 : v; }

function descend(field, u, lookTiles) {
  // Corner-safe path following: step to the centre of a neighbouring tile
  // with the lowest field value. Diagonals are allowed only when both
  // orthogonal neighbours are passable, so the hull never cuts a building
  // corner (the 16-direction 2-tile lookahead wedged an MBT against a city
  // building for 831 blocked ticks in set m_47279f5fc6e5).
  const here = fieldAt(field, u.x, u.y);
  if (here === 0) return null;
  const t = tileOf(u.x, u.y);
  const cx = t[0], cy = t[1];
  let best = null, bestScore = Infinity;
  const dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  for (const [dx, dy] of dirs) {
    const nx = cx + dx, ny = cy + dy;
    if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
    if (!PASS[ny * W + nx]) continue;
    if (dx !== 0 && dy !== 0) {
      if (!PASS[cy * W + nx] || !PASS[ny * W + cx]) continue; // no corner cutting
    }
    const fv = field[ny * W + nx];
    if (fv < 0) continue;
    const px = nx * FP + FP / 2, py = ny * FP + FP / 2;
    const turnPen = Math.abs(angDiff(u.heading, angleTo(u.x, u.y, px, py))) / FULL * 1.5;
    const diagPen = (dx !== 0 && dy !== 0) ? 0.35 : 0;
    const score = fv + turnPen + diagPen;
    if (score < bestScore) { bestScore = score; best = [px, py]; }
  }
  if (best && bestScore < here + 2) return best;
  return best;
}

function steerToward(u, spec, tx, ty, throttleFrac) {
  const want = angleTo(u.x, u.y, tx, ty);
  const d = angDiff(u.heading, want);
  const steer = clamp(Math.round((d / Math.max(1, spec.turnRate)) * FP), -FP, FP);
  let thr = Math.round(FP * throttleFrac);
  if (Math.abs(d) > 700) thr = Math.round(FP * 0.25);
  else if (Math.abs(d) > 350) thr = Math.round(FP * 0.6);
  return { steer, throttle: thr };
}

// segment LOS for a direct shell from (ax,ay) eye height e0 to (bx,by);
// targetH is the aim height above ground at the target (drones fly: their
// target point sits at half their eye height, ~20, not ground+3)
function segClear(ax, ay, bx, by, eyeH, targetH) {
  const d = dist(ax, ay, bx, by);
  const steps = Math.max(2, Math.min(40, Math.round(d / FP)));
  const h0 = groundAt(ax, ay) + eyeH;
  const h1 = groundAt(bx, by) + (targetH === undefined ? 3 : targetH);
  let forest = 0;
  for (let s = 1; s < steps; s++) {
    const f = s / steps;
    const px = ax + (bx - ax) * f, py = ay + (by - ay) * f;
    const t = tileOf(px, py);
    const i = t[1] * W + t[0];
    const c = MAP.terrain[i];
    if (c === 6 || c === 8) return false;
    if (c === 1) { forest++; if (forest >= (R.forestStopsShellsAfter || 4)) return false; }
    const lineH = h0 + (h1 - h0) * f;
    if ((MAP.heights[i] || 0) > lineH + 2) return false;
  }
  return true;
}

function friendlyInLane(u, tx, ty, units) {
  if (!R.friendlyFire) return false;
  for (const f of units) {
    if (!f.alive || f.id === u.id || f.kind === "drone") continue;
    const vx = tx - u.x, vy = ty - u.y;
    const len2 = vx * vx + vy * vy;
    if (len2 === 0) continue;
    const t = ((f.x - u.x) * vx + (f.y - u.y) * vy) / len2;
    if (t <= 0.05 || t >= 0.98) continue;
    const px = u.x + vx * t, py = u.y + vy * t;
    if (dist(f.x, f.y, px, py) < FP * 1.3) return true;
  }
  return false;
}

function computeHideSpots(oi) {
  const ob = OBJS[oi];
  const eyeH = 5;
  // approach sample points on the enemy half: ring at radius+9, 5 angles around enemy direction + enemy spawn
  const baseA = angleTo(ob.x, ob.y, ENEMY_SPAWN[0], ENEMY_SPAWN[1]);
  const approaches = [[ENEMY_SPAWN[0], ENEMY_SPAWN[1]]];
  for (const off of [-700, -350, 0, 350, 700]) {
    const a = ((baseA + off) & (FULL - 1)) / FULL * 2 * Math.PI;
    approaches.push([Math.round(ob.x + Math.cos(a) * (ob.radius + FP * 9)), Math.round(ob.y + Math.sin(a) * (ob.radius + FP * 9))]);
  }
  const cands = [];
  const rTiles = Math.ceil(ob.radius / FP);
  const ct = tileOf(ob.x, ob.y);
  for (let ty = ct[1] - rTiles; ty <= ct[1] + rTiles; ty++) {
    for (let tx = ct[0] - rTiles; tx <= ct[0] + rTiles; tx++) {
      if (tx < 0 || ty < 0 || tx >= W || ty >= H) continue;
      if (!PASS[ty * W + tx]) continue;
      const px = tx * FP + FP / 2, py = ty * FP + FP / 2;
      const dc = dist(px, py, ob.x, ob.y);
      if (dc > ob.radius * 0.92) continue;
      let cover = 0;
      for (const ap of approaches) if (!segClear(ap[0], ap[1], px, py, eyeH)) cover++;
      const shootOut = segClear(px, py, approaches[2][0], approaches[2][1], eyeH) ? 1 : 0;
      const hgt = MAP.heights[ty * W + tx] || 0;
      const score = cover * 10 + shootOut * 4 + hgt * 0.04 - (dc / FP) * 0.3;
      cands.push({ x: px, y: py, score });
    }
  }
  cands.sort((a, b) => b.score - a.score);
  const picked = [];
  for (const c of cands) {
    if (picked.every(p => dist(p.x, p.y, c.x, c.y) >= FP * 3)) picked.push(c);
    if (picked.length >= 3) break;
  }
  if (!picked.length) picked.push({ x: ob.x, y: ob.y, score: 0 });
  return picked;
}

// Shadow spots: passable tiles in/near an objective that no ring viewpoint at
// drone eye height (40) can see into. A unit parked here breaks missile locks.
function computeShadowSpots(oi) {
  const ob = OBJS[oi];
  const views = [];
  for (let k = 0; k < 8; k++) {
    const a = (k * FULL) / 8 / FULL * 2 * Math.PI;
    views.push([Math.round(ob.x + Math.cos(a) * (ob.radius + FP * 14)), Math.round(ob.y + Math.sin(a) * (ob.radius + FP * 14))]);
  }
  views.push([ENEMY_SPAWN[0], ENEMY_SPAWN[1]]);
  const cands = [];
  const rTiles = Math.ceil(ob.radius / FP) + 3;
  const ct = tileOf(ob.x, ob.y);
  for (let ty = ct[1] - rTiles; ty <= ct[1] + rTiles; ty++) {
    for (let tx = ct[0] - rTiles; tx <= ct[0] + rTiles; tx++) {
      if (tx < 0 || ty < 0 || tx >= W || ty >= H) continue;
      if (!PASS[ty * W + tx]) continue;
      const px = tx * FP + FP / 2, py = ty * FP + FP / 2;
      const dc = dist(px, py, ob.x, ob.y);
      if (dc > ob.radius + FP * 3) continue;
      let hidden = 0;
      for (const v of views) if (!segClear(v[0], v[1], px, py, 40)) hidden++;
      const inRadius = dc <= ob.radius ? 6 : 0;
      const score = hidden * 10 + inRadius - (dc / FP) * 0.2;
      if (hidden >= 5) cands.push({ x: px, y: py, score });
    }
  }
  cands.sort((a, b) => b.score - a.score);
  const picked = [];
  for (const c of cands) {
    if (picked.every(p => dist(p.x, p.y, c.x, c.y) >= FP * 3)) picked.push(c);
    if (picked.length >= 4) break;
  }
  return picked.length ? picked : HIDE_SPOTS[oi];
}

function computeSupportSpot() {
  const ob = OBJS[CENTRE_IDX];
  const baseA = angleTo(ob.x, ob.y, SPAWN[0], SPAWN[1]);
  let best = null, bestScore = -Infinity;
  for (const off of [-500, -250, 0, 250, 500]) {
    for (const extra of [2.5, 4, 6]) {
      const a = ((baseA + off) & (FULL - 1)) / FULL * 2 * Math.PI;
      const px = Math.round(ob.x + Math.cos(a) * (ob.radius + FP * extra));
      const py = Math.round(ob.y + Math.sin(a) * (ob.radius + FP * extra));
      const t = tileOf(px, py);
      if (!PASS[t[1] * W + t[0]]) continue;
      const los = segClear(px, py, ob.x, ob.y, 5) ? 1 : 0;
      const hgt = MAP.heights[t[1] * W + t[0]] || 0;
      const score = los * 10 + hgt * 0.05 - extra * 0.4;
      if (score > bestScore) { bestScore = score; best = { x: px, y: py }; }
    }
  }
  return best || { x: ob.x, y: ob.y };
}

function updateMemory(o) {
  for (const c of o.contacts) {
    const rad = (c.heading / FULL) * 2 * Math.PI;
    MEM.set(c.id, { id: c.id, kind: c.kind, x: c.x, y: c.y, vx: c.speed * Math.cos(rad), vy: c.speed * Math.sin(rad), tick: o.tick, hpFrac: c.hpFrac });
  }
  for (const [id, m] of MEM) if (o.tick - m.tick > (m.kind === "missile" ? 600 : 400)) MEM.delete(id);
}

const KIND_PENALTY = { mbt: 0, missile: 0, artillery: 3000, apc: 6000, engineer: 12000, scout: 15000, drone: 25000 };
function pickFocus(o) {
  let best = null, bestScore = Infinity;
  // under missile threat the carrier outranks even a damaged MBT: in set
  // m_c74d18bd8dae the carrier sat at spawn all game, never shot at, while
  // focus fire chewed on the enemy MBT and missiles killed all four units
  const missileThreatNow = o.contacts.some(c => c.kind === "missile") || o.tick - MISSILE_HIT_TICK <= 600;
  for (const c of o.contacts) {
    let score = c.hpFrac + (KIND_PENALTY[c.kind] ?? 8000);
    if (missileThreatNow && c.kind === "missile") score -= 40000;
    if (score < bestScore) { bestScore = score; best = c; }
  }
  return best;
}

function assignRoles(o) {
  const mbts = o.units.filter(u => u.alive && u.kind === "mbt").sort((a, b) => a.id - b.id);
  const scouts = o.units.filter(u => u.alive && u.kind === "scout").sort((a, b) => a.id - b.id);
  ROLES.clear();
  // no role swap: swapping a hurt hider out mid-fight cost more centre time
  // than it saved in testing; when the hider dies the support inherits the role
  if (mbts[0]) ROLES.set(mbts[0].id, "hider");
  if (mbts[1]) ROLES.set(mbts[1].id, "support");
  for (let i = 2; i < mbts.length; i++) ROLES.set(mbts[i].id, "support");
  if (scouts[0]) ROLES.set(scouts[0].id, "farmer");
  if (scouts[1]) ROLES.set(scouts[1].id, "patrol");
  for (let i = 2; i < scouts.length; i++) ROLES.set(scouts[i].id, "farmer");
  for (const u of o.units) if (u.alive && !ROLES.has(u.id)) ROLES.set(u.id, "other");
}

function dodgeIncoming(u, o) {
  const splash = (R.units.artillery && R.units.artillery.gun.splash) || FP * 3;
  for (const inc of o.incoming || []) {
    const d = dist(u.x, u.y, inc.x, inc.y);
    if (d < splash + FP * 2) {
      const away = angleTo(inc.x, inc.y, u.x, u.y);
      const rad = (away / FULL) * 2 * Math.PI;
      return [Math.round(u.x + Math.cos(rad) * FP * 5), Math.round(u.y + Math.sin(rad) * FP * 5)];
    }
  }
  return null;
}

function goField(u, field, fallback) {
  const wp = descend(field, u, 2);
  return wp || fallback;
}

globalThis.controller = {
  draft(h) {
    const d = h.draft;
    if (!d) return undefined;
    const pick = ["mbt", "mbt", "scout", "scout"];
    const cost = pick.reduce((c, k) => c + (d.costs[k] ?? 99), 0);
    return cost <= d.budget && pick.every(k => d.roster.includes(k)) ? pick : undefined;
  },

  hello(h) {
    R = h.rules; MAP = h.map; SIDE = h.side;
    W = MAP.width; H = MAP.height;
    buildPassable();
    const cx = (W / 2) * FP, cy = (H / 2) * FP;
    OBJS = (h.objectives || []).map(ob => ({ x: ob.x, y: ob.y, radius: ob.radius, weight: ob.weight }));
    if (!OBJS.length) OBJS = [{ x: Math.round(cx), y: Math.round(cy), radius: FP * 4, weight: 1 }];
    let bestD = Infinity;
    OBJS.forEach((ob, i) => { const d = dist(ob.x, ob.y, cx, cy); if (d < bestD) { bestD = d; CENTRE_IDX = i; } });
    SUM_W = OBJS.reduce((s, ob) => s + ob.weight, 0);
    FIELDS = OBJS.map(ob => { const t = tileOf(ob.x, ob.y); return bfsField(t[0], t[1]); });
    const sp = MAP.spawns[SIDE], esp = MAP.spawns[1 - SIDE];
    SPAWN = [sp[0] * FP + FP / 2, sp[1] * FP + FP / 2];
    ENEMY_SPAWN = [esp[0] * FP + FP / 2, esp[1] * FP + FP / 2];
    SPAWN_FIELD = bfsField(sp[0], sp[1]);
    // own flank = flank with shortest field distance from our spawn
    OWN_FLANK = -1; FOE_FLANK = -1;
    let bestOwn = Infinity;
    OBJS.forEach((ob, i) => {
      if (i === CENTRE_IDX) return;
      const d = fieldAt(SPAWN_FIELD, ob.x, ob.y);
      if (d < bestOwn) { bestOwn = d; OWN_FLANK = i; }
    });
    OBJS.forEach((ob, i) => { if (i !== CENTRE_IDX && i !== OWN_FLANK) FOE_FLANK = i; });
    if (OWN_FLANK < 0) OWN_FLANK = CENTRE_IDX;
    if (FOE_FLANK < 0) FOE_FLANK = OWN_FLANK;
    HIDE_SPOTS = OBJS.map((ob, i) => computeHideSpots(i));
    SHADOW_SPOTS = OBJS.map((ob, i) => computeShadowSpots(i));
    SUPPORT_SPOT = computeSupportSpot();
    CENTRE_OPENS = R.centreOpensAt ?? (R.hill && R.hill.centreOpensAt) ?? 0;
    MEM = new Map(); ROLES = new Map(); USTATE = new Map(); LAST_HP = new Map(); MISSILE_HIT_TICK = -9999; SAW_MISSILE = false; SAW_DRONE = false;
  },

  tick(o) {
    try { return tickInner(o); }
    catch (e) { return { units: o.units.filter(u => u.alive).map(u => ({ id: u.id, throttle: 0 })) }; }
  },
};

function tickInner(o) {
  updateMemory(o);
  // missile-hit signature: a single-tick hp drop of 48+ (guided round 70 raw,
  // 50 through front armour; an MBT rear hit is only 41, artillery splash is
  // announced via incoming instead)
  if (o.contacts.some(c => c.kind === "missile")) SAW_MISSILE = true;
  if (o.contacts.some(c => c.kind === "drone")) SAW_DRONE = true;
  for (const u of o.units) {
    const prev = LAST_HP.get(u.id);
    // a 48+ drop only counts as a missile hit when a spotter drone or the
    // carrier itself has been seen; otherwise combined ordinary hits (shell
    // + mine in one tick) would trigger false missile responses
    if ((SAW_MISSILE || SAW_DRONE) && prev !== undefined && u.alive && prev - u.hp >= 48) {
      MISSILE_HIT_TICK = o.tick;
      // relocate only when we cannot shoot back at the carrier (long range
      // or no line of sight) — the exact failure mode of set m_b9fdfa804000.
      // When the carrier is in our guns' reach, standing and trading wins.
      const cm = o.contacts.find(c => c.kind === "missile") || [...MEM.values()].find(m => m.kind === "missile");
      const cannotShootBack = !cm || dist(u.x, u.y, cm.x, cm.y) > FP * 26 || !segClear(u.x, u.y, cm.x, cm.y, (R.units[u.kind] || {}).eyeHeight || 5);
      const st0 = USTATE.get(u.id);
      if (st0 && cannotShootBack) { st0.relocateUntil = o.tick + 80; st0.hideIdx = (st0.hideIdx || 0) + 1; }
    }
    LAST_HP.set(u.id, u.hp);
  }
  assignRoles(o);
  const focus = pickFocus(o);
  const centre = OBJS[CENTRE_IDX];
  const cState = o.objectives[CENTRE_IDX] || { owner: null, state: "empty" };
  const lead = o.score[SIDE] - o.score[1 - SIDE];
  const remaining = (R.maxTicks || 4800) - o.tick;
  const lockLead = remaining * SUM_W;
  const protectLead = o.tick > 1200 && lead > lockLead * 0.45;
  const fullHide = o.tick > 1200 && lead > lockLead * 0.75;
  const trailingLate = o.tick > 3400 && lead < 0;

  // enemy picture
  const foeMbts = o.contacts.filter(c => c.kind === "mbt");
  const foeHeavies = o.contacts.filter(c => c.kind === "mbt" || c.kind === "missile" || c.kind === "artillery");
  let phalanx = false;
  if (foeMbts.length >= 2) {
    for (let i = 0; i < foeMbts.length && !phalanx; i++)
      for (let j = i + 1; j < foeMbts.length; j++)
        if (dist(foeMbts[i].x, foeMbts[i].y, foeMbts[j].x, foeMbts[j].y) <= FP * 22) phalanx = true;
  }
  if (foeHeavies.length >= 3) phalanx = true;

  // missile-threat picture: carrier seen recently, or a missile hit taken lately
  let carrierMem = null;
  for (const m of MEM.values()) if (m.kind === "missile" && o.tick - m.tick <= 800) carrierMem = m;
  const missileThreat = !!carrierMem || o.tick - MISSILE_HIT_TICK <= 400;
  const droneContacts = o.contacts.filter(c => c.kind === "drone");
  // drones cannot contest in S3 and MBT guns cannot hit them: only ground
  // contacts count as "in the centre" for eviction / push-in decisions
  const groundContacts = o.contacts.filter(c => c.kind !== "drone");
  const contactInCentre = groundContacts.some(c => dist(c.x, c.y, centre.x, centre.y) <= centre.radius + FP * 2);
  const centreContestedHidden = (cState.state === "contested" || (cState.owner !== null && cState.owner !== SIDE)) && !contactInCentre;
  const foeInOwnFlank = OWN_FLANK >= 0 && o.contacts.some(c => dist(c.x, c.y, OBJS[OWN_FLANK].x, OBJS[OWN_FLANK].y) <= OBJS[OWN_FLANK].radius + FP * 2);
  const ownFlankState = OWN_FLANK >= 0 ? o.objectives[OWN_FLANK] : null;

  const orders = [];
  for (const u of o.units) {
    if (!u.alive) continue;
    const spec = R.units[u.kind];
    const gun = spec.gun || {};
    const order = { id: u.id };
    let st = USTATE.get(u.id);
    if (!st) { st = { blockedUntil: -1, patrolIdx: 0, fleeUntil: -1, evictUntil: -1, hideIdx: 0 }; USTATE.set(u.id, st); }
    const role = ROLES.get(u.id) || "other";
    const hpFrac = u.hp / Math.max(1, u.maxHp);

    // target selection (anti-bait focus)
    let target = null;
    const cands = o.contacts.filter(c => !(c.kind === "drone" && gun.antiAir === false));
    // scouts shoot the spotter drone on sight when it is in gun range
    const droneInRange = u.kind === "scout" ? cands.find(c => c.kind === "drone" && dist(u.x, u.y, c.x, c.y) <= (gun.maxRange || FP * 18) * 1.15) : null;
    if (droneInRange) target = droneInRange;
    else if (focus && cands.includes(focus)) target = focus;
    else if (cands.length) {
      let bs = Infinity;
      for (const c of cands) { const s = c.hpFrac + (KIND_PENALTY[c.kind] ?? 8000) + dist(u.x, u.y, c.x, c.y) / FP * 200; if (s < bs) { bs = s; target = c; } }
    }

    // nearest enemy heavy (threat picture for this unit)
    let nearHeavy = null, nearHeavyD = Infinity;
    for (const c of foeHeavies) { const d = dist(u.x, u.y, c.x, c.y); if (d < nearHeavyD) { nearHeavyD = d; nearHeavy = c; } }
    let nearFoe = null, nearFoeD = Infinity;
    for (const c of o.contacts) { if (c.kind === "drone") continue; const d = dist(u.x, u.y, c.x, c.y); if (d < nearFoeD) { nearFoeD = d; nearFoe = c; } }

    // spotted proxy: an enemy drone within its sensor range likely sees us
    let nearDrone = null, nearDroneD = Infinity;
    for (const c of droneContacts) { const dd = dist(u.x, u.y, c.x, c.y); if (dd < nearDroneD) { nearDroneD = dd; nearDrone = c; } }
    const droneSensor = (R.units.drone && R.units.drone.sensor) || FP * 36;
    if (nearDrone && nearDroneD <= droneSensor) st.spottedTicks = (st.spottedTicks || 0) + 1;
    else st.spottedTicks = 0;
    // missile-lock evasion: relocate to a shadow spot before the lock completes
    let relocating = false;
    if (missileThreat && u.kind !== "drone") {
      // relocate only after an actual missile hit (relocateUntil set by the
      // hit detector); spotting-based relocation gave up centre time and
      // lost games against house hunter in testing
      if (o.tick < (st.relocateUntil || -1)) relocating = true;
    }

    const ourMbtsNear = o.units.filter(x => x.alive && x.kind === "mbt" && dist(x.x, x.y, u.x, u.y) <= FP * 22).length;
    const foeHeavyNear = foeHeavies.filter(c => dist(c.x, c.y, u.x, u.y) <= FP * 26).length;
    const outnumbered = foeHeavyNear > ourMbtsNear && foeHeavyNear >= 2;

    let goal = null;
    let reverseOut = false;
    let haltToFire = false;
    const dodge = dodgeIncoming(u, o);

    // ---------- movement by role ----------
    if (dodge) goal = dodge;
    else if (relocating) {
      // break the missile lock: park on a shadow spot the drone cannot see into
      const oi = role === "farmer" ? OWN_FLANK : CENTRE_IDX;
      let spots = SHADOW_SPOTS[oi] && SHADOW_SPOTS[oi].length ? SHADOW_SPOTS[oi] : HIDE_SPOTS[oi];
      // the hider relocates inside the centre radius while healthy, so the
      // contest never lapses; once badly hurt, survival beats the contest
      // and out-of-radius shadow spots on our side are allowed
      if (role === "hider" && hpFrac >= 0.6) {
        const inR = spots.filter(s => dist(s.x, s.y, centre.x, centre.y) <= centre.radius);
        if (inR.length) spots = inR;
      }
      let bestSpot = null, bestScore = Infinity;
      for (const s of spots) {
        const seenFromDrone = nearDrone ? segClear(nearDrone.x, nearDrone.y, s.x, s.y, 40) : false;
        const score = dist(u.x, u.y, s.x, s.y) / FP + (seenFromDrone ? 1000 : 0);
        if (score < bestScore) { bestScore = score; bestSpot = s; }
      }
      // relocate to the best spot even when every spot is drone-visible:
      // holding still under a lock is what killed the centre MBTs in set
      // m_c74d18bd8dae; a moving hull at least forces re-aim and may cross
      // a sight break. Alternate spots per hit so we do not bounce back.
      if (bestSpot) {
        const alt = spots[(st.hideIdx || 0) % spots.length];
        const dest = bestScore < 1000 ? bestSpot : alt;
        goal = dist(u.x, u.y, dest.x, dest.y) > FP * 1.4 ? goField(u, FIELDS[oi], [dest.x, dest.y]) : null;
        if (!goal && bestScore >= 1000) goal = goField(u, FIELDS[oi], [alt.x, alt.y]);
      } else goal = null;
    }
    else if (role === "hider") {
      const hide = HIDE_SPOTS[CENTRE_IDX][0];
      const inCentre = dist(u.x, u.y, centre.x, centre.y) <= centre.radius;
      if (o.tick < CENTRE_OPENS) {
        // stage at hide spot edge nearest our spawn until centre opens
        goal = dist(u.x, u.y, hide.x, hide.y) > FP * 2 ? goField(u, FIELDS[CENTRE_IDX], [hide.x, hide.y]) : null;
      } else if (contactInCentre) {
        // evict: move until we can shoot the intruder
        const intruder = groundContacts.filter(c => dist(c.x, c.y, centre.x, centre.y) <= centre.radius + FP * 2)
          .sort((a, b) => (a.hpFrac + (KIND_PENALTY[a.kind] ?? 8000)) - (b.hpFrac + (KIND_PENALTY[b.kind] ?? 8000)))[0];
        if (intruder && segClear(u.x, u.y, intruder.x, intruder.y, spec.eyeHeight || 5)) goal = null;
        else if (intruder) goal = goField(u, FIELDS[CENTRE_IDX], [intruder.x, intruder.y]);
        else goal = null;
      } else if (outnumbered && phalanx && nearHeavyD < FP * 26 && !inCentre) {
        reverseOut = true;
      } else {
        // go to / stay at hide spot
        if (dist(u.x, u.y, hide.x, hide.y) > FP * 1.6) goal = goField(u, FIELDS[CENTRE_IDX], [hide.x, hide.y]);
        else goal = null;
      }
      if (hpFrac < 0.3 && nearHeavy && nearHeavyD < FP * 24 && protectLead) reverseOut = true;
    } else if (role === "support") {
      // evict enemy farming our flank
      const flankThreat = foeInOwnFlank && !(ownFlankState && ownFlankState.owner === SIDE && ownFlankState.state === "held" && !o.contacts.some(c => dist(c.x, c.y, OBJS[OWN_FLANK].x, OBJS[OWN_FLANK].y) <= OBJS[OWN_FLANK].radius));
      if (flankThreat && !protectLead) st.evictUntil = o.tick + 200;
      const hiderUnit = o.units.find(x => x.alive && ROLES.get(x.id) === "hider");
      const hiderRelocating = hiderUnit && o.tick < ((USTATE.get(hiderUnit.id) || {}).relocateUntil || -1);
      if (o.tick < st.evictUntil && OWN_FLANK >= 0) {
        goal = goField(u, FIELDS[OWN_FLANK], [OBJS[OWN_FLANK].x, OBJS[OWN_FLANK].y]);
        if (!foeInOwnFlank && o.tick > st.evictUntil - 160) st.evictUntil = -1;
      } else if (hiderRelocating) {
        // cover the centre while the hider breaks the missile lock
        goal = goField(u, FIELDS[CENTRE_IDX], [centre.x, centre.y]);
        if (dist(u.x, u.y, centre.x, centre.y) <= centre.radius * 0.7) goal = null;
      } else if (carrierMem && o.tick - carrierMem.tick <= 600 && (o.tick - MISSILE_HIT_TICK <= 900 || SAW_MISSILE) && dist(u.x, u.y, carrierMem.x, carrierMem.y) > FP * 20 && hpFrac > 0.45 && (o.units.filter(x => x.alive && x.kind === "mbt").length >= 2 || lead > 0) && !protectLead) {
        // hunt the missile carrier: advance to a firing point 22 tiles from its
        // last known position, on our side of it; the focus-fire logic shoots it
        const cxp = carrierMem.x + carrierMem.vx * Math.min(60, o.tick - carrierMem.tick);
        const cyp = carrierMem.y + carrierMem.vy * Math.min(60, o.tick - carrierMem.tick);
        const back = angleTo(cxp, cyp, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
        let fx = Math.round(cxp + Math.cos(back) * FP * 24), fy = Math.round(cyp + Math.sin(back) * FP * 24);
        const ft = tileOf(fx, fy);
        if (!PASS[ft[1] * W + ft[0]]) { fx = Math.round(cxp + Math.cos(back) * FP * 16); fy = Math.round(cyp + Math.sin(back) * FP * 16); }
        goal = dist(u.x, u.y, fx, fy) > FP * 2 ? goField(u, FIELDS[CENTRE_IDX], [fx, fy]) : null;
        if (segClear(u.x, u.y, cxp, cyp, spec.eyeHeight || 5) && dist(u.x, u.y, cxp, cyp) <= (gun.maxRange || FP * 30)) goal = null;
      } else if (!carrierMem && o.tick - MISSILE_HIT_TICK <= 600 && hpFrac > 0.45 && (o.units.filter(x => x.alive && x.kind === "mbt").length >= 2 || lead > 0) && !protectLead) {
        // a missile hit us but the carrier is beyond our sensors: probe down
        // the enemy spawn lane until the carrier enters sensor range, then
        // focus fire (missile has top priority) kills it
        const laneA = angleTo(centre.x, centre.y, ENEMY_SPAWN[0], ENEMY_SPAWN[1]) / FULL * 2 * Math.PI;
        const px = Math.round(centre.x + Math.cos(laneA) * FP * 20);
        const py = Math.round(centre.y + Math.sin(laneA) * FP * 20);
        goal = dist(u.x, u.y, px, py) > FP * 2 ? goField(u, FIELDS[CENTRE_IDX], [px, py]) : null;
      } else if (outnumbered && phalanx && nearHeavyD < FP * 26) {
        reverseOut = true;
      } else if (contactInCentre || cState.owner === (1 - SIDE)) {
        // push into centre edge to help evict / contest
        goal = goField(u, FIELDS[CENTRE_IDX], [centre.x, centre.y]);
        if (dist(u.x, u.y, centre.x, centre.y) <= centre.radius * 0.7) goal = null;
      } else {
        goal = dist(u.x, u.y, SUPPORT_SPOT.x, SUPPORT_SPOT.y) > FP * 2 ? goField(u, FIELDS[CENTRE_IDX], [SUPPORT_SPOT.x, SUPPORT_SPOT.y]) : null;
      }
      if (hpFrac < 0.3 && nearHeavy && nearHeavyD < FP * 24) reverseOut = true;
    } else if (role === "farmer") {
      const ob = OBJS[OWN_FLANK];
      const fleeDist = phalanx ? FP * 28 : FP * 23;
      if (nearHeavy && nearHeavyD < fleeDist) st.fleeUntil = o.tick + 80;
      // scout-duel survival: an enemy scout on our flank with a clear HP
      // edge kills a parked farmer (set m_47279f5fc6e5: both scouts died on
      // their points). Fall back toward support, stay in contest range.
      const foeScoutNear = o.contacts.find(c => c.kind === "scout" && dist(c.x, c.y, u.x, u.y) <= FP * 16);
      const duelLosing = foeScoutNear && foeScoutNear.hpFrac > hpFrac * FP + 12000;
      if (duelLosing) st.fleeUntil = o.tick + 60;
      // drone intercept only near our flank: chasing the spotter across the
      // map abandoned both flanks in set m_c74d18bd8dae (0 flank points)
      const droneHunt = nearDrone && nearDroneD <= FP * 20 && dist(nearDrone.x, nearDrone.y, ob.x, ob.y) <= ob.radius + FP * 14 && !foeInOwnFlank && o.tick >= (st.fleeUntil || -1);
      if (droneHunt) {
        const lead = (gun.shellSpeed > 0 ? nearDroneD / gun.shellSpeed : 0);
        const dm = MEM.get(nearDrone.id);
        goal = dm ? [Math.round(dm.x + dm.vx * lead), Math.round(dm.y + dm.vy * lead)] : [nearDrone.x, nearDrone.y];
        if (dist(u.x, u.y, ob.x, ob.y) > ob.radius + FP * 10) goal = goField(u, FIELDS[OWN_FLANK], [ob.x, ob.y]);
      } else if (o.tick < st.fleeUntil) {
        goal = goField(u, FIELDS[CENTRE_IDX], [SUPPORT_SPOT.x, SUPPORT_SPOT.y]);
      } else if (fullHide && nearFoe && nearFoeD < FP * 30) {
        const hs = HIDE_SPOTS[OWN_FLANK][1] || HIDE_SPOTS[OWN_FLANK][0];
        goal = [hs.x, hs.y];
      } else {
        goal = dist(u.x, u.y, ob.x, ob.y) > ob.radius * 0.5 ? goField(u, FIELDS[OWN_FLANK], [ob.x, ob.y]) : null;
      }
    } else if (role === "patrol") {
      const fleeDist = phalanx ? FP * 28 : FP * 23;
      if (nearHeavy && nearHeavyD < fleeDist && !contactInCentre) st.fleeUntil = o.tick + 80;
      const foeScoutNearP = o.contacts.find(c => c.kind === "scout" && dist(c.x, c.y, u.x, u.y) <= FP * 16);
      if (foeScoutNearP && foeScoutNearP.hpFrac > hpFrac * FP + 12000) st.fleeUntil = o.tick + 60;
      // a drone overhead may mean a lock is building on us. If the drone is
      // inside our gun range, shoot it down (2 hits) instead of fleeing: a
      // dead spotter ends the lock chain. Flee only when it is out of reach.
      const engageDrone = nearDrone && nearDroneD <= FP * 14 && hpFrac > 0.4;
      if (nearDrone && nearDroneD < FP * 26 && !engageDrone && !contactInCentre && (missileThreat || o.tick < CENTRE_OPENS + 100)) st.fleeUntil = o.tick + 60;
      if (engageDrone) st.fleeUntil = -1;
      if (engageDrone) {
        // keep closing on the drone: forest tiles between us stop shells
        // (4 entered tiles), so a stationary scout at 6 tiles may never get
        // a clear shot; halt-to-fire stops us once the lane is clear
        const dm = MEM.get(nearDrone.id);
        const lead = gun.shellSpeed > 0 ? nearDroneD / gun.shellSpeed : 0;
        goal = dm ? [Math.round(dm.x + dm.vx * lead), Math.round(dm.y + dm.vy * lead)] : [nearDrone.x, nearDrone.y];
      } else if (centreContestedHidden && o.tick >= CENTRE_OPENS) {
        // patrol the centre ring to find the hidden contester
        const ringA = (st.patrolIdx * FULL) / 8;
        const rad = (ringA / FULL) * 2 * Math.PI;
        const wx = Math.round(centre.x + Math.cos(rad) * (centre.radius + FP * 1.5));
        const wy = Math.round(centre.y + Math.sin(rad) * (centre.radius + FP * 1.5));
        if (dist(u.x, u.y, wx, wy) < FP * 2.5) st.patrolIdx = (st.patrolIdx + 1) % 8;
        goal = [wx, wy];
        if (contactInCentre) goal = goField(u, FIELDS[CENTRE_IDX], [centre.x, centre.y]);
      } else if (o.tick < st.fleeUntil) {
        if (nearDrone && (missileThreat || SAW_DRONE)) {
          // flee to a shadow spot near the FOE flank (breaking sight resets
          // the lock) — fleeing to centre shadow spots dragged the patrol
          // scout into the centre kill zone in set m_c74d18bd8dae
          const spots = SHADOW_SPOTS[FOE_FLANK] && SHADOW_SPOTS[FOE_FLANK].length ? SHADOW_SPOTS[FOE_FLANK] : HIDE_SPOTS[FOE_FLANK];
          let bs = null, bsc = Infinity;
          for (const s of spots) {
            const seen = segClear(nearDrone.x, nearDrone.y, s.x, s.y, 40);
            const sc = dist(u.x, u.y, s.x, s.y) / FP + (seen ? 1000 : 0);
            if (sc < bsc) { bsc = sc; bs = s; }
          }
          goal = bs && bsc < 1000 ? goField(u, FIELDS[FOE_FLANK], [bs.x, bs.y]) : goField(u, FIELDS[FOE_FLANK], [OBJS[FOE_FLANK].x, OBJS[FOE_FLANK].y]);
        } else {
          goal = goField(u, FIELDS[CENTRE_IDX], [SUPPORT_SPOT.x, SUPPORT_SPOT.y]);
        }
      } else {
        const ob = OBJS[FOE_FLANK];
        goal = dist(u.x, u.y, ob.x, ob.y) > ob.radius * 0.5 ? goField(u, FIELDS[FOE_FLANK], [ob.x, ob.y]) : null;
      }
    } else {
      // other kinds (fallback): hold centre
      goal = goField(u, FIELDS[CENTRE_IDX], [centre.x, centre.y]);
      if (dist(u.x, u.y, centre.x, centre.y) <= centre.radius * 0.6) goal = null;
    }

    // protect-lead: damaged units hide dispersed
    if (protectLead && hpFrac < 0.45 && u.kind !== "scout" && !dodge) {
      const oi = role === "farmer" ? OWN_FLANK : CENTRE_IDX;
      const hs = HIDE_SPOTS[oi][st.hideIdx % HIDE_SPOTS[oi].length];
      if (dist(u.x, u.y, hs.x, hs.y) > FP * 1.6) goal = goField(u, FIELDS[oi], [hs.x, hs.y]);
      else goal = null;
      if (nearHeavy && nearHeavyD < FP * 22) reverseOut = true;
    }
    if (fullHide && u.kind === "scout" && nearFoe && nearFoeD < FP * 26 && !dodge) {
      const oi = role === "farmer" ? OWN_FLANK : FOE_FLANK;
      const hs = HIDE_SPOTS[oi][(st.hideIdx + 1) % HIDE_SPOTS[oi].length];
      goal = [hs.x, hs.y];
    }
    // resupply when out of ammo and safe
    if (u.kind === "mbt" && u.ammo === 0 && !(nearHeavy && nearHeavyD < FP * 26)) {
      goal = dist(u.x, u.y, SPAWN[0], SPAWN[1]) < FP * 3 ? null : goField(u, SPAWN_FIELD, [SPAWN[0], SPAWN[1]]);
      reverseOut = false;
    }

    // ---------- firing ----------
    let firing = false;
    if (target && gun.mode === "direct") {
      const d = dist(u.x, u.y, target.x, target.y);
      const flight = gun.shellSpeed > 0 ? d / gun.shellSpeed : 0;
      const m = MEM.get(target.id);
      const aim = m ? [Math.round(m.x + m.vx * flight), Math.round(m.y + m.vy * flight)] : [target.x, target.y];
      const inRange = d <= gun.maxRange * 1.02;
      const clear = inRange && segClear(u.x, u.y, aim[0], aim[1], spec.eyeHeight || 5, target.kind === "drone" ? 20 : 3) && !friendlyInLane(u, aim[0], aim[1], o.units);
      order.aimAt = aim;
      if (clear && u.reload === 0 && (u.ammo === -1 || u.ammo > 0)) {
        const aligned = Math.abs(angDiff(u.turret, angleTo(u.x, u.y, aim[0], aim[1]))) <= (gun.aimTolerance || 100) * 2;
        if (aligned || reverseOut) { order.fire = aim; firing = true; }
      }
      if (clear && u.reload <= 18 && !reverseOut && !dodge) haltToFire = true;
      // scouts: only halt-fire when not fleeing
      if (u.kind === "scout" && o.tick < st.fleeUntil) haltToFire = false;
    } else if (gun.mode === "lock" || gun.mode === "guided" || u.kind === "missile") {
      if (target) {
        order.target = target.id;
        order.aimAt = [target.x, target.y];
        const d = dist(u.x, u.y, target.x, target.y);
        if ((u.lockTicks || 0) >= (gun.lockTicks || 40) && u.reload === 0 && d >= (gun.minRange || 0) && d <= (gun.maxRange || FP * 40) && u.ammo > 0) { order.fire = true; firing = true; }
      }
    } else if (gun.mode === "indirect") {
      const at = target;
      if (at && u.reload === 0 && u.ammo > 0) {
        const d = dist(u.x, u.y, at.x, at.y);
        const flightTicks = Math.round((2 + 0.05 * (d / FP)) * (R.tickHz || 20));
        const m = MEM.get(at.id);
        const aim = m ? [Math.round(m.x + m.vx * flightTicks), Math.round(m.y + m.vy * flightTicks)] : [at.x, at.y];
        const ad = dist(u.x, u.y, aim[0], aim[1]);
        const ownNear = o.units.some(f => f.alive && f.kind !== "drone" && dist(f.x, f.y, aim[0], aim[1]) < (gun.splash || FP * 3) + FP);
        if (ad >= gun.minRange && ad <= gun.maxRange && !ownNear) { order.fire = aim; firing = true; }
      }
      if (spec.secondary && target && u.reload2 === 0 && dist(u.x, u.y, target.x, target.y) <= spec.secondary.maxRange) { order.aimAt = [target.x, target.y]; order.fire = true; firing = true; }
    } else if (u.kind === "engineer" && target) {
      const d = dist(u.x, u.y, target.x, target.y);
      if (d <= FP * 9) {
        const want = angleTo(u.x, u.y, target.x, target.y);
        if (Math.abs(angDiff(u.heading, want)) < 60 && u.reload2 === 0) { order.fire = true; firing = true; }
        haltToFire = true;
      }
    }

    // ---------- apply movement ----------
    if (o.canMove) {
      if (u.blocked) st.blockedUntil = o.tick + 8;
      if (o.tick < st.blockedUntil) {
        order.throttle = -FP; order.steer = FP;
      } else if (reverseOut && nearHeavy) {
        // reverse out facing the threat: front armour toward the enemy
        const want = angleTo(u.x, u.y, nearHeavy.x, nearHeavy.y);
        const dAng = angDiff(u.heading, want);
        order.steer = clamp(Math.round((dAng / Math.max(1, spec.turnRate)) * FP), -FP, FP);
        order.throttle = Math.abs(dAng) < 500 ? -FP : Math.round(FP * 0.3);
      } else if (haltToFire && !dodge) {
        order.throttle = 0;
        if (target) {
          const want = angleTo(u.x, u.y, target.x, target.y);
          order.steer = clamp(Math.round((angDiff(u.heading, want) / Math.max(1, spec.turnRate)) * FP), -FP, FP);
        }
      } else if (goal) {
        let gx = goal[0], gy = goal[1];
        for (const f of o.units) {
          if (!f.alive || f.id === u.id || f.kind === "drone" || u.kind === "drone") continue;
          const fd = dist(u.x, u.y, f.x, f.y);
          if (fd < FP * 2.2 && fd > 0) { gx += Math.round(((u.x - f.x) / fd) * FP * 1.5); gy += Math.round(((u.y - f.y) / fd) * FP * 1.5); }
        }
        const s = steerToward(u, spec, gx, gy, 1);
        order.steer = s.steer; order.throttle = s.throttle;
      } else {
        order.throttle = 0;
        if (target) {
          const want = angleTo(u.x, u.y, target.x, target.y);
          order.steer = clamp(Math.round((angDiff(u.heading, want) / Math.max(1, spec.turnRate)) * FP), -FP, FP);
        }
      }
    }
    orders.push(order);
  }

  const out = { units: orders };
  if (o.tick === 1) out.say = "fridaykirana: hidden centre, farmed flanks";
  return out;
}
