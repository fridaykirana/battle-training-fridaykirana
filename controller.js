// fridaykirana — battle.training Armor controller v15 (Season 3 aware, Season 2 safe)
// v15 = v14 + full-loss autopsy 20 Dec (12L+9D, bedah-semua-20des):
// (1) Objective conversion: the costliest v13 pattern was healthy blind
// carriers staging scoreless after the drone race (set 33: 0-28298 with
// both carriers at 90hp; set 36 g1: 0-15940; set 38 g1: killed 3 foe
// ground units by t990, then 0 objective ticks in 3800 ticks). Blind
// carriers now contest the centre from shadow spots whenever no enemy
// carrier is LOCATED within 46 of it and no foe ground unit is near,
// and carrier2 farms the best flank; a lone blind carrier takes the
// centre. Guaranteed 0 points loses; a micro-moving sitter with expo
// evasion and hit-relocation at least contests.
// (2) MBT firing geometry (set 31 kintsugi, 3 MBT city: carriers died
// t320/t622 at 17-31 tiles from MBTs): firing point vs an MBT target is
// 37 tiles, and the lock>=35 close-in no longer overrides an MBT band
// threat inside 34 tiles unless the shot is about to fire.
// (3) Point-blank self-spot duel (set 36 g2: our last carrier sat 2-7
// tiles from the enemy carrier for 3000 ticks, locks resetting at
// 10-46, died t4244): blind carriers hold a 12-16 tile ring around the
// located target and hold still inside it so the lock completes;
// min-range back-out is 12 tiles with a lateral offset.
// (4) Stuck recovery (set 37 g1: carrier blocked 732 ticks, 0 shots;
// set 22 g2: 840 blocked): 50+ consecutive blocked ticks trigger a
// 40-tick unstick drive toward spawn with a lateral offset instead of
// the 8-tick reverse that re-aims into the same building.
// v14 = v13 + set 21-25 autopsy fixes (bedah-set-21-25-dan-v14.md):
// (1) Carrier close-in starts at the first lock tick for every target
// kind and overrides the MBT keep-out band + exposure evasion once the
// lock is 35+ built (set 22 g1: lock on the enemy carrier held 324
// ticks at 43-50 tiles while the MBT memory band pushed our carriers
// east; set 23: locks completed at 48-54 tiles and reset unfired;
// carriers only began closing at lock 35, ~15 ticks before completion,
// far too late at carrier speed). Firing point 34 tiles.
// (2) Drone hold/close-to-20 to finish a lock only when a carrier can
// actually fire at completion (within 40 of the focus and reload ready
// in time); otherwise the drone evades at exposure 20 instead of
// parking inside the enemy carrier's range (set 22 g1: drones parked
// at (68,49)/(69,50) for 260+ ticks, killed at t410/t611; set 23:
// drones died t158-359 while our locks sat unfired at 48+ tiles).
// (3) Carrier exposure counts enemy-drone proximity (within its 36
// sensor) as well as modelled LOS: on the city map the LOS model said
// "hidden" while the engine lock built for 164 ticks (set 25 g2,
// carrier parked at (51,69) t200-638 and died there). Post-fire
// relocation: firing sets relocateUntil so a carrier never sits on
// its firing tile through the 200-tick reload under a live lock.
// (4) Blind endgame (0 drones): carriers hunt a located centre sitter
// from memory and carrier2 farms an empty flank instead of staging
// scoreless (set 22: 0 points in both games, hill_locked 0-31332,
// both w2 flanks empty for 3800+ ticks).
// v12 = v11 + set-20 autopsy fixes (m_374442356898 vs c41sr, mirror
// 2 missile + 2 drone, lost 0-2): (1) volley discipline — both carriers
// fired the same tick at a 30hp drone in both games (140 dmg each, second
// missile hit ground), leaving both on the 200-tick reload when the next
// drone lock completed at t210; c41sr fired ONE missile per drone kill
// and won the drone trade. Now one designated shooter per one-hit target,
// partner holds while the missile is in flight. (2) Spotter closes to 20
// tiles whenever any lock builds (was: hold at up to 35, lock broke at
// the sensor edge twice in game 2: completed t210/t294, fired t363).
// (3) Drone holds position to finish a lock ONLY when a carrier can
// actually fire soon (reload ready); in game 1 our drone held still for
// a lock no carrier could fire (both reloading) and died at t252.
// (4) Blind carriers: distinct shadow spots per carrier (both stacked on
// one tile (66,68) game 1), rotate spots, relocate immediately on any
// hp drop; carrier-carrier separation 4 tiles (403 blocked ticks g2).
// (5) Blind fight-back: a carrier with lock>=25 on a visible enemy
// carrier does not retreat on first hit (game 2: enemy self-spotted and
// shot us at t703/t982, we retreated and never fired back); retreat
// clears at 30 tiles of separation instead of 38.
// v11 = v10 + lock completion under fire (trace of scr_105db1c16e80 vs
// musetank: our lock reset at lk2 when the spotting drone evaded west
// and broke LOS; wounded carrier#2 retreated to spawn for ~500 ticks
// leaving carrier#1 alone to die; enemy completed 6 locks to our 2).
// v11: evasion preserves focus LOS from lock>=1, drones hold position
// to finish a lock>=10 instead of evading, wounded carriers retreat
// to sensor-scored shadow stage spots (not spawn), lone carrier pulls
// back when partner retreats and drones are thin.
// v10 = v9 + drone pair cohesion (trace of scr_a2ae06208720 vs hiii:
// our hunter flew east alone into two spotters' LOS — enemy drone#7
// south and #8 home guard — enemy lock started t141, ours t181 because
// our sweeper was sweeping north alone and terrain blocked our hunter's
// LOS until it closed to 18 tiles; hunter died t208). v10: both drones
// shadow the same focus until tick 700, hunter holds 32 tiles until a
// friendly carrier is within 42 of the focus (then closes to 22),
// carriers open at centre-12.
// v9 = v8 + lock completion & centre survival (trace of scr_e8d349af435f
// vs musetank: we led 6432-2142, drones lived to t2500+, but our locks
// peaked at 42 and reset — hunter drones held the focus at 34-36 tiles,
// the sensor edge, where LOS flickers; enemy drones closed to 17 tiles
// and completed locks, killing both centre carriers). v9: hunter orbit
// 20-24 with a close-hold at lock>=25, centre contest spots scored
// against ACTUAL enemy sensors, carrier relocation at exposure>=12 in
// the centre, wounded carriers retreat when a lock builds on them.
// v8 = v7 + lock-race discipline (trace of scr_51dade4a2aa9 vs musetank:
// both locks started t~95; ours flipped target #8->#7 at lock 5 (sticky
// threshold 12 not reached) and again #7->#8 at t~150 when #7 flickered
// out of contacts during our drone's evasion; enemy lock never reset,
// fired t145, our drone died t170 with our carriers 49-51 tiles from
// their drones). v8: sticky lock from 1 tick (never switch while the
// target is in contacts), carriers close on drone targets from lock 1,
// opening advance to centre-18 before contact, both drones keep the
// focus visible while a lock builds (evasion preserves LOS to focus).
// v7 = v6 + forward carriers (v6 scrimmage: 0 points vs sentinel/musetank
// hill_locked — carriers staged 30-38 west of centre were >40 from the
// enemy spotter drone when our lock completed, and centreSafe blocked
// contest whenever enemy carriers were located near centre; enemy farmed
// a flank unopposed). v7: carriers contest centre shadow spots with
// drones alive, carrier2 takes a 36-tile firing point on the enemy
// spotter drone, stage spots move to 20-32 from centre, flank farming
// no longer requires owning the centre. v6 = v5 + drone-war race fixes from v5 scrimmage autopsies vs the top
// ladder (hiii/musetank/jarvis: our drones died at ticks 160-388, enemy
// carriers locked them at ticks 136-191, our carriers fired 0 shots):
//  - Stable shared focus: id tie-breaks everywhere + sticky lock from 12
//    ticks. v5 sorted spotting drones by hpFrac only; full-HP ties flipped
//    with contact order, resetting our lock while enemy carriers held one
//    target and fired first.
//  - Drone evasion at exposure >=8 (was 22), 18-tile ring biased to our
//    side: at 22 the drone had ~28 ticks to break LOS and died mid-move.
//  - Drone depth clamp: no drone goal deeper than centre+10 toward the
//    enemy unless a friendly carrier is within 45 tiles to punish the
//    spotter. v5 drones swept to x~73-94 before our carriers were in
//    firing position and were picked off for free.
//  - Anti-drone close-in from lock 20 (was 35) so carriers are in range
//    when the 50-tick lock completes.
//  - No centre contest with zero drones vs live enemy carriers: blind
//    carriers in the centre are spotted by enemy drones and killed from
//    34+ tiles (hiii g1: carrier died tick 1098 in the centre).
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
//
// v5 changes after scrimmage autopsies vs the 2000+ ladder top (hiii,
// jarvis-vanguard, musetank, sentinel, iron-bastion: 0 wins in 12 sets,
// eliminated by tick ~500-1500 with zero missiles fired):
//  - Root cause was vision: our drones sat at static stations watching the
//    centre (moved 18-58 tiles/game) while top drones roamed 230-1060
//    tiles, found our centre-sitting carrier before tick 500, and both
//    enemy carriers locked and killed it. Our carriers never locked
//    anything: enemy carriers at their fire points were outside station
//    LOS, and our target filter excluded drones entirely.
//  - Drones are now hunters: continuous search sweeps + shadowing located
//    enemy carriers at 27-33 tiles, with per-tick exposure accounting
//    (enemy sensor LOS on us) and dash-to-shadow evasion before a 50-tick
//    lock completes. A static drone is a dead drone (1 missile = kill).
//  - Carriers target the eyes first (spotting drone), then enemy carriers,
//    then the centre sitter of any kind (v4 ignored APC sitters), with
//    sticky locks and shared focus. Centre entry is gated on the located
//    enemy-carrier picture; in-centre carriers micro-move between shadow
//    spots and relocate on exposure instead of sitting static.
//  - CENTRE_OPENS now reads rules.objectives.centreOpensAt (500); v4 read
//    a nonexistent field, got 0, and parked a carrier in the centre from
//    tick 0 — the exact spot top bots pre-locked at tick ~485.
//  - With both drones dead, carriers self-spot at 14-18 tiles instead of
//    kiting blind at 33 (set m_020bf55d95fc g2: one shot all game).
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
let SEARCH_WPS = [];      // drone search ring waypoints around the centre
let STAGE_SPOTS = [];     // carrier staging cover points on our side of centre
let CENTRE_SHADOW_IN = []; // shadow spots inside the centre radius
let SUPPORT_PUSH = null;  // support MBT centre-edge point (offset from hider)
let LAST_HP = new Map();  // unit id -> hp last tick (missile-hit detection)
let VOLLEY = { targetId: -1, tick: -9999, shooterId: -1 }; // v12 volley discipline: one designated shooter per one-hit target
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

