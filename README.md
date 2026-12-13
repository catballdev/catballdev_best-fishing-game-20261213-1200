# catballdev_best-fishing-game-20261213-1200

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/catballdev/catballdev_best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/catballdev/catballdev_best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Lantern Tide is a fully original, offline-capable HTML5 Canvas dusk-to-night pier fishing game with procedural art, WebAudio synthesis, 12 distinct species across three depth bands, tension-based reeling, field guide tracking, and gear upgrades.

## Run it

```sh
node serve.ts
# Open http://127.0.0.1:8080 in desktop Chrome
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=s6qc71ph&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>

## Lantern Tide — Game Overview

Cast from a lantern-lit timber pier as twilight settles into starlit night (~4 minutes per evening, or pack up anytime). Read water depth bands, set the hook within tight bite windows, manage line tension through sudden fish surges, log catches into your 12-species Field Guide, and sell the day's creel to upgrade your Rod, Line, Bait, and Lantern.

### Core Gameplay Loop
1. **Aim & Cast**: Hold `Space` or Left Mouse Button to charge cast power (`0–100`), linearly mapping landing distance across `120–520px` into **Shallow** (`120–250px`), **Mid** (`250–390px`), or **Deep** (`390–520px`) waters.
2. **Wait & Hook**: Wait `1.2–4.5s` (shortened by Bait upgrades) until the bobber dips with `!`, then press `Space` or click within `0.65s` (`0.45s` for rare night fish).
3. **Tension Reeling**: Fish trigger struggle bursts every `0.8–1.6s` lasting `0.5s`. Holding during a surge adds `+38/s` tension; releasing eases `-30/s`. Reaching `100` snaps the line. Reel progress accumulates only inside the `15–85` safe zone.
4. **Night Lantern & Rare Species**: Three rare nocturnal species only appear after nightfall inside your lantern's illuminated range on the water.
5. **Day Summary & Gear Shop**: Review itemized catches, total day worth, Field Guide (`n/12`), and buy Rod, Line, Bait, and Lantern upgrades for the next evening.

### Controls
- **Hold / Release `Space` or Left Mouse**: Charge & cast / Hook bite / Reel tension control
- **`P`**: Pause / Resume (freezes evening clock and tension)
- **`E`**: Pack Up & Open Day Summary / Shop (when idle)
- **`M`**: Mute / Unmute procedural WebAudio sound effects
- **`R`**: Restart run
- **`1–4`** (in Shop): Purchase Rod / Line / Bait / Lantern upgrades

### Module Structure
- `game/index.html` — Offline static entry page
- `game/src/config.js` — Tuned constants, upgrade tiers, depth zones, seeded Mulberry32 PRNG
- `game/src/fish-data.js` — 12 procedural fish species across Shallow, Mid, and Deep+Night pools
- `game/src/cast.js` — Charge oscillation, linear cast mapping, trajectory preview, bite & hook timers
- `game/src/reel.js` — Surge generator, tension physics, safe-zone progress & snap checks
- `game/src/audio.js` — Zero-asset WebAudio synthesizer (cast, splash, bite chime, reel ticks, catch splash)
- `game/src/render.js` — Procedural dusk-to-night sky, pier, lantern glow, moths, gulls, waves, angler & 12 species renderers
- `game/src/hud.js` — Center-anchored wooden plaques, tension arc gauge, catch log, rare discovery card
- `game/src/shop.js` — Day summary ledger, 12-species Field Guide progress, gear upgrade cards
- `game/src/input.js` — Unified pointer and keyboard controls
- `game/src/main.js` — Main loop, state machine, deterministic `?shot=` & `?seed=` renderer
