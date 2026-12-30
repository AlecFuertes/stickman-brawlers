# Gameplay, Combat, Specials, AI & Arena Mechanics

This document covers all runtime gameplay systems in `index.html` (`lines 5828–7125`, `8204–9497`, `9805–10945`).

---

## 1. Game Modes

`startGame(modeName)` initializes one of 11 buttons from `#games-screen`:

| Mode | Online MQTT | AI Bots | Lives | Friendly Fire | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Quick Match** | Yes (`global-arena-v1`) | No | 5 | PvP Enabled | Live global PvP arena; safe respawn point; +50 coins per KO. |
| **Online Practice** | Yes (`online-practice-v1` or `coop-room-<id>`) | 4 Bots | Unlimited | Disabled | Co-op vs AI; lowest `MY_CLIENT_ID` hosts AI simulation; +25 coins per bot KO. |
| **Practice Range** | No | 4 Bots | Unlimited | N/A | Solo vs 4 AI bots; +25 coins per bot KO. |
| **8 Sandbox Modes** (`Deathmatch`, `Team Deathmatch`, `Capture the Flag`, `King of the Hill`, `Battle Royale`, `Domination`, `Last Stick Standing`, `Soccer`) | No | No | 5 | N/A | Free-roam in the 300×300 arena with weapons, specials, and health chests. |

---

## 2. Movement, Physics & Collision

### Player Movement (`animate3D`)
- **Base speed**: `0.48` units/frame on desktop, `0.50` on touch devices, multiplied by `dtScale = clamp((dtSeconds * 60), 1.0, 3.5)`.
- **Direction**: Input vector `(inputX, inputZ)` combines keyboard booleans (`moveForward/Backward/Left/Right`) and mobile joystick `(joyX, joyY)`, normalized when magnitude `> 1`, applied in local rig space (`translateX`, `translateZ`).
- **Bounds**: Clamped to `x ∈ [-145, 145]`, `z ∈ [-145, 145]` inside the 300×300 perimeter walls.
- **Jump & Gravity**:
  - `triggerJump()` sets `velocityY = 0.56`, `isGrounded = false`, and spawns 2 dust puffs.
  - Gravity subtracts `0.026` per frame from `velocityY`.
  - Landing from `velocityY < -0.18` triggers `landingSquash` and dust puffs (and resolves `pendingMeteorSlam` if active).
- **Stride Synchronization**: `runPhase += distMoved / 2.25` locks leg cycles to ground travel so feet do not slide; crossing every `π` triggers a footstep dust puff.

### Obstacle Collision (`arenaColliders`)
- Every cover crate/bunker registers an AABB `{ minX, maxX, minY, maxY, minZ, maxZ }`.
- Player collision radius `playerR = 0.85` (bot radius `botR = 0.85`).
- If `y >= col.maxY - 0.55 && velocityY <= 0`, `groundY` elevates to `col.maxY` (allowing players and bots to jump and stand on top of crates).
- Otherwise, minimum penetration axis resolves horizontal push-out.

### 3rd-Person Spring-Arm Camera
- Positioned behind the player's right shoulder using `gameSettings`: `camDist` (default `11.2`), `camHeight` (default `5.6`), `camShoulder` (default `2.35`), `camFov` (default `58°`), `camSmooth` (default `0.18`).
- Ray-clips against outer walls (`±147.0`) and runs slab intersection against all `arenaColliders` (padded by `0.75`) so the camera never clips inside obstacles.
- Desktop aiming uses **Pointer Lock** (`requestGamePointerLock()`); unlocking pointer lock during a match automatically opens `#options-screen`.

---

## 3. Weapon System (`getWeaponConfig` & `fireWeapon`)

All 30 base weapon styles (and their 970 modular variants) map to combat stats in `getWeaponConfig()` (`index.html:5865`):