// ---- v5 vision model -------------------------------------------------
// Enemy sensor picture from contacts + extrapolated memory. A lock needs
// 50 consecutive ticks of team-visibility, so what kills us is sustained
// exposure: ticks where any enemy sensor holds LOS on our unit.
function sensorOf(kind) {
  const s = R.units[kind] || {};
  return { range: s.sensorRange || FP * 16, eye: s.eyeHeight ?? 5 };
}
function targetHOf(kind) { return ((R.units[kind] || {}).eyeHeight ?? 5) >> 1; }

function enemySensors(o) {
  const out = [];
  const seen = new Set();
  for (const c of o.contacts) {
    const s = sensorOf(c.kind);
    out.push({ id: c.id, kind: c.kind, x: c.x, y: c.y, range: s.range, eye: s.eye, fresh: true });
    seen.add(c.id);
  }
  for (const m of MEM.values()) {
    if (seen.has(m.id)) continue;
    const age = o.tick - m.tick;
    const maxAge = m.kind === "drone" ? 90 : m.kind === "missile" ? 160 : 120;
    if (age > maxAge) continue;
    const s = sensorOf(m.kind);
    out.push({ id: m.id, kind: m.kind, x: Math.round(m.x + m.vx * age), y: Math.round(m.y + m.vy * age), range: s.range, eye: s.eye, fresh: false });
  }
  return out;
}

// returns the sensor holding LOS on u, or null. LOS model mirrors the
// engine: sensor eye height to target eyeHeight>>1, range-capped.
function exposedBy(u, sensors) {
  const th = targetHOf(u.kind);
  for (const s of sensors) {
    if (dist(u.x, u.y, s.x, s.y) > s.range) continue;
    if (segClear(s.x, s.y, u.x, u.y, s.eye, th)) return s;
  }
  return null;
}

// located enemy carriers (contact or fresh memory), extrapolated
function foeCarriers(o) {
  const out = [];
  const seen = new Set();
  for (const c of o.contacts) if (c.kind === "missile") { out.push({ id: c.id, x: c.x, y: c.y, hpFrac: c.hpFrac, age: 0 }); seen.add(c.id); }
  for (const m of MEM.values()) {
    if (m.kind !== "missile" || seen.has(m.id)) continue;
    const age = o.tick - m.tick;
    if (age <= 220) out.push({ id: m.id, x: Math.round(m.x + m.vx * age), y: Math.round(m.y + m.vy * age), hpFrac: m.hpFrac, age });
  }
  return out;
}

// drone search ring: points around the centre at sensor-friendly radius,
// biased to the enemy half so sweeps find carriers before they set up
function computeSearchWps() {
  const ob = OBJS[CENTRE_IDX];
  const wps = [];
  const foeA = angleTo(ob.x, ob.y, ENEMY_SPAWN[0], ENEMY_SPAWN[1]) / FULL * 2 * Math.PI;
  for (let k = 0; k < 10; k++) {
    const a = foeA + (k / 10) * 2 * Math.PI;
    const rr = ob.radius + FP * (20 + (k % 3) * 4);
    wps.push({ x: Math.round(ob.x + Math.cos(a) * rr), y: Math.round(ob.y + Math.sin(a) * rr) });
  }
  // lane points toward the enemy spawn (carriers stage on their side)
  for (const d of [18, 30]) {
    wps.push({ x: Math.round(ob.x + Math.cos(foeA) * (ob.radius + FP * d)), y: Math.round(ob.y + Math.sin(foeA) * (ob.radius + FP * d)) });
  }
  return wps;
}

