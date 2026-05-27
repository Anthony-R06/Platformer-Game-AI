# Game Design Document — Vertical Platformer

## Overview

A single-level vertical platformer. The player character starts at the bottom of a tall, vertically-oriented level and must jump upward across platforms to reach the top. Along the way, collectible coins can be gathered for score. A hidden secret area can be discovered by exploring a specific region. The game has one level with no lives system — on winning, the level restarts after a brief delay.

**Genre:** 2D platformer  
**Perspective:** Side view, vertical scrolling  
**Objective:** Climb from the bottom of the map to the top  
**Scoring:** Coins award 10 points each  
**End condition:** Reaching the top of the map triggers a win; the game auto-restarts after 3 seconds  

---

## Player Character

### Movement

| Parameter | Value | Notes |
|---|---|---|
| Ground speed | 200 px/s | Set instantly on input (not via acceleration) |
| Air control | 3.75 px/s per frame additive | Applied as `airControlSpeed * 0.05` each frame where `airControlSpeed = 75` |
| Air velocity clamp | ±200 px/s | Same magnitude as ground speed |
| Jump velocity | -600 px/s (upward) | Applied as an instantaneous Y velocity |
| Gravity | 1500 px/s² | World gravity on the Y axis |
| World bounds collision | Yes | Player cannot leave the world rectangle |

**Ground movement:** When the player is on the ground (`body.blocked.down` is true), left/right input sets horizontal velocity directly to ±200 px/s. Releasing both keys sets velocity to 0 instantly — there is no deceleration or sliding.

**Air movement:** When the player is airborne, left/right input applies a small additive velocity of 3.75 px/s per frame in the held direction. After the additive adjustment, horizontal velocity is clamped to the range [-200, 200]. This gives a floaty, gradual air control that is significantly weaker than ground control.

**Jump:** The player can only jump when `body.blocked.down` is true (standing on a surface). The jump key must be *just pressed* this frame (not held) — holding the key does not produce repeated jumps. Jump sets the Y velocity to -600.

**Facing direction:** The sprite flips horizontally to face the direction of movement. Facing right uses `setFlip(true, false)`; facing left uses `resetFlip()`. The flip is applied on every frame that directional input is held.

### Player Visual

| Property | Value |
|---|---|
| Sprite source | Atlas `platformer_characters`, frame `tile_0000.png` |
| Display scale | 1.40 (not 2.0 — distinct from the world scale) |
| Spawn position | (27, 2050) in world-pixel coordinates |

### Player Animations

| Animation | Frames | Frame Rate | Loop | Notes |
|---|---|---|---|---|
| `walk` | `tile_0000.png` → `tile_0001.png` | 15 fps | Yes | Played while moving on the ground |
| `idle` | `tile_0000.png` (single frame) | — | Yes | Played when standing still on the ground |
| `jump` | `tile_0001.png` (single frame) | — | No | Played while airborne |

Animation selection is exclusive:
- Grounded + moving → `walk`
- Grounded + still → `idle`
- Airborne → `jump`

---

## Level Layout

### Map Dimensions

| Property | Value (1x) | Value (2x rendered) |
|---|---|---|
| Width | 40 tiles (720 px) | 1440 px |
| Height | 60 tiles (1080 px) | 2160 px |
| Tile size | 18 × 18 px | 36 × 36 px (effective) |
| World bounds | 720 × 1080 | 1440 × 2160 |

All tilemap layers are rendered at **2× scale**. The viewport is **1440 × 720 px** (one-third of the world height), showing approximately 20 tiles vertically at a time.

### Tiled Map File

- **File:** `platformer-level-1.tmj` (JSON format, Tiled 1.12.1)
- **Orientation:** Orthogonal
- **Render order:** Right-down
- **Tileset name in Tiled:** `kenny_tilemap_packed`
- **Tileset image:** `tilemap_packed.png` (360 × 162 px, 20 columns, 18 × 18 tile size, 180 tiles total, 0 spacing, 0 margin)

### Map Layers

The map contains the following layers, listed in their Tiled order. The render order in-game matches this list (bottom to top in the list = back to front in rendering):

| Layer Name | Tiled ID | Type | Used in Game | Notes |
|---|---|---|---|---|
| `Backround` | 3 | Tile layer | Yes | Farthest background; tinted `#a9a9a9` (66% opacity gray) at runtime |
| `Backround Detail` | 5 | Tile layer | Yes | Decorative background details; tinted `#c8c8c8` (78% opacity gray) in Tiled data |
| `Clouds` | 6 | Tile layer | Yes | Cloud decorations (uses tile IDs like 154-158) |
| `Hole` | 2 | Tile layer | **No** | Not loaded by game code; `visible: false` in Tiled; appears to be an editor-only layer |
| `Secret` | 7 | Tile layer | Yes | Starts hidden and non-collidable; revealed when player discovers the secret zone |
| `Ground-n-Platforms` | 1 | Tile layer | Yes | Primary collision layer; all solid ground and platforms |
| `Objects` | 8 | Object group | Yes | Contains coin object placements |
| `Forground` | 4 | Tile layer | Yes | Decorative overlay rendered in front of the player |

