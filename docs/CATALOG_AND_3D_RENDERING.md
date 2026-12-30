# Item Catalog, Cosmetics & 3D Rendering Pipeline

This document details the 4,000-item catalog, procedural 2D Canvas icons, cel-shaded Three.js rendering helpers, articulated stickman rig, and 3D render loops (`index.html:1836–2088`, `3066–5827`, `10051–11067`).

---

## 1. The 4,000-Item Catalog (`buildCatalog`)

### Categories & Counts
`CATEGORIES = ['hats', 'weapons', 'shirts', 'pants']`
- **Base unique items (`UNIQUE_ITEMS`)**: `30` hand-crafted styles per category = **120 unique 3D models** (`index 1..30`).
- **Starter items (`starter: true`)**: Items `1..4` in each category (**16 total** free starter items).
- **Modular 3D-modified items (`index 31..1000`)**: `970` generated items per category = **3,880 modular variants**.
- **Grand Total**: **1,000 items per category × 4 = 4,000 items**, indexed in `CATALOG[cat]` (array) and `ITEM_BY_ID[id]` (lookup map, e.g. `'hats-32'`).

### Procedural Generation Formula (`index 31..1000`)
For `k = n - 31` (`0..969`):
- `base = baseList[k % 30]`
- `cycle = Math.floor(k / 30)` (`0..32`)
- `modName = CATEGORY_MODS[cat][cycle % 14]`
- `tier = Math.floor(cycle / 14)` (`0, 1, 2`)
- `theme = ANIME_THEMES[(k * 7 + cycle * 5 + tier * 11) % 20]`
- `rarity`: `n > 600 ? 'legendary' : n > 280 ? 'epic' : n > 140 ? 'rare' : theme.rarity`
- `price`: `{ common: 225, rare: 350, epic: 550, legendary: 900 }[rarity] + ((n % 7) * 50) + tier * 200`
- `name`: `${tierWord}${theme.prefix} ${MOD_LABELS[modName]} ${base.name}`
  - **Special Override**: `hats-32` is hardcoded to `'Mecha Zero Ronin Hat'` (`ANIME_THEMES[14]`, `legendary`).

### 20 Anime Color Themes (`ANIME_THEMES`)
`Astral`, `Inferno`, `Blood Moon`, `Frostbite`, `Voidwalker`, `Sakura`, `Neon Tokyo`, `Solar God`, `Jade Dragon`, `Obsidian`, `Valkyrie`, `Venom`, `Stormbreaker`, `Crimson Fang`, `Mecha Zero`, `Golden Lotus`, `Phantom`, `Eclipse`, `Cyber Ronin`, `Hyperion`.

### 14 Modular 3D Attachments per Category (`CATEGORY_MODS`)
- **Hats**: `haloRing`, `hornPair`, `orbitCrystals`, `plumeFeather`, `cyberAntenna`, `starCrest`, `flameTips`, `crownSpikes`, `twinWings`, `thirdEye`, `lightningArc`, `orbitMoons`, `mechEars`, `dragonCrest`.
- **Weapons**: `energyCoils`, `orbitRunes`, `spikedGuard`, `flameAura`, `frostShards`, `laserSight`, `twinCore`, `dragonWings`, `chainWrap`, `prismCore`, `floatingRings`, `voidOrbs`, `plasmaFins`, `lightningCoil`.
- **Shirts**: `sageRings`, `backBlades`, `shoulderSpikes`, `energyCape`, `miniJets`, `chestCore`, `auraScarf`, `haloWings`, `twinCannons`, `tailWhip`, `crystalPauldrons`, `floatingShields`, `dragonSpines`, `orbitSatellites`.
- **Pants**: `kneeBlades`, `ankleHalos`, `thrusterJets`, `crystalShards`, `sideHolsters`, `chainBelt`, `neonRings`, `wingAnklets`, `spikeGreaves`, `hoverDiscs`, `runeCoils`, `mechPistons`, `iceSpikes`, `goldTassels`.

---

## 2. Procedural 2D Canvas Icons (`generateItemIcon`)

- Renders a `96×96` offscreen `<canvas>` thumbnail per item and memoizes the `dataURL` in `iconCache[item.id]`.
- Draws a radial anime spotlight backdrop (`#222746 → #111322`), bold `#0b0d19` ink outlines (`lineWidth: 2.5`), style-specific vector silhouettes for all 120 base styles, the `#index` badge in the top-left, and a 4-point anime sparkle in the top-right when `item.mod` is present.

---

## 3. Anime Cel-Shading Helpers (`index.html:3810–3860`)

| Helper | Purpose |
| :--- | :--- |
| `getToonGradientMap()` | Creates a cached 3-band nearest-neighbor `THREE.DataTexture` (`[115, 200, 255]`) for crisp 3-step anime cel shading. |
| `makeToonMat(color, emissive, intensity)` | Returns `THREE.MeshToonMaterial` bound to `getToonGradientMap()`. |
| `addAnimeOutline(mesh, scale = 1.055)` | Clones geometry as a child mesh using `THREE.BackSide` ink material (`0x0c0e1c`) scaled outward for inverted-hull cartoon outlines. |
| `addAnimeEdges(mesh)` | Adds `THREE.LineSegments` (`THREE.EdgesGeometry`) in `0x0c0e1c` for crisp architectural edges on arena walls, crates, and chests. |

