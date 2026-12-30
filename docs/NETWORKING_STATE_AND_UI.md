# Networking, Persistence, Social, Settings & UI Reference

This document covers `localStorage` schemas, cloud accounts, real-time MQTT multiplayer, the friends/co-op social system, settings/keybinds, and the DOM screen hierarchy (`index.html:1301–1817`, `2089–3065`, `7126–8203`, `9498–10050`).

---

## 1. Local Storage & Persistence Schemas

All client state persists in browser `localStorage` under 6 keys:

| Key | Constant / Function | Purpose |
| :--- | :--- | :--- |
| `stickman_brawlers_save_v6` | `SAVE_KEY` / `loadState()` | Active player profile (`username`, `coins`, `owned`, `equipped`, `favorites`, `friends`, `friendRequests`, `profile`). |
| `stickman_rivals_username` | `USERNAME_KEY` | Fallback cached username string. |
| `stickman_rivals_accounts_v1` | `ACCOUNTS_KEY` / `loadAccounts()` | Local dictionary keyed by `username.toLowerCase()` storing `{ username, passwordHash, coins, owned, equipped, favorites, friends, friendRequests, profile, updatedAt }`. |
| `stickman_rivals_settings_v1` | `SETTINGS_KEY` / `loadGameSettings()` | Camera sliders, sensitivity, audio, crosshair, and custom keyboard bindings. |
| `stickman_rivals_touch_mode` | `TOUCH_MODE_KEY` | `'auto'`, `'on'`, or `'off'` for mobile virtual joystick & buttons. |
| `stickman_rivals_social_<userKey>` | `getSocialStorageKey()` | Per-user `{ friends: [{ key, name }], requests: [{ key, name, ts }] }` merged with `playerState`. |

### Compact Ownership & Developer Unlock
- `isDevOwnerName(name)` normalizes `name.trim().toLowerCase().replace(/\s+/g, '') === 'randow(dev1)'`.
- For the dev owner, `applyDevUnlockIfOwner()` unlocks all 4,000 items and sets `coins >= 999999`; `compactOwnedForStorage()` stores `owned: 'ALL'` instead of a 4,000-ID array to stay within `localStorage` and MQTT payload limits.

---

## 2. Authentication & Cloud Account Sync

- **Password Hashing**: `hashPassword(pw)` computes a salted DJB2-XOR 32-bit hex hash (`'sr_salt_' + pw`).
- **Cloud Broker**: `wss://broker.emqx.io:8084/mqtt` using **retained QoS 1** messages on topic:
  `stickman-rivals/cloud-accounts-v1/<encodeURIComponent(username.toLowerCase())>`
- **Create Account (`submitInitialUsername`)**:
  1. Validates non-empty username (`<= 18` chars) and password (`>= 3` chars).
  2. Checks local `ACCOUNTS_KEY` and calls `cloudFetchAccount(name, 1600)` to prevent overwriting an existing cloud username.
  3. Initializes fresh `playerState` (`$4,000` coins, 16 starter items), saves locally, and publishes to cloud (`cloudPublishAccount`).
- **Sign In (`submitSignIn`)**:
  1. Checks local accounts and `cloudFetchAccount(name, 2200)`.
  2. Uses whichever copy has the newer `updatedAt` timestamp.
  3. Verifies `passwordHash`, hydrates `playerState`, refreshes rigs and HUD.
- **Auto-Sync**: `saveState(immediateCloud)` debounces cloud publishes by `300ms` (`scheduleCloudSync`) unless `immediateCloud === true` (used on Sign Out, Quit, Profile edits, and Friend changes).

---

## 3. Real-Time Multiplayer Protocol (MQTT over WSS)

### Brokers & Room Topics
- **Brokers (`MP_BROKERS`)** with `5.2s` automatic fallback:
  1. `wss://broker.emqx.io:8084/mqtt`
  2. `wss://broker.hivemq.com:8884/mqtt`
- **Client ID**: `MY_CLIENT_ID = 'sr_' + random7 + '_' + Date.now().toString(36)`.
- **Room Prefix (`getRoomPrefix()`)**:
  - `Quick Match`: `stickman-rivals/global-arena-v1`
  - `Online Practice` (public): `stickman-rivals/online-practice-v1`
  - `Online Practice` (friend invite): `stickman-rivals/coop-room-<activeCoopRoomId>`

### Subscribed & Published Topics
| Topic | QoS | Rate / Trigger | Payload Schema |
| :--- | :---: | :--- | :--- |
| `<prefix>/state/<clientId>` | 0 | `60ms` desktop / `90ms` mobile (throttled to `220ms` when idle); includes `equipped` every `8s` or on force | `{ id, name, x, y, z, vx, vy, vz, ry, moving, grounded, hp, lives, equipped? }` |
| `<prefix>/event/<clientId>` | 0 or 1 | On action (`hit` uses QoS 1) | `{ id, name, type, ... }` (see event types below) |
| `<prefix>/ai/state` | 0 | `80ms` (`Online Practice` host only) | `{ id, bots: [{ idx, x, y, z, vx, vz, ry, hp, alive }] }` |