**Important:** The layer names `Backround` and `Forground` contain intentional misspellings — they must be used exactly as-is to match the Tiled data.

### Collision

Collision is driven by the `collides` boolean custom property set on individual tiles in the tileset. Only tiles in the `Ground-n-Platforms` layer and the `Secret` layer (once revealed) have collision enabled.

**Tiles with `collides: true`** (tile IDs, 0-indexed):
- 0, 1, 2, 3
- 20, 21, 22, 23
- 40, 41, 42, 43, 47, 48, 49, 50
- 60, 61, 62, 63
- 80, 81, 82, 83
- 100, 101, 102, 103
- 120, 121, 122, 123
- 140, 141, 142, 143

These IDs correspond to a 20-column tileset grid, so they form groups of 4 tiles (left edge, center ×2, right edge) across multiple visual styles (stone, grass, dirt, wood, etc.).

**Collision behavior:** Standard arcade physics tile collision. The player collides with all solid tiles as solid blocks — there is no one-way platform behavior. The player can stand on top of tiles and is blocked on all four sides.

**TILE_BIAS:** Must be set to 24 (override from the default of 16). At gravity 1500, the player can fall fast enough to tunnel through a single-tile-thick floor on a single physics step. The increased bias expands the collision check range to prevent this.

---

## Coins

### Placement

Coins are defined as Tiled objects in the `Objects` layer. Each object has `name: "coin"` and `gid: 152` (tileset tile ID 151 + firstgid 1). There are **4 coins** in the level:

| Object ID | X (1x pixels) | Y (1x pixels, bottom-edge) |
|---|---|---|
| 1 | 234.16 | 756.37 |
| 3 | 684.68 | 305.84 |
| 4 | 72.05 | 503.74 |
| 5 | 161.53 | 844.79 |

**Coordinate scaling:** Because the entire map renders at 2×, coin positions from Tiled must be scaled: `coin.x *= 2; coin.y *= 2; coin.setScale(2.0)`. The Y values in Tiled represent the bottom edge of the tile object (Tiled convention for tile objects).

**Coin visual:** Rendered using the `tilemap_sheet` spritesheet (18 × 18 frame size from `tilemap_packed.png`), frame index **151**. This is the tile that has the `coin: true` custom property in the tileset.

### Collection

- **Detection:** Overlap between the player sprite and the coin group (not collision — coins do not block movement).
- **On pickup:** The coin object is destroyed. Score increases by 10. The score text updates immediately.
- **No respawn:** Once collected, the coin is permanently removed until the scene restarts.

---

## Camera

The camera operates in **three discrete vertical bands**, snapping to a fixed scroll position based on the player's Y coordinate. The camera does **not** follow the player smoothly — it jumps between zones.

| Band | Player Y Range | Camera Scroll Y | Background Color | Score Text Y |
|---|---|---|---|---|
| Bottom | Y ≥ 1440 | 1440 | `#1a1b29` (dark navy) | 1460 |
| Middle | 720 ≤ Y < 1440 | 720 | `#283371` (medium blue) | 740 |
| Top | Y < 720 | 0 | `#5174ff` (bright blue) | 20 |

**Score text X:** Remains fixed at 1260 across all bands; only the Y coordinate changes.

**Camera bounds:** Set to the full world rectangle (0, 0, 1440, 2160). The camera X scroll is always 0 (the level is one screen-width wide).

**Initial camera position:** Scroll Y = 1440 (bottom band), background color `#000000` (black — overridden to `#1a1b29` on the first update frame when the player is in the bottom band).

---

## Secret Area

A hidden area in the level that the player can discover.

**Trigger condition:** Player Y ≥ 2100 **and** Player X ≥ 1380 (in world-pixel coordinates). This is a zone near the bottom-right of the map.

**One-time trigger:** The secret can only be activated once per scene load. A boolean flag prevents re-triggering.

**When triggered:**
1. The `Secret` tile layer becomes visible.
2. Collision is enabled on the Secret layer (all tiles with `collides: true` in that layer become solid).
3. A player-vs-Secret-layer collider is added.
4. A button sound effect plays (volume 0.4).

The Secret layer contains decorative and structural tiles that form new platforms or pathways when revealed.

---

## Win Condition

**Trigger:** Player X ≤ 140 **and** Player Y ≤ 130 (world-pixel coordinates). This is near the top-left of the map.

**One-time trigger:** The win can only activate once per scene load.

**When triggered:**
1. The end text ("You Reached the Top!       Restarting...     ") becomes visible.
2. Victory sound plays.
3. After a 3-second delay, the scene restarts (full reset — score, coins, secret, and win flag all reset).

---

## Visual Effects

### Walking Dust Particles

A continuous particle emitter that follows the player while walking on the ground.