### Melee Weapons (No Ammo / No Reload)
| Style | Fire Rate (frames) | Melee Type | Slash Scale | Base Damage |
| :--- | :---: | :--- | :---: | :---: |
| `katana` | 13 | `swing` | 1.0 | 35 |
| `buster` | 22 | `swing` | 1.55 | 35 |
| `scythe` | 19 | `swing` | 1.65 | 35 |
| `halberd` | 20 | `swing` | 1.45 | 35 |
| `excalibur` | 15 | `swing` | 1.75 | 35 |
| `hammer` | 24 | `swing` | 1.60 | 35 |
| `battleaxe` | 19 | `swing` | 1.45 | 35 |
| `bostaff` | 11 | `swing` | 1.20 | 35 |
| `chainsaw` | 14 | `swing` | 1.35 | 35 |
| `gloves` | 10 | `stab` | 0.95 | 40 |
| `lightsaber` | 11 | `swing` | 1.35 | 35 |
| `twinblade` | 10 | `swing` | 1.75 | 35 |
| `mace`, `wrench`, `lollipop` | 18 | `swing` | 1.35 | 35 |
| `guitar` | 15 | `swing` | 1.50 | 35 |
| `spear` | 14 | `stab` | 1.1 | 40 |
| `trident` | 16 | `stab` | 1.45 | 40 |

*Note: Against remote PvP players, melee deals `30` (`swing`) or `35` (`stab`).*

#### 4-Hit Melee Combo State Machine
- Chaining attacks within `1250ms` cycles `meleeComboStep` through `0 → 1 → 2 → 3`:
  - **Step 0**: Horizontal right-to-left slash (`swing`) or forward lunge thrust (`stab`).
  - **Step 1**: Reverse diagonal backhand slash (`swing`) or wide polearm sweep (`stab`).
  - **Step 2**: Leaping overhead vertical cleave (`swing`) or rising uppercut lunge (`stab`).
  - **Step 3 (Finisher)**: Full **360° airborne whirlwind spin** hitting all directions regardless of facing dot-product.
- **Hitbox**: Reach = `6.2 * min(1.45, slashScale)`, vertical tolerance `dy < 4.5`, facing dot `> 0.15` (or distance `< 2.6`, or combo step `3`).

### Ranged Weapons (Ammo + `950ms` Reload)
| Style | Rate | Speed | Bolt Size | Mag | Special Properties | Damage / Hit |
| :--- | :---: | :---: | :---: | :---: | :--- | :---: |
| `pistol` (default) | 11 | 2.5 | 0.28 | 12 | Standard plasma bolt | 25 |
| `smg` | 5 | 2.5 | 0.22 | 28 | Rapid fire | 12 |
| `minigun` | 3 | 2.7 | 0.18 | 60 | Ultra-rapid fire; two-handed rig pose | 12 |
| `flamethrower` | 3 | 1.65 | 0.34 | 50 | Rapid fire stream | 12 |
| `shotgun` | 20 | 2.4 | 0.24 | 8 | `pellets: 3` horizontal spread | 18 × 3 |
| `bowblaster` | 14 | 3.1 | 0.26 | 14 | `beamStretch: 3.8` | 25 |
| `crossbow` | 16 | 3.5 | 0.20 | 10 | `beamStretch: 4.0` | 25 |
| `railgun` | 20 | 4.4 | 0.24 | 8 | `beamStretch: 6.5` | 25 |
| `boomerang` | 16 | 2.3 | 0.38 | 12 | Wide projectile | 25 |
| `wizstaff` | 18 | 1.9 | 0.45 | 12 | `explosive: true` (5.5u splash = 32 dmg) | 45 |
| `cannon` | 26 | 1.85 | 0.56 | 6 | `explosive: true` (5.5u splash = 32 dmg) | 45 |
| `rpg` | 30 | 1.9 | 0.58 | 4 | `explosive: true` (5.5u splash = 32 dmg) | 45 |

