# Stickman Rivals - Brawl Arena 3D

A zero-build, single-file 3D anime cel-shaded browser arena brawler built with **Three.js (`r128`)**, **MQTT.js (`5.10.1`)**, and the **Web Audio API**.

- **Live URL (GitHub Pages):** https://alecfuertes.github.io/stickman-brawlers/
- **Repository:** https://github.com/AlecFuertes/stickman-brawlers (`main`)
- **Local Dev URL:** `http://localhost:8000/` (auto-detected by `Play Stickman Rivals.bat`)

---

## Documentation Index (Start Here)

Read in order for a complete top-down understanding of the codebase:

1. **[Architecture & High-Level Components](docs/ARCHITECTURE.md)** — Repository layout, component diagram, exact `index.html` line-number map, lifecycle, and known quirks/gotchas.
2. **[Gameplay, Combat, Specials, AI & Arena](docs/GAMEPLAY_AND_COMBAT.md)** — All 11 game modes, physics & AABB collision, 30 weapon stat profiles, 4-hit melee combos, Q/E specials, Force Field, 4 AI bots, 12 health chests, Spectate mode, and procedural Web Audio SFX.
3. **[Catalog, Cosmetics & 3D Rendering](docs/CATALOG_AND_3D_RENDERING.md)** — 4,000-item procedural catalog (120 hand-crafted base models + 3,880 modular variants), 2D Canvas icon cache, anime cel-shading helpers, stickman rig mount hierarchy, shared Locker/Store 3D preview, and `animate3D` loop.
4. **[Networking, Persistence, Social, Settings & UI](docs/NETWORKING_STATE_AND_UI.md)** — `localStorage` schemas, cloud account sync, real-time MQTT multiplayer & Co-op AI host election, Friends/Co-op invites, settings/keybinds, and DOM z-index layering.

---

## High-Level Components Summary

| Layer | Responsibility | Location in `index.html` |
| :--- | :--- | :--- |
| **UI & Screen Manager** | 14 screens/overlays, HUD, specials bar, mobile touch overlay, toast notifications, pointer lock & Escape pause menu. | Lines `1–1817`, `2545–3065` |
| **Item Catalog & 2D Icons** | 4,000 items across Hats, Weapons, Shirts, Pants (`UNIQUE_ITEMS` + `ANIME_THEMES` + `CATEGORY_MODS`) and memoized `96×96` Canvas thumbnails. | Lines `1836–2088`, `3066–3802` |
| **Cel-Shaded 3D Rig & Preview** | 3-band toon shading, inverted-hull ink outlines, articulated stickman rig with 12 cosmetic mounts, shared Locker/Store 3D preview renderer. | Lines `3803–5827` |
| **Combat, Specials, AI & World** | 300×300 arena, 20 solid cover colliders, 12 health chests, 4-hit melee combos, projectiles, Q/E weapon specials, Force Field, 4 AI bots, Spectate mode, Web Audio synth. | Lines `5828–7125`, `8204–9497`, `10051–11067` |
| **Accounts, Multiplayer & Social** | `localStorage` persistence, MQTT cloud accounts, real-time PvP & Co-op rooms with dead reckoning & AI host election, Friends presence & Co-op invites. | Lines `2089–2544`, `7126–8203` |
| **Settings & Input** | Persistent camera sliders, sensitivity, crosshair/SFX toggles, full keybind rebinding, desktop pointer lock + mobile virtual joystick & touch-drag aim. | Lines `9498–10050` |

---

## Running & Developing Locally

- **Serve locally**: Start any static HTTP server in this directory on port `8000` (e.g., `python -m http.server 8000`) and open `http://localhost:8000/`.
- **Desktop App Window**: Run `Play Stickman Rivals.bat` — it probes `http://localhost:8000/` first and falls back to GitHub Pages, launching in Edge/Chrome `--app` mode (`1280×800`).
- **Developer Test Account**: Signing in or creating an account with username `randow(dev1)` (case/space-insensitive, e.g. `R a n d o w(dev1)`) automatically unlocks all 4,000 items and `$999,999` coins.
- **Git / GitHub Notes (Windows Dev Machine)**:
  - `git` is not on the default system `PATH`; use GitHub Desktop's bundled binary at `C:\Users\alec\AppData\Local\GitHubDesktop\app-3.7.1\resources\app\git\cmd\git.exe`.
  - GitHub CLI (`gh`) is installed at `C:\Program Files\GitHub CLI\gh.exe` and authenticated as `AlecFuertes`.