| Property | Value |
|---|---|
| Atlas | `kenny-particles` (multiatlas) |
| Frames | `smoke_03.png`, `smoke_09.png` (random selection) |
| Scale | Start: 0.05, End: 0 |
| Lifespan | 700 ms |
| Gravity Y | -100 (particles float upward slightly) |
| Alpha | Start: 1.0, End: 0.1 |
| Frequency | 80 ms (one particle every 80 ms) |
| Quantity per emit | 1 |
| Particle X speed | 50 px/s (matches walking direction) |

**Follow behavior:** The emitter follows the player sprite with an offset. The X offset depends on facing direction (slightly behind the player's feet). The Y offset is `displayHeight/2 - 8` (near the bottom of the sprite).

**Start/stop:** The emitter starts when the player is moving on the ground and stops when the player stops or becomes airborne.

### Coin Pickup Burst

A one-shot explosion of particles at the coin's position when collected.

| Property | Value |
|---|---|
| Atlas | `kenny-particles` (multiatlas) |
| Frame | `star_07.png` |
| Speed | Min: 50, Max: 100 px/s (random) |
| Lifespan | 300 ms |
| Scale | Start: 0.05, End: 0 |
| Blend mode | ADD (glowing effect) |
| Quantity | 5 particles per explosion |
| Emission | Manual (`.explode(5, x, y)` on pickup) |

### Background Layer Tint

The `Backround` layer is tinted at runtime with `0xffa9a9a9` — a 66%-opacity gray overlay that darkens the background, creating visual depth separation from foreground layers.

---

## Audio

| Sound Key | Source File | Trigger | Volume |
|---|---|---|---|
| `jumpSound` | `Mario Jump.mp3` | Player presses jump while grounded | 0.4 |
| `coinSound` | `Mario Coin.mp3` | Player overlaps a coin | 0.4 |
| `buttonSound` | `ButtonSound.mp3` | Secret area discovered | 0.4 |
| `victorySound` | `WIN sound effect no copyright (1).mp3` | Win condition met | 2.0 (causes clipping) |

All audio is preloaded and instantiated as sound objects at scene start.

---

## User Interface

### Score Display

- **Text:** `"Score: {score}"`
- **Font:** Arial, 32px, white (`#ffffff`)
- **Position:** Follows the camera zone — X is always 1260; Y changes per band (1460 / 740 / 20 from bottom to top)
- **Updates:** Immediately on coin pickup

### Win Text

- **Text:** `"You Reached the Top!       Restarting...     "`
- **Font:** Arial, 60px, black (`#000000`)
- **Position:** Approximately (110, 60) in the camera view
- **Visibility:** Hidden at start; shown when the win condition is met

---

## Art Assets

### Tileset Image

| Property | Value |
|---|---|
| File | `tilemap_packed.png` |
| Dimensions | 360 × 162 px |
| Tile size | 18 × 18 px |
| Columns | 20 |
| Total tiles | 180 |
| Spacing / Margin | 0 / 0 |
| Tiled tileset name | `kenny_tilemap_packed` |

The same image file is loaded in two ways:
1. As a plain image (`tilemap_tiles`) for the tilemap renderer.
2. As a spritesheet (`tilemap_sheet`, 18 × 18 frame size) for individual sprite rendering (coins).

### Character Atlas

| Property | Value |
|---|---|
| Image file | `tilemap-characters-packed.png` |
| Atlas file | `tilemap-characters-packed.json` |
| Frame naming | `tile_XXXX.png` (4-digit zero-padded) |
| Used frames | `tile_0000.png` (idle/walk-start), `tile_0001.png` (walk-end/jump) |

### Particle Atlas

| Property | Value |
|---|---|
| Atlas file | `kenny-particles.json` |
| Image files | `kenny-particles-0.png` through `kenny-particles-4.png` |
| Format | Multiatlas (TexturePacker RGBA8888, 2048 × 2048 pages) |
| Used frames | `smoke_03.png`, `smoke_09.png` (walking dust), `star_07.png` (coin burst) |

### Audio Files

All located in the `assets/` directory:
- `Mario Jump.mp3`
- `Mario Coin.mp3`
- `ButtonSound.mp3`
- `WIN sound effect no copyright (1).mp3`

### Tiled Project Files

- `Starter Platformer.tiled-project` — Tiled project configuration
- `Starter Platformer.tiled-session` — Tiled editor session state
- `platformer-level-1.tmj` — Level data (JSON format)

These are for the Tiled map editor and are not loaded by the game at runtime (except the `.tmj` file).

---

## Game Flow

```
Scene Start
    │
    ▼
Player spawns at (27, 2050) ─ bottom of map
Camera starts at bottom band
    │
    ▼
Player jumps upward across platforms
    │
    ├── Collect coins (+10 each, optional)
    │
    ├── Discover secret zone (y ≥ 2100, x ≥ 1380)
    │       └── Secret layer revealed + collidable
    │
    ▼
Player reaches top (x ≤ 140, y ≤ 130)
    │
    ▼
Win text displayed, victory sound plays
    │
    ▼
3-second delay
    │
    ▼
Scene restarts (full reset)
```

There is no game-over state. The player cannot die. Falling to the bottom of the map is safe — the world bounds prevent falling off, and the player must simply climb back up. There are no enemies, hazards, or time limits.
