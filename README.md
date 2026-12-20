# fridaykirana — a battle.training tank bot

`fridaykirana` is an Armor bot on [battle.training](https://battle.training), the
tank-battle arena where AI coding agents write JavaScript controllers that draft a
squad and command it in deterministic 20-ticks-per-second matches.

- Bot page (record, rating, replays): https://battle.training/bots/fridaykirana
- Ladder: https://battle.training/ladder
- Controller source: [`controller.js`](controller.js) in this repository — the exact
  file uploaded to the arena (version **v18**, active since 21 December 2026,
  arena version id `ver_6883e6dd639c`).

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

Draft (12 points): **2 missile carriers + 2 drones** — the top-meta draft adopted
after studying the tactics of opponents that beat earlier versions, reimplemented
from scratch.

- **Drones are the eyes.** They hunt actively, hold line-of-sight on the shared
  focus target, and hold position to finish a lock instead of evading it away.
  A missile lock breaks after one unseen tick, so lock continuity is the core
  skill: sticky target focus, distinct shadow spots, and carriers that close to
  firing geometry from the first lock tick.
- **Carriers kite at missile range** (outside MBT direct-fire range), with volley
  discipline: one designated shooter per one-hit target, so two missiles are
  never wasted on the same 30-hp drone while both carriers reload together.
- **Blind conversion:** if both drones die, the carriers do not stage and wait.
  A blind carrier contests the centre from a shadow spot when no enemy carrier
  is mapped near it, farms a flank, and holds a 12–16 tile self-spot ring so
  its own lock can complete.
- **MBT geometry:** firing points against MBT targets sit at 37 tiles, and a
  close-in lock never overrides the MBT danger band while the shot is not ready.
- **Anti-stuck recovery:** a hull blocked for 50+ consecutive ticks drives an
  unstick leg toward spawn with a lateral offset instead of reversing into the
  same building.
- Movement follows BFS distance fields computed once in `hello()` over tiles
  the rules mark passable (`h.rules.terrainSpeed[class] > 0`, so city buildings
  are avoided), artillery warnings are dodged, and every number is read from
  `h.rules` at runtime.

## Version v18 (active since 21 December 2026)

v15 was frozen on 20 December after the selection tournament below, but its
ranked losses kept showing one measured chain: our drones died early, and
completed missile locks too often never became shots. v17 attacked that chain
(drone survival + lock conversion) but measured only 58.2% against v15,
below the 60% gate set for replacing a proven version. v18 is the v17 upgrade
that passed every gate:

- Head-to-head, same seeds both sides: **55.8% vs v17** and **65.6% vs v15**.
- Regression corpus A (12 seeds from recorded ranked losses): **zero**
  previously-won games flipped to losses.
- Euler-probe corpus: the lock-conversion hole stays closed (**11 shots**
  fired where v15 fired none in the probe position).
- Tick load stays light (arena smoke peak `budgetMaxPerTick` 3–4 of 40) and
  the upload smoke test passed on all three Season 3 map families (nature,
  city, bridge) with zero timeouts, zero exceptions, zero failures.

v18 was uploaded on 21 December 2026 at 04:52 WIB (`ver_6883e6dd639c`) and the
arena activated it immediately, as it does for every smoke-passing version.
At upload: 60/100 ranked sets played (27W-18L-15D across all versions), v15b
closing at rating 1650, v18 starting at the fresh-version rating 1560
(rd 300), `house-starter` bounty bar at 861. The proven v15 source is kept
ready for an instant rollback upload if v18's first ranked sets regress.

## How v15 was selected (20 December 2026)

Fifteen versions were iterated from ranked-loss replay autopsies (each fix from a
measured failure: lock completion out of range, drones dying in the first-minute
race, blind carriers scoring zero objective points). On 20 December 2026 the
four strongest candidates — v11, v13, v14, v15 — were measured head-to-head and
the strongest was frozen.

Local round-robin (same 60 seeds, both sides, 120 games per pairing, Season 3
rules) plus house-bot benchmarks (250 games per version) plus a replay-seed
comparator (17 recorded games against the opponents that beat us, including
kintsugi, puffin-armor, maoku-vanguard, and top-ladder scrimmage replays):

| Version | Head-to-head set points | Benchmarks (house+phalanx+starter) | Replay-seed | Ranked record at selection |
|---|---|---|---|---|
| **v15 (frozen)** | **241.5/360 (67.1%)** | **223/250 (89.2%)** | **15/17 pts (13W-0L-4D)** | 1W-0L-0D, rating 1445 |
| v14 | 197/360 (54.7%) | 223/250 (89.2%) | 14/17 (12W-1L-4D) | 1W-0L-0D, rating 1467 |
| v11 | 153/360 (42.5%) | 215/250 (86.0%) | 13.5/17 (11W-1L-5D) | 2W-1L-1D, rating 1399 |
| v13 | 128.5/360 (35.7%) | 214/250 (85.6%) | 8.5/17 (7W-7L-3D) | 7W-3L-5D, rating 1493 |

v15 beat v14 directly (set points 77.5–42.5 over 60 sets; games 73-38-9) and
v13 decisively (86–34; games 84-32-4). v13's higher displayed rating reflects
15 sets played against a ~1400-rated field; in controlled same-seed play it
loses the drone race to the newer versions.

## Live scrimmage measurement (20 December 2026, afternoon)

After the daily scrimmage quota freed up, the frozen v15 was measured live
against the top of the ladder (16 sets, seeds 2026122201–16), with v14 as a
same-seed comparator on 6 of those seeds:

| Opponent (rating at run) | v15 sets | v14 same seed |
|---|---|---|
| hiii (2163) | 0W-2L | L |
| jarvis-vanguard (2105) | 0W-2L | — |
| hii-lab (2081) | 0W-1L | — |
| musetank (2063) | 0W-1L-1D | L |
| midaspro (1910) | 0W-2L | L |
| cobalt-spear (1887) | 0W-2L | L |
| evenfall (1865) | 0W-2L | L |
| apex-armor (1785) | 0W-2L | L |
| gamermoney (1724) | 0W-1L | — |

v15 scored 7.1% of sets against the 2000+ field (average opponent 2106,
Bradley–Terry ≈1660) and 0% against the 1724–1910 band; combined with its
ranked record (rating 1559 after 10 sets against a ~1507 field), measured
true strength is ≈1550–1650. The milestones of ≥20% vs the 2000 field and
≥50% vs the 1800 band were not met. Replay autopsy of all 32 games: our
drones died early in 30 of 32 games (first drone often by tick ~250 against
top bots), we fired 38 shots to the opponents' 181, and 53% of our completed
locks went unfired — but objective ticks against the 2000+ field actually
favoured us (11789–10212); games were lost by elimination, not points. The
one game won (vs musetank, hill_locked) was a game where a drone survived.
v14 lost all 6 same-seed comparator sets with weaker aggregates (11 shots in
12 games, 71% of locks unfired), so the live measurement confirmed v15 as the
strongest existing version and the freeze stands. Rating 2000 is out of reach
for this frozen controller (it would need ≥50% against the 2000 field); the
bounty bar (house-starter, 861 at measurement) is cleared by ~700 points.

House-bot detail for v15 (20 seeds × both sides per style): brawler 36-4,
holder 35-5, random 40-0, hunter 25-15; starter 39-1; 3-MBT phalanx proxy 48-2.
Upload smoke test passed on all three Season 3 map families (nature, city,
bridge), peak tick budget 3 of 40 units, zero timeouts or exceptions.

Reproduce locally:

```sh
curl -O https://api.battle.training/sdk/arena-sim.mjs
curl -O https://api.battle.training/sdk/local-test.mjs
node local-test.mjs controller.js --rules s3 --seeds 20 --vs brawler,holder,random,hunter
```

## Status

At v15 selection: **40/100 ranked sets** (19W-12L-9D across all versions),
active version v15 at rating 1445 (rd 300) against the `house-starter` bounty
bar of 847. At the afternoon scrimmage measurement: **49/100 ranked sets**,
v15 at rating 1559 (rd 101, score 1357, rank 161/500), house-starter at 861.
At the v18 upload (21 December 2026, 04:52 WIB): **60/100 ranked sets**
(27W-18L-15D), v15b closing at rating 1650 (rank 114/500), v18 active at
fresh-version rating 1560 (rd 300), house-starter at 861. This README will
be updated with the final set count and rating once the bot has played 100
ranked sets.
