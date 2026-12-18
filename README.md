# Nocturne Watch: The Amber Archive

[![make.fun · best-stealth-game-20261216-1200](https://make.fun/badge/best-stealth-game-20261216-1200.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200?utm_source=github&utm_medium=readme&utm_campaign=best-stealth-game-20261216-1200)
[![rank](https://make.fun/badge/best-stealth-game-20261216-1200/adityawirawan002/nocturne-watch/rank.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-stealth-game-20261216-1200)
[![reward](https://make.fun/badge/best-stealth-game-20261216-1200/adityawirawan002/nocturne-watch/reward.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-stealth-game-20261216-1200)

A top-down moonlit observatory and clockwork museum stealth heist game built with pure static HTML5 Canvas, modern ES modules, and procedural Web Audio — zero external assets, zero network requests, and zero build steps.

## Play Locally

Serve `game/` with Node 22.18+ (or any static HTTP server):

```bash
node serve.ts
# or: python3 -m http.server 8080 --directory game
```

Then open `http://localhost:8080` in desktop Chrome.

## Controls

- **`WASD` / Arrow Keys**: Move
- **`Space` / `C`**: Toggle Shadow Crouch (silent movement, vastly reduced detection in indigo shadow pockets and behind marble cover plinths)
- **`Shift`**: Sprint (faster escape, emits visible acoustic noise ripples that alert nearby watchmen)
- **Mouse Aim + Left-Click**: Throw a **Brass Chime** (parabolic arc + acoustic ripple rings that lure nearby watchmen off patrol to investigate)
- **`E`**: Snuff / relight nearby wall lanterns (dynamically expands cool shadow cover) or collect relics
- **`R`**: Instant mission retry
- **`1`–`4`**: Jump directly to Missions I–IV
- **`M`**: Mute / unmute procedural Web Audio
- **`Esc` / `P`**: Pause

## 4 Handcrafted Missions

1. **I. The Orrery Gallery** — Classic museum loop with carved cover plinths, central brass orrery, 3 patrolling watchmen, 3 switchable lanterns, and 1 Solar Astrolabe relic.
2. **II. The Clockwork Cloister** — Intersecting marble piers with overlapping sightlines, choke-point lanterns, 4 watchmen, and 2 relics.
3. **III. The Porcelain Rotunda** — Radial gallery featuring sound-amplifying marble floor rings, quiet velvet runners, a rotating central sentinel, and 2 relics.
4. **IV. The Grand Astrolabe Vault** — Multi-wing treasury heist with 5 watchmen, sweeping watch-beam, 4 switchable lanterns, and 3 imperial relics guarding the emerald EXIT skylight.

## Stealth Systems

- **Wall- & Cover-Clipped Vision Cones**: Exact 2D raycast visibility polygons (`game/src/geometry.js`) clipped cleanly around walls and display plinths.
- **Dynamic Light vs. Shadow**: Wall-occluded golden lantern pools contrast with cool indigo shadow safe zones; snuffing lanterns with `E` carves new shadow corridors.
- **3-Stage Recoverable Detection**: `PATROL` (warm amber) -> `SUSPICIOUS` (orange `?` filling gauge) -> `ALERTED / SEARCHING` (crimson `!` with dashed `LAST SEEN` ghost marker). Break line of sight behind cover or shadow and guards sweep `LAST SEEN` before cooling back down to patrol.
- **Acoustic Readability**: Concentric guard footstep ripples reveal patrolling watchmen around corners; sprinting, resonant marble floors, velvet rugs, and thrown brass chimes all feed into guard hearing.

## Build Dossier

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
