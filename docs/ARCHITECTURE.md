# Stickman Rivals - Brawl Arena 3D: Architecture & High-Level Components

This document is the primary architectural reference for **Stickman Rivals - Brawl Arena 3D**. It starts with the high-level component layout and file map so any engineer or AI agent can navigate, reason about, and safely modify the codebase.

---

## 1. Repository & Runtime Overview

The project is a **zero-build, single-file browser 3D action game** (PWA-capable) with a Windows desktop launcher script.

| File | Size / Lines | Role |
| :--- | :--- | :--- |
| `index.html` | ~646 KB / 11,067 lines | Entire application: CSS styles, HTML screens/HUD, and all JavaScript game logic. |
| `manifest.json` | 9 lines | PWA web app manifest (`display: "standalone"`, theme `#ff2a5f`, bg `#080a14`). |
| `Play Stickman Rivals.bat` | 30 lines | Windows launcher. Checks if `http://localhost:8000/` is running; otherwise opens `https://alecfuertes.github.io/stickman-brawlers/` in Edge/Chrome `--app` mode (`1280x800`). |

### External Runtime Dependencies (CDN)
Loaded via `<script>` tags at the bottom of `index.html`:
1. **Three.js `r128`** (`https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js`) — 3D WebGL scene, cel-shaded materials, procedural geometry, raycasting, and lighting.
2. **MQTT.js `5.10.1`** (`https://cdn.jsdelivr.net/npm/mqtt@5.10.1/dist/mqtt.min.js`) — WebSocket MQTT client used for cloud account sync, real-time multiplayer arena networking, and the friends/co-op social system.

No bundler, backend server, or external audio/model assets are required: all 3D models, 2D icons, and Web Audio SFX are generated procedurally in JavaScript.

---

## 2. High-Level Component Architecture

```mermaid
flowchart TB
    subgraph UI["UI & Screen Manager (HTML/CSS + Navigation)"]
        Title["Title Screen"]
        Auth["Create Account / Sign In"]
        Menu["Main Menu"]
        Locker["Locker & Store (4,000 Items)"]
        SocialUI["Friends & Profile Screens"]
        SettingsUI["Settings (3 Tabs)"]
        HUD["In-Game HUD, Specials Bar, Mobile Controls, Spectate HUD"]
    end

    subgraph State["State & Persistence Layer"]
        PlayerState["playerState (coins, owned, equipped, favorites, profile)"]
        SettingsState["gameSettings (camera, sensitivity, keybinds, audio)"]
        LocalStore["localStorage (6 keys)"]
        CloudAcc["MQTT Cloud Accounts (Retained Topics)"]
    end

    subgraph Catalog3D["Catalog & 3D Asset Pipeline"]
        Catalog["Catalog Builder (120 Base + 3,880 Modular = 4,000 Items)"]
        IconGen["2D Canvas Icon Generator (iconCache)"]
        RigBuilder["Stickman Rig & Loadout Builder (Cel-Shaded Three.js)"]
        Preview3D["Shared Locker/Store 3D Preview Renderer"]
    end

    subgraph Engine["Core 3D Game Engine (animate3D)"]
        World["300x300 Arena, Colliders & 12 Health Chests"]
        Input["Desktop (Pointer Lock + Keybinds) & Mobile Touch"]
        Combat["Melee 4-Hit Combos, Projectiles, Q/E Specials, Force Field"]
        AI["Practice/Co-op AI Opponents (4 Bots)"]
        Camera["Spring-Arm 3rd-Person Cam + Spectate (Follow/Free)"]
        Audio["Procedural Web Audio SFX Synthesizer"]
    end

    subgraph Net["Real-Time Networking (MQTT over WSS)"]
        ArenaMP["Global Arena & Co-op Rooms (State + Events + AI Host Sync)"]
        SocialMP["Friends Presence, Requests & Co-op Invites"]
    end

    UI --> State
    UI --> Catalog3D
    State <--> LocalStore
    State <--> CloudAcc
    Catalog --> IconGen
    Catalog --> RigBuilder
    RigBuilder --> Preview3D
    RigBuilder --> Engine
    Input --> Engine
    SettingsState --> Input
    SettingsState --> Camera
    SettingsState --> Audio
    Engine <--> ArenaMP
    SocialUI <--> SocialMP
    Engine --> HUD
```

---

## 3. Codebase Map (`index.html` Line Reference)

Because all code lives in `index.html`, use this line index to jump directly to any subsystem:

| Line Range | Subsystem | Key Symbols |
| :--- | :--- | :--- |
| `1 – 1300` | **CSS Styles** | Theme variables, screens, locker/store grids, HUD, title screen animations, mobile controls, specials bar, settings UI, responsive `@media (max-width: 820px)`. |
| `1301 – 1817` | **HTML Markup** | All 14 screens/overlays (`#title-screen`, `#username-screen`, `#signin-screen`, `#main-menu`, `#profile-screen`, `#friends-screen`, `#games-screen`, `#locker-screen`, `#store-screen`, `#settings-screen`, `#options-screen`, `#quit-screen`, `#eliminated-screen`, `#spectate-hud`), HUD, ability bar, mobile controls, `#canvas-container`. |
| `1822 – 1835` | **Utilities** | `logStatus`, `showToast`. |
| `1836 – 2088` | **Section 1: Item Catalog** | `UNIQUE_ITEMS`, `ANIME_THEMES`, `CATEGORY_MODS`, `MOD_LABELS`, `TIER_SUFFIXES`, `buildCatalog`, `CATALOG`, `ITEM_BY_ID`. |
| `2089 – 2544` | **Accounts, Cloud Sync & Profile** | `createDefaultState`, `loadState`, `saveState`, `applyDevUnlockIfOwner`, `hashPassword`, `cloudPublishAccount`, `cloudFetchAccount`, `renderProfileScreen`, `updateUsernameDisplays`, `updateCoinDisplays`. |
| `2545 – 3065` | **Section 2: Navigation, Auth & Pointer Lock** | `playTitleChime`, `dismissTitleScreen`, `submitInitialUsername`, `submitSignIn`, `requestGamePointerLock`, `openOptionsMenu`, `openScreen`, `setupTabs`. |
| `3066 – 3802` | **Section 3: 2D Icons, Locker & Store** | `generateItemIcon`, `updateLoadoutSummary`, `equipItem`, `buyItem`, `toggleFavorite`, `renderLocker`, `selectStorePreviewItem`, `renderStore`. |
| `3803 – 5718` | **Section 4: Cel-Shading & 3D Stickman Rig** | `getToonGradientMap`, `makeToonMat`, `addAnimeOutline`, `addAnimeEdges`, `createStickmanRig`, `applyLoadoutToRig`. |
| `5719 – 5827` | **Section 5: Live 3D Locker/Store Preview** | `ensureLockerPreview`, `animatePreview`. |
| `5828 – 7125` | **Section 6: Combat, Audio, AI & Spectate** | `triggerJump`, `getWeaponConfig`, `fireWeapon`, `playMeleeSfx`, `playShootSfx`, `playHitSfx`, `spawnPracticeAIOpponents`, `damageAIOpponent`, `damagePlayer`, `startSpectating`, `updateAIOpponents`. |
| `7126 – 8203` | **Section 6B: Multiplayer & Social (MQTT)** | `connectSocialClient`, `sendFriendRequestByUsername`, `inviteFriendToCoop`, `renderFriendsScreen`, `connectToBroker`, `publishMyState`, `publishAIState`, `hitRemotePlayer`, `updateRemotePlayers`. |
| `8204 – 8974` | **Section 6C: Q/E Specials & Force Field** | `createForceFieldMesh`, `triggerForceField`, `WEAPON_SPECIALS`, `triggerWeaponSpecial`, `spawnEnergyLance`, `spawnCrescentWave`, `spawnSpecialProjectile`, `dealSpecialAoeDamage`. |
| `8975 – 9497` | **Match Start, Chests & Arena World** | `startGame`, `spawnDustPuff`, `playChestOpenSfx`, `buildHealthChests`, `tryOpenNearbyChest`, `buildArenaScenery`, `init3DWorld`. |
| `9498 – 9804` | **Section 7B: Settings & Input Listeners** | `getDefaultSettings`, `loadGameSettings`, `applySettingsLive`, `syncSettingsUI`, keyboard & mouse event listeners. |
| `9805 – 10050` | **Section 7: Mobile Touch Controls** | `isTouchDevice`, `shouldShowMobileControls`, `resetInputState`, virtual joystick & touch-drag camera bindings. |
| `10051 – 11067` | **Main 3D Loop & Boot** | `animate3D` (projectiles, sparks, melee VFX, player movement/collision/animation, camera spring-arm, spectate cam, title screen duel, main menu showcase) + boot calls. |

---

## 4. Application Lifecycle

1. **Boot (`index.html:11060-11066`)**:
   - `buildCatalog()` populates all 4,000 items into `CATALOG` and `ITEM_BY_ID`.
   - `playerState = loadState()` restores saved state from `localStorage`; `applyDevUnlockIfOwner()` checks for `randow(dev1)`.
   - `syncSettingsUI()` initializes settings and keybinds.
   - `init3DWorld()` boots the WebGL renderer, builds the 300×300 arena, creates `gameRig` and `titleRivalRig`, and starts `animate3D()`.
