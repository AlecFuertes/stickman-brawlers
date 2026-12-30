# Stickman Rivals - Master Glossary of Terms (A–Z)

A plain-English reference of every technical, rendering, gameplay, persistence, and infrastructure term used in the **Stickman Rivals** codebase and documentation.

---

### A
* **AABB (Axis-Aligned Bounding Box):** A simple 3D box defined by `minX/maxX`, `minY/maxY`, `minZ/maxZ` used for fast collision checks against arena crates and bunkers (`arenaColliders`).
* **Antialiasing:** A WebGL smoothing technique that reduces jagged stair-step edges on 3D geometry. Disabled automatically on small mobile screens for performance.
* **AoE (Area of Effect):** Damage or knockback applied to every target inside a radius around an impact point (e.g., Meteor Slam, RPG splash, Flame Ring).

### B
* **Base64 Data URL:** Binary image data encoded as a plain-text string (`data:image/jpeg;base64,...`) so an uploaded JPEG profile avatar can be stored inside an account JSON object.
* **Batch Launcher (`.bat`):** The Windows script (`Play Stickman Rivals.bat`) that detects `http://localhost:8000/` or falls back to GitHub Pages, opening the game in Edge/Chrome `--app` mode (`1280×800`).
* **Branch (`main`):** The primary Git timeline in the repository from which GitHub Pages serves the live game.
* **Broker (MQTT Broker):** A relay server (`broker.emqx.io`, `broker.hivemq.com`) that routes published MQTT messages to subscribed clients without running game logic.
* **Broker Failover:** Automatically switching from the primary MQTT broker to a backup broker if connection fails within `5.2` seconds.

### C
* **Camera (Three.js):** The virtual viewpoint (`PerspectiveCamera`) that defines where the player looks from, which direction they face, and the Field of View (FOV).
* **CDN (Content Delivery Network):** Public servers (`cdnjs.cloudflare.com`, `cdn.jsdelivr.net`) used to load `Three.js` and `MQTT.js` over HTTPS at runtime.
* **Cel-Shading (`MeshToonMaterial`):** An anime/cartoon lighting style that snaps light into sharp tonal bands instead of smooth gradients.
* **Client-Side Authority:** An architecture where each player's browser calculates its own movement, hit detection, and rewards rather than relying on a central authoritative server.
* **Coarse Pointer:** A browser media query (`pointer: coarse`) indicating touch input (phone/tablet) rather than a precision mouse (`pointer: fine`).
* **Combo State Machine:** Logic tracking the active step (`0 → 1 → 2 → 3`) of a 4-hit melee chain so rapid attacks cycle through distinct swings and end in a 360° whirlwind finisher.
* **Conflict Resolution (`updatedAt`):** Reconciling local and cloud account saves on sign-in by keeping whichever record has the newer millisecond timestamp.
* **Cooldown:** Mandatory wait duration after using an ability before it can be triggered again (`5s` for Q/E specials, `12s` total for Force Field).

### D
* **Dead Reckoning:** Predicting a remote player's position between network packets using their last known velocity (`vx, vy, vz`) so movement stays smooth at 60 FPS.
* **Debouncing (`scheduleCloudSync`):** Waiting `300ms` after a state save before publishing to the cloud so rapid consecutive edits combine into one network message.
* **Delta Time Scaling (`dtScale`):** Multiplying movement by elapsed frame time so player speed stays consistent across different frame rates.
* **DOM (Document Object Model):** The live tree of HTML elements (menus, HUD boxes, buttons) displayed and manipulated by JavaScript.

### E
* **Ephemeral Client ID (`MY_CLIENT_ID`):** A temporary unique session identifier (`sr_<random>_<timestamp>`) generated per browser tab for MQTT networking.
* **Event Channel (`<room>/event/<id>`):** The MQTT topic used for discrete one-off actions (`shoot`, `melee`, `hit`, `respawn`, `leave`).

### F
* **FOV (Field of View):** Camera lens angle in degrees (default `58°`); wider values show more of the arena at once.

