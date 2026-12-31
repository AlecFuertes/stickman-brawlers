        // ============================================================
        // 6. START GAME & ANIME 3D ARENA ENGINE
        // ============================================================
        let scene, camera, renderer, gameRig, titleRivalRig, skyParticles;
        let titleTime = 0;
        let titleClashed = false;
        let cloudsGroup = null;
        let dustPuffs = [];
        let dustCooldown = 0;
        let runPhase = 0;
        let projectiles = [];
        let impactSparks = [];
        let meleeEffects = [];
        let arenaColliders = [];
        let isFiring = false;
        let fireCooldown = 0;
        let recoilKick = 0;
        let meleeAnim = 0;
        let meleeType = 'swing';
        let meleeSwingDir = 1;
        let meleeComboStep = 0;
        let lastMeleeTime = 0;
        let shootAnimVariant = 0;
        let magSize = 12, currentAmmo = 12, reserveAmmo = 36, isReloading = false, reloadTimer = null;
        let audioCtx = null;
        let moveForward = false, moveBackward = false, moveLeft = false, moveRight = false;
        let velocityY = 0, isGrounded = true, landingSquash = 0;
        let targetRotation = 0, targetPitch = 0, animationTime = 0;

        let jumpsUsed = 0;
        let wallJumpCdUntil = 0;
        let parryWindowUntil = 0;
        let activeWeaponSlot = 1;

        function getSecondaryWeaponId() {
            if (playerState.equipped.secondaryWeapon && ITEM_BY_ID[playerState.equipped.secondaryWeapon] && playerState.equipped.secondaryWeapon !== playerState.equipped.weapons) {
                return playerState.equipped.secondaryWeapon;
            }
            const cur = ITEM_BY_ID[playerState.equipped.weapons];
            const curIsMelee = cur && ['katana','buster','scythe','excalibur','halberd','spear','trident','hammer','battleaxe','bostaff','chainsaw','gloves','lightsaber','twinblade','mace','wrench','lollipop','guitar'].includes(cur.style);
            const ownedW = (playerState.owned && playerState.owned.weapons) || [];
            for (let i = 0; i < ownedW.length; i++) {
                const it = ITEM_BY_ID[ownedW[i]];
                if (!it || it.id === playerState.equipped.weapons) continue;
                const isM = ['katana','buster','scythe','excalibur','halberd','spear','trident','hammer','battleaxe','bostaff','chainsaw','gloves','lightsaber','twinblade','mace','wrench','lollipop','guitar'].includes(it.style);
                if (isM !== curIsMelee) {
                    playerState.equipped.secondaryWeapon = it.id;
                    return it.id;
                }
            }
            const fallback = ownedW.find(id => id !== playerState.equipped.weapons) || (curIsMelee ? 'weapons-1' : 'weapons-2');
            playerState.equipped.secondaryWeapon = fallback;
            return fallback;
        }

        function getSlotWeaponId(slotNum) {
            const secId = getSecondaryWeaponId();
            if (activeWeaponSlot === 1) return slotNum === 1 ? playerState.equipped.weapons : secId;
            return slotNum === 1 ? secId : playerState.equipped.weapons;
        }

        function updateWeaponHotbarUI() {
            const s1Id = getSlotWeaponId(1);
            const s2Id = getSlotWeaponId(2);
            const w1 = ITEM_BY_ID[s1Id];
            const w2 = ITEM_BY_ID[s2Id];
            const n1 = document.getElementById('hotbar-name-1');
            const n2 = document.getElementById('hotbar-name-2');
            const i1 = document.getElementById('hotbar-icon-1');
            const i2 = document.getElementById('hotbar-icon-2');
            const b1 = document.getElementById('hotbar-slot-1');
            const b2 = document.getElementById('hotbar-slot-2');
            if (n1) n1.textContent = w1 ? w1.name : 'Weapon 1';
            if (n2) n2.textContent = w2 ? w2.name : 'Weapon 2';
            if (i1 && w1 && typeof generateItemIcon === 'function') i1.src = generateItemIcon(w1);
            if (i2 && w2 && typeof generateItemIcon === 'function') i2.src = generateItemIcon(w2);
            if (b1) b1.classList.toggle('active', activeWeaponSlot === 1);
            if (b2) b2.classList.toggle('active', activeWeaponSlot === 2);
        }

        function swapWeaponSlot(targetSlot = null) {
            if (!gameActive || !gameRig) return;
            const secId = getSecondaryWeaponId();
            if (!secId || secId === playerState.equipped.weapons) return;
            if (targetSlot === activeWeaponSlot) return;
            if (typeof setGunScope === 'function') setGunScope(false);
            const prevPrimary = playerState.equipped.weapons;
            playerState.equipped.weapons = secId;
            playerState.equipped.secondaryWeapon = prevPrimary;
            activeWeaponSlot = activeWeaponSlot === 1 ? 2 : 1;
            applyLoadoutToRig(gameRig, playerState.equipped);
            if (typeof publishMyState === 'function') publishMyState(true);
            updateLoadoutSummary();
            updateWeaponHotbarUI();
            updateSpecialBarUI();
            if (typeof updateUltimateUI === 'function') updateUltimateUI();
            resetAmmo();
            playSpecialSfx();
            const nw = ITEM_BY_ID[playerState.equipped.weapons];
            showToast(`[${activeWeaponSlot}] Swapped to ${nw ? nw.name : 'Weapon'}!`);
        }

        const hudSwapBtn = document.getElementById('hud-swap-btn');
        if (hudSwapBtn) hudSwapBtn.addEventListener('click', () => swapWeaponSlot());
        const hb1 = document.getElementById('hotbar-slot-1');
        const hb2 = document.getElementById('hotbar-slot-2');
        if (hb1) hb1.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); swapWeaponSlot(1); });
        if (hb2) hb2.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); swapWeaponSlot(2); });

        function triggerJump() {
            if (!gameActive || !gameRig) return;
            const pos = gameRig.root.position;
            if (isGrounded) {
                velocityY = 0.56;
                isGrounded = false;
                jumpsUsed = 1;
                spawnDustPuff(pos.x, pos.z, pos.y);
                spawnDustPuff(pos.x, pos.z, pos.y);
                return;
            }
            // Check Wall-Jump against perimeter walls or arena cover blocks
            const now = Date.now();
            if (now > wallJumpCdUntil) {
                let kickX = 0, kickZ = 0;
                if (pos.x >= 142) kickX = -1;
                else if (pos.x <= -142) kickX = 1;
                else if (pos.z >= 142) kickZ = -1;
                else if (pos.z <= -142) kickZ = 1;
                else {
                    for (let i = 0; i < arenaColliders.length; i++) {
                        const c = arenaColliders[i];
                        if (pos.y < c.maxY && pos.y + 4.2 > c.minY &&
                            pos.x > c.minX - 1.6 && pos.x < c.maxX + 1.6 &&
                            pos.z > c.minZ - 1.6 && pos.z < c.maxZ + 1.6) {
                            const cx = (c.minX + c.maxX) * 0.5, cz = (c.minZ + c.maxZ) * 0.5;
                            const dx = pos.x - cx, dz = pos.z - cz;
                            const len = Math.hypot(dx, dz) || 1;
                            kickX = dx / len; kickZ = dz / len;
                            break;
                        }
                    }
                }
                if (kickX !== 0 || kickZ !== 0) {
                    wallJumpCdUntil = now + 350;
                    velocityY = 0.62;
                    jumpsUsed = 1;
                    pos.x = Math.max(-144, Math.min(144, pos.x + kickX * 2.2));
                    pos.z = Math.max(-144, Math.min(144, pos.z + kickZ * 2.2));
                    spawnSpecialShockwave(pos, 0x00f5d4, 4.2);
                    spawnFloatingDmg(new THREE.Vector3(pos.x, pos.y + 3.0, pos.z), 'WALL JUMP!', false, '#00f5d4');
                    playSpecialSfx();
                    return;
                }
            }
            // Double-Jump mid-air!
            if (jumpsUsed < 2) {
                jumpsUsed = 2;
                velocityY = 0.54;
                spawnSpecialShockwave(pos, 0xffd02b, 3.8);
                spawnDustPuff(pos.x, pos.z, pos.y);
                playSpecialSfx();
            }
        }

        function getWeaponConfig() {
            const w = ITEM_BY_ID[playerState.equipped.weapons] || CATALOG.weapons[0];
            const style = w ? w.style : 'katana';
            const color = w ? w.color : '#00f5d4';
            if (style === 'katana') return { color, rate: 13, isMelee: true, meleeType: 'swing', slashScale: 1.0 };
            if (style === 'buster') return { color: w.accent, rate: 22, isMelee: true, meleeType: 'swing', slashScale: 1.55 };
            if (style === 'scythe') return { color, rate: 19, isMelee: true, meleeType: 'swing', slashScale: 1.65 };
            if (style === 'halberd') return { color, rate: 20, isMelee: true, meleeType: 'swing', slashScale: 1.45 };
            if (style === 'excalibur') return { color, rate: 15, isMelee: true, meleeType: 'swing', slashScale: 1.75 };
            if (style === 'hammer') return { color: w.accent, rate: 24, isMelee: true, meleeType: 'swing', slashScale: 1.60 };
            if (style === 'battleaxe') return { color: w.accent, rate: 19, isMelee: true, meleeType: 'swing', slashScale: 1.45 };
            if (style === 'bostaff') return { color: w.accent, rate: 11, isMelee: true, meleeType: 'swing', slashScale: 1.20 };
            if (style === 'chainsaw') return { color, rate: 14, isMelee: true, meleeType: 'swing', slashScale: 1.35 };
            if (style === 'gloves') return { color, rate: 10, isMelee: true, meleeType: 'stab', slashScale: 0.95 };
            if (style === 'lightsaber') return { color, rate: 11, isMelee: true, meleeType: 'swing', slashScale: 1.35 };
            if (style === 'twinblade') return { color, rate: 10, isMelee: true, meleeType: 'swing', slashScale: 1.75 };
            if (style === 'mace' || style === 'wrench' || style === 'lollipop') return { color, rate: 18, isMelee: true, meleeType: 'swing', slashScale: 1.35 };
            if (style === 'guitar') return { color, rate: 15, isMelee: true, meleeType: 'swing', slashScale: 1.50 };
            if (style === 'rpg') return { color: w.accent, rate: 30, speed: 3.6, size: 0.58, mag: 4, isMelee: false, explosive: true };
            if (style === 'flamethrower') return { color, rate: 3, speed: 3.0, size: 0.34, mag: 50, isMelee: false, explosive: false };
            if (style === 'crossbow') return { color: w.accent, rate: 16, speed: 6.4, size: 0.20, mag: 10, isMelee: false, beamStretch: 4.0 };
            if (style === 'boomerang') return { color, rate: 16, speed: 4.2, size: 0.38, mag: 12, isMelee: false };
            if (style === 'spear') return { color: w.accent, rate: 14, isMelee: true, meleeType: 'stab', slashScale: 1.1 };
            if (style === 'trident') return { color: w.accent, rate: 16, isMelee: true, meleeType: 'stab', slashScale: 1.45 };
            if (style === 'minigun') return { color: w.accent, rate: 3, speed: 5.8, size: 0.18, mag: 60, isMelee: false };
            if (style === 'shotgun') return { color: w.accent, rate: 20, speed: 5.4, size: 0.24, mag: 8, isMelee: false, pellets: 3 };
            if (style === 'wizstaff') return { color: w.accent, rate: 18, speed: 3.9, size: 0.45, mag: 12, isMelee: false, explosive: true };
            if (style === 'smg') return { color, rate: 5, speed: 5.6, size: 0.22, mag: 28, isMelee: false };
            if (style === 'railgun') return { color, rate: 20, speed: 8.2, size: 0.24, mag: 8, isMelee: false, beamStretch: 6.5 };
            if (style === 'cannon') return { color, rate: 26, speed: 3.8, size: 0.56, mag: 6, isMelee: false, explosive: true };
            if (style === 'bowblaster') return { color, rate: 14, speed: 6.0, size: 0.26, mag: 14, isMelee: false, beamStretch: 3.8 };
            return { color, rate: 11, speed: 5.5, size: 0.28, mag: 12, isMelee: false };
        }

        function updateAmmoHUD() {
            const el = document.getElementById('hud-ammo');
            if (!el) return;
            const cfg = getWeaponConfig();
            if (el.parentElement) {
                el.parentElement.classList.toggle('hidden', !!cfg.isMelee);
            }
            const touchReloadBtn = document.getElementById('btn-touch-reload');
            if (touchReloadBtn) {
                touchReloadBtn.classList.toggle('hidden', !!cfg.isMelee);
            }
            const touchScopeBtn = document.getElementById('btn-touch-scope');
            if (touchScopeBtn) {
                touchScopeBtn.classList.toggle('hidden', !!cfg.isMelee);
                if (cfg.isMelee) touchScopeBtn.classList.remove('scoped-active');
            }
            const touchFireBtn = document.getElementById('btn-touch-fire');
            if (touchFireBtn) {
                touchFireBtn.textContent = cfg.isMelee ? 'Attack' : 'Fire';
            }
            if (!cfg.isMelee) {
                el.textContent = isReloading ? 'Reloading...' : `${currentAmmo}/${reserveAmmo}`;
            }
        }

        function resetAmmo() {
            clearTimeout(reloadTimer);
            isReloading = false;
            const cfg = getWeaponConfig();
            if (!cfg.isMelee) {
                magSize = cfg.mag;
                currentAmmo = magSize;
                reserveAmmo = magSize * 4;
            }
            updateAmmoHUD();
        }

        let isScoped = false;
        let currentScopeFov = 38;

        function getGunScopeSpec(style, accentCol) {
            const col = accentCol || '#00f5d4';
            if (style === 'railgun') return {
                name: 'RAIL-OPTIC 3.4x', fov: 22, color: '#00f5d4',
                svg: `<defs><radialGradient id="scVig" cx="50%" cy="50%" r="48%"><stop offset="68%" stop-color="rgba(0,0,0,0)"/><stop offset="82%" stop-color="rgba(4,8,20,0.92)"/><stop offset="100%" stop-color="rgba(2,4,12,0.98)"/></radialGradient></defs>
                <rect width="1000" height="600" fill="url(#scVig)"/>
                <circle cx="500" cy="300" r="215" fill="none" stroke="#00f5d4" stroke-width="2.5"/>
                <circle cx="500" cy="300" r="205" fill="none" stroke="rgba(0,245,212,0.35)" stroke-width="1" stroke-dasharray="10 8"/>
                <line x1="285" y1="300" x2="482" y2="300" stroke="#00f5d4" stroke-width="1.6"/>
                <line x1="518" y1="300" x2="715" y2="300" stroke="#00f5d4" stroke-width="1.6"/>
                <line x1="500" y1="85" x2="500" y2="282" stroke="#00f5d4" stroke-width="1.6"/>
                <line x1="500" y1="318" x2="500" y2="515" stroke="#00f5d4" stroke-width="1.6"/>
                <circle cx="500" cy="300" r="4" fill="#ff2a5f" stroke="#fff" stroke-width="1.2"/>
                <path d="M465 300 v6 M430 300 v9 M395 300 v6 M535 300 v6 M570 300 v9 M605 300 v6 M500 335 h6 M500 370 h10 M500 405 h6" stroke="#00f5d4" stroke-width="1.6"/>
                <path d="M350 220 L330 220 L330 240 M650 220 L670 220 L670 240 M350 380 L330 380 L330 360 M650 380 L670 380 L670 360" fill="none" stroke="#ffd02b" stroke-width="2"/>`
            };
            if (style === 'crossbow') return {
                name: 'HUNTER DROP-SIGHT 2.6x', fov: 28, color: '#4ade80',
                svg: `<defs><radialGradient id="scVig" cx="50%" cy="50%" r="50%"><stop offset="70%" stop-color="rgba(0,0,0,0)"/><stop offset="88%" stop-color="rgba(6,16,12,0.9)"/><stop offset="100%" stop-color="rgba(3,8,6,0.97)"/></radialGradient></defs>
                <rect width="1000" height="600" fill="url(#scVig)"/>
                <circle cx="500" cy="300" r="200" fill="none" stroke="#4ade80" stroke-width="2.5"/>
                <polygon points="500,292 490,308 510,308" fill="none" stroke="#ffd02b" stroke-width="2"/>
                <line x1="468" y1="330" x2="532" y2="330" stroke="#4ade80" stroke-width="2"/>
                <line x1="478" y1="360" x2="522" y2="360" stroke="#4ade80" stroke-width="1.8"/>
                <line x1="486" y1="390" x2="514" y2="390" stroke="#4ade80" stroke-width="1.6"/>
                <line x1="500" y1="308" x2="500" y2="430" stroke="rgba(74,222,128,0.6)" stroke-width="1.4"/>
                <line x1="300" y1="300" x2="455" y2="300" stroke="rgba(74,222,128,0.55)" stroke-width="1.5"/>
                <line x1="545" y1="300" x2="700" y2="300" stroke="rgba(74,222,128,0.55)" stroke-width="1.5"/>`
            };
            if (style === 'bowblaster') return {
                name: 'PLASMA ARC REFLEX 2.2x', fov: 34, color: '#e879f9',
                svg: `<defs><radialGradient id="scVig" cx="50%" cy="50%" r="55%"><stop offset="72%" stop-color="rgba(0,0,0,0)"/><stop offset="100%" stop-color="rgba(20,6,34,0.82)"/></radialGradient></defs>
                <rect width="1000" height="600" fill="url(#scVig)"/>
                <path d="M400 185 Q340 300 400 415" fill="none" stroke="#e879f9" stroke-width="4" stroke-linecap="round"/>
                <path d="M600 185 Q660 300 600 415" fill="none" stroke="#e879f9" stroke-width="4" stroke-linecap="round"/>
                <path d="M425 225 Q385 300 425 375" fill="none" stroke="#00f5d4" stroke-width="2" stroke-dasharray="8 6"/>
                <path d="M575 225 Q615 300 575 375" fill="none" stroke="#00f5d4" stroke-width="2" stroke-dasharray="8 6"/>
                <polygon points="500,288 512,300 500,312 488,300" fill="none" stroke="#ffd02b" stroke-width="2"/>
                <circle cx="500" cy="300" r="3.5" fill="#fff"/>`
            };
            if (style === 'rpg') return {
                name: 'ORDNANCE LOCK-ON 2.0x', fov: 36, color: '#ff2a5f',
                svg: `<defs><radialGradient id="scVig" cx="50%" cy="50%" r="52%"><stop offset="68%" stop-color="rgba(0,0,0,0)"/><stop offset="88%" stop-color="rgba(26,6,12,0.88)"/><stop offset="100%" stop-color="rgba(12,2,6,0.96)"/></radialGradient></defs>
                <rect width="1000" height="600" fill="url(#scVig)"/>
                <rect x="330" y="155" width="340" height="290" rx="18" fill="none" stroke="rgba(255,42,95,0.45)" stroke-width="2"/>
                <path d="M355 180 L355 215 M355 180 L390 180 M645 180 L645 215 M645 180 L610 180 M355 420 L355 385 M355 420 L390 420 M645 420 L645 385 M645 420 L610 420" fill="none" stroke="#ff2a5f" stroke-width="4"/>
                <circle cx="500" cy="300" r="56" fill="none" stroke="#ffd02b" stroke-width="2" stroke-dasharray="14 8"/>
                <line x1="430" y1="300" x2="482" y2="300" stroke="#ff2a5f" stroke-width="2.5"/>
                <line x1="518" y1="300" x2="570" y2="300" stroke="#ff2a5f" stroke-width="2.5"/>
                <line x1="500" y1="230" x2="500" y2="282" stroke="#ff2a5f" stroke-width="2.5"/>
                <line x1="500" y1="318" x2="500" y2="370" stroke="#ff2a5f" stroke-width="2.5"/>
                <circle cx="500" cy="300" r="4" fill="#ffd02b"/>`
            };
            if (style === 'cannon') return {
                name: 'SIEGE MORTAR OPTIC 1.8x', fov: 38, color: '#ff9914',
                svg: `<defs><radialGradient id="scVig" cx="50%" cy="50%" r="52%"><stop offset="70%" stop-color="rgba(0,0,0,0)"/><stop offset="100%" stop-color="rgba(22,12,4,0.88)"/></radialGradient></defs>
                <rect width="1000" height="600" fill="url(#scVig)"/>
                <circle cx="500" cy="300" r="175" fill="none" stroke="#ff9914" stroke-width="3.5" stroke-dasharray="28 14"/>
                <circle cx="500" cy="300" r="78" fill="none" stroke="#ffd02b" stroke-width="2.2"/>
                <path d="M440 345 Q500 375 560 345 M462 390 Q500 412 538 390" fill="none" stroke="#ff9914" stroke-width="2.2"/>
                <circle cx="500" cy="300" r="5" fill="#ff2a5f" stroke="#ffd02b" stroke-width="1.5"/>`
            };
            if (style === 'shotgun') return {
                name: 'BUCKSHOT CHOKE RING 1.45x', fov: 46, color: '#ffd02b',
                svg: `<defs><radialGradient id="scVig" cx="50%" cy="50%" r="60%"><stop offset="75%" stop-color="rgba(0,0,0,0)"/><stop offset="100%" stop-color="rgba(10,12,24,0.72)"/></radialGradient></defs>
                <rect width="1000" height="600" fill="url(#scVig)"/>
                <circle cx="500" cy="300" r="92" fill="none" stroke="#ffd02b" stroke-width="3" stroke-dasharray="22 18"/>
                <line x1="382" y1="300" x2="412" y2="300" stroke="#fff" stroke-width="4"/>
                <line x1="588" y1="300" x2="618" y2="300" stroke="#fff" stroke-width="4"/>
                <line x1="500" y1="182" x2="500" y2="212" stroke="#fff" stroke-width="4"/>
                <line x1="500" y1="388" x2="500" y2="418" stroke="#fff" stroke-width="4"/>
                <circle cx="500" cy="300" r="4" fill="#ff2a5f"/>`
            };
            if (style === 'smg') return {
                name: 'TACTICAL HOLO-DOT 1.65x', fov: 42, color: '#38bdf8',
                svg: `<defs><radialGradient id="scVig" cx="50%" cy="50%" r="58%"><stop offset="74%" stop-color="rgba(0,0,0,0)"/><stop offset="100%" stop-color="rgba(6,14,28,0.72)"/></radialGradient></defs>
                <rect width="1000" height="600" fill="url(#scVig)"/>
                <rect x="370" y="195" width="260" height="210" rx="22" fill="rgba(56,189,248,0.05)" stroke="#38bdf8" stroke-width="3"/>
                <circle cx="500" cy="300" r="34" fill="none" stroke="#ff2a5f" stroke-width="2"/>
                <line x1="454" y1="300" x2="474" y2="300" stroke="#38bdf8" stroke-width="2.5"/>
                <line x1="526" y1="300" x2="546" y2="300" stroke="#38bdf8" stroke-width="2.5"/>
                <line x1="500" y1="254" x2="500" y2="274" stroke="#38bdf8" stroke-width="2.5"/>
                <line x1="500" y1="326" x2="500" y2="346" stroke="#38bdf8" stroke-width="2.5"/>
                <circle cx="500" cy="300" r="4.5" fill="#ff2a5f" stroke="#fff" stroke-width="1"/>`
            };
            if (style === 'minigun') return {
                name: 'VULCAN ROTARY HUD 1.55x', fov: 44, color: '#f97316',
                svg: `<defs><radialGradient id="scVig" cx="50%" cy="50%" r="58%"><stop offset="72%" stop-color="rgba(0,0,0,0)"/><stop offset="100%" stop-color="rgba(20,10,6,0.78)"/></radialGradient></defs>
                <rect width="1000" height="600" fill="url(#scVig)"/>
                <circle cx="500" cy="300" r="128" fill="none" stroke="#f97316" stroke-width="4" stroke-dasharray="32 16"/>
                <circle cx="500" cy="300" r="108" fill="none" stroke="rgba(255,208,43,0.45)" stroke-width="1.5"/>
                <path d="M500 156 L508 174 L492 174 Z M500 444 L508 426 L492 426 Z M356 300 L374 292 L374 308 Z M644 300 L626 292 L626 308 Z" fill="#ffd02b"/>
                <circle cx="500" cy="300" r="5" fill="#ff2a5f"/>`
            };
            if (style === 'flamethrower') return {
                name: 'PYRO THERMAL CONE 1.35x', fov: 48, color: '#ff6b2b',
                svg: `<defs><radialGradient id="scVig" cx="50%" cy="50%" r="60%"><stop offset="70%" stop-color="rgba(255,90,20,0.04)"/><stop offset="100%" stop-color="rgba(42,8,4,0.82)"/></radialGradient></defs>
                <rect width="1000" height="600" fill="url(#scVig)"/>
                <path d="M360 220 L415 260 M360 380 L415 340 M640 220 L585 260 M640 380 L585 340" stroke="#ff6b2b" stroke-width="4" stroke-linecap="round"/>
                <circle cx="500" cy="300" r="68" fill="none" stroke="#ffd02b" stroke-width="2.5" stroke-dasharray="10 8"/>
                <circle cx="500" cy="300" r="4" fill="#ff6b2b"/>`
            };
            if (style === 'wizstaff') return {
                name: 'ASTRAL RUNE OPTIC 2.1x', fov: 34, color: '#c084fc',
                svg: `<defs><radialGradient id="scVig" cx="50%" cy="50%" r="54%"><stop offset="68%" stop-color="rgba(168,85,247,0.05)"/><stop offset="100%" stop-color="rgba(16,6,36,0.88)"/></radialGradient></defs>
                <rect width="1000" height="600" fill="url(#scVig)"/>
                <circle cx="500" cy="300" r="165" fill="none" stroke="#c084fc" stroke-width="2.5"/>
                <circle cx="500" cy="300" r="145" fill="none" stroke="#ffd02b" stroke-width="1.5" stroke-dasharray="6 8"/>
                <polygon points="500,155 625,372 375,372" fill="none" stroke="rgba(192,132,252,0.55)" stroke-width="1.8"/>
                <polygon points="500,445 625,228 375,228" fill="none" stroke="rgba(255,208,43,0.45)" stroke-width="1.5"/>
                <circle cx="500" cy="300" r="5" fill="#ffd02b"/>`
            };
            if (style === 'boomerang') return {
                name: 'AERO CURVE SIGHT 1.6x', fov: 42, color: '#00f5d4',
                svg: `<defs><radialGradient id="scVig" cx="50%" cy="50%" r="58%"><stop offset="74%" stop-color="rgba(0,0,0,0)"/><stop offset="100%" stop-color="rgba(8,16,32,0.72)"/></radialGradient></defs>
                <rect width="1000" height="600" fill="url(#scVig)"/>
                <path d="M415 215 Q365 300 415 385" fill="none" stroke="#00f5d4" stroke-width="3.5" stroke-linecap="round"/>
                <path d="M585 215 Q635 300 585 385" fill="none" stroke="#00f5d4" stroke-width="3.5" stroke-linecap="round"/>
                <polygon points="500,286 514,300 500,314 486,300" fill="none" stroke="#ffd02b" stroke-width="2.2"/>
                <circle cx="500" cy="300" r="3" fill="#fff"/>`
            };
            return {
                name: 'PLASMA HOLO-SCOPE 1.9x', fov: 38, color: col,
                svg: `<defs><radialGradient id="scVig" cx="50%" cy="50%" r="54%"><stop offset="70%" stop-color="rgba(0,0,0,0)"/><stop offset="100%" stop-color="rgba(6,12,28,0.82)"/></radialGradient></defs>
                <rect width="1000" height="600" fill="url(#scVig)"/>
                <polygon points="500,145 635,222 635,378 500,455 365,378 365,222" fill="rgba(0,245,212,0.04)" stroke="${col}" stroke-width="2.8"/>
                <line x1="425" y1="300" x2="482" y2="300" stroke="${col}" stroke-width="2"/>
                <line x1="518" y1="300" x2="575" y2="300" stroke="${col}" stroke-width="2"/>
                <line x1="500" y1="225" x2="500" y2="282" stroke="${col}" stroke-width="2"/>
                <line x1="500" y1="318" x2="500" y2="375" stroke="${col}" stroke-width="2"/>
                <circle cx="500" cy="300" r="4" fill="#ffd02b" stroke="#fff" stroke-width="1"/>`
            };
        }

        function setGunScope(active) {
            const ov = document.getElementById('gun-scope-overlay');
            const svgEl = document.getElementById('gun-scope-svg');
            const lblEl = document.getElementById('gun-scope-label');
            const ch = document.getElementById('crosshair');
            const cfg = getWeaponConfig();
            const touchScopeBtn = document.getElementById('btn-touch-scope');
            if (!active || !gameActive || cfg.isMelee) {
                isScoped = false;
                if (touchScopeBtn) touchScopeBtn.classList.remove('scoped-active');
                if (gameRig && gameRig.root) gameRig.root.visible = true;
                if (ov) { ov.classList.remove('active'); ov.classList.add('hidden'); }
                if (ch && gameActive && (!gameSettings || gameSettings.crosshair !== 'hidden')) {
                    ch.classList.remove('hidden');
                }
                return;
            }
            const w = ITEM_BY_ID[playerState.equipped.weapons] || CATALOG.weapons[0];
            const spec = getGunScopeSpec(w ? w.style : 'blaster', w ? w.accent : '#00f5d4');
            isScoped = true;
            if (touchScopeBtn) touchScopeBtn.classList.add('scoped-active');
            if (gameRig && gameRig.root) gameRig.root.visible = false;
            currentScopeFov = spec.fov;
            if (svgEl) svgEl.innerHTML = spec.svg;
            if (lblEl) {
                const isMobileCtrl = (typeof shouldShowMobileControls === 'function' && shouldShowMobileControls());
                lblEl.textContent = isMobileCtrl ? `${spec.name} • TAP SCOPE` : `${spec.name} • HOLD [R]`;
                lblEl.style.color = spec.color;
                lblEl.style.borderLeftColor = spec.color;
            }
            if (ov) { ov.classList.remove('hidden'); ov.classList.add('active'); }
            if (ch) ch.classList.add('hidden');
        }

        function toggleGunScope() {
            const cfg = getWeaponConfig();
            if (!gameActive || cfg.isMelee) {
                if (gameActive && cfg.isMelee) showToast('Equip a gun to use Scope (R)!');
                return;
            }
            setGunScope(!isScoped);
        }

        function startReload() {
            const cfg = getWeaponConfig();
            if (cfg.isMelee || isReloading || currentAmmo === magSize) return;
            isReloading = true;
            updateAmmoHUD();
            clearTimeout(reloadTimer);
            reloadTimer = setTimeout(() => {
                isReloading = false;
                currentAmmo = magSize;
                reserveAmmo = Math.max(magSize * 3, reserveAmmo);
                updateAmmoHUD();
            }, 950);
        }

        let _noiseBuffer = null;
        function getAudioCtx() {
            if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            if (audioCtx.state === 'suspended') audioCtx.resume();
            return audioCtx;
        }
        function getNoiseBuffer() {
            const ctx = getAudioCtx();
            if (_noiseBuffer && _noiseBuffer.sampleRate === ctx.sampleRate) return _noiseBuffer;
            const len = Math.floor(ctx.sampleRate * 1.0);
            const buf = ctx.createBuffer(1, len, ctx.sampleRate);
            const data = buf.getChannelData(0);
            let b0 = 0, b1 = 0, b2 = 0;
            for (let i = 0; i < len; i++) {
                const white = Math.random() * 2 - 1;
                b0 = 0.997 * b0 + white * 0.029;
                b1 = 0.985 * b1 + white * 0.032;
                b2 = 0.950 * b2 + white * 0.048;
                data[i] = Math.max(-1, Math.min(1, (white * 0.65 + (b0 + b1 + b2) * 1.4)));
            }
            _noiseBuffer = buf;
            return buf;
        }

        function playMeleeSfx(type) {
            if (typeof gameSettings !== 'undefined' && !gameSettings.sfx) return;
            try {
                const ctx = getAudioCtx();
                const now = ctx.currentTime;
                // 1. Realistic rushing air whoosh (bandpass-filtered noise sweep)
                const noise = ctx.createBufferSource();
                noise.buffer = getNoiseBuffer();
                const filter = ctx.createBiquadFilter();
                filter.type = 'bandpass';
                filter.Q.value = type === 'stab' ? 2.6 : 1.5;
                if (type === 'stab') {
                    filter.frequency.setValueAtTime(2400 + Math.random() * 350, now);
                    filter.frequency.exponentialRampToValueAtTime(520, now + 0.14);
                } else {
                    filter.frequency.setValueAtTime(1450 + Math.random() * 300, now);
                    filter.frequency.exponentialRampToValueAtTime(280, now + 0.21);
                }
                const nGain = ctx.createGain();
                nGain.gain.setValueAtTime(0.001, now);
                nGain.gain.linearRampToValueAtTime(0.32, now + 0.03);
                nGain.gain.exponentialRampToValueAtTime(0.001, now + (type === 'stab' ? 0.16 : 0.24));
                noise.connect(filter);
                filter.connect(nGain);
                nGain.connect(ctx.destination);
                noise.start(now);
                noise.stop(now + 0.25);

                // 2. Subtle steel blade ring overtone
                const ring = ctx.createOscillator();
                const rGain = ctx.createGain();
                ring.type = 'sine';
                ring.frequency.setValueAtTime(type === 'stab' ? 2950 : 2150 + Math.random() * 250, now);
                ring.frequency.exponentialRampToValueAtTime(1100, now + 0.10);
                rGain.gain.setValueAtTime(0.038, now);
                rGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.11);
                ring.connect(rGain);
                rGain.connect(ctx.destination);
                ring.start(now);
                ring.stop(now + 0.12);
            } catch {}
        }

        function spawnMeleeVfx(type, colorHex, scaleMult = 1.0, comboStep = 0) {
            if (!scene || !gameRig) return;
            const rotY = gameRig.root.rotation.y;
            const fxGroup = new THREE.Group();
            fxGroup.position.copy(gameRig.root.position);
            fxGroup.position.y += 3.2;
            fxGroup.rotation.y = rotY;
            fxGroup.scale.setScalar(scaleMult);

            const mat = new THREE.MeshBasicMaterial({
                color: colorHex,
                transparent: true,
                opacity: 0.92,
                side: THREE.DoubleSide
            });

            if (comboStep === 3) {
                // Move 4 Finisher: Full 360° anime whirlwind cyclone ring!
                const ring = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.16, 8, 32), mat);
                ring.rotation.x = Math.PI / 2;
                const inner = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.08, 8, 28), mat);
                inner.rotation.x = Math.PI / 2;
                inner.position.y = 0.28;
                fxGroup.add(ring, inner);
                fxGroup.userData = { life: 1.0, type: 'spin', dir: meleeSwingDir };
            } else if (type === 'swing') {
                if (comboStep === 2) {
                    // Move 3: Vertical overhead anime cleave arc!
                    const arc = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.16, 8, 24, Math.PI * 0.92), mat);
                    arc.rotation.y = Math.PI / 2;
                    arc.rotation.z = -0.35;
                    arc.position.set(0.25, 0.35, -1.35);
                    fxGroup.add(arc);
                    fxGroup.userData = { life: 1.0, type: 'overhead' };
                } else {
                    // Move 1 & 2: Alternating angled diagonal/horizontal crescent slash arcs!
                    const arc = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.15, 8, 24, Math.PI * 0.90), mat);
                    arc.rotation.x = Math.PI / 2;
                    arc.rotation.z = Math.PI * 0.55;
                    arc.position.z = -1.2;
                    fxGroup.rotation.z = comboStep === 0 ? 0.28 : -0.34;
                    fxGroup.add(arc);
                    fxGroup.userData = { life: 1.0, type: 'swing', dir: meleeSwingDir };
                }
            } else {
                // Spear / Trident / Gloves combo VFX
                if (comboStep === 1) {
                    // Wide horizontal polearm sweep arc
                    const arc = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.13, 8, 24, Math.PI * 0.95), mat);
                    arc.rotation.x = Math.PI / 2;
                    arc.rotation.z = Math.PI * 0.52;
                    arc.position.z = -1.3;
                    fxGroup.add(arc);
                    fxGroup.userData = { life: 1.0, type: 'swing', dir: 1 };
                } else if (comboStep === 2) {
                    // Rising diagonal uppercut thrust
                    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.10, 8, 20), mat);
                    ring.position.set(0.30, 0.45, -2.5);
                    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.36, 2.0, 10), mat);
                    tip.rotation.x = -Math.PI / 2 + 0.42;
                    tip.position.set(0.30, 0.85, -3.4);
                    fxGroup.add(ring, tip);
                    fxGroup.userData = { life: 1.0, type: 'stab' };
                } else {
                    // Sharp forward spear thrust ring & energy tip
                    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.09, 8, 20), mat);
                    ring.position.set(0.35, 0, -2.8);
                    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.8, 10), mat);
                    tip.rotation.x = -Math.PI / 2;
                    tip.position.set(0.35, 0, -3.7);
                    fxGroup.add(ring, tip);
                    fxGroup.userData = { life: 1.0, type: 'stab' };
                }
            }
            scene.add(fxGroup);
            meleeEffects.push(fxGroup);
        }

        function playShootSfx() {
            if (typeof gameSettings !== 'undefined' && !gameSettings.sfx) return;
            try {
                const ctx = getAudioCtx();
                const now = ctx.currentTime;
                const w = ITEM_BY_ID[playerState.equipped.weapons] || CATALOG.weapons[0];
                const style = w ? w.style : 'pistol';
                const isHeavy = (style === 'shotgun' || style === 'rpg' || style === 'cannon' || style === 'railgun');
                const isRapid = (style === 'minigun' || style === 'smg' || style === 'flamethrower');

                // 1. Sharp gunpowder / mechanical crack transient
                const crack = ctx.createBufferSource();
                crack.buffer = getNoiseBuffer();
                const hp = ctx.createBiquadFilter();
                hp.type = 'highpass';
                hp.frequency.setValueAtTime(isHeavy ? 650 : 1200, now);
                const cGain = ctx.createGain();
                cGain.gain.setValueAtTime(isHeavy ? 0.36 : (isRapid ? 0.18 : 0.26), now);
                cGain.gain.exponentialRampToValueAtTime(0.001, now + (isHeavy ? 0.22 : 0.085));
                crack.connect(hp);
                hp.connect(cGain);
                cGain.connect(ctx.destination);
                crack.start(now);
                crack.stop(now + 0.24);

                // 2. Chesty sub-bass recoil punch
                const punch = ctx.createOscillator();
                const pGain = ctx.createGain();
                punch.type = 'sine';
                punch.frequency.setValueAtTime(isHeavy ? 150 : 190 + Math.random() * 35, now);
                punch.frequency.exponentialRampToValueAtTime(isHeavy ? 32 : 48, now + (isHeavy ? 0.19 : 0.095));
                pGain.gain.setValueAtTime(isHeavy ? 0.38 : 0.24, now);
                pGain.gain.exponentialRampToValueAtTime(0.001, now + (isHeavy ? 0.22 : 0.11));
                punch.connect(pGain);
                pGain.connect(ctx.destination);
                punch.start(now);
                punch.stop(now + 0.24);

                // 3. Low-pass blast tail for heavy weapons
                if (isHeavy) {
                    const tail = ctx.createBufferSource();
                    tail.buffer = getNoiseBuffer();
                    const lp = ctx.createBiquadFilter();
                    lp.type = 'lowpass';
                    lp.frequency.setValueAtTime(950, now);
                    lp.frequency.exponentialRampToValueAtTime(140, now + 0.34);
                    const tGain = ctx.createGain();
                    tGain.gain.setValueAtTime(0.26, now);
                    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
                    tail.connect(lp);
                    lp.connect(tGain);
                    tGain.connect(ctx.destination);
                    tail.start(now);
                    tail.stop(now + 0.38);
                }
            } catch {}
        }

        let _sharedSparkGeo = null;
        let _sharedPuffGeo = null;

        function spawnImpactSparks(pos, colorHex) {
            if (!scene) return;
            if (!_sharedSparkGeo) _sharedSparkGeo = new THREE.OctahedronGeometry(0.22);
            const count = isTouchDevice() ? 4 : 7;
            for (let i = 0; i < count; i++) {
                const mat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? colorHex : 0xffffff, transparent: true, opacity: 1 });
                const spark = new THREE.Mesh(_sharedSparkGeo, mat);
                spark.position.copy(pos);
                spark.userData = {
                    life: 1.0,
                    baseScale: 0.8 + Math.random() * 0.65,
                    vx: (Math.random() - 0.5) * 0.45,
                    vy: 0.12 + Math.random() * 0.35,
                    vz: (Math.random() - 0.5) * 0.45
                };
                scene.add(spark);
                impactSparks.push(spark);
            }
        }

        // Phase 1 & 2 Combat / Camera / Combo state
        let liveComboCount = 0;
        let liveComboUntil = 0;
        let airSwingCount = 0;
        let airSlamActive = false;
        let dynamicFovBoost = 0;
        let slowMoFrames = 0;
        let matchShotsFired = 0;
        let matchShotsHit = 0;

        function updateAccuracyHUD() {
            const el = document.getElementById('hud-accuracy');
            if (!el) return;
            const acc = matchShotsFired > 0 ? Math.min(100, Math.round((matchShotsHit / matchShotsFired) * 100)) : 0;
            el.textContent = matchShotsFired > 0 ? `${acc}% (${matchShotsHit}/${matchShotsFired})` : '0%';
            el.style.color = acc >= 60 ? '#00f5d4' : (acc >= 35 ? '#ffd02b' : '#ff6b6b');
        }

        function registerComboHit(dmgAmount = 0) {
            const now = Date.now();
            liveComboCount = (now < liveComboUntil) ? liveComboCount + 1 : 1;
            liveComboUntil = now + 3200;
            comboCount = (now < comboExpiresAt) ? comboCount + 1 : 1;
            comboExpiresAt = now + 3200;
            if (comboCount === 8 && typeof trackQuestProgress === 'function') trackQuestProgress('combo8', 1);
            if (comboCount > matchBestCombo) matchBestCombo = comboCount;
            if (dmgAmount > 0) matchDamageDealt += Math.round(dmgAmount);
            if (typeof updateComboHudUI === 'function') updateComboHudUI();
        }

        function triggerAirGroundSlam() {
            if (!gameActive || !gameRig || isGrounded || airSlamActive || pendingMeteorSlam) return;
            if (gameRig.root.position.y < 1.8) return;
            airSlamActive = true;
            velocityY = -1.35;
            meleeComboStep = 2;
            meleeAnim = 1.0;
            playSpecialSfx();
            spawnImpactSparks(new THREE.Vector3(gameRig.root.position.x, gameRig.root.position.y + 2, gameRig.root.position.z), 0x00f5d4);
        }

        function fireWeapon() {
            if (!gameActive || !gameRig || !camera || !scene || fireCooldown > 0) return;
            const cfg = getWeaponConfig();

            // Melee weapons: Escalating 3-Hit Anime Combo (Light -> Heavy -> Launcher Finisher) + Air Juggle Suspend!
            if (cfg.isMelee) {
                matchShotsFired++;
                let meleeHitAny = false;
                const nowMs = Date.now();
                if (nowMs - lastMeleeTime > 1250) {
                    meleeComboStep = 0;
                } else {
                    meleeComboStep = (meleeComboStep + 1) % 3;
                }
                lastMeleeTime = nowMs;
                const isFinisher = (meleeComboStep === 2);
                const isHeavy = (meleeComboStep === 1);
                fireCooldown = isFinisher ? Math.round(cfg.rate * 1.25) : cfg.rate;
                meleeType = cfg.meleeType;
                meleeSwingDir = meleeComboStep % 2 === 0 ? 1 : -1;
                meleeAnim = 1.0;

                // Mid-air combo suspend (up to 3 air swings per jump!)
                if (!isGrounded && airSwingCount < 3) {
                    airSwingCount++;
                    velocityY = Math.max(velocityY, 0.14);
                }

                // Micro forward lunge on combo hits
                const rotY0 = gameRig.root.rotation.y;
                const lungeAmt = isFinisher ? 0.65 : isHeavy ? 0.35 : 0.18;
                gameRig.root.position.x += -Math.sin(rotY0) * lungeAmt;
                gameRig.root.position.z += -Math.cos(rotY0) * lungeAmt;

                const slashBoost = isFinisher ? 1.48 : isHeavy ? 1.18 : 1.0;
                playMeleeSfx(isFinisher ? 'swing' : meleeType);
                spawnMeleeVfx(meleeType, isFinisher ? '#ffd02b' : cfg.color, (cfg.slashScale || 1.0) * slashBoost, isFinisher ? 3 : meleeComboStep);
                if (isFinisher) {
                    dynamicFovBoost = Math.max(dynamicFovBoost, 6.5);
                    camShake = Math.max(camShake, 0.42);
                    spawnSpecialShockwave(new THREE.Vector3(gameRig.root.position.x, gameRig.root.position.y + 1.8, gameRig.root.position.z), cfg.color, 6.5);
                } else if (isHeavy) {
                    camShake = Math.max(camShake, 0.22);
                }
                if (typeof broadcastMultiplayerEvent === 'function') {
                    broadcastMultiplayerEvent({
                        type: 'melee',
                        comboStep: meleeComboStep,
                        meleeType,
                        color: cfg.color,
                        scale: (cfg.slashScale || 1.0) * slashBoost
                    });
                }

                const ch = document.getElementById('crosshair');
                if (ch) {
                    ch.classList.add('firing');
                    setTimeout(() => ch.classList.remove('firing'), 90);
                }

                const pPos = gameRig.root.position;
                const rotY = gameRig.root.rotation.y;
                const fwdX = -Math.sin(rotY);
                const fwdZ = -Math.cos(rotY);
                const reach = (isFinisher ? 7.4 : 6.2) * Math.min(1.45, cfg.slashScale || 1.0);
                const baseDmg = cfg.meleeType === 'stab' ? 40 : 35;
                const comboMul = isFinisher ? 1.65 : isHeavy ? 1.25 : 1.0;
                const finalDmg = Math.round(baseDmg * comboMul);
                const kbMul = isFinisher ? 2.1 : isHeavy ? 1.25 : 0.85;
                const wNameMelee = (ITEM_BY_ID[playerState.equipped.weapons] || {}).name || 'Melee';
                activeMoveLabel = wNameMelee;

                if (aiOpponents.length > 0) {
                    aiOpponents.forEach(bot => {
                        if (!bot.alive) return;
                        const dx = bot.rig.root.position.x - pPos.x;
                        const dz = bot.rig.root.position.z - pPos.z;
                        const dy = Math.abs(bot.rig.root.position.y - pPos.y);
                        const dist = Math.hypot(dx, dz);
                        if (dist <= reach && dy < 4.8) {
                            const dot = dist > 0.01 ? (dx * fwdX + dz * fwdZ) / dist : 1;
                            if (dot > 0.12 || dist < 2.8 || isFinisher) {
                                const nx = dist > 0.01 ? dx / dist : fwdX;
                                const nz = dist > 0.01 ? dz / dist : fwdZ;
                                damageAIOpponent(bot, finalDmg, nx * kbMul, nz * kbMul);
                                meleeHitAny = true;
                                if (isFinisher) {
                                    // Anime launcher!
                                    bot.vy = Math.max(bot.vy || 0, 0.56);
                                    bot.grounded = false;
                                    hitstopFrames = Math.max(hitstopFrames, 4);
                                    spawnImpactSparks(new THREE.Vector3(bot.rig.root.position.x, bot.rig.root.position.y + 2.4, bot.rig.root.position.z), 0xffd02b);
                                } else if (!isGrounded) {
                                    // Air juggle keep-up!
                                    bot.vy = Math.max(bot.vy || 0, 0.24);
                                    bot.grounded = false;
                                }
                            }
                        }
                    });
                }
                if (typeof remotePlayers !== 'undefined') {
                    Object.values(remotePlayers).forEach(rp => {
                        const dx = rp.rig.root.position.x - pPos.x;
                        const dz = rp.rig.root.position.z - pPos.z;
                        const dy = Math.abs(rp.rig.root.position.y - pPos.y);
                        const dist = Math.hypot(dx, dz);
                        if (dist <= reach && dy < 4.8) {
                            const dot = dist > 0.01 ? (dx * fwdX + dz * fwdZ) / dist : 1;
                            if (dot > 0.12 || dist < 2.8 || isFinisher) {
                                const nx = dist > 0.01 ? dx / dist : fwdX;
                                const nz = dist > 0.01 ? dz / dist : fwdZ;
                                hitRemotePlayer(rp, Math.round(finalDmg * 0.85), nx * kbMul, nz * kbMul);
                                registerComboHit(finalDmg * 0.85);
                                meleeHitAny = true;
                            }
                        }
                    });
                }
                if (meleeHitAny) matchShotsHit++;
                updateAccuracyHUD();
                return;
            }

            if (isReloading) return;
            if (currentAmmo <= 0) {
                startReload();
                return;
            }

            matchShotsFired++;
            const shotTracker = { hitCounted: false };
            updateAccuracyHUD();
            currentAmmo--;
            fireCooldown = cfg.rate;
            recoilKick = 0.65;
            shootAnimVariant = (shootAnimVariant + 1) % 3;
            updateAmmoHUD();
            playShootSfx();

            // Crosshair pop feedback
            const ch = document.getElementById('crosshair');
            if (ch) {
                ch.classList.add('firing');
                setTimeout(() => ch.classList.remove('firing'), 75);
            }

            // Compute world muzzle position from right weapon mount
            const muzzlePos = new THREE.Vector3(0, 0, -1.2);
            gameRig.weaponMount.localToWorld(muzzlePos);

            // Aim straight through the center crosshair using a camera ray
            const raycaster = new THREE.Raycaster();
            raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
            const aimPoint = new THREE.Vector3();
            raycaster.ray.at(85, aimPoint);
            const dir = aimPoint.sub(muzzlePos).normalize();

            // Cel-shaded glowing anime energy bolt(s) - supports Shotgun spread, Railgun beams & Cannon blasts!
            const pelletCount = cfg.pellets || 1;
            for (let pIdx = 0; pIdx < pelletCount; pIdx++) {
                const pDir = dir.clone();
                if (pelletCount > 1) {
                    const spread = (pIdx - (pelletCount - 1) / 2) * 0.085;
                    pDir.applyAxisAngle(new THREE.Vector3(0, 1, 0), spread);
                    pDir.y += (Math.random() - 0.5) * 0.03;
                    pDir.normalize();
                }
                const boltMat = new THREE.MeshBasicMaterial({ color: cfg.color });
                const bolt = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(cfg.size, 12, 12), boltMat), 1.22);
                bolt.scale.set(0.85, 0.85, cfg.beamStretch || 2.2);
                bolt.position.copy(muzzlePos);
                bolt.lookAt(muzzlePos.clone().add(pDir));
                const wNameShot = (ITEM_BY_ID[playerState.equipped.weapons] || {}).name || 'Blaster';
                const shotMoveLabel = wNameShot;
                bolt.userData = {
                    vx: pDir.x * cfg.speed,
                    vy: pDir.y * cfg.speed,
                    vz: pDir.z * cfg.speed,
                    color: cfg.color,
                    explosive: !!cfg.explosive,
                    dmg: cfg.explosive ? 45 : (cfg.pellets ? 18 : (cfg.rate <= 5 ? 12 : 25)),
                    moveName: shotMoveLabel,
                    isGunBullet: true,
                    shotTracker: shotTracker,
                    fromAI: false,
                    life: 70
                };
                scene.add(bolt);
                projectiles.push(bolt);
                if (typeof broadcastMultiplayerEvent === 'function') {
                    broadcastMultiplayerEvent({
                        type: 'shoot',
                        x: muzzlePos.x, y: muzzlePos.y, z: muzzlePos.z,
                        vx: pDir.x * cfg.speed, vy: pDir.y * cfg.speed, vz: pDir.z * cfg.speed,
                        color: cfg.color, size: cfg.size,
                        beamStretch: cfg.beamStretch || 2.2,
                        explosive: !!cfg.explosive
                    });
                }
            }

            // Brief muzzle flash puff
            spawnImpactSparks(muzzlePos, cfg.color);

            if (currentAmmo === 0) {
                startReload();
            }
        }

        let currentMode = 'Quick Match';
        let playerHP = 250, playerMaxHP = 250, playerHealTimer = 0, practiceKOs = 0;
        const PLAYER_MAX_LIVES = 5;
        let playerLives = PLAYER_MAX_LIVES;
        let spawnProtectUntil = 0;
        let aiOpponents = [];

        function updatePracticeHUD() {
            const box = document.getElementById('hud-practice-stats');
            if (!box) return;
            box.classList.remove('hidden');
            const isPractice = currentMode === 'Practice Range' || currentMode === 'Online Practice' || currentMode === 'King of the Hill';
            const hpEl = document.getElementById('hud-hp');
            const livesRow = document.getElementById('hud-lives-row');
            const livesEl = document.getElementById('hud-lives');
            const koEl = document.getElementById('hud-kos');
            if (hpEl) {
                const pct = playerHP / playerMaxHP;
                hpEl.textContent = `${Math.max(0, Math.round(playerHP))}/${playerMaxHP}`;
                hpEl.style.color = pct > 0.5 ? '#00f5d4' : pct > 0.25 ? '#ffd02b' : '#ff2a5f';
            }
            if (livesRow) {
                livesRow.classList.toggle('hidden', isPractice);
            }
            if (livesEl && !isPractice) {
                livesEl.textContent = `${Math.max(0, playerLives)}/${PLAYER_MAX_LIVES}`;
                livesEl.style.color = playerLives > 2 ? '#ff4d7d' : playerLives === 2 ? '#ffd02b' : '#ff2a5f';
            }
            if (koEl) koEl.textContent = practiceKOs;
        }

        function playHitSfx(isKO = false) {
            if (typeof gameSettings !== 'undefined' && !gameSettings.sfx) return;
            try {
                const ctx = getAudioCtx();
                const now = ctx.currentTime;
                // Realistic heavy body impact thud
                const thud = ctx.createOscillator();
                const tGain = ctx.createGain();
                thud.type = 'sine';
                thud.frequency.setValueAtTime(isKO ? 125 : 160, now);
                thud.frequency.exponentialRampToValueAtTime(isKO ? 26 : 44, now + (isKO ? 0.32 : 0.10));
                tGain.gain.setValueAtTime(isKO ? 0.42 : 0.28, now);
                tGain.gain.exponentialRampToValueAtTime(0.001, now + (isKO ? 0.35 : 0.12));
                thud.connect(tGain);
                tGain.connect(ctx.destination);
                thud.start(now);
                thud.stop(now + 0.36);

                // Crisp armor/impact crunch transient
                const crunch = ctx.createBufferSource();
                crunch.buffer = getNoiseBuffer();
                const bp = ctx.createBiquadFilter();
                bp.type = 'bandpass';
                bp.frequency.setValueAtTime(isKO ? 1150 : 880, now);
                bp.Q.value = 1.4;
                const cGain = ctx.createGain();
                cGain.gain.setValueAtTime(isKO ? 0.30 : 0.22, now);
                cGain.gain.exponentialRampToValueAtTime(0.001, now + (isKO ? 0.20 : 0.075));
                crunch.connect(bp);
                bp.connect(cGain);
                cGain.connect(ctx.destination);
                crunch.start(now);
                crunch.stop(now + 0.22);
            } catch {}
        }

        function createFloatingHealthBar() {
            const group = new THREE.Group();
            group.position.set(0, 6.2, 0);
            const bg = new THREE.Mesh(
                new THREE.PlaneGeometry(2.3, 0.34),
                new THREE.MeshBasicMaterial({ color: 0x0c0e1c, side: THREE.DoubleSide })
            );
            const fillGeo = new THREE.PlaneGeometry(2.14, 0.22);
            const fillMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4, side: THREE.DoubleSide });
            const fill = new THREE.Mesh(fillGeo, fillMat);
            fill.position.z = 0.02;
            group.add(bg, fill);
            return { group, fill, fillMat };
        }

        function updateBotHealthBar(bot) {
            const ratio = Math.max(0, Math.min(1, bot.hp / bot.maxHp));
            bot.hpBar.fill.scale.x = Math.max(0.001, ratio);
            bot.hpBar.fill.position.x = -(1 - ratio) * 1.07;
            bot.hpBar.fillMat.color.setHex(ratio > 0.5 ? 0x00f5d4 : ratio > 0.25 ? 0xffd02b : 0xff2a5f);
        }

        function clearAIOpponents() {
            if (scene && aiOpponents.length > 0) {
                aiOpponents.forEach(bot => {
                    if (bot.rig && bot.rig.root) scene.remove(bot.rig.root);
                });
            }
            aiOpponents = [];
        }

        function getPracticeSpawnPoint(idx) {
            const pts = [
                [-42, -42], [42, -42], [-42, 42], [42, 42],
                [0, -68], [68, 0], [-68, 0], [0, 68],
                [-64, -22], [64, 22]
            ];
            const p = pts[idx % pts.length];
            return { x: p[0] + (Math.random() - 0.5) * 6, z: p[1] + (Math.random() - 0.5) * 6 };
        }

        const AI_CHARACTER_ROSTER = [
            {
                name: 'Crimson Ronin',
                skin: 0xff2a5f, shadow: 0x8a002b, shoe: 0xd91b4a,
                style: 'melee', speed: 0.20, maxHp: 240, color: '#ff2a5f',
                loadout: { hats: 'hats-6', weapons: 'weapons-6', shirts: 'shirts-5', pants: 'pants-9' }
            },
            {
                name: 'Cyber Striker',
                skin: 0x00e5ff, shadow: 0x006080, shoe: 0x0284c7,
                style: 'ranged', speed: 0.16, maxHp: 220, color: '#00f5d4',
                loadout: { hats: 'hats-4', weapons: 'weapons-8', shirts: 'shirts-6', pants: 'pants-10' }
            },
            {
                name: 'Phantom Lancer',
                skin: 0xc084fc, shadow: 0x581c87, shoe: 0x9333ea,
                style: 'melee', speed: 0.22, maxHp: 210, color: '#c084fc',
                loadout: { hats: 'hats-5', weapons: 'weapons-3', shirts: 'shirts-7', pants: 'pants-7' }
            },
            {
                name: 'Solar Gunner',
                skin: 0xff9f1c, shadow: 0x9a3412, shoe: 0xea580c,
                style: 'ranged', speed: 0.15, maxHp: 260, color: '#ffd02b',
                loadout: { hats: 'hats-9', weapons: 'weapons-1', shirts: 'shirts-9', pants: 'pants-5' }
            },
            {
                name: 'Frost Sniper',
                skin: 0x7dd3fc, shadow: 0x0369a1, shoe: 0x38bdf8,
                style: 'ranged', speed: 0.17, maxHp: 210, color: '#38bdf8',
                loadout: { hats: 'hats-14', weapons: 'weapons-22', shirts: 'shirts-14', pants: 'pants-14' }
            },
            {
                name: 'Shadow Reaper',
                skin: 0x4c1d95, shadow: 0x1e1b4b, shoe: 0x7c3aed,
                style: 'melee', speed: 0.23, maxHp: 230, color: '#a855f7',
                loadout: { hats: 'hats-18', weapons: 'weapons-11', shirts: 'shirts-18', pants: 'pants-18' }
            },
            {
                name: 'Blaze Heavy',
                skin: 0xf97316, shadow: 0x7c2d12, shoe: 0xdc2626,
                style: 'ranged', speed: 0.14, maxHp: 290, color: '#fb923c',
                loadout: { hats: 'hats-11', weapons: 'weapons-16', shirts: 'shirts-11', pants: 'pants-11' }
            },
            {
                name: 'Volt Assassin',
                skin: 0x4ade80, shadow: 0x14532d, shoe: 0x22c55e,
                style: 'melee', speed: 0.24, maxHp: 200, color: '#4ade80',
                loadout: { hats: 'hats-21', weapons: 'weapons-19', shirts: 'shirts-21', pants: 'pants-21' }
            },
            {
                name: 'Nova Outlaw',
                skin: 0xf472b6, shadow: 0x831843, shoe: 0xdb2777,
                style: 'ranged', speed: 0.18, maxHp: 225, color: '#f472b6',
                loadout: { hats: 'hats-2', weapons: 'weapons-14', shirts: 'shirts-16', pants: 'pants-16' }
            },
            {
                name: 'Titan Knight',
                skin: 0x60a5fa, shadow: 0x1e3a8a, shoe: 0x2563eb,
                style: 'melee', speed: 0.18, maxHp: 280, color: '#60a5fa',
                loadout: { hats: 'hats-12', weapons: 'weapons-15', shirts: 'shirts-12', pants: 'pants-12' }
            }
        ];

        function swapBotToNextRosterCharacter(bot, sp) {
            if (!scene || !bot || !AI_CHARACTER_ROSTER.length) return;
            const used = new Set(aiOpponents.filter(o => o !== bot).map(o => o.specIdx));
            const candidates = AI_CHARACTER_ROSTER.map((_, i) => i).filter(i => !used.has(i) && i !== bot.specIdx);
            const nextIdx = candidates.length > 0
                ? candidates[Math.floor(Math.random() * candidates.length)]
                : Math.floor(Math.random() * AI_CHARACTER_ROSTER.length);
            const spec = AI_CHARACTER_ROSTER[nextIdx];
            if (bot.rig && bot.rig.root) scene.remove(bot.rig.root);
            const rig = createStickmanRig(spec.skin, spec.shadow, spec.shoe);
            applyLoadoutToRig(rig, spec.loadout);
            rig.root.add(bot.hpBar.group);
            rig.root.position.set(sp.x, 0, sp.z);
            scene.add(rig.root);
            bot.rig = rig;
            bot.specIdx = nextIdx;
            bot.name = spec.name;
            bot.baseName = spec.name;
            bot.style = spec.style;
            bot.speed = spec.speed;
            bot.color = spec.color;
            bot.maxHp = spec.maxHp;
            bot.baseMaxHp = spec.maxHp;
            bot.isBoss = false;
        }

        function spawnPracticeAIOpponents() {
            clearAIOpponents();
            if (!scene) return;

            const indices = AI_CHARACTER_ROSTER.map((_, i) => i);
            for (let i = indices.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                const tmp = indices[i]; indices[i] = indices[j]; indices[j] = tmp;
            }
            const activeIndices = indices.slice(0, 4);

            activeIndices.forEach((specIdx, idx) => {
                const spec = AI_CHARACTER_ROSTER[specIdx];
                const rig = createStickmanRig(spec.skin, spec.shadow, spec.shoe);
                applyLoadoutToRig(rig, spec.loadout);
                const hpBar = createFloatingHealthBar();
                rig.root.add(hpBar.group);

                const sp = getPracticeSpawnPoint(idx);
                rig.root.position.set(sp.x, 0, sp.z);
                scene.add(rig.root);

                const bot = {
                    idx,
                    specIdx,
                    name: spec.name,
                    rig,
                    hpBar,
                    style: spec.style,
                    speed: spec.speed,
                    color: spec.color,
                    hp: spec.maxHp,
                    maxHp: spec.maxHp,
                    baseMaxHp: spec.maxHp,
                    baseName: spec.name,
                    isBoss: false,
                    alive: true,
                    respawnTimer: 0,
                    attackCooldown: 40 + Math.floor(Math.random() * 50),
                    meleeAnim: 0,
                    runPhase: Math.random() * 6,
                    strafeDir: Math.random() < 0.5 ? -1 : 1,
                    strafeTimer: 60 + Math.floor(Math.random() * 90),
                    vy: 0,
                    grounded: true,
                    kbX: 0,
                    kbZ: 0
                };
                updateBotHealthBar(bot);
                aiOpponents.push(bot);
            });
        }

        let hitstopFrames = 0;
        let camShake = 0;
        let comboCount = 0;
        let comboExpiresAt = 0;
        let dodgeCooldownEnd = 0;
        let dodgeIframesUntil = 0;
        let botDifficulty = 'Normal';
        const BOT_DIFF_CFG = {
            Easy:   { speedMul: 0.78, dmgMul: 0.75, dodgeChance: 0.0 },
            Normal: { speedMul: 1.00, dmgMul: 1.00, dodgeChance: 0.18 },
            Pro:    { speedMul: 1.24, dmgMul: 1.28, dodgeChance: 0.48 }
        };

        function spawnFloatingDmg(worldPos, text, isBig = false, color = '#ffffff') {
            const layer = document.getElementById('dmg-numbers-layer');
            if (!layer || !camera || !worldPos) return;
            const proj = worldPos.clone().project(camera);
            if (proj.z > 1) return;
            const x = (proj.x * 0.5 + 0.5) * window.innerWidth;
            const y = (-proj.y * 0.5 + 0.5) * window.innerHeight;
            const el = document.createElement('div');
            el.className = 'dmg-pop';
            el.textContent = text;
            el.style.left = `${Math.round(x + (Math.random() - 0.5) * 24)}px`;
            el.style.top = `${Math.round(y - 10)}px`;
            el.style.color = color;
            el.style.fontSize = isBig ? '1.35rem' : '0.96rem';
            layer.appendChild(el);
            setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 720);
        }

        // (registerComboHit unified above)

        function triggerDodgeDash() {
            // Dash removed
        }

        function cycleBotDifficulty() {
            const order = ['Easy', 'Normal', 'Pro'];
            botDifficulty = order[(order.indexOf(botDifficulty) + 1) % order.length];
            const el = document.getElementById('hud-diff-val');
            if (el) el.textContent = botDifficulty;
            showToast(`Bot Difficulty: ${botDifficulty}`);
        }

        const BOSS_ARCHETYPES = [
            { name: 'ONI SHOGUN',  color: 0xff2a5f, hp: 720, scale: 1.44, eq: { hats: 'bp-hat-1', shirts: 'bp-shirt-1', pants: 'bp-pants-1', weapons: 'bp-wep-1', bodySkin: 'oni' } },
            { name: 'CYBER TITAN', color: 0x00f5d4, hp: 760, scale: 1.46, eq: { hats: 'bp-hat-8', shirts: 'bp-shirt-2', pants: 'bp-pants-2', weapons: 'bp-wep-3', bodySkin: 'cyberpulse' } },
            { name: 'LAVA DRAGON', color: 0xff6b2b, hp: 820, scale: 1.50, eq: { hats: 'bp-hat-4', shirts: 'bp-shirt-4', pants: 'bp-pants-4', weapons: 'bp-wep-13', bodySkin: 'solar' } }
        ];
        let bossArchetypeIdx = 0;

        // Weapon Mastery (5 KOs = Gold, 15 = Diamond, 30 = Void)
        function recordWeaponMasteryKO(wepId) {
            if (!wepId) return;
            progState.weaponMastery = progState.weaponMastery || {};
            const prev = progState.weaponMastery[wepId] || 0;
            const next = prev + 1;
            progState.weaponMastery[wepId] = next;
            saveProgression();
            if (next === 5) showToast('WEAPON MASTERY UNLOCKED: GOLD TIER! ★');
            else if (next === 15) showToast('WEAPON MASTERY UNLOCKED: DIAMOND TIER! ◆');
            else if (next === 30) showToast('WEAPON MASTERY UNLOCKED: VOID MYTHIC! ✦');
        }
        function getWeaponMasteryInfo(wepId) {
            const kos = (progState && progState.weaponMastery && progState.weaponMastery[wepId]) || 0;
            if (kos >= 30) return { tier: 'VOID', color: '#c084fc', kos };
            if (kos >= 15) return { tier: 'DIAMOND', color: '#38bdf8', kos };
            if (kos >= 5)  return { tier: 'GOLD', color: '#ffd02b', kos };
            return { tier: null, color: '#94a3b8', kos };
        }

        // 1v1 Ranked Duel state
        let duelRound = 1, duelPlayerWins = 0, duelRivalWins = 0;
        function startRankedDuelRound(roundNum) {
            duelRound = roundNum;
            clearAIOpponents();
            playerHP = playerMaxHP;
            updatePracticeHUD();
            if (gameRig) {
                gameRig.root.position.set(0, 0, 26);
                gameRig.root.rotation.y = 0;
                targetRotation = 0;
            }
            const rivalLoadouts = [
                { name: 'RIVAL: SHADOW RONIN', style: 'melee',  color: 0xff2a5f, eq: { hats: 'bp-hat-1', shirts: 'bp-shirt-13', pants: 'bp-pants-10', weapons: 'bp-wep-1', bodySkin: 'shadow' } },
                { name: 'RIVAL: CYBER ACE',    style: 'ranged', color: 0x00f5d4, eq: { hats: 'bp-hat-2', shirts: 'bp-shirt-2',  pants: 'bp-pants-2',  weapons: 'bp-wep-3', bodySkin: 'chrome' } },
                { name: 'RIVAL: SOLAR EMPEROR',style: 'melee',  color: 0xffd02b, eq: { hats: 'bp-hat-5', shirts: 'bp-shirt-5',  pants: 'bp-pants-4',  weapons: 'bp-wep-9', bodySkin: 'solar' } }
            ];
            const pick = rivalLoadouts[(roundNum - 1) % rivalLoadouts.length];
            const rig = createStickmanRig();
            applyLoadoutToRig(rig, pick.eq);
            rig.root.position.set(0, 0, -26);
            rig.root.rotation.y = Math.PI;
            scene.add(rig.root);
            const hpBar = createBotHealthBar(pick.name, pick.color);
            rig.root.add(hpBar.group);
            aiOpponents.push({
                idx: 0, name: pick.name, style: pick.style, color: pick.color,
                rig, hpBar, hp: 340, maxHp: 340, baseMaxHp: 340, alive: true,
                respawnTimer: 0, vy: 0, grounded: true, kbX: 0, kbZ: 0,
                speed: 0.27, attackCooldown: 45, strafeDir: 1, strafeTimer: 60,
                runPhase: 0, team: 'red', isBoss: false, ultCharge: 35
            });
            updateModeObjectiveHUD();
            showToast(`1v1 RANKED DUEL • ROUND ${roundNum} (You ${duelPlayerWins} - ${duelRivalWins} Rival)`);
        }

        function promoteBotToBoss(bot) {
            if (!bot || bot.isBoss) return;
            const arch = BOSS_ARCHETYPES[bossArchetypeIdx % BOSS_ARCHETYPES.length];
            bossArchetypeIdx++;
            bot.isBoss = true;
            bot.bossPhase2 = false;
            bot.baseName = bot.baseName || bot.name;
            bot.name = `BOSS: ${arch.name}`;
            bot.color = arch.color;
            bot.maxHp = arch.hp;
            bot.hp = arch.hp;
            bot.rig.root.scale.setScalar(arch.scale);
            applyLoadoutToRig(bot.rig, arch.eq);
            updateBotHealthBar(bot);
            if (typeof updateBossPhaseBar === 'function') updateBossPhaseBar(bot);
            showToast(`WARNING: ${bot.name} entered the arena!`);
        }

        function resetBotFromBoss(bot) {
            if (!bot || !bot.isBoss) return;
            bot.isBoss = false;
            bot.name = bot.baseName || bot.name;
            bot.maxHp = bot.baseMaxHp || 240;
            bot.rig.root.scale.setScalar(1.0);
        }

        function damageAIOpponent(bot, dmg, kbDirX = 0, kbDirZ = 0, fromNetwork = false, moveName = '', attackerName = '') {
            if (!bot || !bot.alive) return;
            if ((currentMode === 'Team Deathmatch' || currentMode === 'Capture the Flag') && bot.team === 'blue') return;
            const hitPos = bot.rig.root.position.clone();
            hitPos.y += 3.2;
            spawnImpactSparks(hitPos, bot.color);

            if (currentMode === 'Online Practice' && !isOnlinePracticeHost() && !fromNetwork) {
                playHitSfx(false);
                broadcastMultiplayerEvent({
                    type: 'ai_hit',
                    botIdx: bot.idx,
                    dmg,
                    kbX: kbDirX,
                    kbZ: kbDirZ
                }, 0);
                return;
            }

            bot.hp -= dmg;
            // Boss Phase 2 Enrage at 50% HP!
            if (bot.isBoss && !bot.bossPhase2 && bot.hp > 0 && bot.hp <= bot.maxHp * 0.5) {
                bot.bossPhase2 = true;
                bot.speed = (bot.speed || 0.24) * 1.28;
                bot.ultCharge = 100;
                const bp = bot.rig.root.position;
                spawnSpecialShockwave(new THREE.Vector3(bp.x, bp.y + 1.2, bp.z), '#ff2a5f', 16.0);
                spawnImpactSparks(new THREE.Vector3(bp.x, bp.y + 3.0, bp.z), 0xffd02b);
                showToast(`${bot.name} ENRAGED! PHASE 2!`);
            }
            if (bot.isBoss && typeof updateBossPhaseBar === 'function') updateBossPhaseBar(bot);
            flashBotHit(bot);
            if (!fromNetwork) {
                matchDamageDealt += dmg;
                addUltimateCharge(Math.min(6, Math.max(2, dmg * 0.055)));
            }
            const kbScale = bot.isBoss ? 0.30 : 0.72;
            bot.kbX += kbDirX * kbScale;
            bot.kbZ += kbDirZ * kbScale;

            const isCrit = dmg >= 75;
            spawnFloatingDmg(hitPos, `-${Math.round(dmg)}${isCrit ? '!' : ''}`, isCrit || bot.isBoss, bot.isBoss ? '#ffd02b' : (isCrit ? '#ff6b2b' : '#ffffff'));
            if (!fromNetwork) {
                registerComboHit();
                if (comboCount > matchBestCombo) matchBestCombo = comboCount;
                if (!isGrounded && typeof trackQuestProgress === 'function') trackQuestProgress('airborne', 1);
            }

            const diffCfg = BOT_DIFF_CFG[botDifficulty] || BOT_DIFF_CFG.Normal;
            if (bot.hp > 0 && bot.grounded && (!bot.dodgeCd || Date.now() > bot.dodgeCd) && Math.random() < diffCfg.dodgeChance) {
                bot.dodgeCd = Date.now() + 2600;
                const side = Math.random() < 0.5 ? -1 : 1;
                bot.kbX += (-kbDirZ * side) * 1.15;
                bot.kbZ += (kbDirX * side) * 1.15;
                bot.vy = 0.34;
                bot.grounded = false;
                spawnDustPuff(bot.rig.root.position.x, bot.rig.root.position.z, bot.rig.root.position.y);
            }

            if (bot.hp <= 0) {
                bot.hp = 0;
                bot.alive = false;
                bot.respawnTimer = 150; // ~2.5s
                bot.rig.root.visible = false;
                spawnImpactSparks(hitPos, 0xffd02b);
                spawnImpactSparks(hitPos, 0x00f5d4);

                if (currentMode === 'Boss Rush') {
                    bot.respawnTimer = 999999; // Stay defeated until wave clears!
                    const remaining = aiOpponents.filter(o => o.alive).length;
                    updateModeObjectiveHUD();
                    if (remaining === 0) {
                        playerHP = Math.min(playerMaxHP, playerHP + 75);
                        updatePracticeHUD();
                        showToast(`WAVE ${bossRushWave} CLEARED! (+75 HP)`);
                        setTimeout(() => { if (gameActive && currentMode === 'Boss Rush') startBossRushWave(bossRushWave + 1); }, 1400);
                    }
                }
                if (currentMode === 'Team Deathmatch') {
                    if (bot.team === 'red') {
                        modeState.blueScore++;
                        updateModeObjectiveHUD();
                        if (modeState.blueScore >= 15) {
                            awardXP(80);
                            showMatchSummary('BLUE TEAM WINS!', true);
                            return;
                        }
                    } else if (bot.team === 'blue') {
                        modeState.redScore++;
                        updateModeObjectiveHUD();
                        if (modeState.redScore >= 15) {
                            showMatchSummary('RED TEAM WINS!', false);
                            return;
                        }
                    }
                }
                if (bot.isBoss && typeof updateBossPhaseBar === 'function') updateBossPhaseBar(null);

                if (!fromNetwork) {
                    playHitSfx(true);
                    hitstopFrames = Math.max(hitstopFrames, bot.isBoss ? 6 : 4);
                    camShake = Math.max(camShake, bot.isBoss ? 0.85 : 0.55);

                    practiceKOs++;
                    registerKillstreakKO();
                    addUltimateCharge(10);
                    updatePracticeHUD();
                    awardXP(bot.isBoss ? 65 : 25);
                    recordWeaponMasteryKO(playerState.equipped.weapons);
                    if (bot.isBoss) slowMoFrames = 26;
                    if (currentMode === '1v1 Ranked Duel') {
                        duelPlayerWins++;
                        slowMoFrames = 26;
                        if (duelPlayerWins >= 2) {
                            awardXP(120);
                            showMatchSummary('RANKED DUEL VICTORY!', true);
                        } else {
                            showToast(`ROUND ${duelRound} WON! (${duelPlayerWins} - ${duelRivalWins})`);
                            setTimeout(() => { if (gameActive && currentMode === '1v1 Ranked Duel') startRankedDuelRound(duelRound + 1); }, 1600);
                        }
                        return;
                    }
                    if (killstreakCount === 3 && typeof trackQuestProgress === 'function') trackQuestProgress('streaks', 1);
                    if (bot.isBoss) trackQuestProgress('bosses', 1);
                    const wNm = moveName || activeMoveLabel || (ITEM_BY_ID[playerState.equipped.weapons] || {}).name || 'KO';
                    if (typeof pushKillfeed === 'function') pushKillfeed(playerState.username || 'You', bot.name, wNm);
                    if (killstreakCount >= 2) {
                        const streakName = killstreakCount >= 8 ? 'UNSTOPPABLE' : killstreakCount >= 5 ? 'RAMPAGE' : killstreakCount === 4 ? 'QUAD KILL' : killstreakCount === 3 ? 'TRIPLE KILL' : 'DOUBLE KILL';
                        showToast(`${streakName}! (${killstreakCount}x in 10s)`);
                    } else {
                        showToast(bot.isBoss ? `BOSS DEFEATED! ${bot.name}` : `KO! ${bot.name}`);
                    }
                } else if (attackerName && typeof pushKillfeed === 'function') {
                    pushKillfeed(attackerName, bot.name, moveName || 'KO');
                }
                if (currentMode === 'Online Practice' && isOnlinePracticeHost()) {
                    broadcastMultiplayerEvent({ type: 'ai_ko', botName: bot.name }, 0);
                    publishAIState(true);
                }
            } else {
                if (!fromNetwork) {
                    hitstopFrames = Math.max(hitstopFrames, isCrit ? 3 : 1);
                    camShake = Math.max(camShake, isCrit ? 0.38 : 0.18);
                    playHitSfx(false);
                }
                updateBotHealthBar(bot);
            }
        }

        function getSafeRespawnPoint() {
            const candidates = [
                [-115, -115], [115, -115], [-115, 115], [115, 115],
                [0, -125], [0, 125], [-125, 0], [125, 0],
                [-75, -95], [75, 95], [95, -75], [-95, 75]
            ];
            const threats = [];
            aiOpponents.forEach(b => {
                if (b.alive && b.rig && b.rig.root) threats.push(b.rig.root.position);
            });
            if (typeof remotePlayers !== 'undefined') {
                Object.values(remotePlayers).forEach(rp => {
                    if (rp.rig && rp.rig.root) threats.push(rp.rig.root.position);
                });
            }
            if (threats.length === 0) {
                const pick = candidates[Math.floor(Math.random() * candidates.length)];
                return { x: pick[0] + (Math.random() - 0.5) * 4, z: pick[1] + (Math.random() - 0.5) * 4 };
            }
            let best = candidates[0];
            let bestMinDist = -1;
            candidates.forEach(pt => {
                let minD = Infinity;
                threats.forEach(t => {
                    const d = Math.hypot(pt[0] - t.x, pt[1] - t.z);
                    if (d < minD) minD = d;
                });
                if (minD > bestMinDist) {
                    bestMinDist = minD;
                    best = pt;
                }
            });
            return { x: best[0] + (Math.random() - 0.5) * 3, z: best[1] + (Math.random() - 0.5) * 3 };
        }

        function damagePlayer(dmg, attackerName = '', moveName = '', attackerId = '') {
            if (spectating) {
                const kb = gameSettings.keybinds;
                if (e.code === 'KeyF' || e.code === 'KeyC') { e.preventDefault(); toggleSpectateMode(); return; }
                if (e.code === 'ArrowLeft' || (spectateMode === 'player' && (e.code === kb.left || e.code === 'KeyQ'))) { e.preventDefault(); cycleSpectateTarget(-1); return; }
                if (e.code === 'ArrowRight' || (spectateMode === 'player' && (e.code === kb.right || e.code === 'KeyE'))) { e.preventDefault(); cycleSpectateTarget(1); return; }
                if (e.code === kb.forward || e.code === 'ArrowUp') moveForward = true;
                if (e.code === kb.backward || e.code === 'ArrowDown') moveBackward = true;
                if (e.code === kb.left) moveLeft = true;
                if (e.code === kb.right) moveRight = true;
                if (e.code === 'Space' || e.code === 'KeyE') { e.preventDefault(); spectateUp = true; }
                if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyQ') spectateDown = true;
                return;
            }
            if (!gameActive) return;
            if (Date.now() < forceFieldUntil) {
                // Check for timed PERFECT PARRY (first 380ms of Force Field)!
                if (Date.now() < parryWindowUntil) {
                    parryWindowUntil = 0;
                    hitstopFrames = Math.max(hitstopFrames, 4);
                    camShake = Math.max(camShake, 0.55);
                    if (typeof addUltimateCharge === 'function') addUltimateCharge(10);
                    if (gameRig) {
                        const p = gameRig.root.position.clone();
                        spawnSpecialShockwave(p, 0xffd02b, 10.0);
                        spawnFloatingDmg(new THREE.Vector3(p.x, p.y + 3.4, p.z), 'PERFECT PARRY! +15% ULT', true, '#ffd02b');
                        // Stun & push back nearby melee bots!
                        aiOpponents.forEach(bot => {
                            if (!bot.alive) return;
                            const bp = bot.rig.root.position;
                            const dx = bp.x - p.x, dz = bp.z - p.z;
                            const d = Math.hypot(dx, dz) || 1;
                            if (d < 10.0) {
                                bot.attackCooldown = 95;
                                damageAIOpponent(bot, Math.round(dmg * 1.8), (dx / d) * 2.2, (dz / d) * 2.2, false, 'Perfect Parry');
                            }
                        });
                    }
                    playHitSfx(true);
                    return;
                }
                // Force Field blocks 100% of incoming damage!
                if (gameRig) {
                    const p = gameRig.root.position.clone();
                    p.y += 3.0;
                    spawnImpactSparks(p, 0x38bdf8);
                }
                playHitSfx(false);
                return;
            }
            if (Date.now() < dodgeIframesUntil) {
                if (gameRig) {
                    const p = gameRig.root.position.clone();
                    p.y += 3.2;
                    spawnImpactSparks(p, 0x00f5d4);
                    spawnFloatingDmg(p, 'DODGED!', false, '#00f5d4');
                }
                if (typeof trackQuestProgress === 'function') trackQuestProgress('dodges', 1);
                return;
            }
            if (Date.now() < spawnProtectUntil) return;
            playerHP = Math.max(0, playerHP - dmg);
            camShake = Math.max(camShake, 0.42);
            updatePracticeHUD();
            if (gameRig) {
                const p = gameRig.root.position.clone();
                p.y += 3.0;
                spawnImpactSparks(p, 0xff2a5f);
            }
            if (playerHP <= 0) {
                if (typeof broadcastMultiplayerEvent === 'function' && attackerId) {
                    broadcastMultiplayerEvent({
                        type: 'player_ko',
                        victimId: MY_CLIENT_ID,
                        victimName: playerState.username || 'Fighter',
                        killerId: attackerId,
                        killerName: attackerName || 'Rival',
                        moveName: moveName || 'KO'
                    }, 1);
                }
                if (typeof pushKillfeed === 'function') {
                    pushKillfeed(attackerName || 'Enemy', playerState.username || 'You', moveName || 'KO');
                }
                killstreakCount = 0;
                killstreakExpiresAt = 0;
                liveComboCount = 0;
                if (typeof updateComboHudUI === 'function') updateComboHudUI();
                if (currentMode === '1v1 Ranked Duel') {
                    duelRivalWins++;
                    if (duelRivalWins >= 2) {
                        showMatchSummary('RANKED DUEL DEFEAT', false);
                    } else {
                        showToast(`RIVAL TOOK ROUND ${duelRound}! (${duelPlayerWins} - ${duelRivalWins})`);
                        setTimeout(() => { if (gameActive && currentMode === '1v1 Ranked Duel') startRankedDuelRound(duelRound + 1); }, 1500);
                    }
                    return;
                }
                if (currentMode === 'Boss Rush') {
                    showMatchSummary(`BOSS RUSH — REACHED WAVE ${bossRushWave}`, bossRushWave >= 4);
                    return;
                }
                if (currentMode === 'Team Deathmatch') {
                    modeState.redScore++;
                    updateModeObjectiveHUD();
                } else if (currentMode === 'Capture the Flag' && modeState.playerHasFlag) {
                    modeState.playerHasFlag = false;
                    resetRedFlagToBase();
                    showToast('Dropped Red Flag! It returned to Red Base.');
                    updateModeObjectiveHUD();
                }
                const isPractice = currentMode === 'Practice Range' || currentMode === 'Online Practice' || currentMode === 'King of the Hill' || currentMode === 'Team Deathmatch' || currentMode === 'Capture the Flag';
                if (!isPractice) {
                    playerLives = Math.max(0, playerLives - 1);
                    updatePracticeHUD();
                    if (playerLives <= 0) {
                        // Out of lives: end this round!
                        gameActive = false;
                        isFiring = false;
                        exitGamePointerLock();
                        if (typeof resetInputState === 'function') resetInputState();
                        if (gameRig) gameRig.root.visible = false;
                        const mc = document.getElementById('mobile-controls');
                        if (mc) mc.classList.add('hidden');
                        const ab = document.getElementById('ability-bar');
                        if (ab) ab.classList.add('hidden');
                        const cp = document.getElementById('chest-prompt');
                        if (cp) cp.classList.add('hidden');
                        document.getElementById('crosshair').classList.add('hidden');
                        const sum = document.getElementById('eliminated-summary');
                        if (sum) {
                            sum.textContent = `${attackerName ? `Eliminated by ${attackerName}! ` : ''}0 lives remaining • Final KOs: ${practiceKOs}`;
                        }
                        const elim = document.getElementById('eliminated-screen');
                        if (elim) elim.classList.remove('hidden');
                        return;
                    }
                }
                playerHP = playerMaxHP;
                spawnProtectUntil = Date.now() + 1500;
                if (gameRig) {
                    const sp = getSafeRespawnPoint();
                    gameRig.root.position.set(sp.x, 0, sp.z);
                    velocityY = 0;
                    isGrounded = true;
                }
                updatePracticeHUD();
                if (typeof publishMyState === 'function') publishMyState(true);
                if (typeof broadcastMultiplayerEvent === 'function' && gameRig) {
                    broadcastMultiplayerEvent({
                        type: 'respawn',
                        x: gameRig.root.position.x,
                        z: gameRig.root.position.z
                    });
                }
                const livesNote = isPractice ? '' : ` (${playerLives} ${playerLives === 1 ? 'life' : 'lives'} left)`;
                showToast((attackerName ? `KO'd by ${attackerName}!` : 'KO!') + livesNote, true);
            }
        }

        let spectating = false;
        let spectateMode = 'player'; // 'player' | 'free'
        let spectateTargetIdx = 0;
        let spectateYaw = 0;
        let spectatePitch = 0.25;
        let spectateDrag = false;
        let spectateLastX = 0;
        let spectateLastY = 0;
        let spectateUp = false;
        let spectateDown = false;
        let spectateLookInitialized = false;
        const spectateFreePos = typeof THREE !== 'undefined' ? new THREE.Vector3(0, 14, 24) : { x: 0, y: 14, z: 24 };
        const spectateLookPos = typeof THREE !== 'undefined' ? new THREE.Vector3(0, 3.4, 0) : { x: 0, y: 3.4, z: 0 };

        function getSpectateTargets() {
            const list = [];
            if (typeof remotePlayers !== 'undefined') {
                Object.values(remotePlayers).forEach(rp => {
                    if (rp && rp.rig && rp.rig.root && (typeof rp.hp !== 'number' || rp.hp > 0)) {
                        list.push({ id: rp.id, name: rp.name || 'Fighter', rig: rp.rig });
                    }
                });
            }
            if (typeof aiOpponents !== 'undefined') {
                aiOpponents.forEach(bot => {
                    if (bot && bot.alive && bot.rig && bot.rig.root) {
                        list.push({ id: 'bot-' + bot.idx, name: bot.name || `Bot ${bot.idx + 1}`, rig: bot.rig });
                    }
                });
            }
            return list;
        }

        function updateSpectateHUD() {
            const labelEl = document.getElementById('spectate-target-label');
            const modeBtn = document.getElementById('btn-spec-mode');
            const prevBtn = document.getElementById('btn-spec-prev');
            const nextBtn = document.getElementById('btn-spec-next');
            const targets = getSpectateTargets();

            if (spectateMode === 'player' && targets.length > 0) {
                spectateTargetIdx = ((spectateTargetIdx % targets.length) + targets.length) % targets.length;
                const t = targets[spectateTargetIdx];
                if (labelEl) labelEl.textContent = `${t.name} (${spectateTargetIdx + 1}/${targets.length})`;
                if (modeBtn) modeBtn.textContent = 'Switch to Free Cam';
            } else {
                if (labelEl) labelEl.textContent = targets.length > 0 ? 'Free Range Camera' : 'Free Range Camera (No Active Fighters)';
                if (modeBtn) modeBtn.textContent = targets.length > 0 ? 'Follow Character' : 'Free Cam Active';
            }
            if (prevBtn) prevBtn.disabled = targets.length === 0;
            if (nextBtn) nextBtn.disabled = targets.length === 0;
        }

        function startSpectating() {
            const elim = document.getElementById('eliminated-screen');
            if (elim) elim.classList.add('hidden');
            spectating = true;
            gameActive = false;
            spectateDrag = false;
            spectateUp = false;
            spectateDown = false;
            if (typeof resetInputState === 'function') resetInputState();
            if (gameRig) gameRig.root.visible = false;
            if (camera) {
                spectateFreePos.copy(camera.position);
                spectateFreePos.y = Math.max(4, spectateFreePos.y);
            }
            spectatePitch = 0.25;
            spectateLookInitialized = false;
            const targets = getSpectateTargets();
            spectateMode = targets.length > 0 ? 'player' : 'free';
            spectateTargetIdx = 0;
            const hudEl = document.getElementById('spectate-hud');
            if (hudEl) hudEl.classList.remove('hidden');
            updateSpectateHUD();
        }

        function stopSpectating() {
            spectating = false;
            spectateDrag = false;
            spectateUp = false;
            spectateDown = false;
            const hudEl = document.getElementById('spectate-hud');
            if (hudEl) hudEl.classList.add('hidden');
            if (gameRig) gameRig.root.visible = true;
        }

        function toggleSpectateMode() {
            if (!spectating) return;
            const targets = getSpectateTargets();
            if (spectateMode === 'player') {
                if (camera) spectateFreePos.copy(camera.position);
                spectateMode = 'free';
                showToast('Spectate: Free Range Camera');
            } else {
                if (targets.length === 0) {
                    showToast('No active fighters to follow — staying in Free Camera');
                    return;
                }
                spectateMode = 'player';
                spectateTargetIdx = ((spectateTargetIdx % targets.length) + targets.length) % targets.length;
                showToast(`Spectating ${targets[spectateTargetIdx].name}`);
            }
            updateSpectateHUD();
        }

        function cycleSpectateTarget(dir) {
            if (!spectating) return;
            const targets = getSpectateTargets();
            if (targets.length === 0) {
                spectateMode = 'free';
                updateSpectateHUD();
                showToast('No active fighters to switch to');
                return;
            }
            spectateMode = 'player';
            spectateTargetIdx = ((spectateTargetIdx + dir) % targets.length + targets.length) % targets.length;
            updateSpectateHUD();
        }

        const btnPlayAgain = document.getElementById('btn-play-again');
        if (btnPlayAgain) {
            btnPlayAgain.addEventListener('click', () => startGame(currentMode));
        }
        const btnSpectate = document.getElementById('btn-spectate');
        if (btnSpectate) {
            btnSpectate.addEventListener('click', () => startSpectating());
        }
        const btnSpecPrev = document.getElementById('btn-spec-prev');
        if (btnSpecPrev) btnSpecPrev.addEventListener('click', () => cycleSpectateTarget(-1));
        const btnSpecNext = document.getElementById('btn-spec-next');
        if (btnSpecNext) btnSpecNext.addEventListener('click', () => cycleSpectateTarget(1));
        const btnSpecMode = document.getElementById('btn-spec-mode');
        if (btnSpecMode) btnSpecMode.addEventListener('click', () => toggleSpectateMode());
        const btnSpecPlay = document.getElementById('btn-spec-play');
        if (btnSpecPlay) btnSpecPlay.addEventListener('click', () => startGame(currentMode));
        const btnSpecMenu = document.getElementById('btn-spec-menu');
        if (btnSpecMenu) btnSpecMenu.addEventListener('click', () => openScreen('main-menu', 'Main Menu'));

        function updateAIOpponents() {
            if ((!gameActive && !spectating) || !gameRig || aiOpponents.length === 0) return;
            const isCoopOnline = currentMode === 'Online Practice';
            const amAIHost = !isCoopOnline || isOnlinePracticeHost();

            if (isCoopOnline && !amAIHost && (Date.now() - lastAIStateAt < 1800)) {
                const now = Date.now();
                aiOpponents.forEach(bot => {
                    bot.rig.root.visible = !!bot.alive;
                    if (!bot.alive) return;
                    const root = bot.rig.root;
                    if (camera && bot.hpBar && bot.hpBar.group) {
                        bot.hpBar.group.lookAt(camera.position);
                    }
                    if (typeof bot.tx === 'number') {
                        if (now - (bot.lastPktAt || 0) < 220) {
                            bot.tx = Math.max(-144, Math.min(144, bot.tx + (bot.netVx || 0)));
                            bot.tz = Math.max(-144, Math.min(144, bot.tz + (bot.netVz || 0)));
                        }
                        const prevX = root.position.x;
                        const prevZ = root.position.z;
                        root.position.x += (bot.tx - root.position.x) * 0.28;
                        root.position.y += ((bot.ty || 0) - root.position.y) * 0.28;
                        root.position.z += (bot.tz - root.position.z) * 0.28;
                        if (typeof bot.try === 'number') {
                            let d = bot.try - root.rotation.y;
                            while (d > Math.PI) d -= Math.PI * 2;
                            while (d < -Math.PI) d += Math.PI * 2;
                            root.rotation.y += d * 0.35;
                        }
                        const distMoved = Math.hypot(root.position.x - prevX, root.position.z - prevZ);
                        if (distMoved > 0.03) {
                            bot.runPhase += Math.max(distMoved, 0.16) / 2.1;
                            const ls = Math.sin(bot.runPhase), lc = Math.cos(bot.runPhase);
                            bot.rig.leftLeg.rotation.x = ls * 0.95;
                            bot.rig.rightLeg.rotation.x = -ls * 0.95;
                            bot.rig.leftKnee.rotation.x = -(0.08 + Math.max(0, lc) * 1.15);
                            bot.rig.rightKnee.rotation.x = -(0.08 + Math.max(0, -lc) * 1.15);
                        }
                    }
                    updateBotHealthBar(bot);
                });
                return;
            }

            const humanTargets = [];
            if (gameActive && gameRig) humanTargets.push({ id: MY_CLIENT_ID, pos: gameRig.root.position });
            if (isCoopOnline && typeof remotePlayers !== 'undefined') {
                Object.values(remotePlayers).forEach(rp => {
                    if (rp && rp.rig && rp.rig.root && (typeof rp.hp !== 'number' || rp.hp > 0)) {
                        humanTargets.push({ id: rp.id, pos: rp.rig.root.position });
                    }
                });
            }
            const fallbackPos = gameRig.root.position;

            aiOpponents.forEach(bot => {
                if (!bot.alive) {
                    bot.respawnTimer--;
                    if (bot.respawnTimer <= 0) {
                        const sp = getPracticeSpawnPoint(bot.idx + Math.floor(Math.random() * 6));
                        if (!bot.team && typeof swapBotToNextRosterCharacter === 'function') {
                            swapBotToNextRosterCharacter(bot, sp);
                        } else {
                            bot.rig.root.position.set(sp.x, 0, sp.z);
                            resetBotFromBoss(bot);
                        }
                        bot.hp = bot.maxHp;
                        bot.alive = true;
                        bot.vy = 0;
                        bot.grounded = true;
                        bot.kbX = 0;
                        bot.kbZ = 0;
                        bot.attackCooldown = 50;
                        bot.rig.root.visible = true;
                        if (practiceKOs > 0 && practiceKOs % 4 === 0 && !aiOpponents.some(o => o.alive && o.isBoss)) {
                            promoteBotToBoss(bot);
                        }
                        updateBotHealthBar(bot);
                        spawnImpactSparks(new THREE.Vector3(sp.x, 2.5, sp.z), bot.color);
                    }
                    return;
                }

                const root = bot.rig.root;
                if (camera && bot.hpBar && bot.hpBar.group) {
                    bot.hpBar.group.lookAt(camera.position);
                }

                let pPos = fallbackPos;
                let targetHumanId = MY_CLIENT_ID;
                let targetBotObj = null;
                if ((currentMode === 'Team Deathmatch' || currentMode === 'Capture the Flag') && bot.team === 'blue') {
                    targetHumanId = null;
                    let bestRedD = Infinity;
                    aiOpponents.forEach(other => {
                        if (other.alive && other.team === 'red') {
                            const d = Math.hypot(other.rig.root.position.x - root.position.x, other.rig.root.position.z - root.position.z);
                            if (d < bestRedD) { bestRedD = d; pPos = other.rig.root.position; targetBotObj = other; }
                        }
                    });
                } else if (humanTargets.length > 0) {
                    let bestD = Infinity;
                    for (let h = 0; h < humanTargets.length; h++) {
                        const ht = humanTargets[h];
                        const hd = Math.hypot(ht.pos.x - root.position.x, ht.pos.z - root.position.z);
                        if (hd < bestD) { bestD = hd; pPos = ht.pos; targetHumanId = ht.id; }
                    }
                    if (currentMode === 'King of the Hill' && bestD > 22) {
                        pPos = new THREE.Vector3(0, 0, 0);
                    }
                }

                const dx = pPos.x - root.position.x;
                const dz = pPos.z - root.position.z;
                const dist = Math.hypot(dx, dz) || 0.001;
                const dirX = dx / dist;
                const dirZ = dz / dist;

                // Face the player smoothly (forward is -Z)
                const desiredYaw = Math.atan2(-dirX, -dirZ);
                let diff = desiredYaw - root.rotation.y;
                while (diff > Math.PI) diff -= Math.PI * 2;
                while (diff < -Math.PI) diff += Math.PI * 2;
                root.rotation.y += diff * 0.14;

                bot.strafeTimer--;
                if (bot.strafeTimer <= 0) {
                    bot.strafeDir = -bot.strafeDir;
                    bot.strafeTimer = 70 + Math.floor(Math.random() * 90);
                }

                const perpX = -dirZ * bot.strafeDir;
                const perpZ = dirX * bot.strafeDir;

                const diffCfg = BOT_DIFF_CFG[botDifficulty] || BOT_DIFF_CFG.Normal;
                const effSpeed = bot.speed * diffCfg.speedMul * (bot.isBoss ? 1.12 : 1.0);
                let vx = 0, vz = 0;

                // Smarter AI: Bullet-Dodging, Wall Flanking, Gap-Closer Lunge, Predictive Lead Aim & Working Rival Ultimate!
                bot.dodgeCd = Math.max(0, (bot.dodgeCd || 0) - 1);
                bot.jumpCd = Math.max(0, (bot.jumpCd || 0) - 1);
                bot.lungeCd = Math.max(0, (bot.lungeCd || 0) - 1);
                bot.ultCharge = Math.min(100, (bot.ultCharge || 0) + (bot.isBoss ? 0.36 : 0.22));

                // 1. Active incoming projectile dodge!
                if (bot.dodgeCd <= 0 && typeof projectiles !== 'undefined' && projectiles.length > 0) {
                    const dodgeChance = bot.isBoss ? 0.55 : (botDifficulty === 'Hard' ? 0.5 : botDifficulty === 'Easy' ? 0.12 : 0.30);
                    for (let pIdx = 0; pIdx < projectiles.length; pIdx++) {
                        const pr = projectiles[pIdx];
                        if (!pr || pr.userData.fromAI) continue;
                        const rx = root.position.x - pr.position.x;
                        const rz = root.position.z - pr.position.z;
                        const rd = Math.hypot(rx, rz);
                        if (rd > 1.5 && rd < 17) {
                            const dot = rx * pr.userData.vx + rz * pr.userData.vz;
                            if (dot > 0) {
                                if (Math.random() < dodgeChance) {
                                    bot.dodgeCd = bot.isBoss ? 85 : (botDifficulty === 'Hard' ? 95 : 140);
                                    const sideSign = Math.random() < 0.5 ? 1 : -1;
                                    const pSpd = Math.hypot(pr.userData.vx, pr.userData.vz) || 1;
                                    bot.kbX += (-pr.userData.vz / pSpd) * sideSign * 1.65;
                                    bot.kbZ += (pr.userData.vx / pSpd) * sideSign * 1.65;
                                    if (bot.grounded && Math.random() < 0.45) { bot.vy = 0.52; bot.grounded = false; }
                                    spawnDustPuff(root.position.x, root.position.z, root.position.y);
                                } else {
                                    bot.dodgeCd = 28;
                                }
                                break;
                            }
                        }
                    }
                }

                // 2. Close-range melee parry-step / sidestep when player swings
                if (bot.dodgeCd <= 0 && dist < 12 && meleeAnim > 0.35 && Math.random() < (bot.isBoss ? 0.14 : 0.08)) {
                    bot.dodgeCd = bot.isBoss ? 95 : 135;
                    bot.kbX += perpX * 1.55 - dirX * 0.45;
                    bot.kbZ += perpZ * 1.55 - dirZ * 0.45;
                    spawnImpactSparks(new THREE.Vector3(root.position.x, root.position.y + 2.0, root.position.z), bot.color);
                }

                // 3. Match vertical combat (jump to pursue airborne player or hop attacks)
                if (bot.grounded && bot.jumpCd <= 0 && dist < 18 && ((pPos.y - root.position.y > 2.2) || Math.random() < 0.018)) {
                    bot.vy = 0.60;
                    bot.grounded = false;
                    bot.jumpCd = 95;
                }

                // 4. Melee gap-closing dash lunge!
                if (bot.style === 'melee' && bot.lungeCd <= 0 && dist > 6.5 && dist < 17 && bot.grounded) {
                    bot.lungeCd = bot.isBoss ? 110 : (botDifficulty === 'Hard' ? 120 : 170);
                    bot.kbX += dirX * 1.75;
                    bot.kbZ += dirZ * 1.75;
                    bot.vy = 0.24;
                    bot.grounded = false;
                    spawnDustPuff(root.position.x, root.position.z, root.position.y);
                }

                // 5. Rival Ultimate telegraph + real burst!
                if (bot.ultCharge >= 100 && dist < 19 && !bot.ultWindup) {
                    bot.ultWindup = 34; // ~0.55s clear warning ring so player can parry or dodge!
                    spawnSpecialShockwave(new THREE.Vector3(root.position.x, root.position.y + 1.4, root.position.z), '#ff2a5f', 13.0);
                    spawnFloatingDmg(new THREE.Vector3(root.position.x, root.position.y + 4.4, root.position.z), bot.isBoss ? 'BOSS ULTIMATE!' : 'RIVAL ULT!', true, '#ff2a5f');
                }
                if (bot.ultWindup && bot.ultWindup > 0) {
                    bot.ultWindup--;
                    if (bot.ultWindup === 0) {
                        bot.ultCharge = 0;
                        const ultRadius = bot.isBoss ? 16.0 : 12.0;
                        spawnSpecialShockwave(new THREE.Vector3(root.position.x, root.position.y + 1.2, root.position.z), '#ffd02b', ultRadius);
                        spawnImpactSparks(new THREE.Vector3(root.position.x, root.position.y + 2.2, root.position.z), 0xff2a5f);
                        if (dist < ultRadius && targetHumanId === MY_CLIENT_ID && !targetBotObj) {
                            damagePlayer(bot.isBoss ? 34 : 22, bot.name, 'Rival Ultimate');
                        }
                        // Boss radial projectiles on ultimate!
                        if (bot.isBoss) {
                            for (let k = 0; k < 10; k++) {
                                const a = (k / 10) * Math.PI * 2;
                                const boltMat = new THREE.MeshBasicMaterial({ color: 0xff2a5f });
                                const bolt = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), boltMat), 1.2);
                                bolt.position.set(root.position.x, root.position.y + 2.6, root.position.z);
                                bolt.userData = {
                                    vx: Math.cos(a) * 2.4, vy: 0.03, vz: Math.sin(a) * 2.4,
                                    color: '#ff2a5f', explosive: false, dmg: 18,
                                    fromAI: true, attackerName: bot.name, moveName: 'Boss Ultimate', life: 55
                                };
                                scene.add(bolt);
                                projectiles.push(bolt);
                            }
                        }
                    }
                }

                // 6. Line-of-sight check for flanking around cover walls
                let losBlocked = false;
                if (dist > 4 && arenaColliders.length > 0) {
                    const samples = 4;
                    for (let s = 1; s < samples && !losBlocked; s++) {
                        const f = s / samples;
                        const sx = root.position.x + dx * f;
                        const sz = root.position.z + dz * f;
                        const sy = root.position.y + 2.5;
                        for (let c = 0; c < arenaColliders.length; c++) {
                            const col = arenaColliders[c];
                            if (sx >= col.minX && sx <= col.maxX && sz >= col.minZ && sz <= col.maxZ && sy >= col.minY && sy <= col.maxY) {
                                losBlocked = true;
                                break;
                            }
                        }
                    }
                }

                const lowHp = bot.hp < bot.maxHp * 0.35;
                if (losBlocked || (bot.stuckFrames || 0) > 10) {
                    // Actively flank around cover walls instead of walking straight into them!
                    vx = perpX * effSpeed * 1.15 + dirX * effSpeed * 0.35;
                    vz = perpZ * effSpeed * 1.15 + dirZ * effSpeed * 0.35;
                } else if (bot.style === 'melee') {
                    if (dist > 4.2) {
                        const weave = lowHp ? 0.55 : 0.35;
                        vx = dirX * effSpeed * 1.08 + perpX * effSpeed * weave;
                        vz = dirZ * effSpeed * 1.08 + perpZ * effSpeed * weave;
                    } else {
                        vx = perpX * effSpeed * 0.75;
                        vz = perpZ * effSpeed * 0.75;
                    }
                } else {
                    // Ranged bot keeps optimal 16–26u range, kites when low HP, and strafes aggressively
                    const minRange = lowHp ? 18 : 13;
                    if (dist > 26) {
                        vx = dirX * effSpeed + perpX * effSpeed * 0.45;
                        vz = dirZ * effSpeed + perpZ * effSpeed * 0.45;
                    } else if (dist < minRange) {
                        vx = -dirX * effSpeed * 0.92 + perpX * effSpeed * 0.65;
                        vz = -dirZ * effSpeed * 0.92 + perpZ * effSpeed * 0.65;
                    } else {
                        vx = perpX * effSpeed * 1.0;
                        vz = perpZ * effSpeed * 1.0;
                    }
                }

                // Soft separation from other bots
                aiOpponents.forEach(other => {
                    if (other === bot || !other.alive) return;
                    const sx = root.position.x - other.rig.root.position.x;
                    const sz = root.position.z - other.rig.root.position.z;
                    const sd = Math.hypot(sx, sz);
                    if (sd > 0.01 && sd < 4.0) {
                        const push = (4.0 - sd) * 0.05;
                        vx += (sx / sd) * push;
                        vz += (sz / sd) * push;
                    }
                });

                // Apply knockback decay
                vx += bot.kbX;
                vz += bot.kbZ;
                bot.kbX *= 0.80;
                bot.kbZ *= 0.80;

                const prevX = root.position.x;
                const prevZ = root.position.z;
                root.position.x = Math.max(-144, Math.min(144, root.position.x + vx));
                root.position.z = Math.max(-144, Math.min(144, root.position.z + vz));

                // Solid obstacle collision for bots (supports walking under skybridges & stepping onto decks/helipads!)
                const botR = 0.85;
                let groundY = 0;
                for (let c = 0; c < arenaColliders.length; c++) {
                    const col = arenaColliders[c];
                    if (root.position.y + 4.8 <= col.minY) continue;
                    if (root.position.x + botR > col.minX && root.position.x - botR < col.maxX &&
                        root.position.z + botR > col.minZ && root.position.z - botR < col.maxZ) {
                        const stepHeight = col.maxY - root.position.y;
                        if (stepHeight <= 1.65 && bot.vy <= 0.15) {
                            // Smoothly step up onto low decks / helipads / curbs!
                            groundY = Math.max(groundY, col.maxY);
                            if (root.position.y < col.maxY) root.position.y = col.maxY;
                        } else if (root.position.y < col.maxY - 0.35) {
                            const pushL = (root.position.x + botR) - col.minX;
                            const pushR = col.maxX - (root.position.x - botR);
                            const pushF = (root.position.z + botR) - col.minZ;
                            const pushB = col.maxZ - (root.position.z - botR);
                            const m = Math.min(pushL, pushR, pushF, pushB);
                            if (m === pushL) root.position.x = col.minX - botR;
                            else if (m === pushR) root.position.x = col.maxX + botR;
                            else if (m === pushF) root.position.z = col.minZ - botR;
                            else root.position.z = col.maxZ + botR;
                            // Hop cleanly over medium cover / ledges
                            if (bot.grounded && stepHeight <= 4.2) {
                                bot.vy = 0.62;
                                bot.grounded = false;
                            }
                        }
                    }
                }

                // Gravity & occasional combat hop
                if (bot.grounded && Math.random() < 0.004) {
                    bot.vy = 0.48;
                    bot.grounded = false;
                }
                if (!bot.grounded || root.position.y > groundY) {
                    bot.vy -= 0.032;
                    root.position.y += bot.vy;
                    if (root.position.y <= groundY) {
                        root.position.y = groundY;
                        bot.vy = 0;
                        bot.grounded = true;
                    }
                }

                // Grounded running stride animation & wall-stuck recovery
                bot.netVx = root.position.x - prevX;
                bot.netVz = root.position.z - prevZ;
                const distMoved = Math.hypot(bot.netVx, bot.netVz);
                if (Math.hypot(vx, vz) > 0.08 && distMoved < 0.03) {
                    bot.stuckFrames = (bot.stuckFrames || 0) + 1;
                    if (bot.stuckFrames > 14) {
                        bot.strafeDir = -bot.strafeDir;
                        if (bot.grounded) { bot.vy = 0.58; bot.grounded = false; }
                        bot.stuckFrames = 0;
                    }
                } else {
                    bot.stuckFrames = 0;
                }
                if (distMoved > 0.02 && bot.grounded) {
                    bot.runPhase += distMoved / 2.2;
                    const ls = Math.sin(bot.runPhase), lc = Math.cos(bot.runPhase);
                    const rs = -ls, rc = -lc;
                    bot.rig.leftLeg.rotation.x = ls * 0.95;
                    bot.rig.rightLeg.rotation.x = rs * 0.95;
                    bot.rig.leftKnee.rotation.x = -(0.06 + Math.max(0, lc) * 1.1);
                    bot.rig.rightKnee.rotation.x = -(0.06 + Math.max(0, rc) * 1.1);
                    bot.rig.leftArm.rotation.x = -ls * 0.9;
                    bot.rig.leftElbow.rotation.x = 0.85;
                } else {
                    bot.rig.leftLeg.rotation.x *= 0.85;
                    bot.rig.rightLeg.rotation.x *= 0.85;
                    bot.rig.leftKnee.rotation.x *= 0.85;
                    bot.rig.rightKnee.rotation.x *= 0.85;
                }

                // Attack logic (melee swing or ranged bolt)
                if (bot.attackCooldown > 0) bot.attackCooldown--;
                if (bot.meleeAnim > 0.01) bot.meleeAnim = Math.max(0, bot.meleeAnim - 0.09); else bot.meleeAnim = 0;

                if (bot.style === 'melee') {
                    if (dist < 5.3 && bot.attackCooldown <= 0) {
                        const comboFollowup = Math.random() < (bot.isBoss ? 0.5 : 0.35);
                        bot.attackCooldown = comboFollowup ? 24 : (40 + Math.floor(Math.random() * 20));
                        bot.meleeAnim = 1.0;
                        bot.meleeVariant = Math.floor(Math.random() * 3);
                        bot.kbX += dirX * 0.35;
                        bot.kbZ += dirZ * 0.35;
                        if (dist < 5.0 && Math.abs(pPos.y - root.position.y) < 3.8) {
                            const meleeDmg = Math.round(12 * diffCfg.dmgMul * (bot.isBoss ? 1.5 : 1.0));
                            if (targetBotObj && targetBotObj.alive) {
                                const botWepName = (bot.eq && bot.eq.weapons && ITEM_BY_ID[bot.eq.weapons]) ? ITEM_BY_ID[bot.eq.weapons].name : 'Melee';
                                damageAIOpponent(targetBotObj, meleeDmg, dirX * 0.8, dirZ * 0.8, true, botWepName, bot.name);
                            } else if (targetHumanId === MY_CLIENT_ID) {
                                if (gameActive) damagePlayer(meleeDmg, bot.name, 'Melee Strike');
                            } else if (isCoopOnline && targetHumanId) {
                                broadcastMultiplayerEvent({
                                    type: 'ai_melee_hit',
                                    targetId: targetHumanId,
                                    dmg: meleeDmg,
                                    botName: bot.name
                                }, 0);
                            }
                        }
                    }
                    if (bot.meleeAnim > 0) {
                        const bt = 1 - bot.meleeAnim;
                        const s = Math.sin(bt * Math.PI);
                        if (bot.meleeVariant === 1) {
                            // Overhead vertical cleave
                            bot.rig.rightArm.rotation.x = 2.65 - bt * 2.10;
                            bot.rig.rightArm.rotation.y = 0;
                            bot.rig.rightElbow.rotation.x = 0.30 + s * 0.35;
                        } else if (bot.meleeVariant === 2) {
                            // Forward thrust lunge
                            bot.rig.rightArm.rotation.x = 0.50 + s * 1.15;
                            bot.rig.rightArm.rotation.y = 0;
                            bot.rig.rightElbow.rotation.x = 1.20 - s * 1.10;
                        } else {
                            // Horizontal anime sweep
                            bot.rig.rightArm.rotation.x = 1.25;
                            bot.rig.rightArm.rotation.y = (0.5 - bot.meleeAnim) * 2.4;
                            bot.rig.rightElbow.rotation.x = 0.30 + s * 0.40;
                        }
                    } else {
                        bot.rig.rightArm.rotation.x = 0.45;
                        bot.rig.rightArm.rotation.y *= 0.85;
                        bot.rig.rightElbow.rotation.x = 1.05;
                    }
                } else {
                    bot.rig.rightArm.rotation.x = 0.85;
                    bot.rig.rightArm.rotation.y = 0;
                    bot.rig.rightElbow.rotation.x = 0.72;
                    if (dist < 50 && !losBlocked && bot.attackCooldown <= 0) {
                        bot.burstLeft = (bot.burstLeft || 0);
                        if (bot.burstLeft <= 0) {
                            bot.burstLeft = (bot.isBoss || botDifficulty === 'Hard') ? 3 : 2;
                        }
                        bot.burstLeft--;
                        bot.attackCooldown = bot.burstLeft > 0 ? 12 : (52 + Math.floor(Math.random() * 32));
                        const muzzle = new THREE.Vector3(0, 0, -1.2);
                        bot.rig.weaponMount.localToWorld(muzzle);
                        // Predictive lead aiming based on target velocity
                        const leadT = Math.min(14, dist / 3.2) * (botDifficulty === 'Easy' ? 0.2 : botDifficulty === 'Hard' ? 0.85 : 0.55);
                        const pVelX = (targetHumanId === MY_CLIENT_ID && typeof playerVelX === 'number') ? playerVelX : 0;
                        const pVelZ = (targetHumanId === MY_CLIENT_ID && typeof playerVelZ === 'number') ? playerVelZ : 0;
                        const spread = botDifficulty === 'Hard' ? 0.65 : botDifficulty === 'Easy' ? 1.8 : 1.05;
                        const target = new THREE.Vector3(
                            pPos.x + pVelX * leadT + (Math.random() - 0.5) * spread,
                            pPos.y + 3.1 + (Math.random() - 0.5) * 0.55,
                            pPos.z + pVelZ * leadT + (Math.random() - 0.5) * spread
                        );
                        const bDir = target.sub(muzzle).normalize();
                        const boltSpeed = botDifficulty === 'Hard' ? 3.4 : 2.9;
                        const boltMat = new THREE.MeshBasicMaterial({ color: bot.color });
                        const bolt = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), boltMat), 1.22);
                        bolt.scale.set(0.85, 0.85, 2.2);
                        bolt.position.copy(muzzle);
                        bolt.lookAt(muzzle.clone().add(bDir));
                        bolt.userData = {
                            vx: bDir.x * boltSpeed,
                            vy: bDir.y * boltSpeed,
                            vz: bDir.z * boltSpeed,
                            color: bot.color,
                            explosive: false,
                            dmg: Math.round(10 * diffCfg.dmgMul),
                            fromAI: true,
                            attackerName: bot.name,
                            moveName: 'Blaster Shot',
                            life: 85
                        };
                        scene.add(bolt);
                        projectiles.push(bolt);
                        spawnImpactSparks(muzzle, bot.color);
                        if (isCoopOnline) {
                            broadcastMultiplayerEvent({
                                type: 'ai_shoot',
                                x: Math.round(muzzle.x * 100) / 100,
                                y: Math.round(muzzle.y * 100) / 100,
                                z: Math.round(muzzle.z * 100) / 100,
                                vx: Math.round(bDir.x * 1.45 * 1000) / 1000,
                                vy: Math.round(bDir.y * 1.45 * 1000) / 1000,
                                vz: Math.round(bDir.z * 1.45 * 1000) / 1000,
                                color: bot.color,
                                dmg: 10
                            }, 0);
                        }
                    }
                }
            });
        }

