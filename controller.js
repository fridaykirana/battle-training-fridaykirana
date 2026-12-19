// fridaykirana — battle.training Armor controller v4 (Season 3 aware, Season 2 safe)
// v4 adopts tactics proven by the bots that beat v3 (replay autopsies in
// taktik-musuh-yang-menang.md), reimplemented from scratch here:
//  - Firing-lane discipline (m_46a255bc2f95 g1: our patrol scout parked in
//    the centre blocked our MBTs' lanes for ~1600-2000 ticks; MBT#1 fired
//    once all game). Scouts stay out of the centre while our MBTs fight
//    there; an MBT whose lane is blocked sidesteps until it is clear.
//  - Wounded-MBT rotation (muse-phoebe-armor saved its 10 HP MBT by
//    retreating to spawn; ours died in place): a hurt or dry MBT reverses
//    out to spawn, resupplies, and returns while its partner holds centre.
//  - Anti-phalanx survival (m_e878556ae64c, 3 MBTs): concede the centre,
//    hold an offset firing line on our side, win on flank points, re-enter
//    when the phalanx splits. The hider retreats too (v3 never let it).
//  - Sequential focus fire with firing-point movement; scout aggression
//    (hunt a lone enemy scout), scout fire discipline (no 1-damage chips
//    into MBT front armour), centre-denial kite by a surviving scout, and
//    pre-lock relocation before a missile lock completes.
// v3 changes after losing sets m_47279f5fc6e5 (city: hider wedged on a building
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
// Draft (v4m variant): 2 missile + 2 drone (12 pts) — the ladder-top meta,
// reimplemented from observed behaviour: drones give permanent 36-tile
// vision so missile locks (50 ticks visible) almost always complete;
// carriers capture objectives and kite at 32-38 tiles, outside MBT gun
// range 30 but inside lock range 40. MBT/scout logic remains as fallback.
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
let LINE_SPOTS = [];      // anti-phalanx firing line: two offset points, own side
let DRONE_STATIONS = [];  // [own-side, foe-side] stations with LOS into centre
let SUPPORT_PUSH = null;  // support MBT centre-edge point (offset from hider)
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

function laneBlocker(u, tx, ty, units) {
  if (!R.friendlyFire) return null;
  for (const f of units) {
    if (!f.alive || f.id === u.id || f.kind === "drone") continue;
    const vx = tx - u.x, vy = ty - u.y;
    const len2 = vx * vx + vy * vy;
    if (len2 === 0) continue;
    const t = ((f.x - u.x) * vx + (f.y - u.y) * vy) / len2;
    if (t <= 0.05 || t >= 0.98) continue;
    const px = u.x + vx * t, py = u.y + vy * t;
    if (dist(f.x, f.y, px, py) < FP * 1.3) return f;
  }
  return null;
}

// expected direct-fire damage of u's gun against contact c, by armour facing
function expectedDmg(u, c) {
  const gun = (R.units[u.kind] || {}).gun || {};
  const tspec = R.units[c.kind] || {};
  const armor = tspec.armor || [0, 0, 0];
  const toShooter = angleTo(c.x, c.y, u.x, u.y);
  const diff = Math.abs(angDiff(c.heading || 0, toShooter));
  const side = diff < 512 ? 0 : diff > 1536 ? 2 : 1;
  let dmg = Math.max(1, (gun.damage || 0) - (armor[side] || 0));
  if (tspec.damageTaken) dmg = Math.round(dmg * tspec.damageTaken / FP);
  return dmg;
}

function computeDroneStations() {
  const ob = OBJS[CENTRE_IDX];
  // sample tiles inside the centre radius: a station scores by how many it
  // can see from drone eye height (40) — locks break on 1 invisible tick,
  // so station LOS quality decides whether missiles ever fire
  const samples = [];
  const rT = Math.ceil(ob.radius / FP);
  const ct = tileOf(ob.x, ob.y);
  for (let ty = ct[1] - rT; ty <= ct[1] + rT; ty += 2) for (let tx = ct[0] - rT; tx <= ct[0] + rT; tx += 2) {
    const px = tx * FP + FP / 2, py = ty * FP + FP / 2;
    if (dist(px, py, ob.x, ob.y) <= ob.radius) samples.push([px, py]);
  }
  const stations = [];
  for (const sidePt of [SPAWN, ENEMY_SPAWN]) {
    const baseA = angleTo(ob.x, ob.y, sidePt[0], sidePt[1]) / FULL * 2 * Math.PI;
    let best = null, bestScore = -Infinity;
    for (const off of [-0.6, -0.3, 0, 0.3, 0.6]) for (const rr of [8, 11, 14]) {
      const px = Math.round(ob.x + Math.cos(baseA + off) * (ob.radius + FP * rr)), py = Math.round(ob.y + Math.sin(baseA + off) * (ob.radius + FP * rr));
      let seen = 0;
      for (const sm of samples) if (segClear(px, py, sm[0], sm[1], 40)) seen++;
      const score = seen - rr * 0.1;
      if (score > bestScore) { bestScore = score; best = { x: px, y: py }; }
    }
    stations.push(best);
  }
  return stations;
}