2. **Title Screen (`currentScreen === 'title-screen'`)**:
   - `animate3D()` plays a 3-phase scripted 3D clash between `gameRig` and `titleRivalRig`, freezing at `titleTime >= 2.90`.
   - Any click or keypress calls `dismissTitleScreen()`.
3. **Authentication**:
   - If `playerState.username` is empty, opens `#username-screen` (Create Account) with a top-right link to `#signin-screen`.
   - Otherwise calls `enterMainMenu()`, which shows `#main-menu` and connects the background MQTT social client (`connectSocialClient()`).
4. **Menu Navigation (`openScreen(screenId)`)**:
   - Hides all `.screen` elements, HUD, crosshair, ability bar, and mobile controls; exits pointer lock; resets inputs; clears AI bots and disconnects from arena multiplayer (`leaveGlobalOnlineServer()`).
   - Opening `#locker-screen` or `#store-screen` attaches the shared `previewRenderer` canvas into that screen's preview pane.
5. **Active Match (`startGame(modeName)`)**:
   - Resets HP (`250`), lives (`5`), KOs (`0`), ammo, and cooldowns; sets `gameActive = true`, `currentScreen = 'game'`.
   - Spawns AI bots (`Practice Range` / `Online Practice`) and/or connects to MQTT (`Quick Match` / `Online Practice`).
   - Requests desktop pointer lock (`requestGamePointerLock()`).
6. **Elimination & Spectating**:
   - Losing all 5 lives (non-practice modes) sets `gameActive = false`, hides `gameRig`, and opens `#eliminated-screen`.
   - Player can **Play Again**, return to **Main Menu**, or enter **Spectate Mode** (`spectating = true`, Follow Fighter or Free Cam).

---

## 5. Key Architectural Notes & Known Quirks

Agents modifying this codebase should be aware of the following implementation details:

1. **Stray Code in `damagePlayer()` (`index.html:6583-6595`)**:
   - The top of `damagePlayer(dmg, attackerName)` contains an `if (spectating) { ... if (e.code === ...) ... }` block copied from the `keydown` handler. If `damagePlayer` were ever called while `spectating === true`, it would throw a `ReferenceError: e is not defined`. Currently safe only because projectile/melee hit checks guard on `gameActive` (which is `false` while spectating), but should be cleaned up if refactoring `damagePlayer`.
2. **8 Unimplemented Sandbox Modes**:
   - `#games-screen` lists 11 mode buttons. Only **Quick Match**, **Online Practice**, and **Practice Range** have distinct mode logic (multiplayer and/or AI bots). The other 8 modes (`Deathmatch`, `Team Deathmatch`, `Capture the Flag`, `King of the Hill`, `Battle Royale`, `Domination`, `Last Stick Standing`, `Soccer`) clear AI, disconnect multiplayer, and drop the player into the standard 300×300 arena sandbox with health chests.
3. **No Server-Side Authority**:
   - All multiplayer, cloud accounts, and social features run peer-to-peer over public WebSocket MQTT brokers (`broker.emqx.io`, `broker.hivemq.com`). Passwords use a non-cryptographic DJB2-style hash (`hashPassword`) and are stored in retained MQTT messages.
4. **Shared 3D Preview Renderer**:
   - Locker and Store share a single WebGL context (`previewRenderer`) whose DOM canvas is reparented between `#locker-preview-canvas` and `#store-preview-canvas` by `ensureLockerPreview()`.
5. **Frame-Rate Coupling**:
   - Horizontal player movement multiplies by `dtScale`, while vertical gravity (`velocityY -= 0.026`), cooldown frames, and projectile velocities advance per `requestAnimationFrame` tick (tuned for 60 FPS).

---

## 6. Deep-Dive Documentation Index

- **[Gameplay, Combat, Specials, AI & Arena](GAMEPLAY_AND_COMBAT.md)** — Modes, physics, weapon stats, 4-hit combos, Q/E specials, Force Field, AI bots, chests, and procedural audio.
- **[Catalog, Cosmetics & 3D Rendering](CATALOG_AND_3D_RENDERING.md)** — 4,000-item procedural catalog, 2D Canvas icons, cel-shaded stickman rig, loadout geometry, and render loop.
- **[Networking, State, Social, Settings & UI](NETWORKING_STATE_AND_UI.md)** — `localStorage` schemas, cloud accounts, MQTT multiplayer & social protocols, settings/keybinds, and DOM screens.
