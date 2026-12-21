// fridaykirana — battle.training Armor controller v18 (Season 3 aware, Season 2 safe)
// v18 (21 Des 2026): upgrade dari v17 ringan, dua sumbu terukur dari
// evaluasi 10 kekalahan v15b — (1) drone bertahan lebih lama di fase
// pembuka (bait orbit di tepi sensor musuh, orbit busur sisi-spawn,
// mata redundan sadar-kedip, putus-LOS buta saat kalah balapan),
// (2) konversi lock naik (evasi reload-wait tidak keluar ring 38,
// pre-close ke carrier musuh terpetakan, LOS persis engine + margin
// clearance). Kekuatan terang v17 dipertahankan; bukan counter.
// v17 ringankan 20 Des 2026 malam (run ringankan-v17-20des): perilaku
// v17 ringankan 20 Des 2026 malam (run ringankan-v17-20des): perilaku
// IDENTIK dengan v17 putaran q — order per tick sama persis di 90 game
// ekivalensi + hasil B/A/euler sama angka per angka. Yang diubah hanya
// biaya hitung: LOS sensor satu lintasan (hutan+blokade) dengan prune
// jarak & early-exit hutan, Dijkstra heap datar + tabel biaya per tile,
// grid orbit/ring dicoba terdekat-dulu (pemenang sama), skor spot
// branch-and-bound, lock/carrier dihitung sekali per tick, spot flank
// lazy, komputasi mati dibuang (DRONE_STATIONS, spotSeen, fireImminent).
// Profil steady (prof-stabil, sesi sama): tick >0,8ms 638->149,
// p99 0,797->0,523 ms, hello max 274->63 ms (v15: 70 / 0,298 / 49).
// Laporan: goals/.../hidden_files/ringankan-v17-2026-12-20.md
// v17 = v16 movement (segment-safe gradient walk + terrain Dijkstra) and
// v16 split volley + blind fixes, with the hunter restored to v15
// behaviour and lock conversion repaired (v16 autopsy 20 Dec evening:
// h2h 78-102 vs v15, blind phase 36-56, scrimmage 0/16, 58% of completed
// locks unfired; set 53 vs euler-vanguard: 0 shots, 429 blocked ticks).
// (1) Hunter static again: depth clamp back to centre+11 (v16 centre+4
// made sideSees fragile); while a lock builds the drone FREEZES on its
// current sightline (v16 re-picked a forest hold point every 60 ticks
// and dodged sideways at lock>=35, breaking its own LOS mid-lock).
// Repositioning happens only when LOS is actually lost or the lock has
// reset twice on this geometry — early, before the lock is invested.
// (2) Per-drone split eyes: overwatch watches carrier1's split target,
// shadow watches carrier2's (v16 both drones watched the shared focus,
// so carrier2's split lock starved of visibility and reset unfired).
// (3) Lock conversion: carriers close to the firing point from lock
// tick 1 for EVERY target kind (v16 closed late for non-drone targets
// and let expo evasion pre-empt the close), aim the firing point at the
// target's predicted position at completion, and HOLD the firing
// position through completion + reload instead of evading (a completed
// lock whose carrier is out of range or reloading dies on the first
// invisible tick). A lock that resets twice on one target switches to
// the next visible target early instead of re-investing 50 ticks.
// (4) Blind conversion: the guarded-drone LOS break and the 1v2 evasion
// no longer fire while our own lock is invested (they reset it); blind
// ring-holding now verifies own-sensor LOS and repositions to a real
// sightline instead of sitting blind behind forest/buildings.
// v16 = v15 + scrimmage autopsy 20 Dec afternoon (32 games vs top field:
// both our drones dead in 30/32, foe shots 181 vs ours 38, 53% of our
// completed locks unfired; median first shot t672 vs foe ~t200). Trace
// diagnosis (midaspro 2208 g1, apex-armor 2215 g1, musetank 2206 g2):
// (1) Carrier locomotion: v15 descend() steered slow-turning carriers
// (turnRate 34) at an ADJACENT-tile waypoint; heading oscillated and
// carriers crawled at ~0.05 tiles/tick instead of 0.15, arriving at
// lock completion 41-73 tiles from the target. v16 walks the BFS
// gradient 6 tiles for a stable lookahead waypoint.
// (2) Split counter-battery: each carrier owns a distinct spotting
// drone (carrier1 first, carrier2 second) so both enemy drones die in
// one volley (apex-armor split and killed both our drones at t214/215
// while our shared focus + volley hold killed one). Sticky target is
// kept through visibility flicker (midaspro g1: one flicker tick at
// t186 flipped our lock 25->reset onto the other drone; foe fired t206).
// (3) Redundant eyes: the shadow drone mirrors the hunter (offset
// orbit, centre-10 station pre-contact) so both drones see the focus;
// v15's shadow swept the south ring alone and our lock died with the
// hunter. Hunter depth capped at centre+4 during the opening race and
// evasion is race-aware (evade hard only when losing the lock race).
// (4) Race posture: carriers advance to centre-8/-10 and, while a lock
// builds on a drone, close to a 28-tile firing point overriding expo
// evasion (v15 carriers evaded/staged while locks completed unfired).
// (5) Blind survival: shadow-spot dwell re-picks only when the spot is
// actually seen or hit; blind carriers contest late when trailing and
// retreat on hit below half hp; sitter hunt memory extended to 800.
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
let ANTI3 = false; // v19 r29: playbook anti-3MBT terdeteksi (bedah set 71)
let SWARM = false; // v19 r59c: mode anti scout-swarm S6 (>=2 scout <t300 atau >=3 scout pernah terlihat)
let SCOUT_SEEN = new Map(); // scout id -> tick pertama terlihat
let MEM = new Map();
let ROLES = new Map();    // unit id -> "hider"|"support"|"farmer"|"patrol"|"other"
let USTATE = new Map();   // unit id -> {blockedUntil, patrolIdx, fleeUntil, evictUntil}
let SUM_W = 0;
let RACE_OVER = false; // v16: opening drone race ends at our first shot or t900
let COST = null;          // per-tile Dijkstra cost, built once in buildPassable
let FOREST_FF = 0.85;     // sensor range shrink per forest tile (from rules)
let FOREST_POW = null;    // FOREST_POW[n] = Math.pow(FOREST_FF, n), precomputed
let TERR = null, HGHT = null; // MAP.terrain / MAP.heights, cached for LOS walks
let KITE_POOL = [];       // centre hide spots inside the radius (built in hello)
let EVADE_POOL = [];      // STAGE_SPOTS + CENTRE_SHADOW_IN (built in hello)
let BLIND_POOL = [];      // CENTRE_SHADOW_IN + STAGE_SPOTS (built in hello)
let LAST_FOE_DRONE_TICK = -9999; // v16: last tick an enemy drone was in contacts