// carrier staging cover: passable points on our side of the centre,
// 10-18 tiles out, preferring tiles a drone at ring viewpoints cannot see
function computeStageSpots() {
  const ob = OBJS[CENTRE_IDX];
  const views = [];
  for (let k = 0; k < 8; k++) {
    const a = (k * FULL) / 8 / FULL * 2 * Math.PI;
    views.push([Math.round(ob.x + Math.cos(a) * (ob.radius + FP * 20)), Math.round(ob.y + Math.sin(a) * (ob.radius + FP * 20))]);
  }
  views.push([ENEMY_SPAWN[0], ENEMY_SPAWN[1]]);
  const ourA = angleTo(ob.x, ob.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
  const cands = [];
  // stage 30-38 tiles from the centre: outside MBT gun range (30) even
  // when an MBT sits on the near edge of the radius (phalanx diagnosis:
  // radius+8 stage spots parked carriers inside shell range)
  for (const off of [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9]) for (const extra of [14, 18, 22, 26]) {
    const px = Math.round(ob.x + Math.cos(ourA + off) * (ob.radius + FP * extra));
    const py = Math.round(ob.y + Math.sin(ourA + off) * (ob.radius + FP * extra));
    const t = tileOf(px, py);
    if (t[0] < 0 || t[1] < 0 || t[0] >= W || t[1] >= H || !PASS[t[1] * W + t[0]]) continue;
    let hidden = 0;
    for (const v of views) if (!segClear(v[0], v[1], px, py, 40, 2)) hidden++;
    cands.push({ x: px, y: py, score: hidden * 10 - extra * 0.3 - Math.abs(off) * 2 });
  }
  cands.sort((a, b) => b.score - a.score);
  const picked = [];
  for (const c of cands) {
    if (picked.every(p => dist(p.x, p.y, c.x, c.y) >= FP * 4)) picked.push(c);
    if (picked.length >= 5) break;
  }
  return picked.length ? picked : [{ x: SPAWN[0], y: SPAWN[1] }];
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
    SEARCH_WPS = computeSearchWps();
    STAGE_SPOTS = computeStageSpots();
    CENTRE_SHADOW_IN = (SHADOW_SPOTS[CENTRE_IDX] || []).filter(s => dist(s.x, s.y, OBJS[CENTRE_IDX].x, OBJS[CENTRE_IDX].y) <= OBJS[CENTRE_IDX].radius);
    if (!CENTRE_SHADOW_IN.length) CENTRE_SHADOW_IN = HIDE_SPOTS[CENTRE_IDX] || [];
    { const ob = OBJS[CENTRE_IDX]; const dirA = angleTo(ob.x, ob.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
      SUPPORT_PUSH = { x: Math.round(ob.x + Math.cos(dirA) * ob.radius * 0.7 - Math.sin(dirA) * FP * 4), y: Math.round(ob.y + Math.sin(dirA) * ob.radius * 0.7 + Math.cos(dirA) * FP * 4) }; }
    CENTRE_OPENS = (R.objectives && R.objectives.centreOpensAt) ?? R.centreOpensAt ?? (R.hill && R.hill.centreOpensAt) ?? 0;
    MEM = new Map(); ROLES = new Map(); USTATE = new Map(); LAST_HP = new Map(); MISSILE_HIT_TICK = -9999; SAW_MISSILE = false; SAW_DRONE = false; VOLLEY = { targetId: -1, tick: -9999, shooterId: -1 };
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
    // v12: any hp drop marks the unit hit (blind carriers relocate at once)
    if (prev !== undefined && u.alive && u.hp < prev) {
      const stH = USTATE.get(u.id);
      if (stH) { stH.hitTick = o.tick; stH.cSpotUntil = 0; }
    }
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

  // ---- v5 vision picture ------------------------------------------------
  const SENSORS = enemySensors(o);
  const FCARRIERS = foeCarriers(o);
  // enemy carriers assumed alive once seen (we cannot observe their deaths
  // directly; a carrier unlocated for 800+ ticks still counts as a threat
  // for centre-entry gating, but not for kite positioning)
  const foeCarrierAlive = SAW_MISSILE;
  const ourDronesAlive = o.units.filter(x => x.alive && x.kind === "drone").length;
  const ourCarriersAlive = o.units.filter(x => x.alive && x.kind === "missile").length;
  // per-unit exposure: consecutive ticks an enemy sensor holds LOS on us.
  // A lock completes at 50; evasion triggers well before that.
  for (const u of o.units) {
    if (!u.alive) continue;
    let stE = USTATE.get(u.id);
    if (!stE) { stE = { blockedUntil: -1, patrolIdx: 0, fleeUntil: -1, evictUntil: -1, hideIdx: 0 }; USTATE.set(u.id, stE); }
    const ex = exposedBy(u, SENSORS);
    if (ex) { stE.expo = (stE.expo || 0) + 1; stE.expoBy = ex; stE.expoClear = 0; }
    else { stE.expoClear = (stE.expoClear || 0) + 1; if (stE.expoClear >= 3) { stE.expo = 0; stE.expoBy = null; } }
  }
  // centre safety for carrier entry: no located enemy carrier can lock a
  // centre sitter (within missile range 40 of centre), no enemy ground
  // heavy sits in/near the radius, and the centre has opened
  const foeCarrierNearCentre = FCARRIERS.some(c => dist(c.x, c.y, centre.x, centre.y) <= FP * 46);
  const foeGroundNearCentre = groundContacts.some(c => dist(c.x, c.y, centre.x, centre.y) <= centre.radius + FP * 12);
  // centre contest also requires eyes: with zero drones vs live enemy
  // carriers, a carrier in the centre is spotted by enemy drones and
  // killed from beyond its own sensor (hiii g1: died tick 1098 there)
  const centreSafe = o.tick >= CENTRE_OPENS && !foeGroundNearCentre && (ourDronesAlive > 0 || !foeCarrierAlive);
  // threat heavies incl. memory: contacts flicker behind terrain, and a
  // carrier that only respects visible heavies drifts into shell range
  // during the flicker (phalanx diagnosis). Bands: keep carriers outside
  // direct-fire range of mbt (30), scout (18), apc (14).
  const THREAT_HEAVIES = [];
  {
    const seen = new Set();
    const bandOf = (k) => k === "mbt" ? 32 : k === "scout" ? 20 : k === "apc" ? 16 : 0;
    for (const c of o.contacts) { const b = bandOf(c.kind); if (b) { THREAT_HEAVIES.push({ id: c.id, kind: c.kind, x: c.x, y: c.y, band: b, age: 0 }); seen.add(c.id); } }
    for (const m of MEM.values()) {
      if (seen.has(m.id)) continue;
      const b = bandOf(m.kind); if (!b) continue;
      const age = o.tick - m.tick;
      if (age <= 170) THREAT_HEAVIES.push({ id: m.id, kind: m.kind, x: Math.round(m.x + m.vx * age), y: Math.round(m.y + m.vy * age), band: b + Math.min(6, age * 0.03), age });
    }
  }
  // shared carrier focus: kill the eyes, then carriers, then the sitter
  const carrierFocus = (() => {
    const vis = o.contacts;
    // id tie-breaks: full-HP ties must not flip with contact order (a flip
    // resets every carrier lock; v5 lost the drone race this way)
    const byHpId = (a, b) => (a.hpFrac - b.hpFrac) || (a.id - b.id);
    const spottingDrone = vis.filter(c => c.kind === "drone" && o.units.some(x => x.alive && dist(x.x, x.y, c.x, c.y) <= FP * 36))
      .sort(byHpId)[0];
    if (spottingDrone && foeCarrierAlive) return spottingDrone;
    const fc = vis.filter(c => c.kind === "missile").sort(byHpId)[0];
    if (fc) return fc;
    const sitter = vis.filter(c => c.kind !== "drone" && dist(c.x, c.y, centre.x, centre.y) <= centre.radius + FP * 2)
      .sort(byHpId)[0];
    if (sitter) return sitter;
    const heavy = vis.filter(c => c.kind === "mbt" || c.kind === "artillery").sort(byHpId)[0];
    if (heavy) return heavy;
    const apc = vis.filter(c => c.kind === "apc").sort(byHpId)[0];
    if (apc) return apc;
    const drone = vis.filter(c => c.kind === "drone").sort(byHpId)[0];
    if (drone) return drone;
    return vis.slice().sort(byHpId)[0] || null;
  })();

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
    const cands = o.contacts.filter(c => !(c.kind === "drone" && gun.antiAir === false && u.kind !== "missile"));
    if (u.kind === "missile") {
      // v5: carriers lock drones too (1 missile = kill = blind enemy);
      // shared focus with sticky-lock preservation: never break a lock
      // that is 25+ ticks built for a marginally better target
      const lockNow = u.lockTicks || 0;
      const sticky = st.lockId ? o.contacts.find(c => c.id === st.lockId) : null;
      const closeScout = o.contacts.filter(c => c.kind === "scout" && dist(c.x, c.y, u.x, u.y) <= FP * 16).sort((a, b) => dist(a.x, a.y, u.x, u.y) - dist(b.x, b.y, u.x, u.y))[0];
      if (sticky && lockNow >= 1) target = sticky;
      else if (closeScout && lockNow === 0) { target = closeScout; st.lockId = closeScout.id; }
      else if (carrierFocus) { target = carrierFocus; st.lockId = carrierFocus.id; }
      else if (sticky) target = sticky;
      else if (o.contacts.length) { target = o.contacts.slice().sort((a, b) => dist(a.x, a.y, u.x, u.y) - dist(b.x, b.y, u.x, u.y))[0]; st.lockId = target.id; }
      // ammo discipline: with 1 missile left, only spend it on a kill
      // (drone/scout, or a hull one hit from death); else keep locking
      // for pressure but hold fire via st.holdFire
      st.holdFire = false;
      if (target && u.ammo === 1) {
        const effHp = (target.hpFrac / FP) * ((R.units[target.kind] || {}).hp || 100);
        const oneHitKill = target.kind === "drone" || target.kind === "scout" || effHp <= 62;
        if (!oneHitKill) st.holdFire = true;
      }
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
    if (missileThreat && u.kind !== "drone" && u.kind !== "missile") {
      if (o.tick < (st.relocateUntil || -1)) relocating = true;
      // pre-lock relocation: spotted by a drone for 28+ ticks while a carrier
      // lives and we cannot shoot it back — move before the 50-tick lock
      // completes (the 2-missile+2-drone ladder meta kills static hulls)
      const cm2 = o.contacts.find(c => c.kind === "missile") || carrierMem;
      const carrierShootable = cm2 && dist(u.x, u.y, cm2.x, cm2.y) <= FP * 26 && segClear(u.x, u.y, cm2.x, cm2.y, spec.eyeHeight || 5);
      if (SAW_MISSILE && (st.expo || 0) >= 25 && !carrierShootable) {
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
      // v12 blind fight-back: with a lock 25+ built on a visible enemy
      // carrier and our partner alive, trade the shot instead of
      // retreating on the first hit (set 20 game 2: enemy self-spotted
      // and shot us at t703/t982; we retreated, never fired back, and
      // surrendered the hill). Critical hp still retreats.
      const lockFight = (u.lockTicks || 0) >= 25 && target && target.kind === "missile" && o.units.some(x => x.alive && x.kind === "missile" && x.id !== u.id);
      if (!st.retreat && (u.ammo === 0 || (hpFrac < 0.18 && nearHeavyD < FP * 28) || (!lockFight && ((hpFrac < 0.3 && nearHeavyD < FP * 28) || (hpFrac < 0.45 && foeCarrierAlive && ((st.expo || 0) >= 15 || (st.spottedTicks || 0) >= 25)))))) st.retreat = true;
      // retreat ends at full ammo, or >=4 rounds while at spawn, or when
      // the threat has backed off beyond kite range (a 12 HP carrier at
      // 34 tiles still out-trades an MBT; v5's first cut oscillated at
      // spawn forever because retreat only cleared at full ammo)
      // v12: clear at 30 tiles (was 38) so a wounded carrier re-enters
      // the contest instead of surrendering the hill for the whole game
      if (st.retreat && (u.ammo >= (spec.ammo || 6) || (u.ammo >= 4 && dist(u.x, u.y, SPAWN[0], SPAWN[1]) < FP * 4) || (u.ammo > 0 && nearHeavyD > FP * 30))) st.retreat = false;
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
      // retreat: with ammo aboard, hide at a sensor-scored shadow stage
      // spot near the centre (break the lock, stay close enough to
      // re-enter); only an empty carrier treks to spawn to resupply.
      // v10's spawn trek abandoned the partner for ~500 ticks.
      if (u.kind === "missile" && u.ammo > 0) {
        let bestS = null, bestScore = Infinity;
        for (const s of STAGE_SPOTS) {
          let seen = 0, minD = 99;
          for (const sn of SENSORS) {
            const d = dist(s.x, s.y, sn.x, sn.y) / FP;
            if (d < minD) minD = d;
            if (d <= sn.range / FP && segClear(sn.x, sn.y, s.x, s.y, sn.eye, 5)) seen++;
          }
          const sc = seen * 100 - Math.min(minD, 40) + dist(u.x, u.y, s.x, s.y) / FP * 0.3;
          if (sc < bestScore) { bestScore = sc; bestS = s; }
        }
        if (bestS) goal = goToPoint(u, FIELDS[CENTRE_IDX], [bestS.x, bestS.y]);
        if ((st.expo || 0) === 0 && bestS && dist(u.x, u.y, bestS.x, bestS.y) < FP * 3) st.retreat = false;
      } else if (dist(u.x, u.y, SPAWN[0], SPAWN[1]) < FP * 2.5 && !(nearHeavy && nearHeavyD < FP * 14)) goal = null;
      else if (nearHeavy && nearHeavyD < FP * 28) reverseOut = true;
      else goal = goField(u, SPAWN_FIELD, [SPAWN[0], SPAWN[1]]);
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
      // v5 carrier doctrine: never a static target. Position is driven by
      // the located enemy-carrier picture and our exposure clock, not by
      // fixed centre-relative points (v4's static centre sit was pre-locked
      // and killed before tick 522 in every top-bot scrimmage).
      const lockNow = u.lockTicks || 0;
      const lockNeed = gun.lockTicks || 50;
      const expo = st.expo || 0;
      const partnerCarrier = o.units.find(x => x.alive && x.kind === "missile" && x.id !== u.id);
      const partnerRetreating = partnerCarrier && (USTATE.get(partnerCarrier.id) || {}).retreat;
      const partnerInCentre = partnerCarrier && dist(partnerCarrier.x, partnerCarrier.y, centre.x, centre.y) <= centre.radius;
      const inCentre = dist(u.x, u.y, centre.x, centre.y) <= centre.radius;
      let threat = null, threatD = Infinity;
      for (const c of FCARRIERS) { const d = dist(u.x, u.y, c.x, c.y); if (d < threatD) { threatD = d; threat = c; } }
      if (!threat && nearHeavy) { threat = nearHeavy; threatD = nearHeavyD; }
      const tgtD = target ? dist(u.x, u.y, target.x, target.y) : Infinity;
      const aboutToFire = target && lockNow >= lockNeed - 6 && tgtD <= (gun.maxRange || FP * 40) && tgtD >= (gun.minRange || 0) + FP * 2 && u.reload === 0;
      // nearest direct-fire threat incl. memory, with its keep-out band
      let bandThreat = null, bandThreatD = Infinity;
      for (const t of THREAT_HEAVIES) { const d = dist(u.x, u.y, t.x, t.y); if (d < bandThreatD) { bandThreatD = d; bandThreat = t; } }
      const inBand = bandThreat && bandThreatD < FP * bandThreat.band;
      const kitePt = (off) => {
        if (!threat) return null;
        const dirA = angleTo(threat.x, threat.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
        const kx = Math.round(threat.x + Math.cos(dirA) * FP * 34 - Math.sin(dirA) * FP * off);
        const ky = Math.round(threat.y + Math.sin(dirA) * FP * 34 + Math.cos(dirA) * FP * off);
        const t = tileOf(kx, ky);
        return (t[0] >= 0 && t[1] >= 0 && t[0] < W && t[1] < H && PASS[t[1] * W + t[0]]) ? [kx, ky] : null;
      };
      // v14: close-in helper. A lock needs 50 visible ticks but carrier
      // speed closes only ~5 tiles in that window, so closing must start
      // at the first lock tick (v13 waited for lock 35 on non-drone
      // targets: sets 22/23/25 locks completed at 41-61 tiles and reset
      // unfired). At lock 35+ the close overrides the MBT band and the
      // exposure evasion: the shot is the race (set 22 g1 the band
      // pushed our carriers east for 324 lock ticks).
      const closeToFire = () => {
        // v15: vs an MBT the firing point is 37 tiles — 34 still lets a
        // closing MBT enter its 30-tile gun range during our reload
        // (set 31: carriers died at 17-31 tiles from MBTs).
        const fireDist = target && target.kind === "mbt" ? 37 : target && target.kind === "drone" ? 33 : 34;
        const dirA = angleTo(target.x, target.y, u.x, u.y) / FULL * 2 * Math.PI;
        const ax = Math.round(target.x + Math.cos(dirA) * FP * fireDist), ay = Math.round(target.y + Math.sin(dirA) * FP * fireDist);
        return goToPoint(u, FIELDS[CENTRE_IDX], [ax, ay]);
      };
      const wantClose = target && tgtD > FP * 38 && u.ammo > 0;
      // v14: drone-proximity exposure. The LOS model misses engine locks
      // on city maps (set 25 g2: lock built 164 ticks on a carrier our
      // model called hidden); an enemy drone inside its 36 sensor for
      // 22+ ticks counts as exposure for evasion/retreat purposes.
      const expoEff = Math.max(expo, (foeCarrierAlive && nearDrone && nearDroneD <= FP * 36) ? (st.spottedTicks || 0) : 0);
      if (target && tgtD < FP * 10) {
        // inside missile min-range band: back out to firing distance
        // (phalanx diagnosis: carrier closed to 5 tiles, lock built to 84,
        // could not fire below minRange 6, died point-blank)
        // v15: 12 tiles with a lateral offset (set 36 g2: straight 9-tile
        // back-outs oscillated at 2-7 tiles from the enemy carrier for
        // 3000 ticks and the lock never completed).
        const away = angleTo(target.x, target.y, u.x, u.y) / FULL * 2 * Math.PI;
        const lat = (u.id % 2 === 0) ? 1 : -1;
        goal = [Math.round(u.x + Math.cos(away) * FP * 12 - Math.sin(away) * FP * 5 * lat), Math.round(u.y + Math.sin(away) * FP * 12 + Math.cos(away) * FP * 5 * lat)];
      } else if (wantClose && lockNow >= 35 && tgtD <= FP * 52 && !(bandThreat && bandThreat.kind === "mbt" && bandThreatD < FP * 34 && !aboutToFire)) {
        goal = closeToFire();
      } else if (inBand && !aboutToFire) {
        // inside a direct-fire keep-out band (memory-inclusive): drive to
        // band+3 from the threat, toward our spawn. Holding position for a
        // flickering lock inside MBT range is how carriers died at 10-20
        // tiles in the phalanx trace.
        const dirA = angleTo(bandThreat.x, bandThreat.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
        const kx = Math.round(bandThreat.x + Math.cos(dirA) * FP * (bandThreat.band + 3));
        const ky = Math.round(bandThreat.y + Math.sin(dirA) * FP * (bandThreat.band + 3));
        const t = tileOf(kx, ky);
        if (t[0] >= 0 && t[1] >= 0 && t[0] < W && t[1] < H && PASS[t[1] * W + t[0]]) goal = goToPoint(u, FIELDS[CENTRE_IDX], [kx, ky]);
        else { const away = angleTo(bandThreat.x, bandThreat.y, u.x, u.y) / FULL * 2 * Math.PI; goal = [Math.round(u.x + Math.cos(away) * FP * 9), Math.round(u.y + Math.sin(away) * FP * 9)]; }
        if (bandThreatD < FP * 16) reverseOut = false;
      } else if (foeCarrierAlive && (expoEff >= 22 || o.tick < (st.relocateUntil || -1)) && !aboutToFire) {
        // lock evasion: break enemy LOS before their 50-tick lock completes
        const pool = inCentre ? CENTRE_SHADOW_IN : STAGE_SPOTS.concat(CENTRE_SHADOW_IN);
        let best = null, bestScore = Infinity;
        for (const s of pool) {
          const seen = SENSORS.some(sn => dist(s.x, s.y, sn.x, sn.y) <= sn.range && segClear(sn.x, sn.y, s.x, s.y, sn.eye, 2));
          const sc = dist(u.x, u.y, s.x, s.y) / FP + (seen ? 1000 : 0);
          if (sc < bestScore) { bestScore = sc; best = s; }
        }
        if (best && bestScore < 1000) goal = goToPoint(u, FIELDS[CENTRE_IDX], [best.x, best.y]);
        else if (nearDrone) { const away = angleTo(nearDrone.x, nearDrone.y, u.x, u.y) / FULL * 2 * Math.PI; goal = [Math.round(u.x + Math.cos(away) * FP * 12), Math.round(u.y + Math.sin(away) * FP * 12)]; }
        else if (threat) { const away = angleTo(threat.x, threat.y, u.x, u.y) / FULL * 2 * Math.PI; goal = [Math.round(u.x + Math.cos(away) * FP * 10), Math.round(u.y + Math.sin(away) * FP * 10)]; }
      } else if (wantClose) {
        // v14: pre-close from the first lock tick (any target kind) so
        // the carrier is inside 40 when the 50-tick lock completes.
        goal = closeToFire();
      } else if (target && lockNow >= 35 && tgtD <= (gun.maxRange || FP * 40)) {
        goal = null; // hold the firing position; the shot is seconds away
      } else if (ourDronesAlive === 0) {
        // self-spot mode: own sensor is 18, so hunt inside that band
        // v12: distinct, rotating shadow spots per carrier. Set 20 game 1
        // both blind carriers stacked on CENTRE_SHADOW_IN[0] at (66,68)
        // and sat there 600+ ticks while the enemy drone spotted them and
        // their carriers shot them down (hits t743/t799/t1001/t1458).
        // A blind carrier is still visible to a live enemy drone: keep
        // moving between spots, and relocate at once on any hp drop.
        const carrierIdx = o.units.filter(x => x.alive && x.kind === "missile").sort((a, b) => a.id - b.id).findIndex(x => x.id === u.id);
        const blindSpot = (pool) => {
          if (!pool || !pool.length) return null;
          const hitRecent = o.tick - (st.hitTick || -9999) < 80;
          if (!st.cSpot || o.tick >= (st.cSpotUntil || 0) || hitRecent) {
            let bestS = null, bestScore = Infinity;
            for (const s of pool) {
              let seen = 0, minD = 99;
              for (const sn of SENSORS) {
                const d = dist(s.x, s.y, sn.x, sn.y) / FP;
                if (d < minD) minD = d;
                if (d <= sn.range / FP && segClear(sn.x, sn.y, s.x, s.y, sn.eye, 5)) seen++;
              }
              const moveBonus = hitRecent ? -dist(u.x, u.y, s.x, s.y) / FP * 1.5 : 0;
              const sc = seen * 100 - Math.min(minD, 40) + moveBonus + ((pool.indexOf(s) === carrierIdx % pool.length) ? -5 : 0);
              if (sc < bestScore) { bestScore = sc; bestS = s; }
            }
            st.cSpot = bestS || pool[carrierIdx % pool.length];
            st.cSpotUntil = o.tick + 140;
          }
          return st.cSpot;
        };
        if (target) {
          // v15: hold a 12-16 tile ring around the located target and
          // hold still inside it. Set 36 g2 our carrier chased the
          // target point, sat at 2-7 tiles (below/near minRange 6) and
          // its lock reset at 10-46 ticks for 3000 ticks; a still
          // carrier at 12-16 with own-sensor LOS completes the lock.
          if (tgtD > FP * 16) {
            const dirA = angleTo(target.x, target.y, u.x, u.y) / FULL * 2 * Math.PI;
            goal = goToPoint(u, FIELDS[CENTRE_IDX], [Math.round(target.x + Math.cos(dirA) * FP * 14), Math.round(target.y + Math.sin(dirA) * FP * 14)]);
          } else if (tgtD < FP * 10) { const away = angleTo(target.x, target.y, u.x, u.y) / FULL * 2 * Math.PI; goal = [Math.round(u.x + Math.cos(away) * FP * 12), Math.round(u.y + Math.sin(away) * FP * 12)]; }
          else goal = null;
        } else if (FCARRIERS[0] && dist(u.x, u.y, FCARRIERS[0].x, FCARRIERS[0].y) <= FP * 60) {
          // hunt only a nearby located carrier; trekking across the map
          // blind toward a stale memory position walks into enemy drones
          goal = goToPoint(u, FIELDS[CENTRE_IDX], [FCARRIERS[0].x, FCARRIERS[0].y]);
        } else if (u.ammo > 0 && (() => {
          // v14: hunt a located centre sitter from memory. Set 22: both
          // blind carriers staged scoreless for 3800 ticks while an
          // MBT at 60hp held the centre (hill_locked 0-31332). Closing
          // to self-spot range (17) lets the lock build and fire.
          let sitter = null, sitterD = Infinity;
          for (const m of MEM.values()) {
            if (m.kind === "drone") continue;
            const age = o.tick - m.tick;
            if (age > 500) continue;
            const px = Math.round(m.x + m.vx * age), py = Math.round(m.y + m.vy * age);
            if (dist(px, py, centre.x, centre.y) > centre.radius + FP * 6) continue;
            const d = dist(u.x, u.y, px, py);
            if (d < sitterD) { sitterD = d; sitter = [px, py]; }
          }
          if (sitter) { goal = goToPoint(u, FIELDS[CENTRE_IDX], sitter); return true; }
          return false;
        })()) {
          // goal set by the sitter hunt above
        } else if (role === "carrier2" && (() => {
          // v14: farm an empty flank instead of staging scoreless
          // (set 22: both w2 flanks sat empty all game). Skip a flank
          // with a located enemy carrier within 42 tiles.
          for (const oi of [OWN_FLANK, FOE_FLANK]) {
            if (oi < 0 || oi === CENTRE_IDX) continue;
            const ob = OBJS[oi], stO = o.objectives[oi];
            if (stO && stO.state === "held" && stO.owner === SIDE) continue;
            if (FCARRIERS.some(c => dist(c.x, c.y, ob.x, ob.y) <= FP * 42)) continue;
            goal = dist(u.x, u.y, ob.x, ob.y) > ob.radius * 0.5 ? goField(u, FIELDS[oi], [ob.x, ob.y]) : null;
            return true;
          }
          return false;
        })()) {
          // goal set by the flank farm above
        } else if (centreSafe || (!foeCarrierNearCentre && !foeGroundNearCentre && o.tick >= CENTRE_OPENS)) {
          // v15 objective conversion: blind carriers contest the centre
          // whenever no enemy carrier is LOCATED within 46 of it.
          // Sets 33/36/38: healthy blind carriers staged at 0 points
          // for thousands of ticks and lost hill_locked; an unlocated
          // carrier might lock a sitter, but micro-moving shadow spots
          // + expo evasion + hit relocation give the sitter a fight,
          // while staging is a guaranteed scoreless loss.
          const s = blindSpot(CENTRE_SHADOW_IN);
          goal = s ? goToPoint(u, FIELDS[CENTRE_IDX], [s.x, s.y]) : null;
        } else {
          const s = blindSpot(STAGE_SPOTS);
          goal = s ? goToPoint(u, FIELDS[CENTRE_IDX], [s.x, s.y]) : null;
        }
      } else if (role === "carrier1" || partnerRetreating || !partnerCarrier) {
        // lone carrier vs two carriers + drones: pull to shadow stage
        // instead of holding the centre alone (v10 carrier#1 died alone)
        const loneExposed = partnerRetreating && foeCarrierAlive && ourDronesAlive <= 1;
        if (centreSafe && !loneExposed) {
          // contest from shadow spots, micro-moving so no lock completes.
          // Spot choice is scored against ACTUAL enemy sensors (contacts +
          // memory): a spot invisible to every current sensor resets any
          // lock building on us; precomputed ring-shadow scores missed
          // drones approaching from unlisted angles (musetank southeast).
          if (!st.cSpot || o.tick >= (st.cSpotUntil || 0) || expo >= 8) {
            let bestS = null, bestScore = Infinity;
            for (const s of CENTRE_SHADOW_IN) {
              let seen = 0, minD = 99;
              for (const sn of SENSORS) {
                const d = dist(s.x, s.y, sn.x, sn.y) / FP;
                if (d < minD) minD = d;
                if (d <= sn.range / FP && segClear(sn.x, sn.y, s.x, s.y, sn.eye, 5)) seen++;
              }
              const sc = seen * 100 - Math.min(minD, 40);
              if (sc < bestScore) { bestScore = sc; bestS = s; }
            }
            st.cSpot = bestS || { x: centre.x, y: centre.y };
            st.cSpotUntil = o.tick + 16;
          }
          goal = goToPoint(u, FIELDS[CENTRE_IDX], [st.cSpot.x, st.cSpot.y]);
        } else if (carrierFocus && carrierFocus.kind === "drone" && foeCarrierAlive) {
          // pre-centre drone race: take the anti-spotter firing point so
          // the first lock of the game can fire (decided ~tick 200-350)
          const dirA = angleTo(carrierFocus.x, carrierFocus.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
          const fx = Math.round(carrierFocus.x + Math.cos(dirA) * FP * 36), fy = Math.round(carrierFocus.y + Math.sin(dirA) * FP * 36);
          goal = goToPoint(u, FIELDS[CENTRE_IDX], [fx, fy]);
        } else if (o.contacts.length === 0) {
          // opening advance: be at centre-18 before first contact so the
          // first drone lock can fire (v7 carriers were 49-51 tiles from
          // the enemy spotter when their lock completed)
          const axv = centre.x - SPAWN[0], ayv = centre.y - SPAWN[1];
          const alen = Math.hypot(axv, ayv) || 1;
          const gx = Math.round(centre.x - (axv / alen) * FP * 12 - (ayv / alen) * FP * 6);
          const gy = Math.round(centre.y - (ayv / alen) * FP * 12 + (axv / alen) * FP * 6);
          goal = goToPoint(u, FIELDS[CENTRE_IDX], [gx, gy]);
        } else {
          const kp = kitePt(-6);
          if (kp) goal = goToPoint(u, FIELDS[CENTRE_IDX], kp);
          else { const s = STAGE_SPOTS[0]; goal = s ? goToPoint(u, FIELDS[CENTRE_IDX], [s.x, s.y]) : null; }
        }
      } else if (carrierFocus && carrierFocus.kind === "drone" && foeCarrierAlive) {
        // anti-spotter firing point: stay 36 from the enemy drone that is
        // spotting us, so our lock can actually fire when it completes
        // (v6 carriers staged >40 away and watched locks reset unused)
        const dirA = angleTo(carrierFocus.x, carrierFocus.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
        const fx = Math.round(carrierFocus.x + Math.cos(dirA) * FP * 36), fy = Math.round(carrierFocus.y + Math.sin(dirA) * FP * 36);
        goal = goToPoint(u, FIELDS[CENTRE_IDX], [fx, fy]);
      } else {
        const centreHeld = partnerInCentre && cState.owner === SIDE;
        if ((centreHeld || (partnerInCentre && o.tick > 1200)) && !foeCarrierNearCentre) {
          const ob = OBJS[OWN_FLANK];
          const foeNearFlank = foeHeavies.some(c => dist(c.x, c.y, ob.x, ob.y) <= FP * 30) || FCARRIERS.some(c => dist(c.x, c.y, ob.x, ob.y) <= FP * 40);
          if (foeNearFlank) { const s = STAGE_SPOTS[1] || STAGE_SPOTS[0]; goal = s ? goToPoint(u, FIELDS[CENTRE_IDX], [s.x, s.y]) : null; }
          else goal = dist(u.x, u.y, ob.x, ob.y) > ob.radius * 0.5 ? goField(u, FIELDS[OWN_FLANK], [ob.x, ob.y]) : null;
        } else if (o.tick > 1800 && o.score[SIDE] === 0 && !foeCarrierNearCentre && OWN_FLANK >= 0) {
          // v15 scoreless pressure: past t1800 with 0 points and no
          // located enemy carrier near the centre, carrier2 farms our
          // flank instead of staging (sets 33/38: 0 points all game
          // while flanks sat empty).
          const ob = OBJS[OWN_FLANK];
          const foeNearFlank = foeHeavies.some(c => dist(c.x, c.y, ob.x, ob.y) <= FP * 30) || FCARRIERS.some(c => dist(c.x, c.y, ob.x, ob.y) <= FP * 40);
          if (!foeNearFlank) goal = dist(u.x, u.y, ob.x, ob.y) > ob.radius * 0.5 ? goField(u, FIELDS[OWN_FLANK], [ob.x, ob.y]) : null;
          else { const s = CENTRE_SHADOW_IN[1] || CENTRE_SHADOW_IN[0]; goal = s ? goToPoint(u, FIELDS[CENTRE_IDX], [s.x, s.y]) : null; }
        } else if (centreSafe) {
          const s = CENTRE_SHADOW_IN[1] || CENTRE_SHADOW_IN[0];
          goal = s ? goToPoint(u, FIELDS[CENTRE_IDX], [s.x, s.y]) : null;
        } else if (o.contacts.length === 0) {
          const axv = centre.x - SPAWN[0], ayv = centre.y - SPAWN[1];
          const alen = Math.hypot(axv, ayv) || 1;
          const gx = Math.round(centre.x - (axv / alen) * FP * 12 + (ayv / alen) * FP * 7);
          const gy = Math.round(centre.y - (ayv / alen) * FP * 12 - (axv / alen) * FP * 7);
          goal = goToPoint(u, FIELDS[CENTRE_IDX], [gx, gy]);
        } else {
          const kp = kitePt(7);
          if (kp) goal = goToPoint(u, FIELDS[CENTRE_IDX], kp);
          else { const s = STAGE_SPOTS[1] || STAGE_SPOTS[0]; goal = s ? goToPoint(u, FIELDS[CENTRE_IDX], [s.x, s.y]) : null; }
        }
      }
      if (u.ammo === 0) st.retreat = true;
    } else if (role === "overwatch" || role === "shadow") {
      // v5 drones are hunters, not station-keepers. A static drone is a
      // dead drone: one missile hit kills it, and top bots' drones roam
      // 230-1060 tiles/game while ours moved 18-58 and died by tick ~350.
      // Doctrine: keep moving, shadow located enemy carriers at sensor
      // edge, sweep when blind, and dash behind terrain before an enemy
      // 50-tick lock completes (exposure clock, trigger at 22).
      const expo = st.expo || 0;
      const gunThreat = o.contacts.filter(c => (c.kind === "scout" && dist(c.x, c.y, u.x, u.y) < FP * 21) || (c.kind === "apc" && dist(c.x, c.y, u.x, u.y) < FP * 17))
        .sort((a, b) => dist(a.x, a.y, u.x, u.y) - dist(b.x, b.y, u.x, u.y))[0];
      // evade point: 18-tile ring scored by LOS break + threat distance,
      // biased toward our spawn side (retreating toward friendly carriers
      // keeps the spotter inside our lock range while we break its LOS)
      const evadeGoal = () => {
        let best = null, bestScore = -Infinity;
        const homeA = angleTo(u.x, u.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * 2 * Math.PI + (st.hideIdx || 0) * 0.7;
          const px = Math.round(u.x + Math.cos(a) * FP * 18), py = Math.round(u.y + Math.sin(a) * FP * 18);
          const t = tileOf(px, py);
          if (t[0] < 1 || t[1] < 1 || t[0] >= W - 1 || t[1] >= H - 1) continue;
          const seen = SENSORS.some(sn => dist(px, py, sn.x, sn.y) <= sn.range && segClear(sn.x, sn.y, px, py, sn.eye, 20));
          let minGun = 40;
          for (const c of o.contacts) if (c.kind === "scout" || c.kind === "apc") minGun = Math.min(minGun, dist(px, py, c.x, c.y) / FP);
          // while our carriers' lock builds on the focus, prefer evade
          // points that keep LOS to the focus: breaking our own lock to
          // save the drone loses the race (the spotter must die first)
          const focusLock = carrierFocus && o.units.some(x => x.alive && x.kind === "missile" && x.lockTarget === carrierFocus.id && (x.lockTicks || 0) >= 1);
          const keepsFocus = focusLock && dist(px, py, carrierFocus.x, carrierFocus.y) <= FP * 35 && segClear(px, py, carrierFocus.x, carrierFocus.y, 40, targetHOf(carrierFocus.kind || "drone"));
          const sc = (seen ? -100 : 0) + Math.min(minGun, 24) + Math.cos(a - homeA) * 6 + (keepsFocus ? 60 : 0) - dist(u.x, u.y, px, py) / FP * 0.2;
          if (sc > bestScore) { bestScore = sc; best = [px, py]; }
        }
        return best;
      };
      // finish the lock: if our carriers are 10+ ticks into a lock on the
      // focus and this drone sees it, hold position instead of evading —
      // the drone may die, but the spotter dies first and the lock race
      // is the game (v10 trace: evasion at lk2 reset our lock)
      const focusLockTicks = carrierFocus ? Math.max(0, ...o.units.filter(x => x.alive && x.kind === "missile" && x.lockTarget === carrierFocus.id).map(x => x.lockTicks || 0)) : 0;
      const seesFocus = carrierFocus && dist(u.x, u.y, carrierFocus.x, carrierFocus.y) <= FP * 35 && segClear(u.x, u.y, carrierFocus.x, carrierFocus.y, 40, targetHOf(carrierFocus.kind || "drone"));
      // v12: holding still to finish a lock only pays when a carrier can
      // actually fire at completion. Set 20 game 1: our drone held at
      // (84,72) for a lock both carriers were too busy reloading to fire
      // (200-tick reload) and died at t252. If no carrier is ready (or
      // ready within the remaining lock time), evade instead.
      const fireImminent = carrierFocus && o.units.some(x => x.alive && x.kind === "missile" && x.ammo > 0 && (x.reload === 0 || x.reload <= Math.max(0, 50 - focusLockTicks) + 5));
      // v14: holding still (or closing to 20) to finish a lock only pays
      // when a carrier can actually FIRE at completion: inside 40 of
      // the focus and reload-ready in time. Sets 22/23: our drones
      // parked inside the enemy carrier's range for locks our carriers
      // sat 43-54 tiles away from, and died at t158-611 while the lock
      // never fired. If no carrier can fire, evade at exposure 20 and
      // live to re-spot once the carriers have closed.
      const canFireSoon = carrierFocus && o.units.some(x => x.alive && x.kind === "missile" && x.ammo > 0 && dist(x.x, x.y, carrierFocus.x, carrierFocus.y) <= FP * 40 && (x.reload === 0 || x.reload <= Math.max(0, 50 - focusLockTicks) + 5));
      if (focusLockTicks >= 10 && seesFocus && !gunThreat && !canFireSoon && foeCarrierAlive && expo >= 20) {
        st.hideIdx = (st.hideIdx || 0) + 1;
        goal = evadeGoal() || [SPAWN[0], SPAWN[1]];
        st.evadeUntil = o.tick + 30;
      } else if (focusLockTicks >= 10 && seesFocus && !gunThreat && dist(u.x, u.y, carrierFocus.x, carrierFocus.y) <= FP * 26) {
        goal = null;
      } else if (focusLockTicks >= 10 && seesFocus && !gunThreat && canFireSoon) {
        // lock building but we hold it at the sensor edge: close to 20
        // tiles so LOS survives the target's movement (set 20 game 2:
        // lock completed t210 and t294, broke both times at 33-36 tiles)
        const dirA = angleTo(carrierFocus.x, carrierFocus.y, u.x, u.y) / FULL * 2 * Math.PI;
        goal = [Math.round(carrierFocus.x + Math.cos(dirA) * FP * 20), Math.round(carrierFocus.y + Math.sin(dirA) * FP * 20)];
      } else if (gunThreat || (foeCarrierAlive && expo >= 8)) {
        st.hideIdx = (st.hideIdx || 0) + 1;
        goal = evadeGoal() || [SPAWN[0], SPAWN[1]];
        st.evadeUntil = o.tick + 30;
      } else if (o.tick < (st.evadeUntil || -1) && expo > 0) {
        goal = evadeGoal() || goal;
      } else {
        // shadow target: the carriers' shared focus first (lock continuity
        // needs THAT target visible), else nearest located foe carrier/heavy
        let shadowT = null;
        if (carrierFocus) shadowT = { id: carrierFocus.id, kind: carrierFocus.kind, x: carrierFocus.x, y: carrierFocus.y };
        if (!shadowT) for (const c of FCARRIERS) if (!shadowT || dist(c.x, c.y, u.x, u.y) < dist(shadowT.x, shadowT.y, u.x, u.y)) shadowT = c;
        if (!shadowT) {
          for (const m of MEM.values()) {
            if ((m.kind === "mbt" || m.kind === "artillery") && o.tick - m.tick <= 200) {
              const age = o.tick - m.tick;
              const cand = { id: m.id, kind: m.kind, x: Math.round(m.x + m.vx * age), y: Math.round(m.y + m.vy * age) };
              if (!shadowT || dist(cand.x, cand.y, u.x, u.y) < dist(shadowT.x, shadowT.y, u.x, u.y)) shadowT = cand;
            }
          }
        }
        const hunter = role === "overwatch" || ourDronesAlive === 1;
        // while a friendly lock is building on the shadow target and we
        // currently see it, hold position: orbiting across a terrain
        // shadow resets the 50-tick lock (phalanx trace: locks peaked at
        // 19-38 and reset for 1000+ ticks)
        const lockBuilding = shadowT && o.units.some(x => x.alive && x.kind === "missile" && x.lockTarget === shadowT.id && (x.lockTicks || 0) >= 1);
        const maxLockOnFocus = shadowT ? Math.max(0, ...o.units.filter(x => x.alive && x.kind === "missile" && x.lockTarget === shadowT.id).map(x => x.lockTicks || 0)) : 0;
        if (shadowT && maxLockOnFocus >= 25 && dist(u.x, u.y, shadowT.x, shadowT.y) > FP * 24 && o.units.some(x => x.alive && x.kind === "missile" && dist(x.x, x.y, shadowT.x, shadowT.y) <= FP * 42)) {
          // any lock building: close to 20 tiles for a solid LOS margin
          // (v12: was >=25; set 20 game 2 locks completed t210/t294 and
          // broke at the 33-36 sensor edge while carriers reloaded —
          // the lock must survive the whole reload window, so close in
          // from the first lock tick)
          const dirA = angleTo(shadowT.x, shadowT.y, u.x, u.y) / FULL * 2 * Math.PI;
          goal = [Math.round(shadowT.x + Math.cos(dirA) * FP * 20), Math.round(shadowT.y + Math.sin(dirA) * FP * 20)];
        } else if (shadowT && lockBuilding && segClear(u.x, u.y, shadowT.x, shadowT.y, 40, targetHOf(shadowT.kind || "mbt")) && dist(u.x, u.y, shadowT.x, shadowT.y) <= FP * 35) {
          goal = null;
        } else if (shadowT && (hunter || lockBuilding || o.tick < 700 || dist(shadowT.x, shadowT.y, u.x, u.y) < FP * 40)) {
          // both drones keep the focus visible while a lock builds: one
          // drone's evasion flicker must not reset the carriers' lock
          // orbit the shadow target at 27-33 tiles; the orbit angle drifts
          // so the drone never sits on one sightline. LOS to the target is
          // maintained above all: a lock needs 50 CONTINUOUS visible ticks,
          // and an orbit that slides behind terrain resets it (phalanx
          // diagnosis: locks peaked at 19-22 and reset all game).
          st.orbitA = ((st.orbitA ?? (angleTo(shadowT.x, shadowT.y, u.x, u.y) / FULL * 2 * Math.PI)) + 0.012);
          const carrierCover = o.units.some(x => x.alive && x.kind === "missile" && dist(x.x, x.y, shadowT.x, shadowT.y) <= FP * 42);
          const rr = FP * ((carrierCover ? 22 : 32) + Math.sin(o.tick / 90 + u.id) * 2);
          let gx = Math.round(shadowT.x + Math.cos(st.orbitA) * rr);
          let gy = Math.round(shadowT.y + Math.sin(st.orbitA) * rr);
          const th = targetHOf(shadowT.kind || "mbt");
          if (!segClear(gx, gy, shadowT.x, shadowT.y, 40, th)) {
            // find the nearest orbit point (angle x radius grid) with LOS
            let bestP = null, bestD = Infinity;
            for (let k = 0; k < 12; k++) for (const rad of [26, 30, 34]) {
              const a = st.orbitA + (k / 12) * 2 * Math.PI;
              const px = Math.round(shadowT.x + Math.cos(a) * FP * rad), py = Math.round(shadowT.y + Math.sin(a) * FP * rad);
              if (!segClear(px, py, shadowT.x, shadowT.y, 40, th)) continue;
              const d = dist(u.x, u.y, px, py);
              if (d < bestD) { bestD = d; bestP = [px, py]; }
            }
            if (bestP) { gx = bestP[0]; gy = bestP[1]; }
          }
          // keep off friendly hulls: MBT splash kills drones parked on them
          let ax = gx, ay = gy;
          for (const f of o.units) {
            if (!f.alive || f.kind === "drone") continue;
            const fd = dist(ax, ay, f.x, f.y);
            if (fd < FP * 3.5 && fd > 0) { ax += Math.round(((ax - f.x) / fd) * FP * 3); ay += Math.round(((ay - f.y) / fd) * FP * 3); }
          }
          goal = [ax, ay];
        } else {
          // sweep: cycle search waypoints; reached -> next (never parked)
          if (st.wpIdx === undefined) st.wpIdx = role === "shadow" ? 5 : 0;
          let wp = SEARCH_WPS[st.wpIdx % SEARCH_WPS.length];
          if (wp && dist(u.x, u.y, wp.x, wp.y) <= FP * 3.5) { st.wpIdx = (st.wpIdx + 1) % SEARCH_WPS.length; wp = SEARCH_WPS[st.wpIdx]; }
          goal = wp ? [wp.x, wp.y] : [centre.x, centre.y];
        }
      }
      // depth clamp: never send a drone deeper than centre+10 toward the
      // enemy unless a friendly carrier is within 45 tiles of the goal to
      // punish the spotter (v5 drones swept to x~73-94 before our
      // carriers were in firing position and died at ticks 160-388)
      if (goal && foeCarrierAlive) {
        const axv = centre.x - SPAWN[0], ayv = centre.y - SPAWN[1];
        const alen = Math.hypot(axv, ayv) || 1;
        const ux = axv / alen, uy = ayv / alen;
        const proj = (goal[0] - centre.x) * ux + (goal[1] - centre.y) * uy;
        if (proj > FP * 10) {
          const covered = o.units.some(x => x.alive && x.kind === "missile" && dist(x.x, x.y, goal[0], goal[1]) <= FP * 45);
          if (!covered) {
            const back = proj - FP * 10;
            goal = [Math.round(goal[0] - ux * back), Math.round(goal[1] - uy * back)];
          }
        }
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
      // v12 volley discipline: against a one-hit target (drone, or a hull
      // one missile from death) only ONE designated carrier fires; the
      // partner holds while that missile is in flight (~30 ticks). Set 20
      // both games: both carriers fired the same tick at a 30hp drone,
      // the second missile hit ground, and both sat on the 200-tick
      // reload when the next lock completed — the drone trade was lost
      // on reload timing, not aim.
      let volleyHold = false;
      const effHpT = (target.hpFrac / FP) * ((R.units[target.kind] || {}).hp || 100);
      if (effHpT <= expectedDmg(u, target)) {
        const ready = o.units.filter(x => x.alive && x.kind === "missile" && x.lockTarget === target.id && (x.lockTicks || 0) >= (gun.lockTicks || 50) && x.reload === 0 && x.ammo > 0 && dist(x.x, x.y, target.x, target.y) >= (gun.minRange || 0) && dist(x.x, x.y, target.x, target.y) <= (gun.maxRange || FP * 40)).sort((a, b) => a.id - b.id);
        if (ready.length && ready[0].id !== u.id) volleyHold = true;
        if (VOLLEY.targetId === target.id && VOLLEY.shooterId !== u.id && o.tick - VOLLEY.tick < 30) volleyHold = true;
      }
      if (!volleyHold && (u.lockTicks || 0) >= (gun.lockTicks || 50) && u.reload === 0 && d >= (gun.minRange || 0) && d <= (gun.maxRange || FP * 40) && u.ammo > 0 && !st.holdFire) { order.fire = true; firing = true; VOLLEY = { targetId: target.id, tick: o.tick, shooterId: u.id }; if (foeCarrierAlive) st.relocateUntil = o.tick + 50; }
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
        if ((u.lockTicks || 0) >= (gun.lockTicks || 40) && u.reload === 0 && d >= (gun.minRange || 0) && d <= (gun.maxRange || FP * 40) && u.ammo > 0 && !st.holdFire) { order.fire = true; firing = true; }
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
      // v15 stuck recovery: count consecutive blocked ticks; 50+ means
      // the 8-tick reverse keeps re-aiming into the same building
      // (set 37 g1: 732 blocked ticks, 0 shots). Drive 40 ticks toward
      // spawn with a lateral offset to clear the obstacle corner.
      st.blockedStreak = u.blocked ? (st.blockedStreak || 0) + 1 : 0;
      if (st.blockedStreak >= 50) { st.unstickUntil = o.tick + 40; st.blockedStreak = 0; st.unstickSign = (st.unstickSign || 1) * -1; }
      if (o.tick < (st.unstickUntil || -1) && u.kind !== "drone") {
        const homeA = angleTo(u.x, u.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
        const sgn = st.unstickSign || 1;
        const ux = Math.round(u.x + Math.cos(homeA) * FP * 10 - Math.sin(homeA) * FP * 8 * sgn);
        const uy = Math.round(u.y + Math.sin(homeA) * FP * 10 + Math.cos(homeA) * FP * 8 * sgn);
        const s = steerToward(u, spec, ux, uy, 1);
        order.steer = s.steer; order.throttle = s.throttle;
      } else if (u.blocked) {
        st.blockedUntil = o.tick + 8;
        order.throttle = -FP; order.steer = FP;
      } else if (o.tick < st.blockedUntil) {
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
          const sepR = (u.kind === "mbt" && f.kind === "mbt") ? FP * 3.4 : (u.kind === "missile" && f.kind === "missile") ? FP * 4 : FP * 2.2;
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