### Event Types (`<prefix>/event/<clientId>`)
- `leave`: Removes remote player rig and nameplate (`removeRemotePlayer`).
- `respawn`: Snaps remote player to `{ x, z }`, resets HP to `250`, sets `1500ms` KO protection.
- `melee`: Plays remote swing animation and spawns `spawnRemoteMeleeVfx` (`comboStep`, `meleeType`, `color`, `scale`).
- `shoot`: Spawns visual remote projectile (`x, y, z, vx, vy, vz, color, size, beamStretch, explosive`).
- `hit` (QoS 1): Sent to `targetId` with `{ dmg, kbX, kbZ, attackerName }`; recipient calls `damagePlayer` and applies knockback.
- `ai_hit` / `ai_ko` / `ai_melee_hit` / `ai_shoot`: Used exclusively in `Online Practice` to coordinate damage, kills, and bot projectiles between the host and peer clients.

### Interpolation & Host Election
- **Dead Reckoning (`updateRemotePlayers`)**: Extrapolates remote `(tx, ty, tz)` using `(vx, vy, vz)` for up to `280ms` between packets, smoothly lerps `root.position` (`0.24`), and hard-snaps if gap `> 18u` (respawn/blink). Peers unseen for `> 7,000ms` are pruned.
- **Co-op AI Host Election (`isOnlinePracticeHost`)**: Deterministic lexicographical election — the client with the smallest `MY_CLIENT_ID` among peers seen within `7,000ms` runs the AI simulation.

---

## 4. Friends, Presence & Co-op Invites (`SOCIAL_PREFIX`)

Base prefix: `stickman-rivals/social-v1` (maintained by a dedicated `socialClient` connected on `enterMainMenu()`).

| Topic | Retained | Purpose |
| :--- | :---: | :--- |
| `social-v1/presence/<encUserKey>` | No | Published every `6s`: `{ key, name, status: 'Online' | 'In Game' | 'Offline', ts }`. Friends seen `< 15s` ago display as online. |
| `social-v1/req/<encTarget>/<encSender>` | Yes (QoS 1) | Persistent incoming friend request (`{ type: 'friend_req', fromKey, fromName }`). Cleared with empty retained payload on accept/decline. |
| `social-v1/acc/<encTarget>/<encSender>` | Yes (QoS 1) | Persistent friend acceptance notification (`{ type: 'friend_accept', fromKey, fromName }`). Cleared once processed. |
| `social-v1/inbox/<encTarget>` | No (QoS 1) | Live notifications including `{ type: 'coop_invite', fromKey, fromName, roomId }`. |

- **User Validation**: `sendFriendRequestByUsername()` verifies the target exists via live `friendPresence`, local `ACCOUNTS_KEY`, or `cloudFetchAccount(clean, 2400)` before sending.
- **Co-op Invite Flow**: `inviteFriendToCoop()` generates a `roomId`, sends `coop_invite` to the friend's inbox, and launches `Online Practice` in `coop-room-<roomId>`. The recipient sees `#coop-invite-banner` and can click **Join Co-op** to enter the same room.

---

## 5. Settings & Keybindings (`gameSettings`)

Default values (`getDefaultSettings()`):
```js
{
  camDist: 11.2,      // range 7..18
  camHeight: 5.6,     // range 3.5..8.5
  camShoulder: 2.35,  // range -3.5..3.5
  camFov: 58,         // range 45..95
  camSmooth: 0.18,    // range 0.08..0.45
  invertY: false,
  speedLines: true,
  mouseSens: 1.0,     // range 0.4..2.5
  touchSens: 1.0,     // range 0.4..2.5
  sfx: true,
  crosshair: 'classic', // 'classic' | 'dot' | 'hidden'
  keybinds: {
    forward: 'KeyW', backward: 'KeyS', left: 'KeyA', right: 'KeyD',
    jump: 'Space', specialQ: 'KeyQ', specialE: 'KeyE',
    forceField: 'ShiftLeft', reload: 'KeyR'
  }
}
```
Clicking any `.keybind-btn` enters `listeningBindAction` mode; the next `keydown` event (other than `Escape`) updates `gameSettings.keybinds[action]`, saves to `localStorage`, and refreshes `#ability-bar` key badges via `applySettingsLive()`.

---

## 6. UI Screens, Overlays & Pagination

### Z-Index Stack
- `z-index: 1` — `#canvas-container` (Three.js main canvas)
- `z-index: 10` — `.screen` overlays (`#username-screen`, `#signin-screen`, `#main-menu`, `#profile-screen`, `#friends-screen`, `#games-screen`, `#locker-screen`, `#store-screen`, `#settings-screen`, `#eliminated-screen`)
- `z-index: 11–15` — `#speed-lines`, `#crosshair`, `#hud`
- `z-index: 18–20` — `#mobile-controls`, `#ability-bar`, `#chest-prompt`
- `z-index: 24–35` — `#spectate-hud`, `#title-screen`, `#options-screen`, top-right auth buttons, `#quit-screen`
- `z-index: 45` — `#coop-invite-banner`
- `z-index: 10000` — `#toast`

### Performance Pagination (Locker & Store)
Both `renderLocker()` and `renderStore()` lazy-render **only the active category tab** and cap initial DOM cards at `80` (`lockerLimit` / `storeLimit`), appending a **Load More (+80)** button so 1,000-item tabs remain instant. Locker sorts `playerState.favorites` to the top of the grid.

### Profile Customization
- **Avatar**: 8 preset emojis (`PROFILE_EMBLEMS`) or custom `.jpg`/`.jpeg` upload cropped to a `128×128` JPEG data URL (`quality 0.82`) stored in `playerState.profile.avatarImage`.
- **Theme Colors**: 8 swatches (`PROFILE_COLORS`) styling the profile avatar ring and glow.