function computeLineSpots() {
  const ob = OBJS[CENTRE_IDX];
  const dirA = angleTo(ob.x, ob.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
  const spots = [];
  for (const sgn of [-1, 1]) {
    let best = null, bestScore = -Infinity;
    for (const off of [7, 5, 9, 3, 11]) for (const extra of [5, 4, 6, 3, 7]) {
      const px = Math.round(ob.x + Math.cos(dirA) * (ob.radius + FP * extra) - Math.sin(dirA) * FP * off * sgn);
      const py = Math.round(ob.y + Math.sin(dirA) * (ob.radius + FP * extra) + Math.cos(dirA) * FP * off * sgn);
      const t = tileOf(px, py);
      if (!PASS[t[1] * W + t[0]]) continue;
      // the line must SEE into the centre: a spot behind the hill crest
      // leaves the MBT blind while the foe harvests the centre
      const los = segClear(px, py, ob.x, ob.y, 5) ? 10 : 0;
      const score = los + (MAP.heights[t[1] * W + t[0]] || 0) * 0.05 - Math.abs(off - 7) * 0.2 - extra * 0.2;
      if (score > bestScore) { bestScore = score; best = { x: px, y: py }; }
    }
    spots.push(best || { x: SUPPORT_SPOT.x, y: SUPPORT_SPOT.y });
  }
  return spots;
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
  // wounded rotation: a retreating MBT (USTATE.retreat) holds no centre role;
  // the healthiest remaining MBT is the hider (phoebe saved its 10 HP MBT by
  // retreating it while its partner held the centre)
  const active = mbts.filter(u => { const st2 = USTATE.get(u.id) || {}; return !st2.retreat && !st2.fallback; });
  for (const u of mbts) { const st2 = USTATE.get(u.id) || {}; if (st2.retreat) ROLES.set(u.id, "retreat"); else if (st2.fallback) ROLES.set(u.id, "support"); }
  active.sort((a, b) => b.hp - a.hp || a.id - b.id);
  if (!active.length) {
    // every MBT is retreating/falling back: the healthiest fallback MBT
    // retakes the centre instead of conceding it forever
    const fb = mbts.filter(u => (USTATE.get(u.id) || {}).fallback).sort((a, b) => b.hp - a.hp)[0];
    if (fb) { USTATE.get(fb.id).fallback = false; active.push(fb); }
  }
  if (active[0]) ROLES.set(active[0].id, "hider");
  if (active[1]) ROLES.set(active[1].id, "support");
  for (let i = 2; i < active.length; i++) ROLES.set(active[i].id, "support");
  if (scouts[0]) ROLES.set(scouts[0].id, "farmer");
  if (scouts[1]) ROLES.set(scouts[1].id, "patrol");
  for (let i = 2; i < scouts.length; i++) ROLES.set(scouts[i].id, "farmer");
  const carriers = o.units.filter(u => u.alive && u.kind === "missile").sort((a, b) => a.id - b.id);
  if (carriers[0]) ROLES.set(carriers[0].id, "carrier1");
  if (carriers[1]) ROLES.set(carriers[1].id, "carrier2");
  for (let i = 2; i < carriers.length; i++) ROLES.set(carriers[i].id, "carrier2");
  const drones = o.units.filter(u => u.alive && u.kind === "drone").sort((a, b) => a.id - b.id);
  if (drones[0]) ROLES.set(drones[0].id, "overwatch");
  if (drones[1]) ROLES.set(drones[1].id, "shadow");
  for (let i = 2; i < drones.length; i++) ROLES.set(drones[i].id, "overwatch");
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

// move to a specific point: descend the field only while farther from the
// field origin than the point is, then steer straight at the point
// (plain goField overshoots station-keeping points toward the centre)
function goToPoint(u, field, pt) {
  if (dist(u.x, u.y, pt[0], pt[1]) <= FP * 1.6) return null;
  if (fieldAt(field, u.x, u.y) > fieldAt(field, pt[0], pt[1]) + 1) {
    const wp = descend(field, u, 2);
    if (wp) return wp;
  }
  return pt;
}

globalThis.controller = {
  draft(h) {
    const d = h.draft;
    if (!d) return undefined;
    const pick = ["missile", "missile", "drone", "drone"];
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
    LINE_SPOTS = computeLineSpots();
    DRONE_STATIONS = computeDroneStations();
    { const ob = OBJS[CENTRE_IDX]; const dirA = angleTo(ob.x, ob.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
      SUPPORT_PUSH = { x: Math.round(ob.x + Math.cos(dirA) * ob.radius * 0.7 - Math.sin(dirA) * FP * 4), y: Math.round(ob.y + Math.sin(dirA) * ob.radius * 0.7 + Math.cos(dirA) * FP * 4) }; }
    CENTRE_OPENS = R.centreOpensAt ?? (R.hill && R.hill.centreOpensAt) ?? 0;
    MEM = new Map(); ROLES = new Map(); USTATE = new Map(); LAST_HP = new Map(); MISSILE_HIT_TICK = -9999; SAW_MISSILE = false; SAW_DRONE = false;
  },

  tick(o) {
    try { return tickInner(o); }
    catch (e) { return { units: o.units.filter(u => u.alive).map(u => ({ id: u.id, throttle: 0 })) }; }
  },
};

// Centre-denial kite: contest the centre from cover hide spots, relocating
// whenever a foe heavy gains line of sight. Denies the foe 4 points/tick
// while the scout survives (a wipe loses even with a points lead).
function kiteGoal(u, o, centre, foeHeavies) {
  const spots = (HIDE_SPOTS[CENTRE_IDX] || []).filter(sp => dist(sp.x, sp.y, centre.x, centre.y) <= centre.radius);
  const pool = spots.length ? spots : [{ x: centre.x, y: centre.y }];
  let best = null, bestScore = -Infinity;
  for (const sp of pool) {
    let minHeavy = Infinity, seen = false;
    for (const h of foeHeavies) {
      const d = dist(sp.x, sp.y, h.x, h.y);
      if (d < minHeavy) minHeavy = d;
      if (d <= FP * 30 && segClear(h.x, h.y, sp.x, sp.y, 5)) seen = true;
    }
    const score = (minHeavy === Infinity ? FP * 40 : minHeavy) / FP - (seen ? 60 : 0) - dist(u.x, u.y, sp.x, sp.y) / FP * 0.15;
    if (score > bestScore) { bestScore = score; best = sp; }
  }
  if (!best) return goField(u, FIELDS[CENTRE_IDX], [centre.x, centre.y]);
  // no spot is both unseen and clear of heavies: stage on the own-side ring
  // and wait (foe MBTs must eventually leave for ammo); entering a guarded
  // centre gets the scout killed and loses by elimination
  if (bestScore <= 8) {
    const dirA = angleTo(centre.x, centre.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
    const rx = Math.round(centre.x + Math.cos(dirA) * (centre.radius + FP * 5)), ry = Math.round(centre.y + Math.sin(dirA) * (centre.radius + FP * 5));
    return dist(u.x, u.y, rx, ry) > FP * 2 ? goField(u, FIELDS[CENTRE_IDX], [rx, ry]) : null;
  }
  // already parked on a safe spot: hold still (movement reveals nothing,
  // but crossing open ground invites the shot we are avoiding)
  if (dist(u.x, u.y, best.x, best.y) <= FP * 1.6) return null;
  return goField(u, FIELDS[CENTRE_IDX], [best.x, best.y]);
}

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
  let phalanxCluster = false;
  if (foeMbts.length >= 2) {
    for (let i = 0; i < foeMbts.length && !phalanxCluster; i++)
      for (let j = i + 1; j < foeMbts.length; j++)
        if (dist(foeMbts[i].x, foeMbts[i].y, foeMbts[j].x, foeMbts[j].y) <= FP * 18) phalanxCluster = true;
  }
  const phalanx = foeHeavies.length >= 3;
  const phalanxAtCentre = phalanx && foeHeavies.some(c => dist(c.x, c.y, centre.x, centre.y) <= FP * 34);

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
  // centre-denial: foe holds the centre and no active MBT of ours is near it
  const ourMbtNearCentre = o.units.some(x => x.alive && x.kind === "mbt" && !(USTATE.get(x.id) || {}).retreat && dist(x.x, x.y, centre.x, centre.y) <= centre.radius + FP * 8);
  const denyCentre = !ourMbtNearCentre && cState.owner === (1 - SIDE) && o.tick >= CENTRE_OPENS;
  let foeRate = 0, ourRate = 0;
  OBJS.forEach((ob, i) => { const st2 = o.objectives[i]; if (st2 && st2.state === "held") { if (st2.owner === SIDE) ourRate += ob.weight; else if (st2.owner !== null) foeRate += ob.weight; } });
  const farmerDenies = denyCentre && lead - (foeRate - ourRate) * remaining < 0;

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
    const cands = o.contacts.filter(c => !(c.kind === "drone" && (gun.antiAir === false || u.kind === "missile")));
    if (u.kind === "missile") {
      const heavies = cands.filter(c => c.kind === "mbt" || c.kind === "missile" || c.kind === "artillery");
      const closeScout = cands.filter(c => c.kind === "scout" && dist(c.x, c.y, u.x, u.y) <= FP * 22).sort((a, b) => dist(a.x, a.y, u.x, u.y) - dist(b.x, b.y, u.x, u.y))[0];
      const sticky = st.lockId ? heavies.find(c => c.id === st.lockId) : null;
      if (closeScout) { target = closeScout; st.lockId = closeScout.id; }
      else if (sticky) target = sticky;
      else if (heavies.length) { target = heavies.sort((a, b) => a.hpFrac - b.hpFrac)[0]; st.lockId = target.id; }
      else if (cands.length) target = cands.sort((a, b) => dist(a.x, a.y, u.x, u.y) - dist(b.x, b.y, u.x, u.y))[0];
    }
    // scouts shoot the spotter drone on sight when it is in gun range
    const droneInRange = u.kind === "scout" ? cands.find(c => c.kind === "drone" && dist(u.x, u.y, c.x, c.y) <= (gun.maxRange || FP * 18) * 1.15) : null;
    const huntTarget = u.kind === "scout" && st.huntId ? cands.find(c => c.id === st.huntId) : null;
    if (u.kind === "missile" && target) { /* carrier target already chosen */ }
    else if (huntTarget) target = huntTarget;
    else if (droneInRange) target = droneInRange;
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
    const ourMbtsNear = o.units.filter(x => x.alive && x.kind === "mbt" && dist(x.x, x.y, u.x, u.y) <= FP * 22).length;
    const foeHeavyNear = foeHeavies.filter(c => dist(c.x, c.y, u.x, u.y) <= FP * 26).length;
    const outnumbered = foeHeavyNear > ourMbtsNear && foeHeavyNear >= 2;
    // missile-lock evasion: relocate to a shadow spot before the lock completes
    let relocating = false;
    if (missileThreat && u.kind !== "drone") {
      if (o.tick < (st.relocateUntil || -1)) relocating = true;
      // pre-lock relocation: spotted by a drone for 28+ ticks while a carrier
      // lives and we cannot shoot it back — move before the 50-tick lock
      // completes (the 2-missile+2-drone ladder meta kills static hulls)
      const cm2 = o.contacts.find(c => c.kind === "missile") || carrierMem;
      const carrierShootable = cm2 && dist(u.x, u.y, cm2.x, cm2.y) <= FP * 26 && segClear(u.x, u.y, cm2.x, cm2.y, spec.eyeHeight || 5);
      if (SAW_MISSILE && (st.spottedTicks || 0) >= 28 && !carrierShootable) {
        st.relocateUntil = o.tick + 70; st.hideIdx = (st.hideIdx || 0) + 1; st.spottedTicks = 0; relocating = true;
      }
    }
    // Wounded-MBT handling, two stages. FALLBACK: a hurt MBT under focus
    // from 2+ heavies reverses to the firing line and keeps shooting while
    // its partner takes the centre (a full spawn retreat against an
    // aggressive mirror creates a losing 1v2 window). FULL RETREAT to spawn
    // only when critical (hp < 25% or nearly dry), clearing on full
    // resupply. Solo MBTs retreat only from a stronger foe.
    if (u.kind === "missile") {
      if (!st.retreat && (u.ammo === 0 || (hpFrac < 0.3 && nearHeavyD < FP * 28))) st.retreat = true;
      if (st.retreat && u.ammo >= (spec.ammo || 6)) st.retreat = false;
    }
    if (u.kind === "mbt") {
      const partnerAlive = o.units.some(x => x.alive && x.kind === "mbt" && x.id !== u.id);
      const foeHeavyHpNear = foeHeavies.filter(c => dist(c.x, c.y, u.x, u.y) <= FP * 30).reduce((m2, c) => Math.max(m2, (c.hpFrac / FP) * ((R.units[c.kind] || {}).hp || 160)), 0);
      if (!st.retreat && (
        (partnerAlive && ((hpFrac < 0.25 && nearHeavyD < FP * 34) || u.ammo <= 3)) ||
        (!partnerAlive && ((hpFrac < 0.25 && foeHeavyHpNear > u.hp + 20) || u.ammo === 0))
      )) { st.retreat = true; st.fallback = false; }
      if (st.retreat && u.ammo >= (spec.ammo || 18) - 1) st.retreat = false;
      if (!st.retreat && !st.fallback && partnerAlive && hpFrac < 0.45 && foeHeavyNear >= 2 && u.hp <= (st.lastFallbackHp ?? 999) - 20) { st.fallback = true; st.fallbackUntil = o.tick + 500; }
      if (st.fallback && (o.tick >= (st.fallbackUntil || 0) || !foeHeavies.some(c => dist(c.x, c.y, centre.x, centre.y) <= FP * 30))) { st.fallback = false; st.lastFallbackHp = u.hp; }
    }

    let goal = null;
    let reverseOut = false;
    let haltToFire = false;
    const dodge = dodgeIncoming(u, o);

    // ---------- movement by role ----------
    if (dodge) goal = dodge;
    else if (st.retreat && (u.kind === "mbt" || u.kind === "missile")) {
      // full retreat: reverse out facing the threat, then drive home and
      // resupply; the partner holds the centre meanwhile
      if (nearHeavy && nearHeavyD < FP * 28) reverseOut = true;
      else goal = dist(u.x, u.y, SPAWN[0], SPAWN[1]) < FP * 1.5 ? null : goField(u, SPAWN_FIELD, [SPAWN[0], SPAWN[1]]);
    }
    else if (st.fallback && u.kind === "mbt") {
      // fallback: hold the firing line and keep shooting (range 30 covers
      // the centre); the partner contests inside the radius
      const mbtIdx = o.units.filter(x => x.alive && x.kind === "mbt").sort((a, b) => a.id - b.id).findIndex(x => x.id === u.id);
      const lp = LINE_SPOTS[Math.min(1, Math.max(0, mbtIdx))] || SUPPORT_SPOT;
      if (nearHeavy && nearHeavyD < FP * 24) reverseOut = true;
      else goal = dist(u.x, u.y, lp.x, lp.y) > FP * 2 ? goField(u, FIELDS[CENTRE_IDX], [lp.x, lp.y]) : null;
    }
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
      if (phalanxAtCentre) {
        // anti-phalanx survival: concede the centre, hold the offset firing
        // line on our side; a frontal 3v2 MBT duel loses the damage race
        const lp = LINE_SPOTS[0] || SUPPORT_SPOT;
        if (nearHeavy && nearHeavyD < FP * 24) reverseOut = true;
        else goal = dist(u.x, u.y, lp.x, lp.y) > FP * 2 ? goField(u, FIELDS[CENTRE_IDX], [lp.x, lp.y]) : null;
      } else if (o.tick < CENTRE_OPENS) {
        // stage at hide spot edge nearest our spawn until centre opens
        goal = dist(u.x, u.y, hide.x, hide.y) > FP * 2 ? goField(u, FIELDS[CENTRE_IDX], [hide.x, hide.y]) : null;
      } else if (contactInCentre) {
        // evict: move until we can shoot the intruder
        const intruder = groundContacts.filter(c => dist(c.x, c.y, centre.x, centre.y) <= centre.radius + FP * 2)
          .sort((a, b) => (a.hpFrac + (KIND_PENALTY[a.kind] ?? 8000)) - (b.hpFrac + (KIND_PENALTY[b.kind] ?? 8000)))[0];
        if (intruder && segClear(u.x, u.y, intruder.x, intruder.y, spec.eyeHeight || 5)) goal = null;
        else if (intruder) goal = goField(u, FIELDS[CENTRE_IDX], [intruder.x, intruder.y]);
        else goal = null;
      } else if (outnumbered && nearHeavyD < FP * 26) {
        // outnumbered locally: reverse out facing the enemy even from inside
        // the radius (v3's !inCentre condition left the hider to die 1v3)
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
      } else if (phalanxAtCentre) {
        const lp = LINE_SPOTS[1] || SUPPORT_SPOT;
        if (nearHeavy && nearHeavyD < FP * 24) reverseOut = true;
        else goal = dist(u.x, u.y, lp.x, lp.y) > FP * 2 ? goField(u, FIELDS[CENTRE_IDX], [lp.x, lp.y]) : null;
      } else if (outnumbered && nearHeavyD < FP * 26) {
        reverseOut = true;
      } else if (contactInCentre || cState.owner === (1 - SIDE)) {
        // push to the centre-edge point offset from the hider (pair spacing
        // keeps both firing lanes clean)
        const pp = SUPPORT_PUSH || centre;
        goal = goField(u, FIELDS[CENTRE_IDX], [pp.x, pp.y]);
        if (dist(u.x, u.y, pp.x, pp.y) <= FP * 1.8) goal = null;
      } else {
        goal = dist(u.x, u.y, SUPPORT_SPOT.x, SUPPORT_SPOT.y) > FP * 2 ? goField(u, FIELDS[CENTRE_IDX], [SUPPORT_SPOT.x, SUPPORT_SPOT.y]) : null;
      }
      if (hpFrac < 0.3 && nearHeavy && nearHeavyD < FP * 24) reverseOut = true;
    } else if (role === "farmer") {
      const ob = OBJS[OWN_FLANK];
      const fleeDist = phalanx ? FP * 34 : FP * 23;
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
      } else if (farmerDenies) {
        goal = kiteGoal(u, o, centre, foeHeavies);
      } else if (o.tick < st.fleeUntil) {
        // fall back to the nearest friendly MBT's umbrella, not a fixed spot
        const mb = o.units.filter(x => x.alive && x.kind === "mbt").sort((a, b) => dist(a.x, a.y, u.x, u.y) - dist(b.x, b.y, u.x, u.y))[0];
        goal = mb ? goField(u, FIELDS[CENTRE_IDX], [mb.x, mb.y]) : goField(u, SPAWN_FIELD, [SPAWN[0], SPAWN[1]]);
      } else if (fullHide && nearFoe && nearFoeD < FP * 30) {
        const hs = HIDE_SPOTS[OWN_FLANK][1] || HIDE_SPOTS[OWN_FLANK][0];
        goal = [hs.x, hs.y];
      } else {
        goal = dist(u.x, u.y, ob.x, ob.y) > ob.radius * 0.5 ? goField(u, FIELDS[OWN_FLANK], [ob.x, ob.y]) : null;
      }
    } else if (role === "patrol") {
      const fleeDist = phalanx ? FP * 34 : FP * 23;
      if (nearHeavy && nearHeavyD < fleeDist && !contactInCentre) st.fleeUntil = o.tick + 80;
      const foeScoutNearP = o.contacts.find(c => c.kind === "scout" && dist(c.x, c.y, u.x, u.y) <= FP * 16);
      if (foeScoutNearP && foeScoutNearP.hpFrac > hpFrac * FP + 12000) st.fleeUntil = o.tick + 60;
      // a drone overhead may mean a lock is building on us. If the drone is
      // inside our gun range, shoot it down (2 hits) instead of fleeing: a
      // dead spotter ends the lock chain. Flee only when it is out of reach.
      const engageDrone = nearDrone && nearDroneD <= FP * 14 && hpFrac > 0.4;
      if (nearDrone && nearDroneD < FP * 26 && !engageDrone && !contactInCentre && (missileThreat || o.tick < CENTRE_OPENS + 100)) st.fleeUntil = o.tick + 60;
      if (engageDrone) st.fleeUntil = -1;
      // scout aggression: hunt a lone enemy scout far from its heavies
      // (winbuild's scouts killed our parked flank scouts the same way)
      const foeScoutHunt = o.contacts.filter(c => c.kind === "scout" && !foeHeavies.some(h => dist(h.x, h.y, c.x, c.y) <= FP * 26))
        .sort((a, b) => dist(a.x, a.y, u.x, u.y) - dist(b.x, b.y, u.x, u.y))[0];
      const hunting = foeScoutHunt && hpFrac * 60 >= (foeScoutHunt.hpFrac / FP) * 60 - 8 && o.tick >= (st.fleeUntil || -1) && !denyCentre;
      if (hunting) st.huntId = foeScoutHunt.id; else st.huntId = null;
      if (denyCentre) {
        goal = kiteGoal(u, o, centre, foeHeavies);
      } else if (engageDrone) {
        // keep closing on the drone: forest tiles between us stop shells
        // (4 entered tiles), so a stationary scout at 6 tiles may never get
        // a clear shot; halt-to-fire stops us once the lane is clear
        const dm = MEM.get(nearDrone.id);
        const lead = gun.shellSpeed > 0 ? nearDroneD / gun.shellSpeed : 0;
        goal = dm ? [Math.round(dm.x + dm.vx * lead), Math.round(dm.y + dm.vy * lead)] : [nearDrone.x, nearDrone.y];
      } else if (hunting) {
        const dm = MEM.get(foeScoutHunt.id);
        const lead = gun.shellSpeed > 0 ? dist(u.x, u.y, foeScoutHunt.x, foeScoutHunt.y) / gun.shellSpeed : 0;
        goal = dm ? [Math.round(dm.x + dm.vx * lead), Math.round(dm.y + dm.vy * lead)] : [foeScoutHunt.x, foeScoutHunt.y];
      } else if (centreContestedHidden && o.tick >= CENTRE_OPENS) {
        // sweep through the centre interior (sensor 30 spots the hider);
        // the outer ring alone can miss a hider behind a hill crest
        const ringA = (st.patrolIdx * FULL) / 8;
        const rad = (ringA / FULL) * 2 * Math.PI;
        const wx = Math.round(centre.x + Math.cos(rad) * centre.radius * 0.55);
        const wy = Math.round(centre.y + Math.sin(rad) * centre.radius * 0.55);
        if (dist(u.x, u.y, wx, wy) < FP * 2.5) st.patrolIdx = (st.patrolIdx + 1) % 8;
        goal = [wx, wy];
        // a visible enemy in the centre is the MBTs' fight: the scout exits
        // to the foe flank instead of parking in the MBTs' firing lanes
        if (contactInCentre) goal = goField(u, FIELDS[FOE_FLANK], [OBJS[FOE_FLANK].x, OBJS[FOE_FLANK].y]);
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
        // route via the own-side ring point (crossing the centre early gets
        // the patrol scout killed, tick 245), but keep moving: wait there
        // only while foe heavies guard the centre before it opens
        const dirA = angleTo(centre.x, centre.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
        const sx = Math.round(centre.x + Math.cos(dirA) * (centre.radius + FP * 6)), sy = Math.round(centre.y + Math.sin(dirA) * (centre.radius + FP * 6));
        if (!st.patrolVia && dist(u.x, u.y, sx, sy) <= FP * 3) st.patrolVia = true;
        const foeNearCentre = foeHeavies.some(c => dist(c.x, c.y, centre.x, centre.y) <= FP * 20);
        if (!st.patrolVia && o.tick < CENTRE_OPENS + 200) {
          goal = goField(u, FIELDS[CENTRE_IDX], [sx, sy]);
          if (dist(u.x, u.y, sx, sy) <= FP * 3 && foeNearCentre && o.tick < CENTRE_OPENS) goal = null;
        } else {
          goal = dist(u.x, u.y, ob.x, ob.y) > ob.radius * 0.5 ? goField(u, FIELDS[FOE_FLANK], [ob.x, ob.y]) : null;
        }
      }
    } else if (role === "carrier1" || role === "carrier2") {
      // firing point: 32-36 tiles from the centre on our side — outside MBT
      // gun range (30), inside lock range (40)
      const dirA = angleTo(centre.x, centre.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
      const firePt = { x: Math.round(centre.x + Math.cos(dirA) * (centre.radius + FP * 27) - Math.sin(dirA) * FP * (role === "carrier1" ? -5 : 5)), y: Math.round(centre.y + Math.sin(dirA) * (centre.radius + FP * 27) + Math.cos(dirA) * FP * (role === "carrier1" ? -5 : 5)) };
      const foeHeavyNearCentre = foeHeavies.some(c => dist(c.x, c.y, centre.x, centre.y) <= FP * 34);
      const partnerCarrier = o.units.find(x => x.alive && x.kind === "missile" && x.id !== u.id);
      const partnerRetreating = partnerCarrier && (USTATE.get(partnerCarrier.id) || {}).retreat;
      if (nearHeavy && nearHeavyD < FP * 30) {
        // kite: reverse away facing the heavy, keep the lock building
        reverseOut = true;
        if (nearHeavyD < FP * 22) { const away = angleTo(nearHeavy.x, nearHeavy.y, u.x, u.y) / FULL * 2 * Math.PI; goal = [Math.round(u.x + Math.cos(away) * FP * 8), Math.round(u.y + Math.sin(away) * FP * 8)]; reverseOut = false; }
      } else if (role === "carrier1" || partnerRetreating || !partnerCarrier) {
        if (foeHeavyNearCentre) {
          goal = goToPoint(u, FIELDS[CENTRE_IDX], [firePt.x, firePt.y]);
        } else {
          const hide = HIDE_SPOTS[CENTRE_IDX][0];
          goal = goToPoint(u, FIELDS[CENTRE_IDX], [hide.x, hide.y]);
        }
      } else {
        const ob = OBJS[OWN_FLANK];
        const foeNearFlank = foeHeavies.some(c => dist(c.x, c.y, ob.x, ob.y) <= FP * 30);
        if (foeNearFlank) goal = goToPoint(u, FIELDS[CENTRE_IDX], [firePt.x, firePt.y]);
        else goal = dist(u.x, u.y, ob.x, ob.y) > ob.radius * 0.5 ? goField(u, FIELDS[OWN_FLANK], [ob.x, ob.y]) : null;
      }
      if (u.ammo === 0) st.retreat = true;
    } else if (role === "overwatch" || role === "shadow") {
      // drones: permanent vision. Overwatch orbits the centre; shadow keeps
      // the foe heavies spotted for the carriers (carrier-shield spotting)
      const foeScoutNear = o.contacts.filter(c => c.kind === "scout" || c.kind === "apc").sort((a, b) => dist(a.x, a.y, u.x, u.y) - dist(b.x, b.y, u.x, u.y))[0];
      if (foeScoutNear && dist(foeScoutNear.x, foeScoutNear.y, u.x, u.y) < FP * 20) {
        const carrier = o.units.filter(x => x.alive && x.kind === "missile").sort((a, b) => dist(a.x, a.y, u.x, u.y) - dist(b.x, b.y, u.x, u.y))[0];
        goal = carrier ? [carrier.x, carrier.y] : [SPAWN[0], SPAWN[1]];
      } else if (role === "shadow") {
        const carrier = o.units.filter(x => x.alive && x.kind === "missile").sort((a, b) => dist(a.x, a.y, u.x, u.y) - dist(b.x, b.y, u.x, u.y))[0];
        let foeMem = null;
        for (const m of MEM.values()) if ((m.kind === "mbt" || m.kind === "missile" || m.kind === "artillery") && o.tick - m.tick <= 300) foeMem = m;
        if (carrier && foeMem) {
          const dirA = angleTo(carrier.x, carrier.y, foeMem.x, foeMem.y) / FULL * 2 * Math.PI;
          goal = [Math.round(carrier.x + Math.cos(dirA) * FP * 20), Math.round(carrier.y + Math.sin(dirA) * FP * 20)];
        } else {
          const stn = DRONE_STATIONS[1];
          goal = stn && dist(u.x, u.y, stn.x, stn.y) > FP * 2 ? [stn.x, stn.y] : null;
        }
      } else {
        const stn = DRONE_STATIONS[0];
        goal = stn && dist(u.x, u.y, stn.x, stn.y) > FP * 2 ? [stn.x, stn.y] : null;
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

    // ---------- lane discipline & focus firing point ----------
    if (!dodge && !reverseOut && !st.retreat) {
      if (u.kind === "mbt" && target && (target.kind === "mbt" || target.kind === "missile" || target.kind === "artillery")) {
        const dT = dist(u.x, u.y, target.x, target.y);
        const blocker = dT <= (gun.maxRange || FP * 30) && segClear(u.x, u.y, target.x, target.y, spec.eyeHeight || 5) ? laneBlocker(u, target.x, target.y, o.units) : null;
        if (blocker) {
          // sidestep perpendicular until the lane is clean instead of
          // sitting silent (set m_46a255bc2f95 g1: MBT#1 fired once)
          const dirA = angleTo(u.x, u.y, target.x, target.y) / FULL * 2 * Math.PI;
          let bestSide = null, bestScore = Infinity;
          for (const sgn of [1, -1]) {
            const px = Math.round(u.x - Math.sin(dirA) * FP * 3.2 * sgn + Math.cos(dirA) * FP * 1.6), py = Math.round(u.y + Math.cos(dirA) * FP * 3.2 * sgn + Math.sin(dirA) * FP * 1.6);
            const t = tileOf(px, py);
            if (!PASS[t[1] * W + t[0]]) continue;
            const sc = dist(px, py, centre.x, centre.y) / FP + (laneBlocker({ x: px, y: py, id: u.id }, target.x, target.y, o.units) ? 50 : 0);
            if (sc < bestScore) { bestScore = sc; bestSide = [px, py]; }
          }
          if (bestSide) goal = bestSide;
        } else if (focus && target === focus && dT <= (gun.maxRange || FP * 30) && !segClear(u.x, u.y, focus.x, focus.y, spec.eyeHeight || 5)) {
          // in range but blind (hill crest / forest): advance toward the
          // focus until the lane opens instead of sitting silent
          const dirA = angleTo(u.x, u.y, focus.x, focus.y) / FULL * 2 * Math.PI;
          let ax = Math.round(u.x + Math.cos(dirA) * FP * 5), ay = Math.round(u.y + Math.sin(dirA) * FP * 5);
          if (phalanxAtCentre && dist(ax, ay, centre.x, centre.y) < centre.radius) { ax = u.x; ay = u.y; }
          if (ax !== u.x || ay !== u.y) goal = goField(u, FIELDS[CENTRE_IDX], [ax, ay]);
        } else if (focus && target === focus && dT > (gun.maxRange || FP * 30) * 0.98 && dT < FP * 48 && !phalanxAtCentre) {
          // focus out of range: advance to a firing point 24 tiles from it
          // (hider stays near the centre; a solo MBT only hunts a finishable
          // focus instead of duelling a healthy heavy alone)
          const focusNearCentre = dist(focus.x, focus.y, centre.x, centre.y) <= centre.radius + FP * 18;
          const partnerAlive2 = o.units.some(x => x.alive && x.kind === "mbt" && x.id !== u.id);
          if ((role !== "hider" || focusNearCentre) && (partnerAlive2 || (focus.hpFrac / FP) < 0.35)) {
            const back = angleTo(focus.x, focus.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
            goal = goField(u, FIELDS[CENTRE_IDX], [Math.round(focus.x + Math.cos(back) * FP * 24), Math.round(focus.y + Math.sin(back) * FP * 24)]);
          }
        }
      }
      if (u.kind === "scout" && focus && o.tick >= (st.fleeUntil || -1) && !denyCentre) {
        // never stand in a friendly MBT's lane to the focus target
        for (const f of o.units) {
          if (!f.alive || f.kind !== "mbt") continue;
          const vx = focus.x - f.x, vy = focus.y - f.y, len2 = vx * vx + vy * vy;
          if (len2 === 0) continue;
          const tt = ((u.x - f.x) * vx + (u.y - f.y) * vy) / len2;
          if (tt <= 0.05 || tt >= 0.98) continue;
          const px = f.x + vx * tt, py = f.y + vy * tt;
          if (dist(u.x, u.y, px, py) < FP * 2.6) {
            const dirA = angleTo(f.x, f.y, focus.x, focus.y) / FULL * 2 * Math.PI;
            const sgn = (u.x - px) * -Math.sin(dirA) + (u.y - py) * Math.cos(dirA) >= 0 ? 1 : -1;
            goal = [Math.round(u.x - Math.sin(dirA) * FP * 4 * sgn), Math.round(u.y + Math.cos(dirA) * FP * 4 * sgn)];
            break;
          }
        }
      }
    }

    // ---------- firing ----------
    let firing = false;
    if (u.kind === "missile" && target) {
      order.target = target.id;
      order.aimAt = [target.x, target.y];
      const d = dist(u.x, u.y, target.x, target.y);
      if ((u.lockTicks || 0) >= (gun.lockTicks || 50) && u.reload === 0 && d >= (gun.minRange || 0) && d <= (gun.maxRange || FP * 40) && u.ammo > 0) { order.fire = true; firing = true; }
    } else if (target && gun.mode === "direct") {
      const d = dist(u.x, u.y, target.x, target.y);
      const flight = gun.shellSpeed > 0 ? d / gun.shellSpeed : 0;
      const m = MEM.get(target.id);
      const aim = m ? [Math.round(m.x + m.vx * flight), Math.round(m.y + m.vy * flight)] : [target.x, target.y];
      const inRange = d <= gun.maxRange * 1.02;
      const clear = inRange && segClear(u.x, u.y, aim[0], aim[1], spec.eyeHeight || 5, target.kind === "drone" ? 20 : 3) && !friendlyInLane(u, aim[0], aim[1], o.units);
      order.aimAt = aim;
      // scout fire discipline: 1-damage chips into MBT front armour waste
      // nothing but the scout's position; fire only for real damage or a kill
      const scoutChip = u.kind === "scout" && target.kind === "mbt" && expectedDmg(u, target) < 4 && (target.hpFrac / FP) * 160 > 12;
      if (scoutChip) { /* hold fire, keep aiming */ }
      else if (clear && u.reload === 0 && (u.ammo === -1 || u.ammo > 0)) {
        const aligned = Math.abs(angDiff(u.turret, angleTo(u.x, u.y, aim[0], aim[1]))) <= (gun.aimTolerance || 100) * 2;
        if (aligned || reverseOut) { order.fire = aim; firing = true; }
      }
      if (clear && u.reload <= 18 && !reverseOut && !dodge && !scoutChip) haltToFire = true;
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
          const sepR = (u.kind === "mbt" && f.kind === "mbt") ? FP * 3.4 : FP * 2.2;
          if (fd < sepR && fd > 0) { gx += Math.round(((u.x - f.x) / fd) * FP * 1.8); gy += Math.round(((u.y - f.y) / fd) * FP * 1.8); }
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