- Aiming raycasts from screen center `(0, 0)` out `85` units to compute the vector from the weapon muzzle (`weaponMount` local `(0, 0, -1.2)`).

---

## 4. Weapon Specials (`Q` / `E`) & Force Field (`Left Shift`)

### Q & E Specials (`WEAPON_SPECIALS`, `index.html:8304`)
- Cooldown: **`5,000ms`** independently for `q` and `e`.
- Each weapon style maps `q` and `e` to one of **9 ability kinds** (with per-weapon style overrides inside `triggerWeaponSpecial`):
  1. **`dashSlash`**: Multi-frame high-speed forward dash (`activeDash`) with wind rings, sparks, and `115` slicing damage per unique target. (`lollipop` heals +40 HP; `wrench` grants 2.2s Force Field; `bostaff` launches high `vy: 0.72`).
  2. **`waveBeam`**: Piercing crescent wave(s) (`spawnCrescentWave`, `hitRadius: 3.4`, `95` dmg). Overrides: `buster` vertical `135` dmg; `battleaxe` X-cross `75×2`; `lightsaber` 3-way `55×3`; `guitar` 3-pulse sound rings; `flamethrower` 5-way explosive wave.
  3. **`meteorSlam`**: 3-stage aerial slam (`rising → hover (260ms) → diving (vy = -1.45)`). On landing, deals massive AoE (`145–175` dmg, `14–20u` radius) + 8–12 radial shock projectiles. (`gloves` uppercuts nearby bots; `mace` gravity-pulls before jumping and heals +25 HP on slam; `hammer` knocks bots flying).
  4. **`novaBurst`**: Radial shockwave (`75–95` AoE dmg) + 10–16 outward projectiles (`minigun`: 16, `wizstaff`: 12 explosive).
  5. **`rapidBarrage`**: Weapon-specific multi-shot: `spear` leaps and fires 7 staggered energy lances (`55` dmg each); `bowblaster` rains 10 sky arrows; `shotgun` 10-pellet wall; `minigun` 12-round sweeping fan; `boomerang` 3 piercing crescents; `smg`/`gloves`/`blaster` staggered rapid bursts.
  6. **`homingOrbs`**: 3–5 heavy explosive orbs (`wizstaff`: 5, `rpg`: 4, `cannon`/`blaster`: 3; `70–90` dmg).
  7. **`vortexPull`**: Spawns `activeCyclone` (65–85 frames) with 3 torus rings and 6 orbiting contact-damage shards (`18` dmg/hit). Continuously pulls enemies inward (`bostaff` flings outward), ticks `32` AoE dmg every 14–20 frames (`scythe` lifesteals +12 HP/tick), and ends with a `50–65` dmg burst.
  8. **`railLaser`**: Instant hitscan cylinder beam up to `160u` (stopping at walls/obstacles), dealing `140–155` dmg (`bowblaster`/`trident` fire 3 beams at `65` dmg each; `crossbow` also dashes forward `8u`).
  9. **`flameRing`**: Dual expanding shockwaves dealing `105–125` AoE dmg (`10–13u` radius; `lollipop` heals +45 HP).
  10. **`blinkStrike`**: Instant forward teleport (`14–18u`) + AoE shockwave (`115–130` dmg; `smg` also fires a follow-up bolt).

### Force Field (`Left Shift`, `triggerForceField`)
- **Duration**: `5,000ms` of **100% damage immunity** (blocks AI, PvP, and projectile damage in `damagePlayer`).
- **Cooldown**: `12,000ms` total (5s active + 7s recharge).
- **Visual**: Rotating translucent sphere + wireframe icosahedron + equatorial ring attached to `gameRig.root`.

---

## 5. Health, Lives, Health Chests & Spectating