### G
* **Game Loop (`requestAnimationFrame`):** The continuous `animate3D()` function that updates physics, animations, AI, networking interpolation, and renders the 3D frame ~60 times per second.
* **Git / Commit / Push:** **Git** tracks code history; a **commit** saves a snapshot locally; **push** uploads commits to GitHub.
* **GitHub CLI (`gh`):** Command-line tool for managing GitHub authentication and repository actions from the terminal.
* **GitHub Pages:** Static web hosting that serves files directly from the GitHub repository's `main` branch (`https://alecfuertes.github.io/stickman-brawlers/`).

### H
* **Heartbeat / Presence:** A periodic `6s` MQTT status broadcast (`Online`, `In Game`, `Offline`) used by the Friends list to show who is active.
* **Hitbox:** The 3D distance/angle region checked to decide whether a melee swing, projectile, or laser hits a target.
* **Hitscan:** An attack that resolves instantaneously along a ray the moment it is fired (e.g., Rail Laser), as opposed to a traveling projectile.
* **Host Election (`isOnlinePracticeHost`):** Deterministic leader election in Co-op vs AI where the active peer with the lexicographically smallest `MY_CLIENT_ID` simulates the AI bots and broadcasts their state.
* **HUD (Heads-Up Display):** On-screen gameplay overlays floating above the 3D world (HP, lives, ammo, crosshair, ability bar, chest prompt).

### I
* **Interpolation (Lerp):** Smoothly blending a value toward a target each frame (`current += (target - current) * factor`) for fluid camera motion, animations, and remote player movement.
* **Inverted-Hull Outline (`addAnimeOutline`):** Wrapping a 3D mesh in a slightly scaled-up, inside-out (`THREE.BackSide`) black copy to create cartoon ink outlines.

### J
* **JSON (JavaScript Object Notation):** Plain-text data format (`{"key": "value"}`) used with `JSON.stringify()` and `JSON.parse()` to save objects in `localStorage` and send messages over MQTT.

### K
* **Knockback:** Horizontal velocity impulse applied to a fighter when hit by an attack.

### L
* **Layer / `z-index`:** CSS stacking order for `position: fixed` UI elements; higher `z-index` values draw in front of lower ones.
* **Lazy Rendering / Pagination:** Rendering only the active tab and capping initial grid cards at 80 (with a **Load More** button) to keep large UI lists fast.
* **`localStorage`:** Persistent browser key-value storage that keeps saved text data on the user's device across sessions.
* **Lookup Map (`ITEM_BY_ID`):** A JavaScript dictionary for instant `O(1)` lookup of catalog objects by ID string.

### M
* **Memoization (`iconCache`):** Caching the result of an expensive operation (drawing a `96×96` 2D icon on an offscreen canvas) so it is only computed once.
* **Modal / Overlay:** A UI screen or popup layered on top of the active game without navigating away from the page.
* **Modular Attachment (`mod`):** An extra 3D geometric piece attached to a base cosmetic item (such as halos, back blades, or knee spikes).
* **Monolith (Single-File App):** An application whose HTML, CSS, and JavaScript all live inside one file (`index.html`).
* **Mount Point:** An empty `THREE.Group` attached to a rig joint (`hatMount`, `weaponMount`, `shirtMount`, etc.) where equipped 3D gear is inserted.
* **MQTT:** *Message Queuing Telemetry Transport* — a lightweight pub/sub messaging protocol used for cloud saves, multiplayer, and social features.

### N
* **Namespace / Topic:** A slash-separated MQTT channel path (e.g., `stickman-rivals/global-arena-v1/state/<id>`) that organizes messages by feature and room.

### O
* **Offscreen `<canvas>`:** A `<canvas>` element created in memory (never added to the visible DOM) used to procedurally draw 2D item thumbnails.

