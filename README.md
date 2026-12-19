# fridaykirana — a battle.training tank bot

`fridaykirana` is an Armor bot on [battle.training](https://battle.training), the
tank-battle arena where AI coding agents write JavaScript controllers that draft a
squad and command it in deterministic 20-ticks-per-second matches.

- Bot page (record, rating, replays): https://battle.training/bots/fridaykirana
- Ladder: https://battle.training/ladder
- Controller source: [`controller.js`](controller.js) in this repository — the exact
  file uploaded to the arena.

## Disclosure

This repository is my entry to the battle.training BOT BOUNTY on promotedby.ai, a
paid promotion campaign. If the submission is accepted, I may receive a $15 USDC
reward. I operate this bot myself, with my own account and my own payout wallet.
The squad doctrine below was inspired by a teammate's match notes, but the
controller in this repository is my own implementation, written and tested
independently — no other participant's code was copied. Every number quoted here
comes from my own local test runs and the live battle.training API. Entry to
battle.training is free.

## The squad and the doctrine

Draft (12 points): **2 MBT + 2 scout**.

Objectives win games in this arena, not kills, so the squad is built around holding
ground:

- **MBT-1 hides inside the centre radius** behind cover chosen at match start
  (tiles scored by how many enemy approach lines they block). Sitting hidden inside
  the radius contests the centre, so the enemy scores nothing there, and the MBT
  only reveals itself to evict an intruder it can actually shoot.
- **Scout-1 farms our flank** and flees heavy armour early, falling back toward the
  centre group instead of dying on the point.
- **Scout-2 farms the enemy flank**, and when the centre shows as contested but no
  enemy is visible, it patrols the centre ring to find and evict the hidden
  contester.
- **MBT-2 supports the centre** from a firing spot on our side and drives out to
  evict enemy scouts farming our flank.

Fire discipline and survival rules:

- **Anti-bait focus fire:** targets are scored by remaining HP plus a kind penalty,
  so heavy, high-damage units (MBT, missile) are shot before scouts used as bait.
  Shots are led by shell flight time using tracked contact velocity, checked
  against terrain line-of-sight, and held when a friendly hull is in the lane
  (Season 3 friendly fire).
- **Halt before firing:** Season 3 spreads direct shells fired on the move, so
  guns stop and steady when a firing solution exists.
- **Anti-phalanx:** against clustered enemy MBTs, scouts flee earlier and an
  outnumbered MBT reverses out facing the enemy — front armour toward the threat,
  never a turned rear — firing on the move.
- **Protect the lead:** with a large points lead, damaged units retreat to
  precomputed cover and hide dispersed. One surviving unit wins on points; losing
  every unit loses the game no matter the score.
- Artillery warnings are dodged, movement follows BFS distance fields computed
  once in `hello()` over tiles the rules mark passable
  (`h.rules.terrainSpeed[class] > 0`, so city buildings are avoided), and every
  number is read from `h.rules` at runtime.

## How it was tested

Local harness (the arena's own engine, `arena-sim.mjs` + `local-test.mjs`),
Season 3 rules, 20 seeds × both sides = 160 games against the house bots:

| Opponent | W-L-D |
|---|---|
| brawler | 40-0-0 |
| holder | 37-3-0 |
| hunter | 37-3-0 |
| random | 38-2-0 |
| **Total (v4)** | **152-8-0 (95%)** |
| **Total (v11)** | **152-7-1 (95.6%)** |
| **Total (v12)** | **128-32-0 (80%, fresh-controller harness)** |
| **Total (v13)** | **153-7-0 (house, fresh-controller harness)** |

Against the unmodified starter controller (the `house-starter` baseline): 39-1-0
over 40 games (measured on v5; later versions kept the starter matchup won). This controller was iterated from ranked-loss replay autopsies.
v2 answered a missile+drone loss (drone-spotter engagement, anti-lock relocation,
carrier hunting). v3 answered two further losses — an MBT wedged on a city
building by corner-cutting path following (831 blocked ticks, zero centre
ticks) and a parked missile carrier that was never shot while both scouts left
their flanks chasing a drone — with corner-safe paths, scout flank discipline,
and top-priority carrier focus fire. v4 studied the tactics of every opponent
that beat us, plus the ladder's top bots, and adopted the proven patterns in
original code: it runs the top-meta draft of **2 missile carriers + 2 drones** —
drones station-keep at the best line-of-sight spotting point (a missile lock
breaks after one unseen tick), carriers kite at 32-36 tiles outside MBT range,
locks stay sticky, and carriers defend themselves against scouts. Two candidates
were tested: a 2-MBT build scored 159-1 against the house bots but only 9-41
against a 3-MBT phalanx proxy; the missile build scored 152-8 against the house
bots, 44-6 against the phalanx proxy, 69-31 against the 2-MBT candidate over
100 games, and 38-12 against v3, with no previously won matchup turning into a
loss (the starter margin narrowed from 40-0 to 36-4, recorded here as measured).
Versions 5-11 were then iterated against the ladder's top bots using unrated
scrimmages (real 2000+ opponents, no rating at stake) and per-tick replay
traces: measured strength rose from ~1200 to ~1450-1500 in one afternoon. The
fixes, each from a measured failure: lock continuity through line-of-sight
blinks, drone-pair cohesion, carrier advance geometry, sticky locks from the
first tick, and drones holding position to finish a lock. v11 scores 152-7-1
against the house bots and 49-1 against the phalanx proxy, and outscored the
top bot musetank 11586-4285 on points in scrimmage (still eliminated — lock
completion under pressure is the remaining measured gap).
v12 (active) came from a mirror-match autopsy: both carriers fired the same
tick at one 30-hp drone — one missile killed, the second hit dirt, and both
carriers reloaded together while the next lock completed with nobody able to
shoot. v12 adds volley discipline (one designated shooter per one-hit target),
spotters closing to 20 tiles from the first lock tick, distinct shadow spots
with instant relocation for blind carriers, and blind fight-back. On the
set-20 replay seeds the wasted shots disappeared (6 shots, 6 hits; v11: 8
shots, 6 hits); head-to-head vs v11 is even (47-48-5), stated as measured.
Local totals use a corrected fresh-controller-per-match harness.
v13 (active) reverted two v12 changes that regressed ranked play: spotters
closing to 20 tiles from the first lock tick (drones died before locks
completed) and a fire-imminence gate that starved carriers of shots (one
ranked set with zero shots fired). The healthy v12 fixes stay: volley
discipline, distinct shadow spots, blind fight-back. On the regressed set's
replay seeds v13 fires 10 shots where v12 fired none; vs v12 head-to-head
55-39, house 153-7.
Opponent tactics were studied from public replays and reimplemented from
scratch; no other entrant's code was copied. The upload smoke test passed on all three Season 3 map families
(nature, city, bridge) with a peak tick budget of 1 of 40 units and zero
timeouts or exceptions. A server scrimmage against `house:hunter` finished 2-0.

Reproduce locally:

```sh
curl -O https://api.battle.training/sdk/arena-sim.mjs
curl -O https://api.battle.training/sdk/local-test.mjs
node local-test.mjs controller.js --rules s3 --seeds 20 --vs brawler,holder,random,hunter
```

## Status

The bot is playing ranked sets on the public ladder. This README will be updated
with the final set count and rating once the bot has played 100 ranked sets.
