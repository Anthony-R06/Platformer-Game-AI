# AGENTS.md — Platform Game AI

## Project Overview

A single-level vertical platformer built with **Phaser 3** (loaded as a local script, not via npm). The player climbs from the bottom of a tall map to the top, collecting coins and discovering a secret area. No lives, no enemies, no game-over — reaching the top triggers a win and auto-restart.

This is a CMPM 120 course project. The authoritative game design spec lives in `DESIGN.md` at the repo root — consult it before implementing any gameplay feature.

## Running the Game

No build step. No package manager. Open `index.html` in a browser via a local HTTP server:

```bash
# Python (simplest)
python3 -m http.server 8000

# Node (if npx available)
npx serve .
```

Then navigate to `http://localhost:8000`. Opening the HTML file directly via `file://` will fail due to CORS restrictions on asset loading.

There are no tests, no linter, and no CI pipeline.

## Architecture

### Entry Point

`index.html` loads scripts in order:
1. `lib/phaser.js` — Phaser 3 library (bundled locally)
2. `src/Scenes/Platformer.js` — The main (and currently only) game scene
3. `src/main.js` — Phaser game config object and game instantiation

### Expected Source Files (referenced but not yet created)

| File | Purpose |
|---|---|
| `src/main.js` | Creates the Phaser.Game instance with config (physics, scale, scene list) |
| `src/Scenes/Platformer.js` | Single scene handling all gameplay: preload, create, update |

The project uses a **single-scene architecture** — everything runs in one Phaser scene class. There is no scene switching, no menu scene, no separate UI scene.

### Asset Pipeline

All assets are in `assets/` and loaded at runtime by Phaser's loader in the scene's `preload()` method. Assets are **not** bundled or processed.

### Tiled Map Integration

The level is authored in [Tiled](https://www.mapeditor.org/) and exported as `assets/platformer-level-1.tmj` (JSON format). Phaser loads this directly. Key details from DESIGN.md:

- The map is rendered at **2× scale** (18×18 tiles display as 36×36)
- World dimensions: 720×1080 (1×) → 1440×2160 (2× rendered)
- Tile positions and object positions from Tiled must be multiplied by 2 in game code
- Layer names have **intentional misspellings** — use them exactly: `Backround`, `Forground`
- The `Hole` layer is not loaded (editor-only)
- The `Secret` layer starts hidden and becomes visible/collidable on discovery
- Collision is driven by the `collides` custom property on individual tiles, **not** by layer

## Critical Gotchas

### Tile Collision Bias
`Phaser.Physics.Arcade.TILE_BIAS` must be set to **24** (default is 16). At gravity 1500, the player falls fast enough to tunnel through single-tile floors with the default bias.

### Coordinate Scaling
Everything from Tiled is in 1× coordinates. Game code must scale by 2: positions (`*= 2`), sprite scale (`setScale(2)`), world bounds, etc. This is easy to forget for coins and object layer items.

### Layer Name Misspellings
`Backround` and `Forground` are the actual Tiled layer names. Using the correctly-spelled English words will cause "layer not found" errors at runtime.

### Camera is Not Smooth
The camera snaps between three fixed vertical bands — it does not follow the player. This is by design (see DESIGN.md Camera section).

### Sprite Facing Direction
Phaser's `setFlip(true, false)` means facing **right**, and `resetFlip()` means facing **left** — the opposite of what you might expect. This is documented in DESIGN.md.

### Victory Sound Volume
The victory sound volume is set to 2.0, which causes clipping. This appears to be intentional per the design doc but worth noting.

## Code Conventions

- **No module system** — all source files are loaded via `<script>` tags in HTML order. Global scope is shared.
- **No TypeScript** — plain JavaScript only.
- **Phaser version** — the bundled `lib/phaser.js` is the sole copy; do not add a second copy via CDN or npm.
- **Single-scene pattern** — all game logic lives in one scene class. If additional scenes are added later, update `src/main.js` to register them.
- **Sound keys** — use the exact keys documented in DESIGN.md (`jumpSound`, `coinSound`, `buttonSound`, `victorySound`).
- **Asset keys** — Phaser loader keys used in the project: `tilemap_tiles` (tilemap image), `tilemap_sheet` (same image as spritesheet), `platformer_characters` (character atlas).

## Project Structure

```
├── index.html              # Entry point — loads Phaser, scene, and config
├── DESIGN.md               # Authoritative game design spec
├── lib/
│   └── phaser.js            # Phaser 3 library
├── src/
│   ├── main.js              # Game config + Phaser.Game instantiation (not yet created)
│   └── Scenes/
│       └── Platformer.js    # Main gameplay scene (not yet created)
└── assets/
    ├── platformer-level-1.tmj           # Tiled map data (JSON)
    ├── tilemap_packed.png              # Tileset image (18×18 tiles, 20 cols)
    ├── tilemap-characters-packed.png   # Character sprite atlas image
    ├── tilemap-characters-packed.json  # Character atlas metadata
    ├── kenny-particles.json            # Particle atlas metadata (multiatlas)
    ├── kenny-particles-0.png..4.png    # Particle atlas pages
    ├── *.mp3                           # Sound effects
    └── Starter Platformer.tiled-*      # Tiled editor project/session files
```

## When Adding Features

1. **Check DESIGN.md first** — it defines all physics values, positions, layer names, and gameplay rules. Do not invent values; use what the spec provides.
2. **Respect the 2× scale** — any new Tiled object positions must be scaled.
3. **Use existing asset keys** — don't duplicate loads of images already loaded under a different key.
4. **Maintain script load order** — `Platformer.js` must define the scene class before `main.js` references it.
5. **No package.json** — if a new dependency is needed, add it as a `<script>` tag or place the file in `lib/`. Do not introduce npm/yarn.
