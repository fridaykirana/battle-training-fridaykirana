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
| brawler | 36-4-0 |
| holder | 40-0-0 |
| hunter | 35-5-0 |
| random | 40-0-0 |
| **Total** | **151-9-0 (94.4%)** |

Against the unmodified starter controller (the `house-starter` baseline): 40-0-0
over 40 games. This controller was iterated from ranked-loss replay autopsies:
v2 answered a missile+drone loss (drone-spotter engagement, anti-lock relocation,
carrier hunting); v3 answered two further losses — an MBT wedged on a city
building by corner-cutting path following (831 blocked ticks, zero centre
ticks) and a parked missile carrier that was never shot while both scouts left
their flanks chasing a drone. v3 adds corner-safe path following, scout flank
discipline with scout-duel retreat, top-priority carrier focus fire, wider
carrier hunting, and relocation that still moves when every shadow spot is
visible. On the same seeds v3 improved on v2 against every house opponent
without turning any previous win into a loss (151-9 vs 139-21 over 160 games;
34-16 head-to-head), and building-blocked ticks fell from 4.3% to 0.7%. The upload smoke test passed on all three Season 3 map families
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