### P
* **Password Hash (`hashPassword`) & Salt:** Mixing a fixed salt string into a password and converting it into a hex hash (DJB2-XOR) so raw passwords are not stored in plain text.
* **Payload:** The JSON message body carried inside an MQTT packet.
* **Peer-to-Peer (P2P):** Multiplayer without a dedicated game server; each browser simulates its own player and exchanges updates with peers via a broker.
* **Peer Pruning / Timeout:** Automatically removing a remote player from the arena if no packets arrive from them for `> 7` seconds.
* **Pixel Ratio (`pixelRatio`):** Ratio of physical display pixels to CSS pixels; capped at `1` on mobile to reduce GPU load.
* **`pointer-events: none`:** CSS property allowing mouse clicks to pass straight through decorative overlays (like `#crosshair` and `#speed-lines`).
* **Pointer Lock:** Browser API that hides and locks the mouse cursor to the game canvas for 360° camera aiming.
* **Private Room ID (`coop-room-<roomId>`):** A generated MQTT topic namespace shared via a `coop_invite` message so friends join the same isolated Co-op match.
* **Procedural Generation:** Creating 3D geometry, 2D icons, and audio live with code instead of loading static asset files.
* **Projectile:** A moving 3D object (bolt, rocket, crescent wave) that travels across the arena over multiple frames and checks for collisions along its path.
* **Pub/Sub (Publish / Subscribe):** Messaging pattern where clients publish messages to named topics and subscribers receive them automatically.
* **PWA (`manifest.json`):** *Progressive Web App* metadata allowing the browser game to launch in a standalone window.

### Q
* **QoS (Quality of Service):** MQTT delivery guarantee level — **QoS 0** is fast fire-and-forget (position updates); **QoS 1** guarantees delivery at least once (`hit` events, cloud saves, friend requests).

### R
* **Raycasting:** Projecting an invisible 3D line from the camera through the crosshair to find the exact world-space aim target.
* **Reparenting:** Moving an existing DOM element (like `previewRenderer.domElement`) into a different container instead of creating a new one.
* **Repository (Repo):** The Git-tracked project folder hosted on GitHub.
* **Retained Message (`retain: true`):** An MQTT flag instructing the broker to store the latest message on a topic and immediately deliver it to future subscribers (used for cloud accounts and offline friend requests).
* **Rig (3D Rig):** A nested parent-child skeleton of `THREE.Group` pivots (hips, knees, shoulders, elbows) so rotating a parent joint moves all attached child limbs and gear.

### S
* **Scene (Three.js):** The root 3D container holding all meshes, lights, particles, and rigs in a world.
* **Separation & Strafing (AI):** Bot behaviors that push nearby bots apart so they don't overlap, and move sideways while fighting.
* **Serverless Infrastructure:** Running the entire app using static hosting (GitHub Pages) and public relay services (MQTT brokers) with zero custom backend servers.
* **Shadow Map:** A GPU depth texture used to render real-time 3D shadows on the arena floor.
* **Snapping:** Immediately moving a remote player to a new coordinate instead of interpolating when a large gap (`> 18` units) occurs (e.g., respawn or blink).
* **Spring-Arm Camera:** A 3rd-person camera that ray-clips against walls and crates so it pulls forward instead of clipping inside solid geometry.
* **State (`playerState` / `gameSettings`):** The in-memory JavaScript objects representing the player's current account data and user preferences.
* **State Channel (`<room>/state/<id>`):** The MQTT topic streaming periodic position, velocity, rotation, HP, and loadout snapshots.
* **Static-Site Hosting:** Serving pre-existing HTML/CSS/JS files directly to browsers with no server-side execution.

### T
* **Three.js:** The open-source JavaScript 3D library powering the game's WebGL rendering.
* **Throttling:** Reducing network broadcast frequency when idle (`220ms`) or on mobile (`90ms`) to conserve bandwidth and CPU.
* **Toast:** A temporary floating notification pill (`#toast`) at the top of the screen.

### W
* **Web Audio API:** The browser's native audio synthesis engine used to generate all weapon, impact, chest, and UI sound effects procedurally.
* **WebGL & `WebGLRenderer`:** The browser's GPU-accelerated 3D graphics API and Three.js's renderer object that draws scenes onto a `<canvas>`.
* **WebGL Context:** An active GPU drawing context bound to a `<canvas>`.
* **WSS (WebSocket Secure):** Encrypted (`TLS`), persistent two-way browser network connection used to transport MQTT messages in real time.

### Z
* **Zero-Build Architecture:** Developing directly in browser-native HTML/CSS/JS with no compilation or bundling step required.
* **`z-index`:** See **Layer / `z-index`**.