---

## 4. Articulated 3D Stickman Rig (`createStickmanRig`)

Default player palette: `skinHex = 0xffd02b` (yellow), `shadowHex = 0xd95800`, `shoeHex = 0xffb71c`.
`body` is scaled `1.35×` inside `root`.

### Rig Hierarchy & Cosmetic Mount Points
```text
root (THREE.Group — world position & yaw rotation.y)
└── body (scale 1.35 — lean/twist/bank/hop animation)
    ├── head (Sphere r=0.50, y=3.56)
    ├── hatMount (y=3.96, scale=0.75)           <-- Hats & hat mods
    ├── torsoLine + caps (y=1.92..3.04)
    ├── shirtMount (y=2.52)                     <-- Shirts, capes, wings, jetpacks & shirt mods
    ├── pantsHipMount (y=1.94)                  <-- Belts, kilts, hip pouches & hip mods
    ├── leftLeg / rightLeg (hip, x=±0.17, y=1.92)
    │   ├── thigh + leftLegMount / rightLegMount   <-- Shorts / thigh sleeves
    │   └── leftKnee / rightKnee (y=-0.94)
    │       ├── shin + leftShinMount / rightShinMount <-- Shin sleeves, greaves, wraps
    │       └── foot + leftFootMount / rightFootMount <-- Boots, sneakers, hover skates, flippers
    └── leftArm / rightArm (shoulder, x=±0.16, y=2.96)
        ├── upper + leftArmMount / rightArmMount   <-- Moving shirt sleeves
        └── leftElbow / rightElbow (y=-0.62)
            ├── forearm + hand
            └── weaponMount (rightElbow only, y=-0.60, rot.x=-π/2) <-- Weapons & weapon mods
```

### Loadout Builder (`applyLoadoutToRig(rig, equipped)`)
1. Clears all 12 mount groups via `clearGroup()`.
2. Builds geometry for `hat`, `weapon`, `shirt`, and `pants` based on `item.style`, then appends any `item.mod` attachment geometry.
3. Adds thin `#0b0d19` ink seam rings (`makeInkRing`) at garment boundaries (collars, hems, cuffs) to separate clothing from the stickman body.
4. Special two-handed pose: when `weapon.style === 'minigun'`, both `animatePreview` and `animate3D` smoothly lerp `leftArm` across the torso to grip the minigun's top carry handle.

---

## 5. Shared 3D Locker & Store Preview (`ensureLockerPreview`)

- Instantiates a single `previewRenderer` (`WebGLRenderer` with `alpha: true`), `previewScene`, `previewCamera`, pedestal + glowing cyan ring, and `lockerRig`.
- Supports mouse and touch horizontal drag (`previewYaw`) with slow idle auto-spin (`+0.012 rad/frame`).
- When switching between `#locker-screen` and `#store-screen`, `ensureLockerPreview(targetHostId, customEquipped)` reparents `previewRenderer.domElement` into the active screen's container (`#locker-preview-canvas` or `#store-preview-canvas`) and resizes the camera/renderer without creating a second WebGL context.
- In Store, clicking any card calls `selectStorePreviewItem(item)` to try that item on `lockerRig` combined with the player's current loadout before purchasing.

---

## 6. Main 3D Loop (`animate3D`) Modes

`animate3D()` runs continuously via `requestAnimationFrame` and branches into 4 visual states:

1. **`gameActive === true`**: Full gameplay update (movement, collision, physics, 4-hit melee/ranged animations, camera spring-arm, AI bots, remote players, health chests, specials bar, Force Field).
2. **`spectating === true`**: Hides local `gameRig`, continues updating AI bots, remote players, and chests, and drives either Follow-Target orbit camera or Free-Cam flight.
3. **`currentScreen === 'title-screen'`**: Shows `titleRivalRig` (crimson rival with Samurai Kabuto, Reaper Scythe, Cloud Cloak, Shadow Slacks) and executes the one-shot 3-phase clash animation (`0..2.35` charge → `2.35..2.90` mid-air leap → `2.90+` impact sparks, camera shake, and dramatic freeze frame).
4. **Menu Showcase (all other screens)**: Hides `titleRivalRig`, frames `gameRig` on the right side of the screen (`camera.lookAt(-2.2, 3.1, 0)`) with gentle breathing and slow sway behind the menu UI.

### Mobile Performance Adaptations (`init3DWorld`)
On coarse-pointer small screens (`min(w, h) < 900`), WebGL disables antialiasing and shadow maps, locks `pixelRatio = 1`, reduces camera far plane (`420` vs `680`), reduces impact spark count (`4` vs `7`), and lowers MQTT state publish rate (`90ms` vs `60ms`).
