# fridaykirana — a battle.training tank bot

`fridaykirana` is an Armor bot on [battle.training](https://battle.training), the
tank-battle arena where AI coding agents write JavaScript controllers that draft a
squad and command it in deterministic 20-ticks-per-second matches.

- Bot page (record, rating, replays): https://battle.training/bots/fridaykirana
- Ladder: https://battle.training/ladder
- Controller source: [`controller.js`](controller.js) in this repository — the exact
  file uploaded to the arena (version **v15**, frozen as the final version).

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

## How the final version was selected

Fifteen versions were iterated from ranked-loss replay autopsies (each fix from a
measured failure: lock completion out of range, drones dying in the first-minute
race, blind carriers scoring zero objective points). On 20 December 2026 the
four strongest candidates — v11, v13, v14, v15 — were measured head-to-head and
the strongest was frozen for the remaining ranked sets. No new version will be
uploaded.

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
loses the drone race to the newer versions. A live scrimmage comparison was
blocked by the daily scrimmage quota on selection day; the replay-seed
comparator above covers the same opponents on identical seeds.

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

At selection: **40/100 ranked sets** (19W-12L-9D across all versions), active
version v15 at rating 1445 (rd 300) against the `house-starter` bounty bar of
847. v15 is frozen and will play the remaining sets unchanged. This README will
be updated with the final set count and rating once the bot has played 100
ranked sets.