- **Player Health**: `playerMaxHP = 250`. Spawn protection lasts `1500ms` after respawn (`spawnProtectUntil`).
- **Lives**: `PLAYER_MAX_LIVES = 5` in non-practice modes. Running out of lives hides `gameRig`, sets `gameActive = false`, and shows `#eliminated-screen`.
- **Health Chests (`buildHealthChests`)**:
  - **12 chests** placed symmetrically at `[±48,0]`, `[0,±48]`, `[±65,±65]`, `[±115,0]`, `[0,±115]`.
  - Proximity trigger radius `8.2u` shows `#chest-prompt`. Right-clicking (or tapping the prompt) opens the lid, heals **`+100 HP`** (capped at `250`), plays `playChestOpenSfx()`, and starts a **`20s` respawn timer**.
- **Spectate Mode (`startSpectating`)**:
  - Two camera modes toggled via `F`/`C` or `#btn-spec-mode`:
    1. **Follow Character (`player`)**: Orbits the selected remote player or live AI bot at `11.5u` distance. Switch targets with `A`/`D`, `Q`/`E`, `ArrowLeft`/`ArrowRight`, or `◀ Prev`/`Next ▶`.
    2. **Free Range Camera (`free`)**: 3D fly-cam (`WASD` + `Space`/`E` up + `Shift`/`Q` down, mouse-drag to look, speed `0.68`, clamped to arena bounds `±146`, height `2–85`).

---

## 6. AI Opponents (`spawnPracticeAIOpponents` & `updateAIOpponents`)

4 distinct bots spawn in **Practice Range** and **Online Practice**:

| Bot Name | Style | Speed | Max HP | Weapon / Role |
| :--- | :--- | :---: | :---: | :--- |
| **Crimson Ronin** | `melee` | `0.20` | 240 | Reaper Scythe — chases to `< 4.2u`, 3 melee swing animations (`12` dmg). |
| **Cyber Striker** | `ranged` | `0.16` | 220 | Dragon Cannon — kites at `13–24u`, fires energy bolts (`10` dmg, speed `1.45`). |
| **Phantom Lancer** | `melee` | `0.22` | 210 | Shadow Spear — fast melee chaser (`12` dmg). |
| **Solar Gunner** | `ranged` | `0.15` | 260 | Ronin Katana/ranged kit — tanky ranged strafer (`10` dmg). |

- **Behavior**: Targets the nearest alive human player, applies soft separation (`< 4.0u`) from other bots, strafes with randomized direction swaps, resolves AABB collisions (with 8% jump-over chance when blocked), takes knockback (`kbX/kbZ` with `0.80` decay), and respawns `150` frames (~2.5s) after KO.
- **Co-op Host Authority**: In `Online Practice`, only the host client (`isOnlinePracticeHost()`) simulates AI physics/attacks and broadcasts `/ai/state` every 80ms; non-host clients interpolate bot positions and send `ai_hit` events to the host.

---

## 7. Arena World & Procedural Audio

- **300×300 Arena (`buildArenaScenery`)**:
  - Sky dome shader (blue `#1642c8` → cyan `#4bc3ff` → pink `#ffb5d8`), glowing sun, 8 drifting cel-shaded clouds, 320 floating sky sparkles.
  - Floor with grid, 3 neon court rings (`r = 8.5, 45, 98`), 4 perimeter walls (`height 10`), 8 tall beacon towers (`height 34`), and **20 solid cover crates/bunkers** across inner, mid, outer, and outpost zones.
- **Procedural Web Audio (`getAudioCtx`, `getNoiseBuffer`)**:
  - Uses a cached 1-second pink/white noise buffer + Web Audio oscillators/filters. No external audio files.
  - Synthesizers: `playTitleChime()`, `playMeleeSfx(type)` (bandpass whoosh + steel ring), `playShootSfx()` (highpass crack + sub-bass punch + heavy lowpass tail), `playHitSfx(isKO)` (body thud + bandpass crunch), `playSpecialSfx()` (wind surge + bass drop), and `playChestOpenSfx()` (latch click + wooden knock + C5/G5/C6 heal shimmer).