function dist(ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
function angleTo(ax, ay, bx, by) { return Math.round((Math.atan2(by - ay, bx - ax) / (2 * Math.PI)) * FULL) & (FULL - 1); }
function angDiff(a, b) { let d = (b - a) & (FULL - 1); return d > FULL / 2 ? d - FULL : d; }
function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function tileOf(x, y) { return [clamp(Math.floor(x / FP), 0, W - 1), clamp(Math.floor(y / FP), 0, H - 1)]; }
function groundAt(x, y) { let tx = Math.floor(x / FP); tx = tx < 0 ? 0 : tx >= W ? W - 1 : tx; let ty = Math.floor(y / FP); ty = ty < 0 ? 0 : ty >= H ? H - 1 : ty; const i = ty * W + tx; return MAP.ground ? (MAP.ground[i] || 0) : (HGHT[i] || 0); }

function buildPassable() {
  PASS = new Uint8Array(W * H);
  COST = new Int32Array(W * H);
  const ts = R.terrainSpeed;
  for (let i = 0; i < W * H; i++) {
    const c = MAP.terrain[i];
    PASS[i] = ts ? ((ts[c] ?? 0) > 0 ? 1 : 0) : (c === 2 || c === 4 || c === 6 || c === 8 ? 0 : 1);
    const t = ts ? (ts[c] ?? FP) : FP;
    COST[i] = t > 0 ? Math.round(1000 * FP / t) : 1000000000;
  }
  FOREST_FF = R.forestSensorFactor ? R.forestSensorFactor / FP : 0.85;
  FOREST_POW = new Float64Array(512);
  for (let n = 0; n < 512; n++) FOREST_POW[n] = Math.pow(FOREST_FF, n);
}

function bfsField(sx, sy) {
  // v16: terrain-speed-weighted Dijkstra with integer costs x1000
  // (plains 1000, forest 2000, hill 1667, road 625) — v15's
  // unweighted BFS routed carriers through forest at half speed.
  // Integer costs keep relaxation exact (float32 fields looped).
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
  field[start] = 0;
  // flat binary heap (same comparisons as the closure version, no
  // per-pop array allocation); Dijkstra distances are tie-order
  // independent, so the field is identical either way
  let heap = new Int32Array(W * H * 4), heapF = new Int32Array(W * H * 4);
  let hlen = 0;
  heap[hlen] = start; heapF[hlen] = 0; hlen++;
  while (hlen > 0) {
    const cur = heap[0], cf = heapF[0];
    hlen--;
    if (hlen > 0) {
      heap[0] = heap[hlen]; heapF[0] = heapF[hlen];
      let c = 0;
      for (;;) {
        const l = 2 * c + 1, r = l + 1;
        let m = c;
        if (l < hlen && heapF[l] < heapF[m]) m = l;
        if (r < hlen && heapF[r] < heapF[m]) m = r;
        if (m === c) break;
        const ti = heap[m]; heap[m] = heap[c]; heap[c] = ti;
        const tf = heapF[m]; heapF[m] = heapF[c]; heapF[c] = tf;
        c = m;
      }
    }
    if (cf > field[cur]) continue; // stale heap entry
    const cx = cur % W, cy = (cur / W) | 0;
    // 4 neighbours, inlined
    if (cx + 1 < W) { const ni = cur + 1; if (PASS[ni]) { const nf = cf + COST[ni]; if (field[ni] < 0 || nf < field[ni]) { field[ni] = nf; if (hlen >= heap.length) { const nh = new Int32Array(heap.length * 2); nh.set(heap); heap = nh; const ng = new Int32Array(heapF.length * 2); ng.set(heapF); heapF = ng; } let c = hlen++; heap[c] = ni; heapF[c] = nf; while (c > 0) { const pp = (c - 1) >> 1; if (heapF[pp] <= heapF[c]) break; const ti = heap[pp]; heap[pp] = heap[c]; heap[c] = ti; const tf = heapF[pp]; heapF[pp] = heapF[c]; heapF[c] = tf; c = pp; } } } }
    if (cx > 0) { const ni = cur - 1; if (PASS[ni]) { const nf = cf + COST[ni]; if (field[ni] < 0 || nf < field[ni]) { field[ni] = nf; if (hlen >= heap.length) { const nh = new Int32Array(heap.length * 2); nh.set(heap); heap = nh; const ng = new Int32Array(heapF.length * 2); ng.set(heapF); heapF = ng; } let c = hlen++; heap[c] = ni; heapF[c] = nf; while (c > 0) { const pp = (c - 1) >> 1; if (heapF[pp] <= heapF[c]) break; const ti = heap[pp]; heap[pp] = heap[c]; heap[c] = ti; const tf = heapF[pp]; heapF[pp] = heapF[c]; heapF[c] = tf; c = pp; } } } }
    if (cy + 1 < H) { const ni = cur + W; if (PASS[ni]) { const nf = cf + COST[ni]; if (field[ni] < 0 || nf < field[ni]) { field[ni] = nf; if (hlen >= heap.length) { const nh = new Int32Array(heap.length * 2); nh.set(heap); heap = nh; const ng = new Int32Array(heapF.length * 2); ng.set(heapF); heapF = ng; } let c = hlen++; heap[c] = ni; heapF[c] = nf; while (c > 0) { const pp = (c - 1) >> 1; if (heapF[pp] <= heapF[c]) break; const ti = heap[pp]; heap[pp] = heap[c]; heap[c] = ti; const tf = heapF[pp]; heapF[pp] = heapF[c]; heapF[c] = tf; c = pp; } } } }
    if (cy > 0) { const ni = cur - W; if (PASS[ni]) { const nf = cf + COST[ni]; if (field[ni] < 0 || nf < field[ni]) { field[ni] = nf; if (hlen >= heap.length) { const nh = new Int32Array(heap.length * 2); nh.set(heap); heap = nh; const ng = new Int32Array(heapF.length * 2); ng.set(heapF); heapF = ng; } let c = hlen++; heap[c] = ni; heapF[c] = nf; while (c > 0) { const pp = (c - 1) >> 1; if (heapF[pp] <= heapF[c]) break; const ti = heap[pp]; heap[pp] = heap[c]; heap[c] = ti; const tf = heapF[pp]; heapF[pp] = heapF[c]; heapF[c] = tf; c = pp; } } } }
  }
  return field;
}

function bfsFieldWindow(sx, sy, ux, uy, pad) {
  // v19 r43: Dijkstra jendela lokal dari titik tembak, berhenti saat tile
  // carrier tercapai — field penuh 16k tile membuat tick p99 0,97 ms
  const field = new Int32Array(W * H).fill(-1);
  const x0 = Math.max(0, Math.min(sx, ux) - pad), x1 = Math.min(W - 1, Math.max(sx, ux) + pad);
  const y0 = Math.max(0, Math.min(sy, uy) - pad), y1 = Math.min(H - 1, Math.max(sy, uy) + pad);
  let start = -1;
  outer: for (let r = 0; r <= 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const x = sx + dx, y = sy + dy;
    if (x < x0 || x > x1 || y < y0 || y > y1) continue;
    if (PASS[y * W + x]) { start = y * W + x; break outer; }
  }
  if (start < 0) return field;
  const goalTile = uy * W + ux;
  field[start] = 0;
  const cap = (x1 - x0 + 1) * (y1 - y0 + 1) * 2 + 16;
  let heap = new Int32Array(cap), heapF = new Int32Array(cap), hlen = 0;
  heap[hlen] = start; heapF[hlen] = 0; hlen++;
  while (hlen > 0) {
    const cur = heap[0], cf = heapF[0];
    hlen--;
    if (hlen > 0) { heap[0] = heap[hlen]; heapF[0] = heapF[hlen]; let c = 0; for (;;) { const l = 2 * c + 1, r = l + 1; let m = c; if (l < hlen && heapF[l] < heapF[m]) m = l; if (r < hlen && heapF[r] < heapF[m]) m = r; if (m === c) break; const ti = heap[m]; heap[m] = heap[c]; heap[c] = ti; const tf = heapF[m]; heapF[m] = heapF[c]; heapF[c] = tf; c = m; } }
    if (cf > field[cur]) continue;
    if (cur === goalTile) break;
    const cx = cur % W, cy = (cur / W) | 0;
    const relax = (ni) => { if (!PASS[ni]) return; const nf = cf + COST[ni]; if (field[ni] < 0 || nf < field[ni]) { field[ni] = nf; if (hlen >= heap.length) { const nh = new Int32Array(heap.length * 2); nh.set(heap); heap = nh; const ng = new Int32Array(heapF.length * 2); ng.set(heapF); heapF = ng; } let c = hlen++; heap[c] = ni; heapF[c] = nf; while (c > 0) { const pp = (c - 1) >> 1; if (heapF[pp] <= heapF[c]) break; const ti = heap[pp]; heap[pp] = heap[c]; heap[c] = ti; const tf = heapF[pp]; heapF[pp] = heapF[c]; heapF[c] = tf; c = pp; } } };
    if (cx + 1 <= x1) relax(cur + 1);
    if (cx - 1 >= x0) relax(cur - 1);
    if (cy + 1 <= y1) relax(cur + W);
    if (cy - 1 >= y0) relax(cur - W);
  }
  return field;
}

function segPassClear(ax, ay, bx, by) {
  const dd = dist(ax, ay, bx, by);
  const steps = Math.max(2, Math.round(dd / FP));
  const pvx = dd > 0 ? -(by - ay) / dd * FP * 0.6 : 0, pvy = dd > 0 ? (bx - ax) / dd * FP * 0.6 : 0; // v19 r47
  for (let q = 1; q < steps; q++) {
    const cxp = ax + (bx - ax) * q / steps, cyp = ay + (by - ay) * q / steps;
    for (const off of [0, 1, -1]) {
      const sx = Math.round((cxp + pvx * off) / FP), sy = Math.round((cyp + pvy * off) / FP);
      if (sx < 0 || sy < 0 || sx >= W || sy >= H || !PASS[sy * W + sx]) return false;
    }
  }
  return true;
}
function moveToPt(u, st, tick, pt) {
  // v19 r44: steering langsung tersangkut bangunan kota — rutekan via
  // field BFS jendela bila segmen lurus terhalang (kota 837839)
  if (segPassClear(u.x, u.y, pt[0], pt[1])) return goToPoint(u, FIELDS[CENTRE_IDX], pt);
  const bt = tileOf(pt[0], pt[1]), key = bt[0] + "," + bt[1];
  if (st.moveFieldKey !== key && tick - (st.moveFieldTick || -999) >= 30) {
    const ut = tileOf(u.x, u.y);
    st.moveField = bfsFieldWindow(bt[0], bt[1], ut[0], ut[1], 14);
    st.moveFieldKey = key; st.moveFieldTick = tick;
  }
  return st.moveField ? goField(u, st.moveField, pt) : goToPoint(u, FIELDS[CENTRE_IDX], pt);
}

function fieldAt(field, x, y) { let tx = Math.floor(x / FP); tx = tx < 0 ? 0 : tx >= W ? W - 1 : tx; let ty = Math.floor(y / FP); ty = ty < 0 ? 0 : ty >= H ? H - 1 : ty; const v = field[ty * W + tx]; return v < 0 ? 1000000000 : v; }

function descend(field, u, lookTiles) {
  // v16: gradient-walk lookahead with segment safety. v15 returned
  // the adjacent tile centre; slow-turning hulls (carrier/MBT
  // turnRate 34) oscillated around that 1-tile waypoint and crawled
  // at a third of max speed. Walking the BFS gradient ~6 tiles gives
  // a stable steering target, but steering straight at a waypoint
  // around a building corner wedges the hull on the wall (city seed
  // 733110: carriers stuck at x27 for 300 ticks). So: walk the
  // gradient, then take the farthest walked tile whose straight
  // segment from the hull crosses only passable tiles.
  // (lightened: same walk order/scores, no Set or per-step arrays)
  const here = fieldAt(field, u.x, u.y);
  if (here === 0) return null;
  let cx = Math.floor(u.x / FP); cx = cx < 0 ? 0 : cx >= W ? W - 1 : cx;
  let cy = Math.floor(u.y / FP); cy = cy < 0 ? 0 : cy >= H ? H - 1 : cy;
  const steps = Math.max(1, Math.round(lookTiles || 2));
  const visited = [cy * W + cx];
  const pxs = [], pys = [];
  let first = true;
  for (let s = 0; s < steps; s++) {
    const curF = field[cy * W + cx];
    let bestX = -1, bestY = -1, bestScore = Infinity;
    for (let di = 0; di < 8; di++) {
      const dx = di === 0 ? 1 : di === 1 ? -1 : di === 2 ? 0 : di === 3 ? 0 : di === 4 ? 1 : di === 5 ? 1 : -1;
      const dy = di === 0 ? 0 : di === 1 ? 0 : di === 2 ? 1 : di === 3 ? -1 : di === 4 ? 1 : di === 5 ? -1 : di === 6 ? 1 : -1;
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      if (!PASS[ny * W + nx]) continue;
      if (dx !== 0 && dy !== 0 && (!PASS[cy * W + nx] || !PASS[ny * W + cx])) continue; // no corner cutting
      const fv = field[ny * W + nx];
      if (fv < 0 || fv > curF || visited.includes(ny * W + nx)) continue;
      const px = nx * FP + FP / 2, py = ny * FP + FP / 2;
      const diagPen = (dx !== 0 && dy !== 0) ? 350 : 0;
      if (first && fv + diagPen >= bestScore) continue; // turnPen >= 0
      const turnPen = first ? Math.abs(angDiff(u.heading, angleTo(u.x, u.y, px, py))) / FULL * 600 : 0;
      const score = fv + turnPen + diagPen;
      if (score < bestScore) { bestScore = score; bestX = nx; bestY = ny; }
    }
    if (bestX < 0) break;
    cx = bestX; cy = bestY; first = false;
    visited.push(cy * W + cx);
    pxs.push(cx); pys.push(cy);
    if (field[cy * W + cx] === 0) break;
  }
  if (!pxs.length) return null;
  for (let i = pxs.length - 1; i >= 0; i--) {
    const px = pxs[i] * FP + FP / 2, py = pys[i] * FP + FP / 2;
    const d = dist(u.x, u.y, px, py);
    const n = Math.max(1, Math.round(d / FP * 2));
    let ok = true;
    const pvx = d > 0 ? -(py - u.y) / d * FP * 0.6 : 0, pvy = d > 0 ? (px - u.x) / d * FP * 0.6 : 0; // v19 r47: lebar hull — segmen garis tengah lolos tapi hull tersangkut sudut
    for (let j = 1; j <= n && ok; j++) {
      const f = j / n;
      const bx = u.x + (px - u.x) * f, by = u.y + (py - u.y) * f;
      for (const off of [0, 1, -1]) {
        let tx = Math.floor((bx + pvx * off) / FP); tx = tx < 0 ? 0 : tx >= W ? W - 1 : tx;
        let ty = Math.floor((by + pvy * off) / FP); ty = ty < 0 ? 0 : ty >= H ? H - 1 : ty;
        if (!PASS[ty * W + tx]) { ok = false; break; }
      }
    }
    if (ok) return [px, py];
  }
  return [pxs[0] * FP + FP / 2, pys[0] * FP + FP / 2];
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
  const maxForest = R.forestStopsShellsAfter || 4;
  const dx = bx - ax, dy = by - ay;
  let forest = 0;
  for (let s = 1; s < steps; s++) {
    const f = s / steps;
    let tx = Math.floor((ax + dx * f) / FP); tx = tx < 0 ? 0 : tx >= W ? W - 1 : tx;
    let ty = Math.floor((ay + dy * f) / FP); ty = ty < 0 ? 0 : ty >= H ? H - 1 : ty;
    const i = ty * W + tx;
    const c = TERR[i];
    if (c === 6 || c === 8) return false;
    if (c === 1) { forest++; if (forest >= maxForest) return false; }
    const lineH = h0 + (h1 - h0) * f;
    if ((HGHT[i] || 0) > lineH + 2) return false;
  }
  return true;
}

// v17d: engine sensor LOS shrinks range x0.85 per distinct forest tile
// on the sightline (target tile included). segClear alone overestimates
// visibility in forest: a drone frozen at 26 tiles with 3 forest tiles
// on the line has effective range ~22 and feeds no lock at all
// (nature h2h 29-55). Model the shrink everywhere LOS decides.
function forestTilesOn(ax, ay, bx, by) {
  const d = dist(ax, ay, bx, by);
  const steps = Math.max(1, Math.round(d / FP));
  const dx = bx - ax, dy = by - ay;
  let n = 0, last = -1;
  for (let i = 1; i < steps; i++) {
    const f = i / steps;
    let tx = Math.floor((ax + dx * f) / FP); tx = tx < 0 ? 0 : tx >= W ? W - 1 : tx;
    let ty = Math.floor((ay + dy * f) / FP); ty = ty < 0 ? 0 : ty >= H ? H - 1 : ty;
    const idx = ty * W + tx;
    if (idx !== last) { last = idx; if (TERR[idx] === 1) n++; }
  }
  let tx = Math.floor(bx / FP); tx = tx < 0 ? 0 : tx >= W ? W - 1 : tx;
  let ty = Math.floor(by / FP); ty = ty < 0 ? 0 : ty >= H ? H - 1 : ty;
  if (TERR[ty * W + tx] === 1) n++;
  return n;
}
function effRangeTiles(rangeTiles, ax, ay, bx, by) {
  const n = forestTilesOn(ax, ay, bx, by);
  return rangeTiles * (n < 512 ? FOREST_POW[n] : Math.pow(FOREST_FF, n));
}
function sensorClear(ax, ay, bx, by, eyeH, targetH) {
  // engine sensor LOS: terrain 6/8 and height block; forest only
  // shrinks range (modelled in effRangeTiles), unlike segClear's
  // shell rule (forest>=4 blocks). Using the shell rule for sensors
  // made blind carriers believe forest hid them while enemy locks
  // built through it.
  const d = dist(ax, ay, bx, by);
  const steps = Math.max(2, Math.min(48, Math.round(d / FP)));
  const h0 = groundAt(ax, ay) + eyeH;
  const h1 = groundAt(bx, by) + (targetH === undefined ? 3 : targetH);
  const dx = bx - ax, dy = by - ay;
  for (let si = 1; si < steps; si++) {
    const f = si / steps;
    let tx = Math.floor((ax + dx * f) / FP); tx = tx < 0 ? 0 : tx >= W ? W - 1 : tx;
    let ty = Math.floor((ay + dy * f) / FP); ty = ty < 0 ? 0 : ty >= H ? H - 1 : ty;
    const i = ty * W + tx;
    const c = TERR[i];
    if (c === 6 || c === 8) return false;
    const lineH = h0 + (h1 - h0) * f;
    if ((HGHT[i] || 0) > lineH) return false;
  }
  return true;
}
function seesTarget(ax, ay, eyeH, bx, by, targetKind, rangeTiles) {
  return seesTarget2(ax, ay, eyeH, bx, by, targetKind, rangeTiles, dist(ax, ay, bx, by) / FP);
}
function seesTarget2(ax, ay, eyeH, bx, by, targetKind, rangeTiles, dTiles) {
  // v18 engine-true LOS (arena-sim lineOfSight): steps = floor(dist)-1,
  // height block per sample, sight block only on terrain 6, forest
  // shrinks effective range per tile change, fog halves it once.
  // The v17 walk (round(dist) steps, terrain 6/8 block) disagreed
  // with the engine on marginal sightlines: expo read 0 while an
  // enemy lock built (trace 628381), and phantom sightlines reset
  // our locks. Matching the engine walk removes both errors.
  if (dTiles > rangeTiles) return false;
  const targetH = targetHOf(targetKind || "drone");
  const h0 = (HGHT[clamp(Math.floor(ay / FP), 0, H - 1) * W + clamp(Math.floor(ax / FP), 0, W - 1)] || 0) + eyeH;
  const h1 = (HGHT[clamp(Math.floor(by / FP), 0, H - 1) * W + clamp(Math.floor(bx / FP), 0, W - 1)] || 0) + targetH;
  const dx = bx - ax, dy = by - ay;
  const steps = Math.max(1, Math.floor(dTiles) - 1);
  let eff = rangeTiles, last = -1, fogged = false;
  const FOG = MAP.fog;
  if (FOG && FOG[clamp(Math.floor(ay / FP), 0, H - 1) * W + clamp(Math.floor(ax / FP), 0, W - 1)] === 1) {
    fogged = true; eff *= 0.5; if (dTiles > eff) return false;
  }
  for (let i = 1; i < steps; i++) {
    const f = i / steps;
    let tx = Math.floor((ax + dx * f) / FP); tx = tx < 0 ? 0 : tx >= W ? W - 1 : tx;
    let ty = Math.floor((ay + dy * f) / FP); ty = ty < 0 ? 0 : ty >= H ? H - 1 : ty;
    const idx = ty * W + tx;
    const lineH = h0 + (h1 - h0) * f;
    if ((HGHT[idx] || 0) > lineH) return false;
    if (idx !== last) {
      last = idx;
      const c = TERR[idx];
      if (c === 6) return false;
      if (c === 1) { eff *= FOREST_FF; if (dTiles > eff) return false; }
      if (!fogged && FOG && FOG[idx] === 1) { fogged = true; eff *= 0.5; if (dTiles > eff) return false; }
    }
  }
  let tx = Math.floor(bx / FP); tx = tx < 0 ? 0 : tx >= W ? W - 1 : tx;
  let ty = Math.floor(by / FP); ty = ty < 0 ? 0 : ty >= H ? H - 1 : ty;
  if (TERR[ty * W + tx] === 1) eff *= FOREST_FF;
  return dTiles <= eff;
}

// Height clearance of a sightline: min over engine samples of
// (line height - terrain height). Engine-true LOS accepts sightlines
// that clear by a hair; a 1-tile target drift then flickers the lock
// (nature regression after the LOS alignment). Freeze/hold choices
// prefer clearance >= 1.5 so the sightline survives target drift.
function sightClearance(ax, ay, eyeH, bx, by, targetKind) {
  const dTiles = dist(ax, ay, bx, by) / FP;
  const targetH = targetHOf(targetKind || "drone");
  const h0 = (HGHT[clamp(Math.floor(ay / FP), 0, H - 1) * W + clamp(Math.floor(ax / FP), 0, W - 1)] || 0) + eyeH;
  const h1 = (HGHT[clamp(Math.floor(by / FP), 0, H - 1) * W + clamp(Math.floor(bx / FP), 0, W - 1)] || 0) + targetH;
  const dx = bx - ax, dy = by - ay;
  const steps = Math.max(1, Math.floor(dTiles) - 1);
  let minC = 99;
  for (let i = 1; i < steps; i++) {
    const f = i / steps;
    let tx = Math.floor((ax + dx * f) / FP); tx = tx < 0 ? 0 : tx >= W ? W - 1 : tx;
    let ty = Math.floor((ay + dy * f) / FP); ty = ty < 0 ? 0 : ty >= H ? H - 1 : ty;
    const idx = ty * W + tx;
    if (TERR[idx] === 6) return -99;
    const c = (h0 + (h1 - h0) * f) - (HGHT[idx] || 0);
    if (c < minC) minC = c;
  }
  return minC;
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
      for (const sm of samples) if (seesTarget(px, py, 40, sm[0], sm[1], "missile", 36)) seen++;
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

const SENSOR_POOL = [];
function enemySensors(o) {
  // lightened: sensor objects are pooled across ticks (they are only
  // read within the tick that built them)
  let n = 0;
  const seen = [];
  for (const c of o.contacts) {
    const s = sensorOf(c.kind);
    const sn = SENSOR_POOL[n] || (SENSOR_POOL[n] = {});
    sn.id = c.id; sn.kind = c.kind; sn.x = c.x; sn.y = c.y; sn.range = s.range; sn.eye = s.eye; sn.fresh = true;
    n++;
    seen.push(c.id);
  }
  for (const m of MEM.values()) {
    if (seen.includes(m.id)) continue;
    const age = o.tick - m.tick;
    const maxAge = m.kind === "drone" ? 90 : m.kind === "missile" ? 160 : 120;
    if (age > maxAge) continue;
    const s = sensorOf(m.kind);
    const sn = SENSOR_POOL[n] || (SENSOR_POOL[n] = {});
    sn.id = m.id; sn.kind = m.kind; sn.x = Math.round(m.x + m.vx * age); sn.y = Math.round(m.y + m.vy * age); sn.range = s.range; sn.eye = s.eye; sn.fresh = false;
    n++;
  }
  return SENSOR_POOL.slice(0, n);
}

// returns the sensor holding LOS on u, or null. LOS model mirrors the
// engine: sensor eye height to target eyeHeight>>1, range-capped.
function exposedBy(u, sensors) {
  for (const s of sensors) {
    if (seesTarget(s.x, s.y, s.eye, u.x, u.y, u.kind, s.range / FP)) return s;
  }
  return null;
}

// located enemy carriers (contact or fresh memory), extrapolated
const FCARRIER_POOL = [];
const THREAT_POOL = [];
const SPOT_DS = new Float64Array(64); // scratch: per-sensor distances in spot scoring
function foeCarriers(o) {
  let n = 0;
  const seen = [];
  for (const c of o.contacts) if (c.kind === "missile") { const fc = FCARRIER_POOL[n] || (FCARRIER_POOL[n] = {}); fc.id = c.id; fc.x = c.x; fc.y = c.y; fc.hpFrac = c.hpFrac; fc.age = 0; n++; seen.push(c.id); }
  for (const m of MEM.values()) {
    if (m.kind !== "missile" || seen.includes(m.id)) continue;
    const age = o.tick - m.tick;
    if (age <= 220) { const fc = FCARRIER_POOL[n] || (FCARRIER_POOL[n] = {}); fc.id = m.id; fc.x = Math.round(m.x + m.vx * age); fc.y = Math.round(m.y + m.vy * age); fc.hpFrac = m.hpFrac; fc.age = age; n++; }
  }
  return FCARRIER_POOL.slice(0, n);
}

// drone search ring: points around the centre at sensor-friendly radius,
// biased to the enemy half so sweeps find carriers before they set up
function computeSearchWps() {
  const ob = OBJS[CENTRE_IDX];
  const wps = [];
  const foeA = angleTo(ob.x, ob.y, ENEMY_SPAWN[0], ENEMY_SPAWN[1]) / FULL * 2 * Math.PI;
  for (let k = 0; k < 10; k++) {
    const a = foeA + (k / 10) * 2 * Math.PI;
    const rr = ob.radius + FP * (MAP.family === "bridge" ? 15 + (k % 3) * 3 : MAP.family === "city" ? 16 + (k % 3) * 4 : 14 + (k % 3) * 3); // v19 r17; r59l F3: ring nature 25->14 (balapan lock: tickDist20 336 vs top-10 178); r59n: city kembali *4 (city -3 game di r59l/m)
    wps.push({ x: Math.round(ob.x + Math.cos(a) * rr), y: Math.round(ob.y + Math.sin(a) * rr) });
  }
  // lane points toward the enemy spawn (carriers stage on their side)
  for (const d of (MAP.family === "city" ? [18, 30] : [12, 22])) { // r59l F3: lane musuh lebih dalam; r59m: city tetap (lane dalam merugikan city -3 game)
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
    for (const v of views) if (!seesTarget(v[0], v[1], 40, px, py, "missile", 36)) hidden++;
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
      for (const v of views) if (!seesTarget(v[0], v[1], 40, px, py, "missile", 36)) hidden++;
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
  return picked.length ? picked : hideSpots(oi);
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

// lightened: flank hide/shadow grids are computed on first use
// (the 2-missile+2-drone squad never reads them, so hello() skips
// two full grid scans); values are identical whenever read.
function hideSpots(oi) { if (!HIDE_SPOTS[oi]) HIDE_SPOTS[oi] = computeHideSpots(oi); return HIDE_SPOTS[oi]; }
function shadowSpots(oi) { if (!SHADOW_SPOTS[oi]) SHADOW_SPOTS[oi] = computeShadowSpots(oi); return SHADOW_SPOTS[oi]; }

function updateMemory(o) {
  for (const c of o.contacts) {
    const rad = (c.heading / FULL) * 2 * Math.PI;
    const ex = MEM.get(c.id);
    if (ex) { ex.kind = c.kind; ex.x = c.x; ex.y = c.y; ex.vx = c.speed * Math.cos(rad); ex.vy = c.speed * Math.sin(rad); ex.tick = o.tick; ex.hpFrac = c.hpFrac; }
    else MEM.set(c.id, { id: c.id, kind: c.kind, x: c.x, y: c.y, vx: c.speed * Math.cos(rad), vy: c.speed * Math.sin(rad), tick: o.tick, hpFrac: c.hpFrac });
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
  const loneDroneU = o.units.filter(x => x.alive && x.kind === "drone"); // v19 r25
  const threatenedCarrier = o.units.find(x => x.alive && x.kind === "missile" && ((USTATE.get(x.id) || {}).expo || 0) >= 20); // v19 r26
  for (const c of o.contacts) {
    let score = c.hpFrac + (KIND_PENALTY[c.kind] ?? 8000);
    if (missileThreatNow && c.kind === "missile") score -= 40000;
    if (c.kind === "drone" && loneDroneU.length === 1 && dist(c.x, c.y, loneDroneU[0].x, loneDroneU[0].y) <= FP * 40) score -= 45000; // v19 r25: lindungi drone terakhir
    if (c.kind === "drone" && threatenedCarrier && dist(c.x, c.y, threatenedCarrier.x, threatenedCarrier.y) <= FP * 40) score -= 45000; // v19 r26: bunuh spotter yang mengunci carrier kita
    if (c.kind === "mbt" && OBJS[CENTRE_IDX] && dist(c.x, c.y, OBJS[CENTRE_IDX].x, OBJS[CENTRE_IDX].y) <= OBJS[CENTRE_IDX].radius + FP * 4) score -= 20000; // v19 r29: parker centre dulu
    // v19 r59c S6: scout swarm di dekat carrier/drone kita adalah
    // pengunci deadzone — bunuh scout-nya dulu (1 missile = mati)
    if (SWARM && c.kind === "scout" && o.units.some(x => x.alive && (x.kind === "missile" || x.kind === "drone" || x.kind === "mbt") && dist(c.x, c.y, x.x, x.y) <= FP * 26)) score -= 45000;
    if (score < bestScore) { bestScore = score; best = c; }
  }
  return best;
}

function assignRoles(o) {
  const mbts = [], scouts = [], carriers = [], drones = [];
  for (const u of o.units) {
    if (!u.alive) continue;
    if (u.kind === "mbt") mbts.push(u);
    else if (u.kind === "scout") scouts.push(u);
    else if (u.kind === "missile") carriers.push(u);
    else if (u.kind === "drone") drones.push(u);
  }
  const byId = (a, b) => a.id - b.id;
  mbts.sort(byId); scouts.sort(byId); carriers.sort(byId); drones.sort(byId);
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
  if (carriers[0]) ROLES.set(carriers[0].id, "carrier1");
  if (carriers[1]) ROLES.set(carriers[1].id, "carrier2");
  for (let i = 2; i < carriers.length; i++) ROLES.set(carriers[i].id, "carrier2");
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

function lookFor(u) { return u.kind === "scout" ? 4 : 6; }
function goField(u, field, fallback) {
  const wp = descend(field, u, lookFor(u));
  return wp || fallback;
}

// move to a specific point: descend the field only while farther from the
// field origin than the point is, then steer straight at the point
// (plain goField overshoots station-keeping points toward the centre)
function goToPoint(u, field, pt) {
  // v16: sanitize an impassable goal point (firing points can land
  // inside a ruin/building; steering at it wedges the hull forever)
  { let t0x = Math.floor(pt[0] / FP); t0x = t0x < 0 ? 0 : t0x >= W ? W - 1 : t0x;
    let t0y = Math.floor(pt[1] / FP); t0y = t0y < 0 ? 0 : t0y >= H ? H - 1 : t0y;
    if (!PASS[t0y * W + t0x]) {
      outer2: for (let r = 1; r <= 4; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const nx = t0x + dx, ny = t0y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        if (PASS[ny * W + nx]) { pt = [nx * FP + FP / 2, ny * FP + FP / 2]; break outer2; }
      }
    } }
  if (dist(u.x, u.y, pt[0], pt[1]) <= FP * 1.6) return null;
  if (fieldAt(field, u.x, u.y) > fieldAt(field, pt[0], pt[1]) + 2000) {
    const wp = descend(field, u, lookFor(u));
    if (wp) return wp;
  }
  return pt;
}

globalThis.controller = {
  draft(h) {
    const d = h.draft;
    if (!d) return undefined;
    // v19 r14: draft per keluarga map — bridge/city: MBT penahan deck/plaza + 1 missile;
    // nature: 2 missile + 2 drone (voli lock penuh di terrain terbuka)
    const fam = (h.map && h.map.family) || "nature";
    const pick = ["missile", "mbt", "drone", "drone"]; // v19 r50: draft MBT+2 drone semua keluarga (nature S5 +6,5 dgn MBT)
    const cost = pick.reduce((c, k) => c + (d.costs[k] ?? 99), 0);
    return cost <= d.budget && pick.every(k => d.roster.includes(k)) ? pick : undefined;
  },

  hello(h) {
    R = h.rules; MAP = h.map; SIDE = h.side;
    W = MAP.width; H = MAP.height;
    TERR = MAP.terrain; HGHT = MAP.heights;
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
    HIDE_SPOTS = OBJS.map(() => null);
    SHADOW_SPOTS = OBJS.map(() => null);
    SUPPORT_SPOT = computeSupportSpot();
    LINE_SPOTS = computeLineSpots();
    DRONE_STATIONS = []; // lightened: stations were computed but never read
    SEARCH_WPS = computeSearchWps();
    STAGE_SPOTS = computeStageSpots();
    CENTRE_SHADOW_IN = shadowSpots(CENTRE_IDX).filter(s => dist(s.x, s.y, OBJS[CENTRE_IDX].x, OBJS[CENTRE_IDX].y) <= OBJS[CENTRE_IDX].radius);
    if (!CENTRE_SHADOW_IN.length) CENTRE_SHADOW_IN = hideSpots(CENTRE_IDX);
    EVADE_POOL = STAGE_SPOTS.concat(CENTRE_SHADOW_IN);
    for (let oi = 0; oi < OBJS.length; oi++) { shadowSpots(oi); hideSpots(oi); } // v19 r9: precompute di hello (bukan spike tick)
    BLIND_POOL = CENTRE_SHADOW_IN.concat(STAGE_SPOTS).concat(OWN_FLANK >= 0 ? shadowSpots(OWN_FLANK) : []); // v19 r9: shadow sayap sendiri untuk buta
    KITE_POOL = hideSpots(CENTRE_IDX).filter(sp => dist(sp.x, sp.y, OBJS[CENTRE_IDX].x, OBJS[CENTRE_IDX].y) <= OBJS[CENTRE_IDX].radius);
    { const ob = OBJS[CENTRE_IDX]; const dirA = angleTo(ob.x, ob.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
      SUPPORT_PUSH = { x: Math.round(ob.x + Math.cos(dirA) * ob.radius * 0.7 - Math.sin(dirA) * FP * 4), y: Math.round(ob.y + Math.sin(dirA) * ob.radius * 0.7 + Math.cos(dirA) * FP * 4) }; }
    CENTRE_OPENS = (R.objectives && R.objectives.centreOpensAt) ?? R.centreOpensAt ?? (R.hill && R.hill.centreOpensAt) ?? 0;
    MEM = new Map(); ROLES = new Map(); USTATE = new Map(); LAST_HP = new Map(); MISSILE_HIT_TICK = -9999; SAW_MISSILE = false; SAW_DRONE = false; ANTI3 = false; SWARM = false; SCOUT_SEEN = new Map(); VOLLEY = { targetId: -1, tick: -9999, shooterId: -1 }; RACE_OVER = false;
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
  const spots = KITE_POOL;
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
  // v19 r59c S6: deteksi swarm dini — >=2 scout musuh terlihat
  // sebelum t300 (atau >=3 scout pernah terlihat) mengunci mode
  // anti-swarm; draft 1 scout tidak memicunya
  if (!SWARM) {
    for (const c of o.contacts) if (c.kind === "scout" && !SCOUT_SEEN.has(c.id)) SCOUT_SEEN.set(c.id, o.tick);
    let early = 0;
    for (const t0 of SCOUT_SEEN.values()) if (t0 < 300) early++;
    if (early >= 2 || SCOUT_SEEN.size >= 3) SWARM = true;
  }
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
      // v19 r59c (bedah S5/S2): "standing and trading" kalah vs DUA
      // carrier — volley dobel kedua (reload 200) membunuh MBT 160hp
      // sebelum 3 shell MBT (reload 80, 37-43/hit) membunuh satu
      // carrier 90hp. Hit >=48 dari 2 carrier terpetakan = relokasi
      // wajib walau carrier dalam jangkauan meriam.
      const foeCarrierCount = new Set([...o.contacts.filter(c => c.kind === "missile").map(c => c.id), ...[...MEM.values()].filter(m => m.kind === "missile" && o.tick - m.tick <= 220).map(m => m.id)]).size;
      const cannotShootBack = !cm || dist(u.x, u.y, cm.x, cm.y) > FP * 26 || !segClear(u.x, u.y, cm.x, cm.y, (R.units[u.kind] || {}).eyeHeight || 5) || foeCarrierCount >= 2;
      const st0 = USTATE.get(u.id);
      if (st0 && cannotShootBack) { st0.relocateUntil = o.tick + 80; st0.hideIdx = (st0.hideIdx || 0) + 1; }
    }
    LAST_HP.set(u.id, u.hp);
  }
  assignRoles(o);
  const MBTS = o.units.filter(x => x.alive && x.kind === "mbt");
  const MBTS_BY_ID = MBTS.slice().sort((a, b) => a.id - b.id);
  const HIDER_U = o.units.find(x => x.alive && ROLES.get(x.id) === "hider") || null;
  if (!RACE_OVER && (o.tick >= 900 || o.units.some(x => x.alive && x.kind === "missile" && x.ammo < 6))) RACE_OVER = true;
  const focus = pickFocus(o);
  const centre = OBJS[CENTRE_IDX];
  const cState = o.objectives[CENTRE_IDX] || { owner: null, state: "empty" };
  const lead = o.score[SIDE] - o.score[1 - SIDE];
  const remaining = (R.maxTicks || 4800) - o.tick;
  const lockLead = remaining * SUM_W;
  const protectLead = o.tick > 1200 && lead > lockLead * 0.45;
  const fullHide = o.tick > 1200 && lead > lockLead * 0.75;
  const trailingLate = o.tick > 3400 && lead < 0;

  // enemy picture (lightened: one pass partitions the contacts)
  const foeMbts = [], foeHeavies = [], droneContacts = [], groundContacts = [];
  for (const c of o.contacts) {
    if (c.kind === "drone") droneContacts.push(c);
    else groundContacts.push(c);
    if (c.kind === "mbt") { foeMbts.push(c); foeHeavies.push(c); }
    else if (c.kind === "missile" || c.kind === "artillery") foeHeavies.push(c);
  }
  let phalanxCluster = false;
  if (foeMbts.length >= 2) {
    for (let i = 0; i < foeMbts.length && !phalanxCluster; i++)
      for (let j = i + 1; j < foeMbts.length; j++)
        if (dist(foeMbts[i].x, foeMbts[i].y, foeMbts[j].x, foeMbts[j].y) <= FP * 18) phalanxCluster = true;
  }
  // v19 r15: phalanx dari memori juga (city: gedung menyembunyikan MBT dari kontak sesaat)
  let foeMbtMem = 0, phalanxMemNearCentre = false;
  for (const m of MEM.values()) if (m.kind === "mbt" && o.tick - m.tick <= 500) { foeMbtMem++; if (dist(m.x, m.y, centre.x, centre.y) <= FP * 34) phalanxMemNearCentre = true; }
  const phalanx = foeHeavies.length >= 3 || foeMbtMem >= 3 || (!SAW_DRONE && o.tick > 300 && foeMbtMem >= 2);
  if (phalanx) ANTI3 = true; // v19 r29
  const phalanxAtCentre = phalanx && (foeHeavies.some(c => dist(c.x, c.y, centre.x, centre.y) <= FP * 34) || phalanxMemNearCentre);

  // missile-threat picture: carrier seen recently, or a missile hit taken lately
  let carrierMem = null;
  for (const m of MEM.values()) if (m.kind === "missile" && o.tick - m.tick <= 800) carrierMem = m;
  const missileThreat = !!carrierMem || o.tick - MISSILE_HIT_TICK <= 400;
  if (droneContacts.length) LAST_FOE_DRONE_TICK = o.tick;
  // drones cannot contest in S3 and MBT guns cannot hit them: only ground
  // contacts count as "in the centre" for eviction / push-in decisions
  const contactInCentre = groundContacts.some(c => dist(c.x, c.y, centre.x, centre.y) <= centre.radius + FP * 2);
  const centreContestedHidden = (cState.state === "contested" || (cState.owner !== null && cState.owner !== SIDE)) && !contactInCentre;
  const foeInOwnFlank = OWN_FLANK >= 0 && o.contacts.some(c => dist(c.x, c.y, OBJS[OWN_FLANK].x, OBJS[OWN_FLANK].y) <= OBJS[OWN_FLANK].radius + FP * 2);
  const ownFlankState = OWN_FLANK >= 0 ? o.objectives[OWN_FLANK] : null;
  // centre-denial: foe holds the centre and no active MBT of ours is near it
  const ourMbtNearCentre = MBTS.some(x => !(USTATE.get(x.id) || {}).retreat && dist(x.x, x.y, centre.x, centre.y) <= centre.radius + FP * 8);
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
  // lightened: sorted alive carriers + max lock per target, computed
  // once per tick (was re-filtered/re-sorted inside sort comparators
  // and per-unit branches)
  const CARRIERS = o.units.filter(x => x.alive && x.kind === "missile").sort((a, b) => a.id - b.id);
  const ourCarriersAlive = CARRIERS.length;
  const LOCKMAX = new Map();
  let ANYLOCKMAX = 0;
  for (const c of CARRIERS) {
    const lt = c.lockTicks || 0;
    if (lt > ANYLOCKMAX) ANYLOCKMAX = lt;
    if (c.lockTarget && lt > (LOCKMAX.get(c.lockTarget) || 0)) LOCKMAX.set(c.lockTarget, lt);
  }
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
  const foeDronesGone = SAW_DRONE && o.tick - LAST_FOE_DRONE_TICK > (RACE_OVER && ourDronesAlive >= 1 ? 150 : 300); // v19 r28
  const centreSafe = o.tick >= CENTRE_OPENS + ((o.tick - LAST_FOE_DRONE_TICK > 250 || !foeCarrierAlive) ? 0 : 100) && (foeDronesGone || !foeGroundNearCentre) && (ourDronesAlive > 0 || !foeCarrierAlive); // v19 r23
  // threat heavies incl. memory: contacts flicker behind terrain, and a
  // carrier that only respects visible heavies drifts into shell range
  // during the flicker (phalanx diagnosis). Bands: keep carriers outside
  // direct-fire range of mbt (30), scout (18), apc (14).
  const THREAT_HEAVIES = [];
  {
    const seen = [];
    const bandOf = (k) => k === "mbt" ? 34 : k === "scout" ? 20 : k === "apc" ? 16 : 0; // v19 r29: disiplin jarak >30 dari MBT
    for (const c of o.contacts) { const b = bandOf(c.kind); if (b) { const th = THREAT_POOL[THREAT_HEAVIES.length] || (THREAT_POOL[THREAT_HEAVIES.length] = {}); th.id = c.id; th.kind = c.kind; th.x = c.x; th.y = c.y; th.band = b; th.age = 0; THREAT_HEAVIES.push(th); seen.push(c.id); } }
    for (const m of MEM.values()) {
      if (seen.includes(m.id)) continue;
      const b = bandOf(m.kind); if (!b) continue;
      const age = o.tick - m.tick;
      if (age <= 170) { const th = THREAT_POOL[THREAT_HEAVIES.length] || (THREAT_POOL[THREAT_HEAVIES.length] = {}); th.id = m.id; th.kind = m.kind; th.x = Math.round(m.x + m.vx * age); th.y = Math.round(m.y + m.vy * age); th.band = b + Math.min(6, age * 0.03); th.age = age; THREAT_HEAVIES.push(th); }
    }
  }
  // shared carrier focus: kill the eyes, then carriers, then the sitter
  const carrierFocus = (() => {
    const vis = o.contacts;
    // id tie-breaks: full-HP ties must not flip with contact order (a flip
    // resets every carrier lock; v5 lost the drone race this way)
    const byHpId = (a, b) => (a.hpFrac - b.hpFrac) || (a.id - b.id);
    // v16: lock continuity first — the drone our carriers already lock
    // outranks a marginally weaker one (a focus flip resets every lock)
    const lockOf = (c) => LOCKMAX.get(c.id) || 0;
    // lightened: min-scans with the same ordering as the sorts
    // (byHpId = hpFrac then id; spotting drone = lock desc, then byHpId)
    const minBy = (pred) => { let best = null; for (const c of vis) { if (!pred(c)) continue; if (!best || c.hpFrac < best.hpFrac || (c.hpFrac === best.hpFrac && c.id < best.id)) best = c; } return best; };
    let spottingDrone = null, spLock = -1;
    for (const c of vis) {
      if (c.kind !== "drone") continue;
      if (!o.units.some(x => x.alive && dist(x.x, x.y, c.x, c.y) <= FP * 36)) continue;
      const lk = lockOf(c);
      if (!spottingDrone || lk > spLock || (lk === spLock && (c.hpFrac < spottingDrone.hpFrac || (c.hpFrac === spottingDrone.hpFrac && c.id < spottingDrone.id)))) { spottingDrone = c; spLock = lk; }
    }
    if (spottingDrone && foeCarrierAlive) return spottingDrone;
    const fc = minBy(c => c.kind === "missile");
    if (fc) return fc;
    const sitter = minBy(c => c.kind !== "drone" && dist(c.x, c.y, centre.x, centre.y) <= centre.radius + FP * 2);
    if (sitter) return sitter;
    const heavy = minBy(c => c.kind === "mbt" || c.kind === "artillery");
    if (heavy) return heavy;
    const apc = minBy(c => c.kind === "apc");
    if (apc) return apc;
    const drone = minBy(c => c.kind === "drone");
    if (drone) return drone;
    return minBy(() => true);
  })();
  // v17: shared split assignment (carrier id -> its drone target) so the
  // carriers and the drones agree on who watches whom. overwatch keeps
  // carrier1's split target visible, shadow keeps carrier2's.
  const SPLIT_BY_CARRIER = new Map();
  {
    const cs = CARRIERS;
    const vd = o.contacts.filter(c => c.kind === "drone").sort((a, b) => (a.hpFrac - b.hpFrac) || (a.id - b.id));
    if (foeCarrierAlive && vd.length) cs.forEach((c, i) => SPLIT_BY_CARRIER.set(c.id, vd[Math.min(i, vd.length - 1)]));
  }
  const droneFocusFor = (role) => {
    const cs = CARRIERS;
    // v18: redundant eyes on any invested lock (>=15) while the other
    // carrier has <15 building — one drone's evasion flicker must not
    // reset a lock a third built (v17 doubled only at 25/<5, so a
    // 20-tick split lock died with its single spotter). The split
    // volley resumes when both locks are shallow or both invested.
    const l0 = cs[0] ? (cs[0].lockTicks || 0) : 0, l1 = cs[1] ? (cs[1].lockTicks || 0) : 0;
    // v18 B2 flicker-aware redundancy: double the other carrier's
    // lock only when its own spotter is actually flickering (no
    // sightline or margin <2) and that lock leads ours by 5+. Blind
    // doubling at >=15 abandoned the split sightline and reset the
    // second lock (measured neutral); covering only real flicker
    // keeps the split volley and saves the invested lock.
    const spotterSees = (roleWanted, tgt) => {
      const d = o.units.find(x => x.alive && x.kind === "drone" && ROLES.get(x.id) === roleWanted);
      if (!d || !tgt) return false;
      return seesTarget(d.x, d.y, 40, tgt.x, tgt.y, tgt.kind || "drone", 36) &&
        effRangeTiles(36, d.x, d.y, tgt.x, tgt.y) - dist(d.x, d.y, tgt.x, tgt.y) / FP >= 2 &&
        sightClearance(d.x, d.y, 40, tgt.x, tgt.y, tgt.kind || "drone") >= 1.5;
    };
    if (role === "shadow" && cs[0] && l0 >= 8 && l0 > l1 + 3 && cs[0].lockTarget) {
      const t = o.contacts.find(c => c.id === cs[0].lockTarget);
      if (t && (t.kind === "drone" || !spotterSees("overwatch", t))) return t; // v19 r4
    }
    if (role === "overwatch" && cs[1] && l1 >= 8 && l1 > l0 + 3 && cs[1].lockTarget) {
      const t = o.contacts.find(c => c.id === cs[1].lockTarget);
      if (t && (t.kind === "drone" || !spotterSees("shadow", t))) return t; // v19 r4
    }
    if (role === "shadow" && cs[0] && l0 >= 25 && cs[0].lockTarget && (!cs[1] || l1 < 5)) {
      const t = o.contacts.find(c => c.id === cs[0].lockTarget);
      if (t) return t;
    }
    const c = role === "shadow" ? cs[1] : cs[0];
    return (c && SPLIT_BY_CARRIER.get(c.id)) || carrierFocus;
  };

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
    const cands = (u.kind === "missile" || gun.antiAir !== false) ? o.contacts : groundContacts;
    if (u.kind === "missile") {
      // v5: carriers lock drones too (1 missile = kill = blind enemy);
      // shared focus with sticky-lock preservation: never break a lock
      // that is 25+ ticks built for a marginally better target
      const lockNow = u.lockTicks || 0;
      const sticky = st.lockId ? o.contacts.find(c => c.id === st.lockId) : null;
      if (sticky) st.lockSeenTick = o.tick;
      // v16 split counter-battery: carrier1 owns the first spotting
      // drone, carrier2 the second, so both enemy drones die in one
      // volley (apex-armor 2215: foe split, our drones died t214/215;
      // our shared focus killed one). Assignment by sorted id is stable
      // across flicker ticks.
      const splitDrone = SPLIT_BY_CARRIER.get(u.id) || null;
      // v17 fragile-target bookkeeping: a lock that built 15+ and then
      // reset means this target's sightline is fragile (forest edge,
      // terrain flicker). Two resets on one target = switch early to
      // the next visible target instead of re-investing 50 ticks.
      if ((st.prevLockTicks || 0) >= 15 && lockNow <= 1 && st.prevLockId) {
        st.lockResets = st.lockResets || {};
        st.lockResets[st.prevLockId] = (st.lockResets[st.prevLockId] || 0) + 1;
      }
      if (lockNow >= 30 && st.lockId) { st.lockResets = st.lockResets || {}; st.lockResets[st.lockId] = 0; }
      st.prevLockTicks = lockNow; st.prevLockId = u.lockTarget || st.lockId || 0;
      const fragile = st.lockId && ((st.lockResets || {})[st.lockId] || 0) >= 2;
      let closeScout = null, closeScoutD = Infinity;
      for (const c of o.contacts) { if (c.kind !== "scout") continue; const d = dist(c.x, c.y, u.x, u.y); if (d <= FP * 16 && d < closeScoutD) { closeScoutD = d; closeScout = c; } }
      if (fragile && lockNow < 10) {
        // v17e: switch only to a target some friendly eye sees with
        // margin — in forest both targets flicker and switching on
        // resets alone ping-pongs the lock to death
        const alt = o.contacts.filter(c => c.id !== st.lockId && (c.kind === "drone" || c.kind === "missile" || c.kind === "mbt") &&
          o.units.some(x => x.alive && ((x.kind === "drone" && dist(x.x, x.y, c.x, c.y) / FP <= effRangeTiles(36, x.x, x.y, c.x, c.y) - 4 && sensorClear(x.x, x.y, c.x, c.y, 40, targetHOf(c.kind))) || (x.id === u.id && seesTarget(x.x, x.y, 5, c.x, c.y, c.kind, 18)))))
          .sort((a, b) => (a.hpFrac - b.hpFrac) || (a.id - b.id))[0];
        if (alt) { target = alt; st.lockId = alt.id; st.lockSeenTick = o.tick; st.lockResets[alt.id] = 0; }
      }
      // v19 r59c S6: scout mendekat = target lock prioritas sebelum
      // masuk deadzone (city: mulai lock 24-40 selagi scout di lorong,
      // LOS bangunan belum memutus). Lock >=25 yang berjalan tidak
      // dibuang. Scout <6 tile tidak dikunci (lock terbuang di
      // deadzone) — gerak tegak lurus membuka jarak dulu.
      if (!target && SWARM && lockNow < 25) {
        const scoutLockR = MAP.family === "city" ? 40 : 24;
        let swScout = null, swD = Infinity;
        for (const c of o.contacts) { if (c.kind !== "scout") continue; const d = dist(c.x, c.y, u.x, u.y); if (d >= FP * 6 && d <= FP * scoutLockR && d < swD) { swD = d; swScout = c; } }
        if (swScout) { target = swScout; st.lockId = swScout.id; st.lockSeenTick = o.tick; }
      }
      if (!target && splitDrone && lockNow === 0) { target = splitDrone; st.lockId = splitDrone.id; st.lockSeenTick = o.tick; } // v17g: never reset a building lock for split symmetry
      else if (!target && sticky && lockNow >= 1) target = sticky;
      else if (splitDrone) { target = splitDrone; st.lockId = splitDrone.id; st.lockSeenTick = o.tick; }
      else if (st.lockId && o.tick - (st.lockSeenTick || -9999) <= 25 && MEM.get(st.lockId)) {
        // v16 sticky through flicker: target left contacts <=25 ticks
        // ago; keep the lockId and close on its extrapolated position
        // instead of flipping to another target (midaspro 2208 g1 t186)
        const mm = MEM.get(st.lockId); const age = o.tick - mm.tick;
        target = { id: mm.id, kind: mm.kind, x: Math.round(mm.x + mm.vx * age), y: Math.round(mm.y + mm.vy * age), hpFrac: mm.hpFrac, ghost: true };
      }
      else if (closeScout && lockNow === 0) { target = closeScout; st.lockId = closeScout.id; st.lockSeenTick = o.tick; }
      else if (carrierFocus) { target = carrierFocus; st.lockId = carrierFocus.id; st.lockSeenTick = o.tick; }
      else if (sticky) target = sticky;
      else if (o.contacts.length) { let nd = Infinity; for (const c of o.contacts) { const d = dist(c.x, c.y, u.x, u.y); if (d < nd) { nd = d; target = c; } } st.lockId = target.id; st.lockSeenTick = o.tick; }
      // ammo discipline: with 1 missile left, only spend it on a kill
      // (drone/scout, or a hull one hit from death); else keep locking
      // for pressure but hold fire via st.holdFire
      st.holdFire = false;
      if (target && u.ammo === 1) {
        const effHp = (target.hpFrac / FP) * ((R.units[target.kind] || {}).hp || 100);
        const oneHitKill = target.kind === "drone" || target.kind === "scout" || effHp <= 62;
        const tgtHoldsCentre = dist(target.x, target.y, OBJS[CENTRE_IDX].x, OBJS[CENTRE_IDX].y) <= OBJS[CENTRE_IDX].radius + FP * 3;
        if (!oneHitKill && !(cState.owner === 1 - SIDE || o.tick > 2200 || tgtHoldsCentre) && !(ANTI3 && target.kind === "mbt")) {
          // v19 r17: jangan kunci lock selamanya — pulang resupply sampai >=4
          st.holdFire = true; st.resupplyTrip = true; st.retreat = true;
        } // v19 r32: anti-3MBT tembakkan missile terakhir
      }
      if (st.resupplyTrip && u.ammo >= (ANTI3 ? 2 : 4)) { st.resupplyTrip = false; st.retreat = false; } // v19 r50: anti-3MBT kembali bertarung dgn 2 missile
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
      for (const c of cands) { let s = c.hpFrac + (KIND_PENALTY[c.kind] ?? 8000) + dist(u.x, u.y, c.x, c.y) / FP * 200; if (ANTI3 && c.kind === "mbt" && CARRIERS.some(x => x.id !== u.id && x.lockTarget === c.id && (x.lockTicks || 0) >= 1)) s += 30000; if (SWARM && u.kind === "mbt" && c.kind === "scout" && dist(u.x, u.y, c.x, c.y) <= FP * 30) s -= 40000; if (s < bs) { bs = s; target = c; } } // v19 r29: stagger lock anti-3MBT; r59c S6: MBT crossfire scout dalam 30
    }

    // nearest enemy heavy / foe / drone (threat picture for this unit;
    // lightened: one pass over the contacts, same tie winners)
    let nearHeavy = null, nearHeavyD = Infinity;
    let nearFoe = null, nearFoeD = Infinity;
    let nearDrone = null, nearDroneD = Infinity;
    let foeHeavyNear = 0;
    for (const c of o.contacts) {
      const d = dist(u.x, u.y, c.x, c.y);
      if (c.kind === "drone") { if (d < nearDroneD) { nearDroneD = d; nearDrone = c; } }
      else if (d < nearFoeD) { nearFoeD = d; nearFoe = c; }
      if (c.kind === "mbt" || c.kind === "missile" || c.kind === "artillery") {
        if (d < nearHeavyD) { nearHeavyD = d; nearHeavy = c; }
        if (d <= FP * 26) foeHeavyNear++;
      }
    }
    // spotted proxy: an enemy drone within its sensor range likely sees us
    const droneSensor = (R.units.drone && R.units.drone.sensor) || FP * 36;
    if (nearDrone && nearDroneD <= droneSensor) st.spottedTicks = (st.spottedTicks || 0) + 1;
    else st.spottedTicks = 0;
    let ourMbtsNear = 0;
    for (const x of MBTS) if (dist(x.x, x.y, u.x, u.y) <= FP * 22) ourMbtsNear++;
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
      const lockFight = (u.lockTicks || 0) >= 25 && target && target.kind === "missile" && CARRIERS.some(x => x.id !== u.id);
      // v16: a blind carrier hit below half hp falls back at once —
      // its expo clock reads 0 (the spotting drone is outside its
      // 18-tile sensor) so v15's expo-gated retreat never fired and
      // blind sitters were eliminated in the centre
      const blindHit = ourDronesAlive === 0 && foeCarrierAlive && hpFrac < 0.5 && o.tick - (st.hitTick || -9999) < 120;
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
      const partnerAlive = MBTS.some(x => x.id !== u.id);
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
      if (u.kind === "missile" && st.resupplyTrip) {
        goal = dist(u.x, u.y, SPAWN[0], SPAWN[1]) < FP * 2.5 ? null : goField(u, SPAWN_FIELD, [SPAWN[0], SPAWN[1]]); // v19 r17
      } else if (u.kind === "missile" && u.ammo > 0) {
        let bestS = null, bestScore = Infinity;
        for (const s of STAGE_SPOTS) {
          let minD = 99;
          for (const sn of SENSORS) {
            const d = dist(s.x, s.y, sn.x, sn.y) / FP;
            if (d < minD) minD = d;
          }
          const base = -Math.min(minD, 40) + dist(u.x, u.y, s.x, s.y) / FP * 0.3;
          let seen = 0, sc = base;
          for (const sn of SENSORS) {
            const d = dist(s.x, s.y, sn.x, sn.y) / FP;
            if (d <= sn.range / FP && segClear(sn.x, sn.y, s.x, s.y, sn.eye, 5)) { seen++; sc = seen * 100 + base; if (sc >= bestScore) break; }
          }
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
      const mbtIdx = MBTS_BY_ID.findIndex(x => x.id === u.id);
      const lp = LINE_SPOTS[Math.min(1, Math.max(0, mbtIdx))] || SUPPORT_SPOT;
      if (nearHeavy && nearHeavyD < FP * 24) reverseOut = true;
      else goal = dist(u.x, u.y, lp.x, lp.y) > FP * 2 ? goField(u, FIELDS[CENTRE_IDX], [lp.x, lp.y]) : null;
    }
    else if (relocating) {
      // break the missile lock: park on a shadow spot the drone cannot see into
      const oi = role === "farmer" ? OWN_FLANK : CENTRE_IDX;
      const shSpots = shadowSpots(oi);
      let spots = shSpots.length ? shSpots : hideSpots(oi);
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
    else if (role === "hider" && ANTI3 && o.tick < 700 && OWN_FLANK >= 0 && !(o.objectives[OWN_FLANK] && o.objectives[OWN_FLANK].state === "held" && o.objectives[OWN_FLANK].owner === SIDE)) {
      // v19 r57: MBT mengamankan flank sendiri sejak awal (skor >0 + tunda
      // hill-lock) sementara carrier menjaga tekanan lock ke parker
      const ob = OBJS[OWN_FLANK];
      goal = dist(u.x, u.y, ob.x, ob.y) > ob.radius * 0.5 ? goField(u, FIELDS[OWN_FLANK], [ob.x, ob.y]) : null;
    } else if (role === "hider") {
      const hide = hideSpots(CENTRE_IDX)[0];
      const inCentre = dist(u.x, u.y, centre.x, centre.y) <= centre.radius;
      if (phalanxAtCentre && foeMbtMem <= 1 && (lead < -400 || (SWARM && lead < 0 && o.tick < 2000)) && hpFrac >= 0.55 && (st.expo || 0) < 30 && o.tick >= CENTRE_OPENS) { // v19 r50: kontes MBT hanya vs 1 MBT (vs 2 hull kalah tukar); r59c S6: swarm -> kontes tekanan sejak lead<0 sebelum t2000
        // v19 r19: kontes tekanan-skor — menyerahkan centre total membuat
        // keunggulan musuh tak terkejar (hill_locked). Masuk radius di tepi
        // sisi spawn: status contested menghentikan poin musuh; mundur
        // saat hp/expo menekan, ulangi.
        const dirA = angleTo(centre.x, centre.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
        const cxp = Math.round(centre.x + Math.cos(dirA) * centre.radius * 0.55), cyp = Math.round(centre.y + Math.sin(dirA) * centre.radius * 0.55);
        goal = dist(u.x, u.y, cxp, cyp) > FP * 1.6 ? goField(u, FIELDS[CENTRE_IDX], [cxp, cyp]) : null;
        if (hpFrac < 0.42) reverseOut = true;
      } else if (phalanxAtCentre) {
        // anti-phalanx survival: concede the centre, hold the offset firing
        // line on our side; a frontal 3v2 MBT duel loses the damage race
        const lp = LINE_SPOTS[0] || SUPPORT_SPOT;
        if (nearHeavy && nearHeavyD < FP * 34) reverseOut = true; // v19 r32
        else goal = dist(u.x, u.y, lp.x, lp.y) > FP * 2 ? goField(u, FIELDS[CENTRE_IDX], [lp.x, lp.y]) : null;
      } else if (o.tick < CENTRE_OPENS) {
        // v19 r51: sebelum centre buka, tahan garis tembak di luar radius —
        // MBT di dalam radius jadi umpan lock carrier musuh (nature S5)
        const lp0 = (foeCarrierAlive || foeMbtMem >= 2) ? (LINE_SPOTS[0] || hide) : hide; // v19 r58: 2+ MBT terdeteksi -> jangan duduk di radius
        goal = dist(u.x, u.y, lp0.x, lp0.y) > FP * 2 ? goField(u, FIELDS[CENTRE_IDX], [lp0.x, lp0.y]) : null;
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
        // v19 r51: masuk radius hanya bila carrier musuh mati / tertinggal / late game
        const spot = ((foeCarrierAlive && lead >= 0 && o.tick < 1100) || foeMbtMem >= 2) ? (LINE_SPOTS[0] || hide) : hide; // v19 r58
        if (dist(u.x, u.y, spot.x, spot.y) > FP * 1.6) goal = goField(u, FIELDS[CENTRE_IDX], [spot.x, spot.y]);
        else goal = null;
      }
      if (hpFrac < 0.3 && nearHeavy && nearHeavyD < FP * 24 && protectLead) reverseOut = true;
      // v19 r59h S6: duel MBT vs MBT musuh + drone spotter — mundur
      // menghadap musuh (armor depan 20, tetap menembak) bila kalah
      // balapan hp; duel diam di 17 tile kalah chip scout+shell
      if (SWARM && nearHeavy && nearHeavy.kind === "mbt" && nearHeavyD < FP * 30 && hpFrac < (nearHeavy.hpFrac / FP) - 0.05) reverseOut = true;
    } else if (role === "support") {
      // evict enemy farming our flank
      const flankThreat = foeInOwnFlank && !(ownFlankState && ownFlankState.owner === SIDE && ownFlankState.state === "held" && !o.contacts.some(c => dist(c.x, c.y, OBJS[OWN_FLANK].x, OBJS[OWN_FLANK].y) <= OBJS[OWN_FLANK].radius));
      if (flankThreat && !protectLead) st.evictUntil = o.tick + 200;
      const hiderUnit = HIDER_U;
      const hiderRelocating = hiderUnit && o.tick < ((USTATE.get(hiderUnit.id) || {}).relocateUntil || -1);
      if (o.tick < st.evictUntil && OWN_FLANK >= 0) {
        goal = goField(u, FIELDS[OWN_FLANK], [OBJS[OWN_FLANK].x, OBJS[OWN_FLANK].y]);
        if (!foeInOwnFlank && o.tick > st.evictUntil - 160) st.evictUntil = -1;
      } else if (hiderRelocating) {
        // cover the centre while the hider breaks the missile lock
        goal = goField(u, FIELDS[CENTRE_IDX], [centre.x, centre.y]);
        if (dist(u.x, u.y, centre.x, centre.y) <= centre.radius * 0.7) goal = null;
      } else if (carrierMem && o.tick - carrierMem.tick <= 600 && (o.tick - MISSILE_HIT_TICK <= 900 || SAW_MISSILE) && dist(u.x, u.y, carrierMem.x, carrierMem.y) > FP * 20 && hpFrac > 0.45 && (MBTS.length >= 2 || lead > 0) && !protectLead) {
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
      } else if (!carrierMem && o.tick - MISSILE_HIT_TICK <= 600 && hpFrac > 0.45 && (MBTS.length >= 2 || lead > 0) && !protectLead) {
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
        let mb = null, mbD = Infinity;
        for (const x of MBTS) { const d = dist(x.x, x.y, u.x, u.y); if (d < mbD) { mbD = d; mb = x; } }
        goal = mb ? goField(u, FIELDS[CENTRE_IDX], [mb.x, mb.y]) : goField(u, SPAWN_FIELD, [SPAWN[0], SPAWN[1]]);
      } else if (fullHide && nearFoe && nearFoeD < FP * 30) {
        const hs = hideSpots(OWN_FLANK)[1] || hideSpots(OWN_FLANK)[0];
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
          const shFoe = shadowSpots(FOE_FLANK);
          const spots = shFoe.length ? shFoe : hideSpots(FOE_FLANK);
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
      // v15: vs an MBT the firing point is 37 tiles — 34 still lets a
      // closing MBT enter its 30-tile gun range during our reload
      // (set 31: carriers died at 17-31 tiles from MBTs).
      // v18 tested a tighter firing ring (30); it cost nature
      // (carriers chased into enemy sightlines), so v17 rings stand.
      const fireDist = target && target.kind === "mbt" ? 38 : target && target.kind === "drone" ? 33 : target && target.kind === "missile" ? 32 : 34; // v19 r29
      const closeToFire = () => {
        // v17: aim the firing point at where the target will BE when
        // the lock completes, not where it is now — a moving target
        // walks out of the 40-tile ring during the 50-tick build.
        const m = MEM.get(target.id);
        const horizon = clamp(lockNeed - lockNow, 0, 40);
        const px = target.x + (m ? m.vx * horizon : 0), py = target.y + (m ? m.vy * horizon : 0);
        if (target.kind === "mbt") {
          // v19 r41: titik tembak lengket — tanpa ini pilihan titik berayun
          // antar sudut dan carrier bergetar di tempat (kota 1570942)
          if (lockNow >= lockNeed && tgtD > (gun.maxRange || FP * 40)) st.lockOor = (st.lockOor || 0) + 1; else st.lockOor = 0;
          if (st.lockOor > 200) { st.firePt = null; st.lockOor = 0; }
          const fp0 = st.firePt;
          if (fp0 && fp0.tid === target.id && o.tick - fp0.tick < 80 && dist(target.x, target.y, fp0.tx, fp0.ty) < FP * 6) {
            let minMbt0 = 99;
            for (const th of THREAT_HEAVIES) if (th.kind === "mbt") minMbt0 = Math.min(minMbt0, dist(fp0.x, fp0.y, th.x, th.y) / FP);
            const tt0 = tileOf(fp0.x, fp0.y);
            if (minMbt0 >= 33 && tt0[0] >= 1 && tt0[1] >= 1 && tt0[0] < W - 1 && tt0[1] < H - 1 && PASS[tt0[1] * W + tt0[0]]) return (st.fireField && st.fireFieldKey === tt0[0] + "," + tt0[1]) ? goField(u, st.fireField, [fp0.x, fp0.y]) : goToPoint(u, FIELDS[CENTRE_IDX], [fp0.x, fp0.y]); // v19 r43
          }
          // v19 r30: titik tembak sadar-band — cari titik 36-40 dari target
          // yang >=36 dari SEMUA MBT musuh (deadlock bridge: titik tunggal
          // selalu di dalam band MBT tetangga, carrier tak pernah menembak)
          let best = null, bestScore = Infinity, bestSegPen = 0;
          const baseA = angleTo(px, py, u.x, u.y) / FULL * 2 * Math.PI + (role === "carrier2" ? 0.52 : -0.52);
          for (let k = 0; k < 16; k++) for (const rad of [36, 38, 40]) {
            const a = baseA + (k / 16) * 2 * Math.PI;
            const cx2 = Math.round(px + Math.cos(a) * FP * rad), cy2 = Math.round(py + Math.sin(a) * FP * rad);
            const t = tileOf(cx2, cy2);
            if (t[0] < 1 || t[1] < 1 || t[0] >= W - 1 || t[1] >= H - 1 || !PASS[t[1] * W + t[0]]) continue;
            let minMbt = 99;
            for (const th of THREAT_HEAVIES) if (th.kind === "mbt") minMbt = Math.min(minMbt, dist(cx2, cy2, th.x, th.y) / FP);
            const bandPen = minMbt < 36 ? (36 - minMbt) * (lockNow >= lockNeed ? ((st.lockOor || 0) > 150 ? 4 : 8) : 30) : 0; // v19 r58: lock selesai -> terima band lebih sempit demi tembakan
            // v19 r36: bonus armor — rel thd heading MBT: >=120 belakang (66), 60-120 samping (60), <60 depan (50)
            let armorBonus = 0;
            if (target.heading !== undefined) {
              const toPt = Math.atan2(cy2 - target.y, cx2 - target.x);
              const hd = target.heading / FULL * 2 * Math.PI;
              let rel = Math.abs(toPt - hd) % (2 * Math.PI); if (rel > Math.PI) rel = 2 * Math.PI - rel;
              armorBonus = rel >= 2.09 ? -14 : rel >= 1.05 ? -8 : 0;
            }
            let segPen = 0;
            const segSteps = Math.max(4, Math.round(dist(u.x, u.y, cx2, cy2) / FP));
            for (let q = 1; q < segSteps; q++) { const sx = Math.round((u.x + (cx2 - u.x) * q / segSteps) / FP), sy = Math.round((u.y + (cy2 - u.y) * q / segSteps) / FP); if (sx < 0 || sy < 0 || sx >= W || sy >= H || !PASS[sy * W + sx]) { segPen = 100; break; } } // v19 r40: sampel tiap tile — titik di balik bangunan membuat hull tersangkut
            const shellPen = segClear(cx2, cy2, px, py, 5, 3) ? 0 : 60; // v19 r42: jalur shell harus bersih
            const sc = dist(u.x, u.y, cx2, cy2) / FP + bandPen + Math.abs(rad - 38) * 0.5 + armorBonus + segPen + shellPen;
            if (sc < bestScore) { bestScore = sc; best = [cx2, cy2]; bestSegPen = segPen; }
          }
          if (best) { st.firePt = { x: best[0], y: best[1], tick: o.tick, tid: target.id, tx: target.x, ty: target.y }; const bt = tileOf(best[0], best[1]); const key = bt[0] + "," + bt[1];
            if (bestSegPen > 0) { if (st.fireFieldKey !== key && o.tick - (st.fireFieldTick || -999) >= 30) { const ut = tileOf(u.x, u.y); st.fireField = bfsFieldWindow(bt[0], bt[1], ut[0], ut[1], 14); st.fireFieldKey = key; st.fireFieldTick = o.tick; } if (st.fireField) return goField(u, st.fireField, best); }
            return goToPoint(u, FIELDS[CENTRE_IDX], best); } // v19 r43: field hanya bila segmen terhalang
        }
        const dirA = angleTo(px, py, u.x, u.y) / FULL * 2 * Math.PI + (target.kind === "mbt" ? (role === "carrier2" ? 0.52 : -0.52) : 0);
        const ax = Math.round(px + Math.cos(dirA) * FP * fireDist), ay = Math.round(py + Math.sin(dirA) * FP * fireDist);
        return goToPoint(u, FIELDS[CENTRE_IDX], [ax, ay]);
      };
      const wantClose = target && tgtD > FP * (fireDist + 2) && u.ammo > 0;
      const lockHeld = target && lockNow >= lockNeed && tgtD <= (gun.maxRange || FP * 40) && tgtD >= (gun.minRange || 0);
      // v14: drone-proximity exposure. The LOS model misses engine locks
      // on city maps (set 25 g2: lock built 164 ticks on a carrier our
      // model called hidden); an enemy drone inside its 36 sensor for
      // 22+ ticks counts as exposure for evasion/retreat purposes.
      const expoEff = Math.max(expo, (foeCarrierAlive && nearDrone && nearDroneD <= FP * 36) ? (st.spottedTicks || 0) : 0);
      // v19 r59c S6: scout di deadzone (<8) — carrier (speed 3) tidak
      // bisa membuka jarak lurus dari scout (speed 6). Gerak tegak
      // lurus thd garis scout-MBT musuh: membuka jarak ke >=9 sambil
      // memutus garis tembak MBT dan memberi MBT kita sudut crossfire.
      let swarmScout = null, swarmScoutD = Infinity;
      if (SWARM) for (const c of o.contacts) { if (c.kind !== "scout") continue; const d = dist(c.x, c.y, u.x, u.y); if (d < swarmScoutD) { swarmScoutD = d; swarmScout = c; } }
      // v19 r59h S6: lock ke scout hampir selesai tetapi scout masuk
      // <9 — mundur pendek ke ring 14 sisi-spawn agar lock selesai
      // di >=6 dan missile bisa ditembakkan (lock selesai di
      // deadzone = 0 tembakan, 1466213)
      if (SWARM && target && target.kind === "scout" && lockNow >= 30 && u.ammo > 0 && !aboutToFire && tgtD < FP * 9) {
        const dirA = angleTo(target.x, target.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
        goal = moveToPt(u, st, o.tick, [Math.round(target.x + Math.cos(dirA) * FP * 14), Math.round(target.y + Math.sin(dirA) * FP * 14)]);
      } else if (SWARM && swarmScout && swarmScoutD < FP * 8 && !aboutToFire) {
        const foeMbt = foeHeavies.find(c => c.kind === "mbt") || bandThreat;
        const axisA = foeMbt ? angleTo(swarmScout.x, swarmScout.y, foeMbt.x, foeMbt.y) / FULL * 2 * Math.PI : angleTo(swarmScout.x, swarmScout.y, u.x, u.y) / FULL * 2 * Math.PI;
        const awayA = angleTo(swarmScout.x, swarmScout.y, u.x, u.y) / FULL * 2 * Math.PI;
        // pilih sisi tegak lurus yang menjauhi MBT musuh
        let bestP = null, bestPS = -Infinity;
        for (const sgn of [1, -1]) {
          const pa = axisA + sgn * Math.PI / 2;
          const px = Math.round(u.x + Math.cos(pa) * FP * 9 + Math.cos(awayA) * FP * 3), py = Math.round(u.y + Math.sin(pa) * FP * 9 + Math.sin(awayA) * FP * 3);
          const t = tileOf(px, py);
          if (t[0] < 1 || t[1] < 1 || t[0] >= W - 1 || t[1] >= H - 1 || !PASS[t[1] * W + t[0]]) continue;
          const dMbt = foeMbt ? dist(px, py, foeMbt.x, foeMbt.y) / FP : 40;
          const dScout = dist(px, py, swarmScout.x, swarmScout.y) / FP;
          const sc = Math.min(dScout, 14) * 2 + Math.min(dMbt, 40);
          if (sc > bestPS) { bestPS = sc; bestP = [px, py]; }
        }
        goal = bestP ? moveToPt(u, st, o.tick, bestP) : [Math.round(u.x + Math.cos(awayA) * FP * 12), Math.round(u.y + Math.sin(awayA) * FP * 12)];
      } else if (SWARM && swarmScout && swarmScoutD < FP * 21 && swarmScoutD >= FP * 8 && lockNow < 25 && !aboutToFire && !(target && target.id === swarmScout.id && lockNow >= 10)) {
        // v19 r59c S6: jaga >=21 tile dari scout (di luar gun scout
        // 18 + margin) selagi lock belum terinvestasi
        const dirA = angleTo(swarmScout.x, swarmScout.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
        goal = moveToPt(u, st, o.tick, [Math.round(swarmScout.x + Math.cos(dirA) * FP * 24), Math.round(swarmScout.y + Math.sin(dirA) * FP * 24)]);
      } else if (target && tgtD < FP * 10) {
        // inside missile min-range band: back out to firing distance
        // (phalanx diagnosis: carrier closed to 5 tiles, lock built to 84,
        // could not fire below minRange 6, died point-blank)
        // v15: 12 tiles with a lateral offset (set 36 g2: straight 9-tile
        // back-outs oscillated at 2-7 tiles from the enemy carrier for
        // 3000 ticks and the lock never completed).
        const away = angleTo(target.x, target.y, u.x, u.y) / FULL * 2 * Math.PI;
        const lat = (u.id % 2 === 0) ? 1 : -1;
        goal = [Math.round(u.x + Math.cos(away) * FP * 12 - Math.sin(away) * FP * 5 * lat), Math.round(u.y + Math.sin(away) * FP * 12 + Math.cos(away) * FP * 5 * lat)];
      } else if (target && target.kind === "drone" && lockNow >= 1 && u.ammo > 0 && !(bandThreat && bandThreat.kind === "mbt" && bandThreatD < FP * 30 && lockNow < 35)) {
        // v16 race posture: while a drone lock builds, close to the
        // 28-tile firing point and hold it — expo evasion and centre
        // staging wait until the shot is away (v15 locks completed at
        // 41-73 tiles and reset unfired in 53% of completions)
        // kite band: back out when the spotter closes inside 22 (it
        // is painting us for its carriers), close when beyond 28
        if (tgtD > FP * 36) goal = closeToFire();
        else if (tgtD < FP * 30) { const dirA = angleTo(target.x, target.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI; goal = goToPoint(u, FIELDS[CENTRE_IDX], [Math.round(target.x + Math.cos(dirA) * FP * 34), Math.round(target.y + Math.sin(dirA) * FP * 34)]); }
        else goal = null;
      } else if (lockHeld && ourDronesAlive > 0 && u.reload <= 12) {
        // v17: lock complete and in range — hold the firing position
        // through the reload wait. v16 let expo evasion walk the
        // carrier off its firing tile here; one invisible tick reset
        // the lock unfired (58% of v16 completions).
        goal = null;
      } else if (!partnerCarrier && FCARRIERS.length >= 2 && threatD < FP * 26 && !aboutToFire) {
        // v19 r51: carrier tunggal vs 2 carrier musuh — jaga jarak 34 (duel
        // lock 1v2 di 15 tile kalah; nature S5 1675671)
        // v19 r59c: titik kite maximin thd KEDUA carrier (r58 hanya
        // menjauhi yang terdekat; titik 34 dari carrier A bisa 18
        // dari carrier B), bonus titik tak terlihat sensor
        let bestK = null, bestKS = -Infinity;
        const baseA = angleTo(threat.x, threat.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
        for (const off of [-0.9, -0.45, 0, 0.45, 0.9]) for (const rad of [34, 38]) {
          const kx = Math.round(threat.x + Math.cos(baseA + off) * FP * rad), ky = Math.round(threat.y + Math.sin(baseA + off) * FP * rad);
          const t = tileOf(kx, ky);
          if (t[0] < 1 || t[1] < 1 || t[0] >= W - 1 || t[1] >= H - 1 || !PASS[t[1] * W + t[0]]) continue;
          let minD = 99;
          for (const c of FCARRIERS) minD = Math.min(minD, dist(kx, ky, c.x, c.y) / FP);
          const seenK = SENSORS.some(sn => seesTarget(sn.x, sn.y, sn.eye, kx, ky, "missile", sn.range / FP));
          const sc = Math.min(minD, 40) * 2 + (seenK ? 0 : 25) - dist(u.x, u.y, kx, ky) / FP * 0.3;
          if (sc > bestKS) { bestKS = sc; bestK = [kx, ky]; }
        }
        goal = bestK ? moveToPt(u, st, o.tick, bestK) : moveToPt(u, st, o.tick, [Math.round(threat.x + Math.cos(baseA) * FP * 34), Math.round(threat.y + Math.sin(baseA) * FP * 34)]);
      } else if (ANTI3 && foeMbtMem <= 1 && o.tick >= CENTRE_OPENS && o.tick < 2400 && hpFrac >= 0.65 && u.ammo >= 1 && lockNow < 25 && cState.owner !== SIDE && (st.expo || 0) < 25 && partnerCarrier && dist(partnerCarrier.x, partnerCarrier.y, centre.x, centre.y) > centre.radius && o.tick - (st.contestOutTick || -9999) > 150) {
        // v19 r37: contest hanya vs 1 MBT, oleh carrier non-penembak, tepi
        // radius 0,9; mundur hp<0,65 / MBT<32 / 200 tick (vs 2 MBT carrier
        // mati sebelum poin cukup tertahan — kota 837839)
        const dirA = angleTo(centre.x, centre.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
        const inR = dist(u.x, u.y, centre.x, centre.y) <= centre.radius;
        if (inR && !st.contestSince) st.contestSince = o.tick;
        if (!inR) st.contestSince = 0;
        const nearMbt = bandThreat && bandThreat.kind === "mbt" ? bandThreatD : 9999;
        if (inR && (hpFrac < 0.65 || o.tick - (st.contestSince || o.tick) > 200 || nearMbt < FP * 32)) { st.contestOutTick = o.tick; st.contestSince = 0; goal = goToPoint(u, FIELDS[CENTRE_IDX], [Math.round(centre.x + Math.cos(dirA) * FP * 36), Math.round(centre.y + Math.sin(dirA) * FP * 36)]); }
        else goal = goField(u, FIELDS[CENTRE_IDX], [Math.round(centre.x + Math.cos(dirA) * centre.radius * 0.9), Math.round(centre.y + Math.sin(dirA) * centre.radius * 0.9)]);
      } else if (bandThreat && bandThreat.kind === "mbt" && bandThreatD < FP * 48 && lockNow < lockNeed && !aboutToFire && (() => { const mm = MEM.get(bandThreat.id); return mm && (mm.vx * (u.x - bandThreat.x) + mm.vy * (u.y - bandThreat.y)) > 0; })()) {
        // v19 r41: MBT maju menutup jarak — mundur ke 46 sebelum masuk band
        // (carrier 3,0 kalah cepat dari MBT 3,5; mundur di 17 sudah terlambat)
        const dirA = angleTo(bandThreat.x, bandThreat.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
        goal = moveToPt(u, st, o.tick, [Math.round(bandThreat.x + Math.cos(dirA) * FP * 46), Math.round(bandThreat.y + Math.sin(dirA) * FP * 46)]); // v19 r44
      } else if (target && lockNow >= 1 && ourDronesAlive > 0 && u.ammo > 0 && tgtD > FP * 38 && (expoEff < 30 || lockNow >= 25) && !(bandThreat && bandThreat.kind === "mbt" && bandThreatD < FP * 30 && lockNow < 35)) {
        // v17f: closing from lock 1 must not ignore a building enemy
        // lock on us — at expo 30+ with a shallow lock, evasion below
        // wins the race more often than the close does (nature).
        // v17: close from the first lock tick for every target kind.
        // Carrier speed closes ~5 tiles per lock build, so a carrier
        // starting outside the ring at lock 35 arrives after the
        // completion window and the lock resets unfired.
        goal = closeToFire();
      } else if (bandThreat && bandThreat.kind === "mbt" && bandThreatD < FP * 24 && !aboutToFire) {
        // v19 r40: jauh di dalam band MBT — mundur ke 44 arah spawn dulu
        const dirA = angleTo(bandThreat.x, bandThreat.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
        goal = moveToPt(u, st, o.tick, [Math.round(bandThreat.x + Math.cos(dirA) * FP * 44), Math.round(bandThreat.y + Math.sin(dirA) * FP * 44)]); // v19 r44
      } else if (target && target.kind === "mbt" && lockNow >= 1 && u.ammo > 0 && bandThreat && bandThreat.kind === "mbt" && bandThreatD < FP * 42 && tgtD <= FP * 44) {
        goal = closeToFire(); // v19 r39: kite MBT mendekat — diam di <42 = mati (MBT 3,5 > carrier 3,0; kota 837839)
      } else if (target && lockNow >= 44 && u.ammo > 0 && ourDronesAlive > 0 && tgtD <= (gun.maxRange || FP * 40)) { // v19 r40: ammo 0 -> resupply, jangan diam
        goal = null; // shot seconds away: hold still through completion
      } else if (u.ammo === 0) {
        goal = dist(u.x, u.y, SPAWN[0], SPAWN[1]) < FP * 2.5 ? null : goField(u, SPAWN_FIELD, [SPAWN[0], SPAWN[1]]); // v19 r35: ammo habis -> resupply, lock tak berguna
      } else if (target && lockNow >= lockNeed && tgtD > (gun.maxRange || FP * 40) && u.ammo > 0) {
        goal = closeToFire(); // v19 r38: titik tembak tercek PASS (titik mentah bisa di sungai)
      } else if (wantClose && lockNow >= 35 && tgtD <= FP * 52 && !(bandThreat && bandThreat.kind === "mbt" && bandThreatD < FP * 34 && !aboutToFire && lockNow < lockNeed)) { // v19 r30: lock selesai di luar jangkauan -> tutup jarak, band kalah
        goal = closeToFire();
      } else if (inBand && !aboutToFire) {
        // inside a direct-fire keep-out band (memory-inclusive): drive to
        // band+3 from the threat, toward our spawn. Holding position for a
        // flickering lock inside MBT range is how carriers died at 10-20
        // tiles in the phalanx trace.
        const dirA = angleTo(bandThreat.x, bandThreat.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
        const keepD = bandThreat.kind === "mbt" ? bandThreat.band + 10 : bandThreat.band + 3; // v19 r39: mundur MBT ke 44
        const kx = Math.round(bandThreat.x + Math.cos(dirA) * FP * keepD);
        const ky = Math.round(bandThreat.y + Math.sin(dirA) * FP * keepD);
        const t = tileOf(kx, ky);
        if (t[0] >= 0 && t[1] >= 0 && t[0] < W && t[1] < H && PASS[t[1] * W + t[0]]) goal = moveToPt(u, st, o.tick, [kx, ky]); // v19 r44
        else { const away = angleTo(bandThreat.x, bandThreat.y, u.x, u.y) / FULL * 2 * Math.PI; goal = [Math.round(u.x + Math.cos(away) * FP * 9), Math.round(u.y + Math.sin(away) * FP * 9)]; }
        if (bandThreatD < FP * 16) reverseOut = false;
      } else if (foeCarrierAlive && ((expoEff >= 16 || (expoEff >= 12 && expoEff > lockNow + 5) || (expoEff >= 6 && nearDrone && nearDroneD <= FP * 22 && lockNow < expoEff)) || o.tick < (st.relocateUntil || -1)) && !aboutToFire) { // v19 r27: spotter point-blank -> putus LOS segera
        // lock evasion: break enemy LOS before their 50-tick lock completes
        const pool = inCentre ? CENTRE_SHADOW_IN : EVADE_POOL;
        let best = null, bestScore = Infinity;
        for (const s of pool) {
          // v17l: with a completed lock waiting on reload, evade
          // inside the 40 ring — drifting out of range wastes the lock
          // v18: 500 lost to the 1000 unseen bonus, so the carrier
          // picked an unseen out-of-range spot and the completed lock
          // died unfired; 2500 keeps every in-range spot ahead.
          const rangePen = lockNow >= lockNeed && target && dist(s.x, s.y, target.x, target.y) > FP * 38 ? 2500 : 0;
          const cheap = dist(u.x, u.y, s.x, s.y) / FP + rangePen;
          if (cheap >= bestScore) continue; // seen only adds 1000
          const seen = SENSORS.some(sn => seesTarget(sn.x, sn.y, sn.eye, s.x, s.y, "missile", sn.range / FP));
          const sc = cheap + (seen ? 1000 : 0);
          if (sc < bestScore) { bestScore = sc; best = s; }
        }
        if (best && bestScore < 1000) goal = goToPoint(u, FIELDS[CENTRE_IDX], [best.x, best.y]);
        else if (nearDrone) { const away = angleTo(nearDrone.x, nearDrone.y, u.x, u.y) / FULL * 2 * Math.PI; goal = [Math.round(u.x + Math.cos(away) * FP * 12), Math.round(u.y + Math.sin(away) * FP * 12)]; }
        else if (threat) { const away = angleTo(threat.x, threat.y, u.x, u.y) / FULL * 2 * Math.PI; goal = [Math.round(u.x + Math.cos(away) * FP * 10), Math.round(u.y + Math.sin(away) * FP * 10)]; }
      } else if (wantClose) {
        // v14: pre-close from the first lock tick (any target kind) so
        // the carrier is inside 40 when the 50-tick lock completes.
        goal = closeToFire();
      } else if (target && lockNow >= 20 && tgtD <= (gun.maxRange || FP * 40)) {
        goal = null; // hold the firing position; the shot is seconds away
      } else if (ourDronesAlive === 0) {
        // self-spot mode: own sensor is 18, so hunt inside that band
        // v12: distinct, rotating shadow spots per carrier. Set 20 game 1
        // both blind carriers stacked on CENTRE_SHADOW_IN[0] at (66,68)
        // and sat there 600+ ticks while the enemy drone spotted them and
        // their carriers shot them down (hits t743/t799/t1001/t1458).
        // A blind carrier is still visible to a live enemy drone: keep
        // moving between spots, and relocate at once on any hp drop.
        const carrierIdx = CARRIERS.findIndex(x => x.id === u.id);
        const blindSpot = (pool) => {
          if (!pool || !pool.length) return null;
          const hitRecent = o.tick - (st.hitTick || -9999) < 80;
          // v16: re-pick only when the current spot is actually seen by
          // a current sensor (or hit); v15 re-picked every 140 ticks
          // and walked blind sitters across open ground into locks
          if (!st.cSpot || hitRecent || o.tick >= (st.cSpotUntil || 0) || ((st.expo || 0) >= (ourDronesAlive === 0 ? 3 : 6) && o.tick - (st.lastSpotPick || -99) >= (ourDronesAlive === 0 ? 6 : 12))) { st.lastSpotPick = o.tick; // v19 r19: buta rotasi lebih awal
            // v18: blind spot rotation at expo 15 (was 25) — travel
            // to the next shadow spot takes 10-20 visible ticks, so
            // rotating at 25 let the enemy lock complete at 50
            // mid-transit; 15 leaves a full reset margin
            // v19 r8: prefilter — hitung base semua spot (murah), uji LOS hanya 10 base terbaik
            const cand = [];
            const partnerC = CARRIERS.find(x => x.id !== u.id);
            for (let pi = 0; pi < pool.length; pi++) {
              const s = pool[pi];
              let minD = 99;
              for (let si2 = 0; si2 < SENSORS.length; si2++) {
                const d = dist(s.x, s.y, SENSORS[si2].x, SENSORS[si2].y) / FP;
                if (d < minD) minD = d;
              }
              const moveBonus = hitRecent ? -dist(u.x, u.y, s.x, s.y) / FP * 1.5 : 0;
              const pd = partnerC ? dist(s.x, s.y, partnerC.x, partnerC.y) / FP : 99;
              const pairBonus = (pd >= 7 && pd <= 18) ? -10 : 0;
              const base = -Math.min(minD, 40) + moveBonus + pairBonus + dist(u.x, u.y, s.x, s.y) / FP * 0.7 + ((pi === carrierIdx % pool.length) ? -5 : 0);
              cand.push({ s, base: base + (minD >= 30 ? -18 : 0) + (ourDronesAlive === 0 && partnerC && pd > 24 ? 60 : 0), minD }); // v19 r19: buta wajib berpasangan <=24
            }
            const foeDroneRecent = o.tick - LAST_FOE_DRONE_TICK <= 300 || ourDronesAlive === 0; // v19 r19: buta penuh selalu deep
            const ctr = OBJS[CENTRE_IDX];
            const deep = foeDroneRecent ? cand.filter(c => c.minD >= (ourDronesAlive === 0 ? 28 : 24) && dist(c.s.x, c.s.y, ctr.x, ctr.y) >= FP * (ourDronesAlive === 0 ? 24 : 20)) : []; // v19 r28
            const pool2 = deep.length >= 3 ? deep : cand; // v19 r10: buta vs drone hidup -> jauh dari centre (>=20) + shadow dalam
            pool2.sort((a, b) => a.base - b.base);
            let bestS = null, bestScore = Infinity;
            const testN = Math.min(10, pool2.length);
            for (let ci = 0; ci < testN; ci++) {
              const { s, base } = pool2[ci];
              let seen = 0;
              for (let si2 = 0; si2 < SENSORS.length; si2++) {
                const sn = SENSORS[si2];
                if (seesTarget2(sn.x, sn.y, sn.eye, s.x, s.y, "missile", sn.range / FP, dist(s.x, s.y, sn.x, sn.y) / FP)) { seen++; break; }
              }
              const sc = seen * 100 + base;
              if (sc < bestScore) { bestScore = sc; bestS = s; }
              if (seen === 0) break; // base terbaik yang tak terlihat = pemenang
            }
            if (!bestS && pool2.length) bestS = pool2[0].s;
            st.cSpot = bestS || pool[carrierIdx % pool.length];
            st.cSpotUntil = o.tick + (ourDronesAlive === 0 || o.tick - LAST_FOE_DRONE_TICK <= 200 ? 55 : 140); // v19 r19
          }
          return st.cSpot;
        };
        const partnerLockOnDrone = target && target.kind === "drone" ? CARRIERS.reduce((mx, x) => x.id !== u.id && x.lockTarget === target.id ? Math.max(mx, x.lockTicks || 0) : mx, 0) : 0;
        if (target && target.kind === "drone" && partnerLockOnDrone >= 10 && lockNow < partnerLockOnDrone) {
          // v17l: partner is duelling this drone — do not both close
          // into the enemy carriers' locks. Contest shadow instead;
          // the partner's lock keeps sideSees pressure on the drone.
          const s3 = blindSpot(BLIND_POOL);
          goal = s3 ? goToPoint(u, FIELDS[CENTRE_IDX], [s3.x, s3.y]) : null;
        } else
        if (target && target.kind === "drone" && foeCarrierAlive && lockNow < 40 && partnerLockOnDrone < 40 && (expo >= 3 || tgtD > FP * 14 || (partnerLockOnDrone >= 20 && lockNow < 15))) { // v19 r11: buta tidak duel drone (drone spot 36 vs sensor kita 18, balapan lock selalu kalah)
          // v18: the located-carrier gate (FCARRIERS within 42) went
          // false whenever carrier memory aged out, so a blind carrier
          // held the ring and died to a lock it was losing by 20+
          // ticks (hanya-kita-buta 4W-38L). Break on the race itself:
          // losing by 12+ with a shallow lock, reset theirs and
          // re-engage; a committed ring duel needs a winnable race.
          // v17b: a blind carrier that breaks LOS at expo 8 never
          // locks the drone and gets farmed (blind mirror 42-91
          // eliminations). Commit to the ring duel inside 24 tiles;
          // break LOS only when too far to reach the ring before
          // their lock completes, when the partner holds the lock,
          // or when their shot is imminent and ours is shallow.
          // v16: a blind carrier closing on a guarded drone dies: the
          // drone (sensor 36) started the enemy lock long before our
          // 18-tile self-spot could start ours (seed 523652: carrier
          // killed t678 while its drone lock completed t663). Break
          // LOS instead; the drone must reposition and the enemy lock
          // resets while the partner carrier keeps our lock alive.
          // Pool includes stage spots: centre shadow spots are hidden
          // from ring-distance drones but a close drone sees over the
          // cover (parallax), so score against actual sensors.
          const s = blindSpot(BLIND_POOL);
          goal = s ? goToPoint(u, FIELDS[CENTRE_IDX], [s.x, s.y]) : null;
        } else if (target && target.kind === "missile" && ((expo > lockNow + 5 && lockNow < 40 && !CARRIERS.some(x => x.id !== u.id)) || (expo > lockNow + 16 && lockNow < 35) || (o.tick - LAST_FOE_DRONE_TICK <= 150 && expo >= 6 && lockNow < 30))) { // v19 r11
          // v18: a paired blind carrier losing the race by 16+ also
          // breaks — trading into a sighted lock race loses by
          // elimination even 2v2; the partner's lock keeps pressure.
          // v17m: losing the lock race — break LOS and re-engage
          // instead of trading into a mutual-elimination draw
          // v16 lone-carrier evasion: a 1v2 blind duel trades our last
          // carrier for one enemy carrier and loses by elimination;
          // break LOS and keep scoring from shadow spots instead
          const s = blindSpot(BLIND_POOL);
          goal = s ? goToPoint(u, FIELDS[CENTRE_IDX], [s.x, s.y]) : null;
        } else if (target) {
          // v15: hold a 12-16 tile ring around the located target and
          // hold still inside it. Set 36 g2 our carrier chased the
          // target point, sat at 2-7 tiles (below/near minRange 6) and
          // its lock reset at 10-46 ticks for 3000 ticks; a still
          // carrier at 12-16 with own-sensor LOS completes the lock.
          // v17: ring-holding only works with a real own-sensor
          // sightline. Forest shrinks the 18-tile sensor x0.85 per
          // tile and buildings block it outright, so a blind carrier
          // parked at 14 tiles behind cover builds no lock at all
          // (set 53: 429 blocked ticks, 0 shots). Pick the nearest
          // ring point that actually sees the target, then hold.
          if (target.kind === "drone" && tgtD > FP * 24 && expo >= 25) {
            // v17b: chasing a far drone walks 120+ ticks inside its
            // 36 sensor while its carriers lock us. Contest the
            // centre shadow instead and let the drone come to us.
            const s2 = blindSpot(BLIND_POOL);
            goal = s2 ? goToPoint(u, FIELDS[CENTRE_IDX], [s2.x, s2.y]) : null;
          } else {
          const selfSees = seesTarget(u.x, u.y, spec.eyeHeight || 5, target.x, target.y, target.kind || "missile", 18);
          const losRingPt = () => {
            // v17g: tightest ring with a sightline wins — fewer forest
            // tiles on the line means the lock survives target drift.
            // lightened: test candidates in ascending score order and
            // stop at the first visible one (same winner as the full
            // scan: minimum score, earliest candidate on ties).
            const cxs = [], cys = [], csc = [];
            for (let k = 0; k < 12; k++) for (const rad of [10, 12, 14, 16]) {
              const a = (k / 12) * 2 * Math.PI + (st.hideIdx || 0) * 0.4;
              const px = Math.round(target.x + Math.cos(a) * FP * rad), py = Math.round(target.y + Math.sin(a) * FP * rad);
              const t = tileOf(px, py);
              if (t[0] < 1 || t[1] < 1 || t[0] >= W - 1 || t[1] >= H - 1 || !PASS[t[1] * W + t[0]]) continue;
              cxs.push(px); cys.push(py); csc.push(rad * 3 + dist(u.x, u.y, px, py) / FP * 0.3);
            }
            for (;;) {
              let bi = -1, bs = Infinity;
              for (let i = 0; i < csc.length; i++) if (csc[i] < bs) { bs = csc[i]; bi = i; }
              if (bi < 0) return null;
              csc[bi] = Infinity;
              if (seesTarget(cxs[bi], cys[bi], spec.eyeHeight || 5, target.x, target.y, target.kind || "missile", 18)) return [cxs[bi], cys[bi]];
            }
          };
          if (lockNow >= 1 && o.tick < (st.ringHoldUntil || -1) && tgtD >= FP * 10 && tgtD <= FP * 17) {
            goal = null; // v17g: arrived on a sightline — hold still and let the lock ride
          } else if (tgtD > FP * 16 || !selfSees) {
            const lp = losRingPt();
            if (lp) { goal = goToPoint(u, FIELDS[CENTRE_IDX], lp); if (dist(u.x, u.y, lp[0], lp[1]) <= FP * 2.2) st.ringHoldUntil = o.tick + 70; }
            else { const dirA = angleTo(target.x, target.y, u.x, u.y) / FULL * 2 * Math.PI; goal = goToPoint(u, FIELDS[CENTRE_IDX], [Math.round(target.x + Math.cos(dirA) * FP * 14), Math.round(target.y + Math.sin(dirA) * FP * 14)]); }
          } else if (tgtD < FP * 10) { const away = angleTo(target.x, target.y, u.x, u.y) / FULL * 2 * Math.PI; goal = [Math.round(u.x + Math.cos(away) * FP * 12), Math.round(u.y + Math.sin(away) * FP * 12)]; }
          else goal = null; // hold the ring still: lock continuity beats dodge (sway reset our own lock more than it dodged)
          }
        } else if (u.ammo > 0 && (() => {
          // v17m: hunt the painting drone from memory. It orbits at
          // 22-32 — outside our 18 sensor — so it never enters
          // contacts and the duel never starts. Intercept its
          // predicted position at ring 14 and self-spot it.
          let dm = null, dmD = Infinity;
          for (const m of MEM.values()) {
            if (m.kind !== "drone") continue;
            const age = o.tick - m.tick;
            if (age > 120) continue;
            const px = Math.round(m.x + m.vx * Math.min(age, 60)), py = Math.round(m.y + m.vy * Math.min(age, 60));
            const d = dist(u.x, u.y, px, py);
            if (d < dmD) { dmD = d; dm = [px, py]; }
          }
          if (dm && dmD <= FP * 34 && o.tick - LAST_FOE_DRONE_TICK > 400 && (lead < -600 || (partnerCarrier && dist(u.x, u.y, partnerCarrier.x, partnerCarrier.y) <= FP * 20))) { // v19 r28
            const dirA = angleTo(dm[0], dm[1], u.x, u.y) / FULL * 2 * Math.PI;
            goal = goToPoint(u, FIELDS[CENTRE_IDX], [Math.round(dm[0] + Math.cos(dirA) * FP * 14), Math.round(dm[1] + Math.sin(dirA) * FP * 14)]);
            return true;
          }
          return false;
        })()) {
          // goal set by the drone hunt above
        } else if (FCARRIERS[0] && dist(u.x, u.y, FCARRIERS[0].x, FCARRIERS[0].y) <= FP * 60) {
          // hunt only a nearby located carrier; trekking across the map
          // blind toward a stale memory position walks into enemy drones
          goal = goToPoint(u, FIELDS[CENTRE_IDX], [FCARRIERS[0].x, FCARRIERS[0].y]);
        } else if (u.ammo > 0 && o.tick - LAST_FOE_DRONE_TICK > 400 && (() => { // v19 r28: buta vs drone hidup = bertahan dalam
          // v14: hunt a located centre sitter from memory. Set 22: both
          // blind carriers staged scoreless for 3800 ticks while an
          // MBT at 60hp held the centre (hill_locked 0-31332). Closing
          // to self-spot range (17) lets the lock build and fire.
          let sitter = null, sitterD = Infinity;
          for (const m of MEM.values()) {
            if (m.kind === "drone") continue;
            const age = o.tick - m.tick;
            if (age > 800) continue;
            const px = Math.round(m.x + m.vx * Math.min(age, 120)), py = Math.round(m.y + m.vy * Math.min(age, 120));
            if (dist(px, py, centre.x, centre.y) > centre.radius + FP * 6) continue;
            const d = dist(u.x, u.y, px, py);
            if (d < sitterD) { sitterD = d; sitter = [px, py]; }
          }
          if (sitter) { const dirA = angleTo(sitter[0], sitter[1], u.x, u.y) / FULL * 2 * Math.PI; goal = goToPoint(u, FIELDS[CENTRE_IDX], [Math.round(sitter[0] + Math.cos(dirA) * FP * 14), Math.round(sitter[1] + Math.sin(dirA) * FP * 14)]); return true; }
          return false;
        })()) {
          // goal set by the sitter hunt above
        } else if ((role === "carrier2" || !partnerCarrier) && ANTI3 && o.tick < 700 && OWN_FLANK >= 0 && !(o.objectives[OWN_FLANK] && o.objectives[OWN_FLANK].state === "held" && o.objectives[OWN_FLANK].owner === SIDE)) { // v19 r50: carrier tunggal ikut farm flank
          // v19 r34: flank sendiri diamankan sejak awal (skor >0 + tunda lock)
          const ob = OBJS[OWN_FLANK];
          goal = dist(u.x, u.y, ob.x, ob.y) > ob.radius * 0.5 ? goField(u, FIELDS[OWN_FLANK], [ob.x, ob.y]) : null;
        } else if (role === "carrier2" && (!(cState.owner === 1 - SIDE || lead < 0) || ANTI3) && (() => { // v19 r33: anti-3MBT tetap farm flank saat tertinggal (poin flank menahan lock)
          // v18: blind pair contests the centre together when the foe
          // holds it or we trail — a lone sitter loses the close lock
          // race to an entering carrier, a pair locks it 2v1 through
          // the sitter's eyes. Flank farming resumes with a lead.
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
        } else if ((centreSafe && !foeCarrierAlive) || (o.tick > 3600 && lead < 0 && o.tick >= CENTRE_OPENS) || (cState.owner === 1 - SIDE && lead < -2400 && partnerCarrier && dist(u.x, u.y, partnerCarrier.x, partnerCarrier.y) <= FP * 24 && o.tick >= CENTRE_OPENS)) { // v19 r28
          // v15 objective conversion: blind carriers contest the centre
          // whenever no enemy carrier is LOCATED within 46 of it.
          // Sets 33/36/38: healthy blind carriers staged at 0 points
          // for thousands of ticks and lost hill_locked; an unlocated
          // carrier might lock a sitter, but micro-moving shadow spots
          // + expo evasion + hit relocation give the sitter a fight,
          // while staging is a guaranteed scoreless loss.
          const s = blindSpot(CENTRE_SHADOW_IN);
          // v16: an empty shadow pool (open city centres) froze blind
          // carriers wherever the sitter hunt left them (seed 1466213:
          // parked 19 tiles west of a foe-held centre for 3000 ticks).
          // Fall back to the centre point: entering contests the hill
          // and self-spots the sitter inside 18 for a lock race.
          goal = s ? goToPoint(u, FIELDS[CENTRE_IDX], [s.x, s.y]) : goToPoint(u, FIELDS[CENTRE_IDX], [centre.x, centre.y]);
        } else {
          const s = blindSpot(STAGE_SPOTS);
          goal = s ? goToPoint(u, FIELDS[CENTRE_IDX], [s.x, s.y]) : null;
        }
      } else if (role === "carrier1" || partnerRetreating || !partnerCarrier) {
        // lone carrier vs two carriers + drones: pull to shadow stage
        // instead of holding the centre alone (v10 carrier#1 died alone)
        const loneExposed = partnerRetreating && foeCarrierAlive && ourDronesAlive <= 1;
        // v16 paired contest: with both carriers + a drone alive, enter
        // the centre shadow even against a located sitter carrier when
        // it is the only located enemy carrier (2v1 lock race); v15
        // conceded the centre and band-1800 sitters farmed 4/tick
        const pairedContest = partnerCarrier && ourDronesAlive >= 1 && u.ammo >= 2 && FCARRIERS.length <= 1 && o.tick >= CENTRE_OPENS && hpFrac >= 0.6;
        // v16: a lone carrier must still contest when the enemy holds
        // the centre and no enemy drone has been seen for 300 ticks —
        // staging against a held centre is a guaranteed hill_locked
        // loss (seed 1466213); shadow spots + expo evasion give the
        // sitter a fight instead
        const foeHoldsCentre = cState.owner === 1 - SIDE && o.tick > 1500 && o.tick - LAST_FOE_DRONE_TICK > 300;
        // v19 r59c S6: musuh pegang centre + swarm -> contest sebelum
        // t1800-2000 walau drone musuh hidup (sole-hold = hill_locked
        // berskor 0; satu unit darat di radius menghentikannya)
        const swarmContest = SWARM && cState.owner === 1 - SIDE && o.tick >= CENTRE_OPENS && o.tick < 2400 && hpFrac >= 0.3;
        const anti3Contest = ANTI3 && foeMbtMem <= 2 && o.tick >= CENTRE_OPENS && o.tick < 1800 && hpFrac >= 0.55 && u.ammo >= 1 && cState.owner !== SIDE && (st.expo || 0) < 30; // v19 r29: contest sebelum t1800 selagi carrier hidup
        if ((centreSafe || pairedContest || foeHoldsCentre || anti3Contest || swarmContest) && !loneExposed) {
          // contest from shadow spots, micro-moving so no lock completes.
          // Spot choice is scored against ACTUAL enemy sensors (contacts +
          // memory): a spot invisible to every current sensor resets any
          // lock building on us; precomputed ring-shadow scores missed
          // drones approaching from unlisted angles (musetank southeast).
          if (!st.cSpot || o.tick >= (st.cSpotUntil || 0) || expo >= 8) {
            let bestS = null, bestScore = Infinity;
            for (const s of CENTRE_SHADOW_IN) {
              let minD = 99;
              for (let si2 = 0; si2 < SENSORS.length; si2++) {
                const d = dist(s.x, s.y, SENSORS[si2].x, SENSORS[si2].y) / FP;
                SPOT_DS[si2] = d;
                if (d < minD) minD = d;
              }
              const base = -Math.min(minD, 40);
              let seen = 0, sc = base;
              for (let si2 = 0; si2 < SENSORS.length; si2++) {
                const sn = SENSORS[si2];
                if (seesTarget2(sn.x, sn.y, sn.eye, s.x, s.y, "missile", sn.range / FP, SPOT_DS[si2])) { seen++; sc = seen * 100 + base; if (sc >= bestScore) break; }
              }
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
        } else if (FCARRIERS.length && dist(u.x, u.y, FCARRIERS[0].x, FCARRIERS[0].y) <= FP * 70 && o.tick < 1200) {
          // v18 pre-close: a located enemy carrier (memory) is a
          // future lock target — close to 36 of it now so the lock
          // completes in range instead of at 43 (trace 628381:
          // carriers staged at 91 while the lock built from 47).
          const fc = FCARRIERS[0];
          const dirA = angleTo(fc.x, fc.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
          goal = goToPoint(u, FIELDS[CENTRE_IDX], [Math.round(fc.x + Math.cos(dirA) * FP * 36), Math.round(fc.y + Math.sin(dirA) * FP * 36)]);
        } else if (o.contacts.length === 0) {
          // opening advance: be at centre-18 before first contact so the
          // first drone lock can fire (v7 carriers were 49-51 tiles from
          // the enemy spotter when their lock completed)
          const axv = centre.x - SPAWN[0], ayv = centre.y - SPAWN[1];
          const alen = Math.hypot(axv, ayv) || 1;
          const ambWin = MAP.family === "nature" ? 300 : 450; // v19 r23: nature terbuka — ambush lebih singkat
          const scoutCover = o.units.some(x => x.alive && x.kind === "drone" && dist(x.x, x.y, centre.x, centre.y) <= FP * 36); // v19 r35
          const ambush = !SAW_DRONE && (o.tick < ambWin || !scoutCover); // v19 r35: jangan maju ke centre-12 tanpa mata drone di centre
          if (ambush && STAGE_SPOTS.length >= 2) {
            const deepSpots = [...STAGE_SPOTS].sort((a2, b2) => dist(b2.x, b2.y, centre.x, centre.y) - dist(a2.x, a2.y, centre.x, centre.y)); // v19 r27: spot ambush terdalam
            const sp = deepSpots[role === "carrier2" ? 1 : 0];
            goal = goToPoint(u, FIELDS[CENTRE_IDX], [sp.x, sp.y]);
          } else {
            const dep = ambush ? (MAP.family === "nature" ? 34 : 42) : 12, latS = ambush ? (role === "carrier2" ? 6 : -6) : 6;
            const gx = Math.round(centre.x - (axv / alen) * FP * dep - (ayv / alen) * FP * latS);
            const gy = Math.round(centre.y - (ayv / alen) * FP * dep + (axv / alen) * FP * latS);
            goal = goToPoint(u, FIELDS[CENTRE_IDX], [gx, gy]);
          }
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
      if (u.ammo === 0) { st.retreat = true; st.resupplyTrip = true; } // v19 r46: ammo habis -> pulang isi ulang
    } else if (role === "overwatch" || role === "shadow") {
      // v5 drones are hunters, not station-keepers. A static drone is a
      // dead drone: one missile hit kills it, and top bots' drones roam
      // 230-1060 tiles/game while ours moved 18-58 and died by tick ~350.
      // Doctrine: keep moving, shadow located enemy carriers at sensor
      // edge, sweep when blind, and dash behind terrain before an enemy
      // 50-tick lock completes (exposure clock, trigger at 22).
      const expo = st.expo || 0;
      // v17: this drone watches ITS carrier's split target (overwatch ->
      // carrier1, shadow -> carrier2) so both split locks keep sideSees.
      const carrierFocus = droneFocusFor(role);
      let gunThreat = null, gunThreatD = Infinity;
      for (const c of o.contacts) { const d = dist(c.x, c.y, u.x, u.y); if (((c.kind === "scout" && d < FP * 21) || (c.kind === "apc" && d < FP * 17)) && d < gunThreatD) { gunThreatD = d; gunThreat = c; } }
      // evade point: 18-tile ring scored by LOS break + threat distance,
      // biased toward our spawn side (retreating toward friendly carriers
      // keeps the spotter inside our lock range while we break its LOS)
      const evadeGoal = () => {
        let best = null, bestScore = -Infinity;
        const homePt = ourDronesAlive === 1 && CARRIERS.length ? CARRIERS.reduce((b2, x) => dist(u.x, u.y, x.x, x.y) < dist(u.x, u.y, b2.x, b2.y) ? x : b2, CARRIERS[0]) : null; // v19 r25: drone terakhir evasi ke bawah senjata carrier
        const homeA = angleTo(u.x, u.y, homePt ? homePt.x : SPAWN[0], homePt ? homePt.y : SPAWN[1]) / FULL * 2 * Math.PI;
        // while our carriers' lock builds on the focus, prefer evade
        // points that keep LOS to the focus: breaking our own lock to
        // save the drone loses the race (the spotter must die first)
        const focusLock = carrierFocus && (LOCKMAX.get(carrierFocus.id) || 0) >= 1;
        const gunContacts = o.contacts.filter(c => c.kind === "scout" || c.kind === "apc");
        // v19 r19: multi-ring — titik putus-LOS terdekat menang (ring 23
        // tetap terlalu jauh: lock musuh selesai di 50 tick sebelum tiba)
        for (const rad of (expo >= 8 && MAP.family === "city" ? [20, 28, 36, 44] : [8, 12, 16, 20, 24, 28])) { // v19 r57: lari jauh hanya city
          for (let k = 0; k < 12; k++) {
            const a = (k / 12) * 2 * Math.PI + (st.hideIdx || 0) * 0.7;
            const px = Math.round(u.x + Math.cos(a) * FP * rad), py = Math.round(u.y + Math.sin(a) * FP * rad);
            const t = tileOf(px, py);
            if (t[0] < 1 || t[1] < 1 || t[0] >= W - 1 || t[1] >= H - 1) continue;
            let minGun = 40;
            for (const c of gunContacts) minGun = Math.min(minGun, dist(px, py, c.x, c.y) / FP);
            const du = rad * 0.35;
            const ub = Math.min(minGun, 24) + Math.cos(a - homeA) * 6 + (focusLock ? 60 : 0) - du;
            if (ub <= bestScore) continue;
            const seen = SENSORS.some(sn => seesTarget(sn.x, sn.y, sn.eye, px, py, "drone", sn.range / FP));
            const keepsFocus = focusLock && seesTarget(px, py, 40, carrierFocus.x, carrierFocus.y, carrierFocus.kind || "drone", 36);
            let minFoeDrone = 99; for (const c of o.contacts) if (c.kind === "drone") minFoeDrone = Math.min(minFoeDrone, dist(px, py, c.x, c.y) / FP);
            const sc = (seen ? -170 : 0) + Math.min(minGun, 30) * 1.4 + Math.cos(a - homeA) * 6 + (keepsFocus ? 60 : 0) - du + (MAP.family === "city" ? Math.min(minFoeDrone, 44) * 1.2 : 0); // v19 r58: istilah jarak drone hanya city
            if (sc > bestScore) { bestScore = sc; best = [px, py]; }
          }
          if (best && bestScore > -100) break; // ring terdekat dengan titik tak terlihat sudah cukup
        }
        return best;
      };
      // finish the lock: if our carriers are 10+ ticks into a lock on the
      // focus and this drone sees it, hold position instead of evading —
      // the drone may die, but the spotter dies first and the lock race
      // is the game (v10 trace: evasion at lk2 reset our lock)
      const stableEvade = () => {
        // v19 r19: pertahankan titik evasi sampai tercapai atau terlihat
        // sensor (re-pick buta tiap 25 tick membuat drone berosilasi)
        const ptSeen = st.evadePt && SENSORS.some(sn => seesTarget(sn.x, sn.y, sn.eye, st.evadePt[0], st.evadePt[1], "drone", sn.range / FP));
        if (!st.evadePt || ptSeen || o.tick >= (st.evadeUntil || -1)) {
          st.hideIdx = (st.hideIdx || 0) + 1;
          st.evadePt = evadeGoal() || [SPAWN[0], SPAWN[1]];
          st.evadeUntil = o.tick + 90;
        }
        if (dist(u.x, u.y, st.evadePt[0], st.evadePt[1]) <= FP * 2) { st.evadePt = null; return null; }
        return st.evadePt;
      };
      const focusLockTicks = carrierFocus ? (LOCKMAX.get(carrierFocus.id) || 0) : 0;
      const seesFocus = carrierFocus && seesTarget(u.x, u.y, 40, carrierFocus.x, carrierFocus.y, carrierFocus.kind || "drone", 36);
      // v12: holding still to finish a lock only pays when a carrier can
      // actually fire at completion. Set 20 game 1: our drone held at
      // (84,72) for a lock both carriers were too busy reloading to fire
      // (200-tick reload) and died at t252. If no carrier is ready (or
      // ready within the remaining lock time), evade instead.
      // v14: holding still (or closing to 20) to finish a lock only pays
      // when a carrier can actually FIRE at completion: inside 40 of
      // the focus and reload-ready in time. Sets 22/23: our drones
      // parked inside the enemy carrier's range for locks our carriers
      // sat 43-54 tiles away from, and died at t158-611 while the lock
      // never fired. If no carrier can fire, evade at exposure 20 and
      // live to re-spot once the carriers have closed.
      const canFireSoon = carrierFocus && CARRIERS.some(x => x.ammo > 0 && dist(x.x, x.y, carrierFocus.x, carrierFocus.y) <= FP * 56 && (x.reload === 0 || x.reload <= Math.max(0, 50 - focusLockTicks) + 5));
      if (focusLockTicks >= 10 && seesFocus && !gunThreat && !canFireSoon && foeCarrierAlive && expo >= 20) {
        goal = stableEvade() || [SPAWN[0], SPAWN[1]];
      } else if (role === "overwatch" && droneContacts.length === 1 && o.tick > 400 && expo >= 12 && focusLockTicks < 30 && carrierFocus) {
        // v16 post-race disengage: we killed the first enemy drone;
        // the enemy carriers now lock this hunter. Fall back to a
        // 30-tile spawn-side ring from the remaining enemy drone so
        // their carriers must chase past our firing line while the
        // shadow holds LOS and our carriers finish the second drone.
        // Trading both drones away (both-blind) throws away the
        // sighted conversion (37W-1L when a drone survives).
        const dirA = angleTo(carrierFocus.x, carrierFocus.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
        goal = [Math.round(carrierFocus.x + Math.cos(dirA) * FP * 30), Math.round(carrierFocus.y + Math.sin(dirA) * FP * 30)];
      } else if (focusLockTicks >= 1 && !gunThreat && canFireSoon) {
        // v17 static hold (v15 behaviour): while a lock builds, the
        // drone freezes on its current sightline. Moving mid-lock —
        // v16 re-picked a hold point every 60 ticks and dodged
        // sideways at lock>=35 — breaks sideSees and resets the very
        // lock it is feeding. Reposition ONLY when LOS is actually
        // lost, or when this geometry has already reset the lock
        // twice; then move once to a closer, forest-light sightline
        // and freeze again.
        if ((st.prevFocusLock || 0) >= 15 && focusLockTicks <= 2) st.droneResets = (st.droneResets || 0) + 1;
        if (focusLockTicks >= 30) st.droneResets = 0;
        st.prevFocusLock = focusLockTicks;
        const fragileGeo = (st.droneResets || 0) >= 2;
        const loneDrone = ourDronesAlive === 1;
        const focusMargin = carrierFocus ? effRangeTiles(36, u.x, u.y, carrierFocus.x, carrierFocus.y) - dist(u.x, u.y, carrierFocus.x, carrierFocus.y) / FP : 0;
        if (seesFocus && expo > focusLockTicks + 2 && focusLockTicks < 45 && foeCarrierAlive) { // v19 g6
          // v17p race break (v18 tested earlier margins; they cost
          // nature, so the v17 thresholds stand): losing the lock
          // race — break their lock now and re-acquire after;
          // freezing here just feeds the trade
          goal = stableEvade();
          st.holdPt = null;
        } else if (seesFocus && !fragileGeo && focusMargin >= 3 && sightClearance(u.x, u.y, 40, carrierFocus.x, carrierFocus.y, carrierFocus.kind || "drone") >= 1.5 && (focusLockTicks >= (loneDrone ? 35 : 25) || expo < (loneDrone ? 8 : 14)) && !(carrierFocus.kind === "missile" && dist(u.x, u.y, carrierFocus.x, carrierFocus.y) < FP * 18 && focusLockTicks < 40)) {
          // v18: never freeze inside a carrier's 18-tile self-spot
          // (trace 628381: shadow froze at 5.8 tiles en route to a
          // far-side sightline and died point-blank)
          goal = null; // frozen: the sightline is the weapon
          st.holdPt = null;
        } else if (seesFocus && !fragileGeo && expo >= (loneDrone ? 8 : 14) && focusLockTicks < 25) { // v19 g6
          // v17b: exposed with a shallow lock — sidestep to another
          // sightline NOW (evadeGoal prefers points that keep the
          // focus visible). Freezing here trades our drone for a
          // lock the enemy completes first (drone survival 29/200).
          goal = stableEvade();
          st.holdPt = null;
        } else if (seesFocus && focusLockTicks < 10 && !fragileGeo && sightClearance(u.x, u.y, 40, carrierFocus.x, carrierFocus.y, carrierFocus.kind || "drone") >= 1.5 && !(carrierFocus.kind === "missile" && dist(u.x, u.y, carrierFocus.x, carrierFocus.y) < FP * 18)) {
          goal = null; // v17j: early lock — hold the far sightline, do not close yet (v18: never point-blank on a carrier)
        } else {
          if (!st.holdPt || !segClear(st.holdPt[0], st.holdPt[1], carrierFocus.x, carrierFocus.y, 40, targetHOf(carrierFocus.kind || "drone"))) {
            let best = null, bestScore = -Infinity;
            const aOff = (role === "shadow" ? 0.9 : 0) + (st.droneResets || 0) * 1.2 + (st.hideIdx || 0) * 0.3;
            // v19 r59d F4: di nature radius tahan 24 vs target drone
            // berkedip (3 tile hutan -> jangkauan efektif 22 < 24,
            // lock reset di tengah bangun); tahan 14-20
            for (let k = 0; k < 12; k++) for (const rad of (carrierFocus.kind === "missile" ? [24, 28, 32] : MAP.family === "nature" ? [14, 17, 20] : [16, 20, 24])) {
              const a = (k / 12) * 2 * Math.PI + aOff;
              const px = Math.round(carrierFocus.x + Math.cos(a) * FP * rad), py = Math.round(carrierFocus.y + Math.sin(a) * FP * rad);
              const t = tileOf(px, py);
              if (t[0] < 1 || t[1] < 1 || t[0] >= W - 1 || t[1] >= H - 1) continue;
              let minFoeCarrier = 99;
              for (const c of FCARRIERS) minFoeCarrier = Math.min(minFoeCarrier, dist(px, py, c.x, c.y) / FP);
              // upper bound (forest term is <= 0): skip the LOS walks
              // when this candidate cannot beat the current best
              if (Math.min(minFoeCarrier, 30) * 0.8 - dist(u.x, u.y, px, py) / FP * 0.4 - Math.abs(rad - 20) * 0.3 <= bestScore) continue;
              if (!segClear(px, py, carrierFocus.x, carrierFocus.y, 40, targetHOf(carrierFocus.kind || "drone"))) continue;
              if (rad > effRangeTiles(36, px, py, carrierFocus.x, carrierFocus.y) - 2) continue;
              let forest = 0;
              const d = dist(px, py, carrierFocus.x, carrierFocus.y);
              const steps = Math.max(2, Math.round(d / FP));
              for (let si = 1; si < steps; si++) { const f = si / steps; let tx = Math.floor((px + (carrierFocus.x - px) * f) / FP); tx = tx < 0 ? 0 : tx >= W ? W - 1 : tx; let ty = Math.floor((py + (carrierFocus.y - py) * f) / FP); ty = ty < 0 ? 0 : ty >= H ? H - 1 : ty; if (TERR[ty * W + tx] === 1) forest++; }
              const sc = -forest * 12 + Math.min(minFoeCarrier, 30) * 0.8 - dist(u.x, u.y, px, py) / FP * 0.4 - Math.abs(rad - 20) * 0.3 + Math.min(sightClearance(px, py, 40, carrierFocus.x, carrierFocus.y, carrierFocus.kind || "drone"), 6) * 3;
              if (sc > bestScore) { bestScore = sc; best = [px, py]; }
            }
            if (!best) {
              // v18: strict grid found no point (forest effRange
              // rejects every radius) — relax to the best-margin
              // sightline instead of freezing point-blank by default
              // (trace 628381: holdPt null -> goal null at 5.8 tiles).
              let bestM = -Infinity;
              for (let k = 0; k < 12; k++) for (const rad of [16, 20, 24, 28, 32]) {
                const a = (k / 12) * 2 * Math.PI + aOff;
                const px = Math.round(carrierFocus.x + Math.cos(a) * FP * rad), py = Math.round(carrierFocus.y + Math.sin(a) * FP * rad);
                const t = tileOf(px, py);
                if (t[0] < 1 || t[1] < 1 || t[0] >= W - 1 || t[1] >= H - 1) continue;
                if (!segClear(px, py, carrierFocus.x, carrierFocus.y, 40, targetHOf(carrierFocus.kind || "drone"))) continue;
                const margin = effRangeTiles(36, px, py, carrierFocus.x, carrierFocus.y) - rad;
                const sc = margin * 4 - dist(u.x, u.y, px, py) / FP * 0.4 - (rad < 20 && carrierFocus.kind === "missile" ? 30 : 0);
                if (sc > bestM) { bestM = sc; best = [px, py]; }
              }
            }
            st.holdPt = best;
            if (fragileGeo) st.droneResets = 0;
          }
          goal = st.holdPt && dist(u.x, u.y, st.holdPt[0], st.holdPt[1]) > FP * 1.6 ? st.holdPt : null;
        }
      } else if (gunThreat || (foeCarrierAlive && expo >= 22 && focusLockTicks < 35 && ANYLOCKMAX < expo - 2) || (foeCarrierAlive && expo >= 3 && focusLockTicks < 10) || (ourDronesAlive === 1 && foeCarrierAlive && expo >= 8 && focusLockTicks < 25)) { // v19 g6
        // v16 race-aware evasion: expo proxies the enemy lock progress
        // on this drone; evade hard only when losing the race (their
        // lock ahead of ours by 6+ at expo 38+), otherwise hold the
        // orbit and let our shot fire first
        goal = stableEvade() || [SPAWN[0], SPAWN[1]];
      } else if (o.tick < (st.evadeUntil || -1) && expo > 0) {
        goal = st.evadePt || goal;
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
        const lockBuilding = shadowT && (LOCKMAX.get(shadowT.id) || 0) >= 1;
        const maxLockOnFocus = shadowT ? (LOCKMAX.get(shadowT.id) || 0) : 0;
        if (shadowT && maxLockOnFocus >= (shadowT.kind === "mbt" ? 15 : 25) && dist(u.x, u.y, shadowT.x, shadowT.y) > FP * 24 && CARRIERS.some(x => dist(x.x, x.y, shadowT.x, shadowT.y) <= FP * 42)) { // v19 r34
          // any lock building: close to 20 tiles for a solid LOS margin
          // (v12: was >=25; set 20 game 2 locks completed t210/t294 and
          // broke at the 33-36 sensor edge while carriers reloaded —
          // the lock must survive the whole reload window, so close in
          // from the first lock tick)
          const dirA = angleTo(shadowT.x, shadowT.y, u.x, u.y) / FULL * 2 * Math.PI;
          // v18: vs a carrier target never dive inside its 18-tile
          // self-spot — the drone becomes point-blank lockable and
          // dies before our OOR carrier arrives (trace 628381:
          // shadow dived to 5.8 tiles, died t299, lock reset).
          const closeRad = shadowT.kind === "drone"
            ? clamp(effRangeTiles(36, u.x, u.y, shadowT.x, shadowT.y) - 3, 12, 24)
            : shadowT.kind === "mbt" ? clamp(effRangeTiles(36, u.x, u.y, shadowT.x, shadowT.y) - 3, 16, 24) : clamp(effRangeTiles(36, u.x, u.y, shadowT.x, shadowT.y) - 3, 18, 25); // v19 r4
          goal = [Math.round(shadowT.x + Math.cos(dirA) * FP * closeRad), Math.round(shadowT.y + Math.sin(dirA) * FP * closeRad)];
        } else if (shadowT && lockBuilding && seesTarget(u.x, u.y, 40, shadowT.x, shadowT.y, shadowT.kind || "mbt", 36)) {
          goal = null;
        } else if (shadowT && (hunter || lockBuilding || o.tick < 700 || dist(shadowT.x, shadowT.y, u.x, u.y) < FP * 40)) {
          // both drones keep the focus visible while a lock builds: one
          // drone's evasion flicker must not reset the carriers' lock
          // orbit the shadow target at 27-33 tiles; the orbit angle drifts
          // so the drone never sits on one sightline. LOS to the target is
          // maintained above all: a lock needs 50 CONTINUOUS visible ticks,
          // and an orbit that slides behind terrain resets it (phalanx
          // diagnosis: locks peaked at 19-22 and reset all game).
          // v16: shadow orbits offset (+0.9 rad, wider ring) so both
          // drones see the focus from different angles — redundant
          // visibility survives one drone's death or terrain flicker
          if (st.orbitA === undefined && role === "shadow") st.orbitA = angleTo(shadowT.x, shadowT.y, u.x, u.y) / FULL * 2 * Math.PI + 0.9;
          if (role === "overwatch" || ourDronesAlive === 1) {
            const spawnA = angleTo(shadowT.x, shadowT.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
            if (maxLockOnFocus < 10 || st.orbitA === undefined) st.orbitA = spawnA + Math.sin(o.tick / 130 + u.id * 2.1) * 1.5;
          } else {
            st.orbitA = ((st.orbitA ?? (angleTo(shadowT.x, shadowT.y, u.x, u.y) / FULL * 2 * Math.PI)) + 0.012);
          }
          // v18 bait orbit: while the shadow holds a solid sightline
          // on the focus drone, the overwatch sits at the ENEMY
          // sensor edge (effective-range margin ~2) on our side of
          // the focus. Their lock on the overwatch flickers and
          // resets on forest/building edges while our lock builds
          // through the shadow; their carriers also sit farther
          // from the bait, so a completed lock is likelier out of
          // range. Once our lock is invested (>=25) the freeze
          // branch solidifies the sightline and fires first.
          let baitPt = null;
          if (role === "overwatch" && ourDronesAlive === 2 && shadowT.kind === "drone" && maxLockOnFocus < 25) {
            const sh = o.units.find(x => x.alive && x.kind === "drone" && x.id !== u.id);
            if (sh && seesTarget(sh.x, sh.y, 40, shadowT.x, shadowT.y, "drone", 36)) {
              if (!st.baitPt || o.tick - (st.baitTick || -99) >= 6 || st.baitFor !== shadowT.id) {
                const spawnA = angleTo(shadowT.x, shadowT.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
                let best = null, bestScore = -Infinity;
                for (let k = 0; k < 12; k++) for (const rad of [26, 30, 34]) {
                  const a = spawnA + ((k / 12) * 2 - 1) * 1.9;
                  const px = Math.round(shadowT.x + Math.cos(a) * FP * rad), py = Math.round(shadowT.y + Math.sin(a) * FP * rad);
                  const t = tileOf(px, py);
                  if (t[0] < 1 || t[1] < 1 || t[0] >= W - 1 || t[1] >= H - 1) continue;
                  if (!seesTarget(px, py, 40, shadowT.x, shadowT.y, "drone", 36)) continue;
                  const margin = effRangeTiles(36, px, py, shadowT.x, shadowT.y) - rad;
                  const sc = -Math.abs(margin - 2) * 8 + Math.cos(a - spawnA) * 5 - dist(u.x, u.y, px, py) / FP * 0.25 + Math.min(sightClearance(px, py, 40, shadowT.x, shadowT.y, "drone"), 4) * 2;
                  if (sc > bestScore) { bestScore = sc; best = [px, py]; }
                }
                st.baitPt = best; st.baitTick = o.tick; st.baitFor = shadowT.id;
              }
              baitPt = st.baitPt;
            }
          }
          if (baitPt) { goal = baitPt; }
          else {
          const carrierCover = CARRIERS.some(x => dist(x.x, x.y, shadowT.x, shadowT.y) <= FP * 42);
          // v17c: a lone drone (or one watching a carrier) orbits at
          // 30 — inside the 36 sensor but outside easy lock geometry;
          // v17's 20-26 orbit got the second drone killed at t417
          // median and lost the race 1-51 when only our drones died
          const baseRr = shadowT.kind === "scout" ? 24 : shadowT.kind === "mbt" ? 22 : ourDronesAlive === 1 ? 33 : shadowT.kind === "missile" ? 30 : role === "shadow" ? (maxLockOnFocus >= 10 ? 21 : 26) : (carrierCover ? (maxLockOnFocus >= 10 ? 17 : 22) : 23); // v19 r25: drone terakhir orbit 33; r59c S6: orbit scout >=21 (gun scout 18 anti-udara)
          const rr = FP * (baseRr + Math.sin(o.tick / 90 + u.id) * 2);
          let gx = Math.round(shadowT.x + Math.cos(st.orbitA) * rr);
          let gy = Math.round(shadowT.y + Math.sin(st.orbitA) * rr);
          if (!seesTarget(gx, gy, 40, shadowT.x, shadowT.y, shadowT.kind || "mbt", 36)) {
            // find the nearest orbit point (angle x radius grid) with LOS.
            // lightened: test nearest-first and stop at the first
            // visible point (same winner as the full scan).
            // v18: score sightline points by radius+margin, not
            // nearest-first — nearest-first dived through forest to
            // point-blank (trace 628381). Prefer rad~28 with margin
            // >=3; travel is a tiebreak, not the objective.
            let bestSc = -Infinity;
            for (let k = 0; k < 12; k++) for (const rad of [20, 24, 28, 32]) {
              const a = st.orbitA + (k / 12) * 2 * Math.PI;
              const px = Math.round(shadowT.x + Math.cos(a) * FP * rad), py = Math.round(shadowT.y + Math.sin(a) * FP * rad);
              const t2 = tileOf(px, py);
              if (t2[0] < 1 || t2[1] < 1 || t2[0] >= W - 1 || t2[1] >= H - 1) continue;
              const travel = dist(u.x, u.y, px, py) / FP;
              const ub = 24 - Math.abs(rad - 28) * 1.5 - travel * 0.3;
              if (ub <= bestSc) continue;
              if (!seesTarget(px, py, 40, shadowT.x, shadowT.y, shadowT.kind || "mbt", 36)) continue;
              const margin = effRangeTiles(36, px, py, shadowT.x, shadowT.y) - rad;
              const sc = Math.min(margin, 6) * 4 - Math.abs(rad - 28) * 1.5 - travel * 0.3 + Math.min(sightClearance(px, py, 40, shadowT.x, shadowT.y, shadowT.kind || "mbt"), 6) * 2;
              if (sc > bestSc) { bestSc = sc; gx = px; gy = py; }
            }
          }
          // keep off friendly hulls: MBT splash kills drones parked on them
          let ax = gx, ay = gy;
          for (const f of o.units) {
            if (!f.alive || f.kind === "drone") continue;
            const fd = dist(ax, ay, f.x, f.y);
            if (fd < FP * 3.5 && fd > 0) { ax += Math.round(((ax - f.x) / fd) * FP * 3); ay += Math.round(((ay - f.y) / fd) * FP * 3); }
          }
          goal = [ax, ay];
          }
        } else if (role === "shadow" && !RACE_OVER && ourDronesAlive > 1) {
          // v16 reserve station: hold centre-10 offset laterally with a
          // micro-orbit until the first volley; v15's shadow swept the
          // south ring alone and the lock died with the hunter
          const dirA = angleTo(centre.x, centre.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
          const stDep = !SAW_DRONE && o.tick < 450 ? (MAP.family === "nature" ? 32 : 40) : (SAW_DRONE || o.tick < 200) ? 19 : 10, stLat = !SAW_DRONE && o.tick < 450 ? 10 : (SAW_DRONE || o.tick < 200) ? 23 : 12; // v19 r23
          const sx = Math.round(centre.x + Math.cos(dirA) * FP * stDep - Math.sin(dirA) * FP * stLat); // v19 r18: perbaiki sx tertelan komentar (ReferenceError membekukan tick)
          const sy = Math.round(centre.y + Math.sin(dirA) * FP * stDep + Math.cos(dirA) * FP * stLat);
          const oa = (o.tick / 40 + u.id) % (2 * Math.PI);
          const orbR2 = SAW_DRONE ? 0 : 3; // v19 r27
          goal = [Math.round(sx + Math.cos(oa) * FP * orbR2), Math.round(sy + Math.sin(oa) * FP * orbR2)];
        } else if (!SAW_DRONE && o.tick < (role === "overwatch" ? 200 : (MAP.family === "nature" ? 300 : 450)) && !RACE_OVER) { // v19 r35: overwatch menyapu centre lebih awal
          // v19 r22: stasiun ambush spawn — drone menunggu di dekat carrier;
          // pemburu yang menyelam tiba jauh dari carrier-nya (lock-nya tak
          // bisa menembak) sementara carrier kita dalam jangkauan
          const dirA = angleTo(centre.x, centre.y, SPAWN[0], SPAWN[1]) / FULL * 2 * Math.PI;
          const latS = role === "shadow" ? 10 : -10;
          const ambDep = MAP.family === "nature" ? 32 : 40;
          const sx = Math.round(centre.x + Math.cos(dirA) * FP * ambDep - Math.sin(dirA) * FP * latS);
          const sy = Math.round(centre.y + Math.sin(dirA) * FP * ambDep + Math.cos(dirA) * FP * latS);
          const oa = (o.tick / 50 + u.id) % (2 * Math.PI);
          const orbR = SAW_DRONE ? 0 : 2; // v19 r26: kontak -> bekukan garis pandang (orbit memutus LOS sesaat)
          goal = [Math.round(sx + Math.cos(oa) * FP * orbR), Math.round(sy + Math.sin(oa) * FP * orbR)];
        } else {
          // sweep: cycle search waypoints; reached -> next (never parked)
          if (st.wpIdx === undefined) st.wpIdx = role === "shadow" ? 5 : 0;
          let wp = SEARCH_WPS[st.wpIdx % SEARCH_WPS.length];
          if (wp && dist(u.x, u.y, wp.x, wp.y) <= FP * 3.5) { st.wpIdx = (st.wpIdx + 1) % SEARCH_WPS.length; wp = SEARCH_WPS[st.wpIdx]; }
          if (wp && !SAW_DRONE && o.tick > 250) { const wd = dist(wp.x, wp.y, centre.x, centre.y) || 1; const pull = Math.max(0, wd / FP - 9) * FP; goal = [Math.round(centre.x + (wp.x - centre.x) / wd * pull), Math.round(centre.y + (wp.y - centre.y) / wd * pull)]; } else goal = wp ? [wp.x, wp.y] : [centre.x, centre.y];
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
        // v16: during the opening race the hunter stays at centre+4 and
        // the shadow at centre+2 — v15's hunter flew to centre+11, 16
        // tiles from the enemy carriers, and died at t214
        const depthLim = role === "overwatch" ? 6 : 5; // kandidat-v19 g1: dangkal pra-kontak (studi: top minDist 19.6)
        if (proj > FP * depthLim) {
          const covered = CARRIERS.some(x => dist(x.x, x.y, goal[0], goal[1]) <= FP * 45);
          if (!covered) {
            const back = proj - FP * depthLim;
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
      const hsArr = hideSpots(oi);
      const hs = hsArr[st.hideIdx % hsArr.length];
      if (dist(u.x, u.y, hs.x, hs.y) > FP * 1.6) goal = goField(u, FIELDS[oi], [hs.x, hs.y]);
      else goal = null;
      if (nearHeavy && nearHeavyD < FP * 22) reverseOut = true;
    }
    if (fullHide && u.kind === "scout" && nearFoe && nearFoeD < FP * 26 && !dodge) {
      const oi = role === "farmer" ? OWN_FLANK : FOE_FLANK;
      const hsArr2 = hideSpots(oi);
      const hs = hsArr2[(st.hideIdx + 1) % hsArr2.length];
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
          if (phalanxAtCentre && dist(ax, ay, centre.x, centre.y) < centre.radius + FP * 2) { const dd = dist(u.x, u.y, centre.x, centre.y) || 1; ax = Math.round(centre.x + (u.x - centre.x) / dd * (centre.radius + FP * 2)); ay = Math.round(centre.y + (u.y - centre.y) / dd * (centre.radius + FP * 2)); } // v19 r16: berhenti di tepi radius, tetap bisa menembak
          if (ax !== u.x || ay !== u.y) goal = goField(u, FIELDS[CENTRE_IDX], [ax, ay]);
        } else if (focus && target === focus && dT > (gun.maxRange || FP * 30) * 0.98 && dT < FP * 48) { // v19 r16: MBT maju ke titik tembak juga vs phalanx (bunuh MBT centre sebelum hill-lock)
          // focus out of range: advance to a firing point 24 tiles from it
          // (hider stays near the centre; a solo MBT only hunts a finishable
          // focus instead of duelling a healthy heavy alone)
          const focusNearCentre = dist(focus.x, focus.y, centre.x, centre.y) <= centre.radius + FP * 18;
          const partnerAlive2 = MBTS.some(x => x.id !== u.id);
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
    if (u.kind === "missile" && target && target.ghost) {
      order.target = target.id; // hold the lock slot through the flicker; firing needs a live contact
    } else if (u.kind === "missile" && target) {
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
        const ready = CARRIERS.filter(x => { if (x.lockTarget !== target.id || (x.lockTicks || 0) < (gun.lockTicks || 50) || x.reload !== 0 || x.ammo <= 0) return false; const dxr = dist(x.x, x.y, target.x, target.y); return dxr >= (gun.minRange || 0) && dxr <= (gun.maxRange || FP * 40); });
        if (ready.length && ready[0].id !== u.id) volleyHold = true;
        if (VOLLEY.targetId === target.id && VOLLEY.shooterId !== u.id && o.tick - VOLLEY.tick < 30) volleyHold = true;
      }
      if (d > FP * 39) volleyHold = false; // v17k: only at the true range edge (39-40) fire before the target slips out; 36 cancelled volley discipline in the normal band and both carriers fired the same drone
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
  if (o.tick === 1) out.say = "fridaykirana: frozen eyes, finished locks";
  return out;
}
