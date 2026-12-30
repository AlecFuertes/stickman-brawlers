        // ============================================================
        // 6C. Q & E WEAPON SPECIAL ABILITIES (2 PER WEAPON, 5s COOLDOWN)
        // ============================================================
        const SPECIAL_COOLDOWN_MS = 5000;
        const specialCooldownEnd = { q: 0, e: 0 };
        const FORCE_FIELD_DURATION_MS = 5000;
        const FORCE_FIELD_COOLDOWN_MS = 12000; // 5s active + 7s recharge
        let forceFieldUntil = 0;
        let forceFieldCooldownEnd = 0;
        let playerForceFieldMesh = null;
        let activeDash = null;
        let pendingMeteorSlam = null;
        let activeCyclone = null;

        function createForceFieldMesh() {
            const g = new THREE.Group();
            g.position.set(0, 3.0, 0);
            const dome = new THREE.Mesh(
                new THREE.SphereGeometry(2.75, 24, 18),
                new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
            );
            const lattice = new THREE.Mesh(
                new THREE.IcosahedronGeometry(2.78, 1),
                new THREE.MeshBasicMaterial({ color: 0x00f5d4, wireframe: true, transparent: true, opacity: 0.55 })
            );
            const eqRing = new THREE.Mesh(
                new THREE.TorusGeometry(2.84, 0.08, 8, 36),
                new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.85 })
            );
            eqRing.rotation.x = Math.PI / 2;
            g.add(dome, lattice, eqRing);
            g.userData = { lattice, eqRing };
            return g;
        }

        function triggerForceField() {
            if (!gameActive || !gameRig) return;
            const now = Date.now();
            if (now < forceFieldCooldownEnd) return;
            forceFieldUntil = now + FORCE_FIELD_DURATION_MS;
            parryWindowUntil = now + 380;
            forceFieldCooldownEnd = now + FORCE_FIELD_COOLDOWN_MS;
            if (typeof trackQuestProgress === 'function') trackQuestProgress('dodges', 1);
            if (!playerForceFieldMesh) {
                playerForceFieldMesh = createForceFieldMesh();
                gameRig.root.add(playerForceFieldMesh);
            }
            playerForceFieldMesh.visible = true;
            playChestOpenSfx();
            spawnSpecialShockwave(gameRig.root.position, 0x38bdf8, 5.5);
            if (typeof broadcastMultiplayerEvent === 'function') {
                broadcastMultiplayerEvent({ type: 'forcefield', duration: FORCE_FIELD_DURATION_MS }, 1);
            }
            showToast('[L-SHIFT] Force Field Active (5s)!');
            updateSpecialBarUI();
        }

        function updateForceFieldVisual() {
            const now = Date.now();
            const isActive = gameActive && now < forceFieldUntil;
            if (playerForceFieldMesh) {
                playerForceFieldMesh.visible = isActive;
                if (isActive) {
                    const pulse = 1 + Math.sin(animationTime * 3.5) * 0.03;
                    playerForceFieldMesh.scale.setScalar(pulse);
                    playerForceFieldMesh.userData.lattice.rotation.y += 0.025;
                    playerForceFieldMesh.userData.lattice.rotation.x += 0.012;
                    playerForceFieldMesh.userData.eqRing.rotation.z += 0.05;
                }
            }
            if (typeof remotePlayers !== 'undefined') {
                Object.values(remotePlayers).forEach(rp => {
                    if (!rp || !rp.forceFieldMesh) return;
                    const rActive = now < (rp.forceFieldUntil || 0);
                    rp.forceFieldMesh.visible = rActive;
                    if (rActive) {
                        rp.forceFieldMesh.userData.lattice.rotation.y += 0.025;
                        rp.forceFieldMesh.userData.eqRing.rotation.z += 0.05;
                    }
                });
            }
            const btn = document.getElementById('btn-special-shift');
            const fill = document.getElementById('cd-fill-shift');
            const text = document.getElementById('cd-text-shift');
            if (btn && fill && text) {
                if (isActive) {
                    const rem = (forceFieldUntil - now) / 1000;
                    btn.classList.add('shield-active');
                    btn.classList.remove('on-cooldown');
                    fill.style.width = '0%';
                    text.textContent = rem.toFixed(1) + 's';
                    text.style.color = '#00f5d4';
                } else if (now < forceFieldCooldownEnd) {
                    const rem = forceFieldCooldownEnd - now;
                    const rechargeTotal = FORCE_FIELD_COOLDOWN_MS - FORCE_FIELD_DURATION_MS;
                    btn.classList.remove('shield-active');
                    btn.classList.add('on-cooldown');
                    fill.style.width = Math.min(100, (rem / rechargeTotal) * 100).toFixed(1) + '%';
                    text.textContent = (rem / 1000).toFixed(1) + 's';
                    text.style.color = '#ffd02b';
                } else {
                    btn.classList.remove('shield-active', 'on-cooldown');
                    fill.style.width = '0%';
                    text.textContent = '';
                }
            }
        }

        const btnSpecialShift = document.getElementById('btn-special-shift');
        if (btnSpecialShift) {
            btnSpecialShift.addEventListener('pointerdown', e => {
                if (e.pointerType === 'touch') lastTouchTime = Date.now();
                e.preventDefault(); e.stopPropagation();
                triggerForceField();
            });
        }

        const WEAPON_SPECIALS = {
            katana:       { q: { name: 'Flash Step Slash', kind: 'dashSlash' },    e: { name: 'Crescent Wave', kind: 'waveBeam' } },
            buster:       { q: { name: 'Titan Cleave', kind: 'waveBeam' },         e: { name: 'Meteor Slam', kind: 'meteorSlam' } },
            scythe:       { q: { name: 'Soul Vortex', kind: 'vortexPull' },        e: { name: 'Phantom Reap', kind: 'blinkStrike' } },
            excalibur:    { q: { name: 'Solar Beam', kind: 'railLaser' },          e: { name: 'Radiant Nova', kind: 'novaBurst' } },
            halberd:      { q: { name: 'Glacier Slam', kind: 'meteorSlam' },       e: { name: 'Frost Cyclone', kind: 'vortexPull' } },
            spear:        { q: { name: 'Dragon Dash', kind: 'dashSlash' },         e: { name: 'Lance Volley', kind: 'rapidBarrage' } },
            trident:      { q: { name: 'Thunder Bolt', kind: 'railLaser' },        e: { name: 'Tidal Nova', kind: 'novaBurst' } },
            hammer:       { q: { name: 'Quake Slam', kind: 'meteorSlam' },         e: { name: 'Shock Ring', kind: 'flameRing' } },
            battleaxe:    { q: { name: 'Berserk Spin', kind: 'vortexPull' },       e: { name: 'Cleave Wave', kind: 'waveBeam' } },
            bostaff:      { q: { name: 'Wind Vault', kind: 'dashSlash' },          e: { name: 'Tempest Spin', kind: 'vortexPull' } },
            chainsaw:     { q: { name: 'Overdrive Rush', kind: 'dashSlash' },      e: { name: 'Sawblade Nova', kind: 'novaBurst' } },
            gloves:       { q: { name: 'Meteor Upper', kind: 'meteorSlam' },       e: { name: 'Sonic Barrage', kind: 'rapidBarrage' } },
            lightsaber:   { q: { name: 'Force Blink', kind: 'blinkStrike' },       e: { name: 'Saber Wave', kind: 'waveBeam' } },
            twinblade:    { q: { name: 'Twin Cyclone', kind: 'vortexPull' },       e: { name: 'Hyper Blink', kind: 'blinkStrike' } },
            mace:         { q: { name: 'Gravity Smash', kind: 'meteorSlam' },      e: { name: 'Starburst Ring', kind: 'flameRing' } },
            wrench:       { q: { name: 'Turbo Charge', kind: 'dashSlash' },        e: { name: 'Scrap Nova', kind: 'novaBurst' } },
            lollipop:     { q: { name: 'Sugar Rush', kind: 'dashSlash' },          e: { name: 'Candy Ring', kind: 'flameRing' } },
            guitar:       { q: { name: 'Power Chord', kind: 'waveBeam' },          e: { name: 'Amp Nova', kind: 'novaBurst' } },
            blaster:      { q: { name: 'Plasma Volley', kind: 'rapidBarrage' },    e: { name: 'Overcharge Orbs', kind: 'homingOrbs' } },
            smg:          { q: { name: 'Bullet Storm', kind: 'rapidBarrage' },     e: { name: 'Tactical Blink', kind: 'blinkStrike' } },
            railgun:      { q: { name: 'Hyperion Beam', kind: 'railLaser' },       e: { name: 'EMP Nova', kind: 'novaBurst' } },
            cannon:       { q: { name: 'Triple Mortar', kind: 'homingOrbs' },      e: { name: 'Inferno Ring', kind: 'flameRing' } },
            bowblaster:   { q: { name: 'Arrow Rain', kind: 'rapidBarrage' },       e: { name: 'Star Piercer', kind: 'railLaser' } },
            minigun:      { q: { name: 'Gatling Fan', kind: 'rapidBarrage' },      e: { name: 'Bullet Nova', kind: 'novaBurst' } },
            shotgun:      { q: { name: 'Mega Buckshot', kind: 'rapidBarrage' },    e: { name: 'Concuss Ring', kind: 'flameRing' } },
            wizstaff:     { q: { name: 'Arcane Orbs', kind: 'homingOrbs' },        e: { name: 'Supernova', kind: 'novaBurst' } },
            rpg:          { q: { name: 'Cluster Missiles', kind: 'homingOrbs' },   e: { name: 'Rocket Slam', kind: 'meteorSlam' } },
            flamethrower: { q: { name: 'Inferno Wave', kind: 'waveBeam' },         e: { name: 'Ring of Fire', kind: 'flameRing' } },
            crossbow:     { q: { name: 'Shadow Piercer', kind: 'railLaser' },      e: { name: 'Phantom Blink', kind: 'blinkStrike' } },
            boomerang:    { q: { name: 'Tri-Boomerang', kind: 'rapidBarrage' },    e: { name: 'Whirlwind', kind: 'vortexPull' } }
        };

        function getCurrentWeaponSpecials() {
            const w = ITEM_BY_ID[playerState.equipped.weapons] || CATALOG.weapons[0];
            const style = w ? w.style : 'blaster';
            const spec = WEAPON_SPECIALS[style] || WEAPON_SPECIALS.blaster;
            return {
                color: w ? w.color : '#00f5d4',
                accent: w ? w.accent : '#ffd02b',
                q: spec.q,
                e: spec.e
            };
        }

        function updateSpecialBarUI() {
            const spec = getCurrentWeaponSpecials();
            const now = Date.now();
            ['q', 'e'].forEach(slot => {
                const nameEl = document.getElementById(`special-name-${slot}`);
                const fillEl = document.getElementById(`cd-fill-${slot}`);
                const textEl = document.getElementById(`cd-text-${slot}`);
                const btnEl = document.getElementById(`btn-special-${slot}`);
                if (nameEl) nameEl.textContent = spec[slot].name;
                const rem = Math.max(0, specialCooldownEnd[slot] - now);
                if (rem > 0) {
                    const pct = (rem / SPECIAL_COOLDOWN_MS) * 100;
                    if (fillEl) fillEl.style.width = pct.toFixed(1) + '%';
                    if (textEl) textEl.textContent = (rem / 1000).toFixed(1) + 's';
                    if (btnEl) btnEl.classList.add('on-cooldown');
                } else {
                    if (fillEl) fillEl.style.width = '0%';
                    if (textEl) textEl.textContent = '';
                    if (btnEl) btnEl.classList.remove('on-cooldown');
                }
            });
        }

        function playSpecialSfx() {
            if (typeof gameSettings !== 'undefined' && !gameSettings.sfx) return;
            try {
                const ctx = getAudioCtx();
                const now = ctx.currentTime;
                // 1. Cinematic sonic-boom wind surge
                const whoosh = ctx.createBufferSource();
                whoosh.buffer = getNoiseBuffer();
                const bp = ctx.createBiquadFilter();
                bp.type = 'bandpass';
                bp.Q.value = 1.8;
                bp.frequency.setValueAtTime(320, now);
                bp.frequency.exponentialRampToValueAtTime(2200, now + 0.10);
                bp.frequency.exponentialRampToValueAtTime(240, now + 0.42);
                const wGain = ctx.createGain();
                wGain.gain.setValueAtTime(0.01, now);
                wGain.gain.linearRampToValueAtTime(0.36, now + 0.07);
                wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
                whoosh.connect(bp);
                bp.connect(wGain);
                wGain.connect(ctx.destination);
                whoosh.start(now);
                whoosh.stop(now + 0.46);

                // 2. Deep cinematic bass drop
                const sub = ctx.createOscillator();
                const sGain = ctx.createGain();
                sub.type = 'sine';
                sub.frequency.setValueAtTime(140, now);
                sub.frequency.exponentialRampToValueAtTime(30, now + 0.38);
                sGain.gain.setValueAtTime(0.38, now);
                sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
                sub.connect(sGain);
                sGain.connect(ctx.destination);
                sub.start(now);
                sub.stop(now + 0.44);
            } catch {}
        }

        function spawnSpecialShockwave(pos, colorHex, maxRadius = 6.5, fromRemote = false) {
            if (!scene) return;
            const fxGroup = new THREE.Group();
            fxGroup.position.set(pos.x, pos.y + 0.6, pos.z);
            const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92, side: THREE.DoubleSide });
            const ring1 = new THREE.Mesh(new THREE.TorusGeometry(maxRadius * 0.45, 0.22, 8, 32), mat);
            ring1.rotation.x = Math.PI / 2;
            const ring2 = new THREE.Mesh(new THREE.TorusGeometry(maxRadius * 0.28, 0.12, 8, 28), mat);
            ring2.rotation.x = Math.PI / 2;
            ring2.position.y = 0.6;
            fxGroup.add(ring1, ring2);
            fxGroup.userData = { life: 1.0, type: 'spin', dir: 1 };
            scene.add(fxGroup);
            meleeEffects.push(fxGroup);
            if (!fromRemote && typeof broadcastMultiplayerEvent === 'function') {
                broadcastMultiplayerEvent({
                    type: 'shockwave',
                    x: pos.x, y: pos.y || 0, z: pos.z,
                    color: colorHex, radius: maxRadius
                });
            }
        }

        function damageDestructibleBlock(block, dmg) {
            if (!block || !block.alive) return;
            block.hp -= dmg;
            if (block.hp <= block.maxHp * 0.5 && !block.cracked) {
                block.cracked = true;
                block.box.rotation.z = 0.04;
                if (block.box.material && block.box.material.color) block.box.material.color.multiplyScalar(0.68);
            }
            if (block.hp <= 0) {
                block.alive = false;
                if (block.box && block.box.parent) block.box.parent.remove(block.box);
                if (block.cap && block.cap.parent) block.cap.parent.remove(block.cap);
                const cIdx = arenaColliders.indexOf(block.collider);
                if (cIdx >= 0) arenaColliders.splice(cIdx, 1);
                spawnSpecialShockwave(block.pos, 0xffd02b, 9.0);
                for (let d = 0; d < 6; d++) {
                    spawnDustPuff(block.pos.x + (Math.random() - 0.5) * 4, block.pos.z + (Math.random() - 0.5) * 4, 0.5);
                }
                spawnImpactSparks(new THREE.Vector3(block.pos.x, 2.2, block.pos.z), 0xff6b2b);
                camShake = Math.max(camShake, 0.45);
                playHitSfx(true);
            }
        }

        function dealSpecialAoeDamage(centerPos, radius, dmg, pullIn = false) {
            if (typeof destructibleBlocks !== 'undefined' && destructibleBlocks.length > 0) {
                destructibleBlocks.forEach(blk => {
                    if (blk.alive && Math.hypot(blk.pos.x - centerPos.x, blk.pos.z - centerPos.z) <= radius + 4.0) {
                        damageDestructibleBlock(blk, dmg);
                    }
                });
            }
            if (typeof arenaBarrels !== 'undefined' && arenaBarrels.length > 0) {
                arenaBarrels.forEach(br => {
                    if (br.alive && Math.hypot(br.pos.x - centerPos.x, br.pos.z - centerPos.z) <= radius + 1.5) {
                        detonateBarrel(br);
                    }
                });
            }
            aiOpponents.forEach(bot => {
                if (!bot.alive) return;
                const bp = bot.rig.root.position;
                const dx = bp.x - centerPos.x;
                const dz = bp.z - centerPos.z;
                const d = Math.hypot(dx, dz) || 0.01;
                if (d <= radius) {
                    const dir = pullIn ? -1 : 1;
                    damageAIOpponent(bot, dmg, (dx / d) * dir * 1.4, (dz / d) * dir * 1.4);
                }
            });
            if (typeof remotePlayers !== 'undefined') {
                Object.values(remotePlayers).forEach(rp => {
                    const bp = rp.rig.root.position;
                    const dx = bp.x - centerPos.x;
                    const dz = bp.z - centerPos.z;
                    const d = Math.hypot(dx, dz) || 0.01;
                    if (d <= radius) {
                        const dir = pullIn ? -1 : 1;
                        hitRemotePlayer(rp, dmg, (dx / d) * dir * 1.4, (dz / d) * dir * 1.4);
                    }
                });
            }
        }

        function spawnEnergyLance(origin, dir, colorHex, accentHex, dmg = 34) {
            if (!scene) return;
            const lance = new THREE.Group();
            const shaftMat = new THREE.MeshBasicMaterial({ color: colorHex });
            const tipMat = new THREE.MeshBasicMaterial({ color: accentHex || 0xffffff });
            const shaft = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.6, 8), shaftMat), 1.15);
            shaft.rotation.x = Math.PI / 2;
            const tip = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.15, 6), tipMat), 1.15);
            tip.rotation.x = Math.PI / 2;
            tip.position.z = 2.25;
            const guard = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 6, 14), tipMat);
            guard.position.z = 1.55;
            lance.add(shaft, tip, guard);
            lance.position.copy(origin);
            lance.lookAt(origin.clone().add(dir));
            const speed = 3.55;
            lance.userData = {
                vx: dir.x * speed,
                vy: dir.y * speed,
                vz: dir.z * speed,
                color: colorHex,
                explosive: true,
                dmg,
                fromAI: false,
                life: 75
            };
            scene.add(lance);
            projectiles.push(lance);
            spawnImpactSparks(origin, accentHex || colorHex);
            if (typeof broadcastMultiplayerEvent === 'function') {
                broadcastMultiplayerEvent({
                    type: 'shoot',
                    x: origin.x, y: origin.y, z: origin.z,
                    vx: lance.userData.vx, vy: lance.userData.vy, vz: lance.userData.vz,
                    color: colorHex, size: 0.34, beamStretch: 4.5, explosive: true
                });
            }
        }

        function spawnCrescentWave(origin, dir, color, accent, dmg = 95, tiltZ = 0.24) {
            if (!scene) return;
            const grp = new THREE.Group();
            const outerArc = addAnimeOutline(new THREE.Mesh(
                new THREE.TorusGeometry(2.55, 0.32, 8, 22, Math.PI * 0.86),
                new THREE.MeshBasicMaterial({ color: color })
            ), 1.12);
            outerArc.rotation.x = Math.PI / 2;
            outerArc.rotation.z = -Math.PI * 0.93;
            outerArc.scale.set(1.0, 1.0, 0.42);
            const innerArc = new THREE.Mesh(
                new THREE.TorusGeometry(2.42, 0.14, 8, 20, Math.PI * 0.78),
                new THREE.MeshBasicMaterial({ color: accent || '#ffffff' })
            );
            innerArc.rotation.x = Math.PI / 2;
            innerArc.rotation.z = -Math.PI * 0.89;
            innerArc.scale.set(1.0, 1.0, 0.48);
            const innerGroup = new THREE.Group();
            innerGroup.add(outerArc, innerArc);
            innerGroup.rotation.z = tiltZ;
            grp.add(innerGroup);
            grp.position.copy(origin);
            grp.lookAt(origin.clone().add(dir));
            grp.userData = {
                vx: dir.x * 2.55,
                vy: dir.y * 2.55,
                vz: dir.z * 2.55,
                color: color,
                explosive: false,
                pierce: true,
                hitRadius: 3.4,
                hitSet: new Set(),
                dmg: dmg,
                fromAI: false,
                life: 62
            };
            scene.add(grp);
            projectiles.push(grp);
            if (typeof broadcastMultiplayerEvent === 'function') {
                broadcastMultiplayerEvent({
                    type: 'shoot',
                    x: origin.x, y: origin.y, z: origin.z,
                    vx: grp.userData.vx, vy: grp.userData.vy, vz: grp.userData.vz,
                    color: color, size: 0.72,
                    beamStretch: 2.2,
                    explosive: false
                });
            }
        }

        function spawnSpecialProjectile(origin, dir, opts) {
            if (!scene) return;
            const mat = new THREE.MeshBasicMaterial({ color: opts.color });
            const bolt = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(opts.size || 0.45, 12, 12), mat), 1.2);
            bolt.scale.set(opts.scaleX || 1.0, opts.scaleY || 1.0, opts.scaleZ || 2.6);
            bolt.position.copy(origin);
            bolt.lookAt(origin.clone().add(dir));
            bolt.userData = {
                vx: dir.x * (opts.speed || 3.8),
                vy: dir.y * (opts.speed || 3.8),
                vz: dir.z * (opts.speed || 3.8),
                color: opts.color,
                explosive: !!opts.explosive,
                dmg: opts.dmg || 40,
                moveName: opts.moveName || activeMoveLabel || 'Special Move',
                fromAI: false,
                life: opts.life || 85
            };
            scene.add(bolt);
            projectiles.push(bolt);
            if (typeof broadcastMultiplayerEvent === 'function') {
                broadcastMultiplayerEvent({
                    type: 'shoot',
                    x: origin.x, y: origin.y, z: origin.z,
                    vx: bolt.userData.vx, vy: bolt.userData.vy, vz: bolt.userData.vz,
                    color: opts.color, size: opts.size || 0.45,
                    beamStretch: opts.scaleZ || 2.6,
                    explosive: !!opts.explosive
                });
            }
        }

        function triggerWeaponSpecial(slot) {
            if (!gameActive || !gameRig || !scene || !camera) return;
            const now = Date.now();
            if (now < specialCooldownEnd[slot]) return;

            const wItem = ITEM_BY_ID[playerState.equipped.weapons] || CATALOG.weapons[0];
            const wStyle = wItem ? wItem.style : 'blaster';
            const spec = getCurrentWeaponSpecials();
            const ability = spec[slot];
            activeMoveLabel = `${slot.toUpperCase()}: ${ability.name}`;
            specialCooldownEnd[slot] = now + SPECIAL_COOLDOWN_MS;
            updateSpecialBarUI();
            playSpecialSfx();
            if (typeof trackQuestProgress === 'function') trackQuestProgress('specials', 1);

            const pPos = gameRig.root.position;
            const rotY = gameRig.root.rotation.y;
            const fwd = new THREE.Vector3(-Math.sin(rotY), 0, -Math.cos(rotY)).normalize();
            const origin = new THREE.Vector3(pPos.x, pPos.y + 3.2, pPos.z);
            const col = slot === 'q' ? spec.color : spec.accent;
            if (typeof broadcastMultiplayerEvent === 'function') {
                broadcastMultiplayerEvent({
                    type: 'special_fx',
                    kind: 'special',
                    slot,
                    moveName: ability.name,
                    style: wStyle,
                    x: pPos.x, y: pPos.y, z: pPos.z,
                    col1: col, col2: spec.accent
                }, 1);
            }

            const raycaster = new THREE.Raycaster();
            raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
            const aimPt = new THREE.Vector3();
            raycaster.ray.at(80, aimPt);
            const aimDir = aimPt.sub(origin).normalize();

            if (ability.kind === 'dashSlash') {
                const dashCfg = {
                    katana:   { frames: 8,  speed: 2.35, vy: 0.16, heal: 0 },
                    spear:    { frames: 15, speed: 1.65, vy: 0.22, heal: 0 },
                    bostaff:  { frames: 11, speed: 1.45, vy: 0.72, heal: 0 },
                    chainsaw: { frames: 14, speed: 1.30, vy: 0.12, heal: 0 },
                    wrench:   { frames: 12, speed: 1.50, vy: 0.15, heal: 0 },
                    lollipop: { frames: 16, speed: 1.85, vy: 0.24, heal: 40 }
                }[wStyle] || { frames: 12, speed: 1.55, vy: 0.16, heal: 0 };
                if (dashCfg.heal > 0) {
                    playerHP = Math.min(playerMaxHP, playerHP + dashCfg.heal);
                    updatePracticeHUD();
                }
                if (wStyle === 'wrench') {
                    forceFieldUntil = Date.now() + 2200;
                }
                activeDash = {
                    frames: dashCfg.frames,
                    maxFrames: dashCfg.frames,
                    dirX: fwd.x,
                    dirZ: fwd.z,
                    speed: dashCfg.speed,
                    color: col,
                    accent: spec.accent,
                    hitSet: new Set()
                };
                velocityY = Math.max(velocityY, dashCfg.vy);
                spawnSpecialShockwave(pPos, col, wStyle === 'katana' ? 6.2 : 4.8);
                spawnMeleeVfx('stab', col, 1.75, 0);
            } else if (ability.kind === 'waveBeam') {
                meleeComboStep = 2; meleeAnim = 1.0;
                spawnMeleeVfx('swing', col, 1.9, 2);
                if (wStyle === 'buster') {
                    spawnCrescentWave(origin, aimDir, col, spec.accent || '#ffffff', 135, Math.PI / 2);
                } else if (wStyle === 'battleaxe') {
                    spawnCrescentWave(origin, aimDir, col, spec.accent || '#ffffff', 75, 0.55);
                    spawnCrescentWave(origin, aimDir, spec.accent || col, '#ffffff', 75, -0.55);
                } else if (wStyle === 'lightsaber') {
                    [-0.18, 0, 0.18].forEach(ang => {
                        const d = aimDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
                        spawnCrescentWave(origin, d, col, '#ffffff', 55, 0.22);
                    });
                } else if (wStyle === 'guitar') {
                    [0, 100, 200].forEach((ms, idx) => {
                        setTimeout(() => {
                            if (!gameActive || !scene) return;
                            spawnSpecialProjectile(origin, aimDir, { color: idx % 2 === 0 ? col : spec.accent, size: 0.95, scaleX: 2.4, scaleY: 2.4, scaleZ: 0.35, speed: 2.2, dmg: 45, explosive: false, life: 50 });
                        }, ms);
                    });
                } else if (wStyle === 'flamethrower') {
                    [-0.28, -0.14, 0, 0.14, 0.28].forEach(ang => {
                        const d = aimDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
                        spawnSpecialProjectile(origin, d, { color: col, size: 0.65, scaleZ: 1.6, speed: 2.0, dmg: 42, explosive: true, life: 45 });
                    });
                } else {
                    spawnCrescentWave(origin, aimDir, col, spec.accent || '#ffffff', 95, 0.24);
                }
            } else if (ability.kind === 'meteorSlam') {
                if (wStyle === 'gloves') {
                    // Sky-uppercut launches nearby enemies up with you!
                    aiOpponents.forEach(bot => {
                        if (bot.alive && Math.hypot(bot.rig.root.position.x - pPos.x, bot.rig.root.position.z - pPos.z) < 7.5) {
                            bot.vy = 0.85; bot.grounded = false;
                        }
                    });
                } else if (wStyle === 'mace') {
                    // Gravity pull before slamming down
                    dealSpecialAoeDamage(pPos, 15.0, 25, true);
                }
                velocityY = wStyle === 'hammer' ? 1.05 : wStyle === 'rpg' ? 0.85 : 0.94;
                isGrounded = false;
                meleeAnim = 0;
                pendingMeteorSlam = {
                    color: col,
                    accent: spec.accent || '#ffd02b',
                    style: wStyle,
                    stage: 'rising',
                    startedAt: Date.now()
                };
                spawnSpecialShockwave(pPos, col, 4.8);
                spawnImpactSparks(origin, col);
                spawnDustPuff(pPos.x, pPos.z, pPos.y);
                spawnDustPuff(pPos.x, pPos.z, pPos.y);
            } else if (ability.kind === 'novaBurst') {
                meleeComboStep = 3; meleeAnim = 1.0;
                const count = wStyle === 'minigun' ? 16 : wStyle === 'wizstaff' ? 12 : 10;
                const radius = wStyle === 'chainsaw' ? 10.5 : 8.5;
                spawnSpecialShockwave(pPos, col, radius);
                dealSpecialAoeDamage(pPos, radius, wStyle === 'excalibur' ? 95 : 75, false);
                for (let i = 0; i < count; i++) {
                    const a = (i / count) * Math.PI * 2;
                    const d = new THREE.Vector3(Math.cos(a), 0.04, Math.sin(a)).normalize();
                    spawnSpecialProjectile(origin, d, {
                        color: i % 2 === 0 ? col : spec.accent,
                        size: wStyle === 'wizstaff' ? 0.48 : 0.36,
                        speed: wStyle === 'minigun' ? 3.2 : 2.4,
                        dmg: wStyle === 'minigun' ? 40 : 55,
                        explosive: wStyle === 'railgun' || wStyle === 'wizstaff',
                        life: 55
                    });
                }
            } else if (ability.kind === 'rapidBarrage') {
                meleeComboStep = 2; meleeAnim = 1.0;
                recoilKick = 0.85;
                if (wStyle === 'spear') {
                    // 7-Lance Halo Barrage: sky-leap + staggered glowing energy lances!
                    velocityY = Math.max(velocityY, 0.72);
                    isGrounded = false;
                    spawnSpecialShockwave(pPos, col, 5.2);
                    const rightVec = new THREE.Vector3(Math.cos(rotY), 0, -Math.sin(rotY));
                    const offsets = [[-2.4, 1.6], [2.4, 1.6], [-1.6, 2.5], [1.6, 2.5], [-0.8, 3.0], [0.8, 3.0], [0.0, 3.3]];
                    offsets.forEach(([ox, oy], idx) => {
                        setTimeout(() => {
                            if (!gameActive || !gameRig || !camera || !scene) return;
                            const curPos = gameRig.root.position;
                            const launchOrigin = new THREE.Vector3(curPos.x + rightVec.x * ox, curPos.y + 2.2 + oy, curPos.z + rightVec.z * ox);
                            const rc = new THREE.Raycaster();
                            rc.setFromCamera(new THREE.Vector2(0, 0), camera);
                            const targetPt = new THREE.Vector3();
                            rc.ray.at(55, targetPt);
                            const lanceDir = targetPt.sub(launchOrigin).normalize();
                            spawnEnergyLance(launchOrigin, lanceDir, idx % 2 === 0 ? col : spec.accent, idx % 2 === 0 ? spec.accent : '#ffffff', 55);
                            playShootSfx();
                        }, idx * 48);
                    });
                } else if (wStyle === 'bowblaster') {
                    // Arrow Rain from the sky onto the target zone!
                    const targetZone = origin.clone().addScaledVector(aimDir, 28);
                    for (let i = 0; i < 10; i++) {
                        setTimeout(() => {
                            if (!gameActive || !scene) return;
                            const dropPos = new THREE.Vector3(targetZone.x + (Math.random() - 0.5) * 14, 26, targetZone.z + (Math.random() - 0.5) * 14);
                            spawnEnergyLance(dropPos, new THREE.Vector3(0, -1, 0), i % 2 === 0 ? col : spec.accent, '#ffffff', 45);
                            playShootSfx();
                        }, i * 55);
                    }
                } else if (wStyle === 'shotgun') {
                    // 10-pellet simultaneous Mega Buckshot wall!
                    for (let i = 0; i < 10; i++) {
                        const spread = (i - 4.5) * 0.055;
                        const d = aimDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), spread);
                        spawnSpecialProjectile(origin, d, { color: i % 2 === 0 ? col : spec.accent, size: 0.34, scaleZ: 1.8, speed: 3.4, dmg: 28, life: 36 });
                    }
                } else if (wStyle === 'minigun') {
                    // 12-round sweeping Gatling Fan!
                    for (let i = 0; i < 12; i++) {
                        setTimeout(() => {
                            if (!gameActive || !scene) return;
                            const ang = ((i / 11) - 0.5) * 0.65;
                            const d = aimDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
                            spawnSpecialProjectile(origin, d, { color: i % 2 === 0 ? col : spec.accent, size: 0.30, scaleZ: 2.4, speed: 3.6, dmg: 26, life: 55 });
                            playShootSfx();
                        }, i * 32);
                    }
                } else if (wStyle === 'boomerang') {
                    // 3 giant wide piercing boomerangs!
                    [-0.25, 0, 0.25].forEach(ang => {
                        const d = aimDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
                        spawnCrescentWave(origin, d, col, spec.accent || '#ffffff', 60, 0.05);
                    });
                } else {
                    // Rapid burst (gloves Ora-Ora, smg Bullet Storm, blaster Plasma Volley)
                    const burstCount = wStyle === 'smg' ? 14 : wStyle === 'gloves' ? 10 : 6;
                    for (let i = 0; i < burstCount; i++) {
                        setTimeout(() => {
                            if (!gameActive || !scene) return;
                            const spread = (Math.random() - 0.5) * (wStyle === 'smg' ? 0.14 : 0.08);
                            const d = aimDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), spread);
                            spawnSpecialProjectile(origin, d, {
                                color: i % 2 === 0 ? col : spec.accent,
                                size: wStyle === 'gloves' ? 0.52 : 0.30,
                                scaleZ: wStyle === 'gloves' ? 1.2 : 2.6,
                                speed: wStyle === 'gloves' ? 2.6 : 3.5,
                                dmg: wStyle === 'gloves' ? 28 : 26,
                                life: wStyle === 'gloves' ? 26 : 55
                            });
                            playShootSfx();
                        }, i * 42);
                    }
                }
            } else if (ability.kind === 'homingOrbs') {
                recoilKick = 0.9;
                const angles = wStyle === 'wizstaff' ? [-0.32, -0.16, 0, 0.16, 0.32] : wStyle === 'rpg' ? [-0.24, -0.08, 0.08, 0.24] : [-0.18, 0, 0.18];
                angles.forEach(ang => {
                    const d = aimDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
                    if (wStyle === 'cannon') d.y += 0.22;
                    spawnSpecialProjectile(origin, d.normalize(), {
                        color: col,
                        size: wStyle === 'cannon' ? 0.85 : 0.62,
                        scaleZ: 1.2,
                        speed: wStyle === 'cannon' ? 1.85 : 2.25,
                        dmg: wStyle === 'cannon' ? 90 : 70,
                        explosive: true,
                        life: 85
                    });
                });
            } else if (ability.kind === 'vortexPull') {
                meleeComboStep = 3; meleeAnim = 1.0;
                spawnMeleeVfx('swing', col, 2.4, 3);
                if (activeCyclone && activeCyclone.group && scene) {
                    scene.remove(activeCyclone.group);
                }
                const cycGroup = new THREE.Group();
                [
                    { r: 2.2, y: 1.0, col: col },
                    { r: 3.6, y: 2.8, col: spec.accent || '#e0f2fe' },
                    { r: 5.2, y: 4.8, col: col }
                ].forEach(ringCfg => {
                    const ring = new THREE.Mesh(
                        new THREE.TorusGeometry(ringCfg.r, 0.22, 8, 24),
                        new THREE.MeshBasicMaterial({ color: ringCfg.col, transparent: true, opacity: 0.78 })
                    );
                    ring.rotation.x = Math.PI / 2;
                    ring.position.y = ringCfg.y;
                    cycGroup.add(ring);
                });
                const cycShards = [];
                for (let s = 0; s < 6; s++) {
                    const ang = (s / 6) * Math.PI * 2;
                    const shard = addAnimeOutline(new THREE.Mesh(
                        new THREE.OctahedronGeometry(0.45),
                        new THREE.MeshBasicMaterial({ color: s % 2 === 0 ? col : (spec.accent || '#ffffff') })
                    ), 1.10);
                    shard.position.set(Math.cos(ang) * 3.8, 1.4 + (s % 3) * 1.4, Math.sin(ang) * 3.8);
                    cycGroup.add(shard);
                    cycShards.push({ mesh: shard, angle: ang, radius: 3.8, y: 1.4 + (s % 3) * 1.4 });
                }
                cycGroup.position.copy(pPos);
                scene.add(cycGroup);
                activeCyclone = {
                    group: cycGroup,
                    shards: cycShards,
                    shardHits: {},
                    frames: wStyle === 'battleaxe' ? 65 : 85,
                    tickRate: wStyle === 'battleaxe' ? 14 : 20,
                    lifesteal: wStyle === 'scythe',
                    flingOut: wStyle === 'bostaff',
                    color: col,
                    accent: spec.accent || '#ffffff'
                };
                if (wStyle === 'boomerang') {
                    for (let b = 0; b < 6; b++) {
                        const a = (b / 6) * Math.PI * 2;
                        spawnCrescentWave(origin, new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), col, spec.accent || '#ffffff', 45, 0.1);
                    }
                }
                spawnSpecialShockwave(pPos, col, 9.5);
                dealSpecialAoeDamage(pPos, 11.5, 45, true);
            } else if (ability.kind === 'railLaser') {
                recoilKick = 1.0;
                const beamAngles = wStyle === 'bowblaster' ? [-0.14, 0, 0.14] : wStyle === 'trident' ? [-0.08, 0, 0.08] : [0];
                beamAngles.forEach((bAng, bIdx) => {
                    const bDir = aimDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), bAng);
                    let maxDist = 160;
                    const probe = origin.clone();
                    for (let d = 2; d <= 160; d += 1.5) {
                        probe.copy(origin).addScaledVector(bDir, d);
                        if (probe.y <= 0.15 || Math.abs(probe.x) >= 148 || Math.abs(probe.z) >= 148) { maxDist = d; break; }
                        let hitWall = false;
                        for (let c = 0; c < arenaColliders.length; c++) {
                            const colBox = arenaColliders[c];
                            if (probe.x >= colBox.minX && probe.x <= colBox.maxX && probe.y >= colBox.minY && probe.y <= colBox.maxY && probe.z >= colBox.minZ && probe.z <= colBox.maxZ) {
                                hitWall = true; break;
                            }
                        }
                        if (hitWall) { maxDist = d; break; }
                    }
                    const endPt = origin.clone().addScaledVector(bDir, maxDist);
                    const midPt = origin.clone().addScaledVector(bDir, maxDist * 0.5);
                    const beamRad = wStyle === 'excalibur' ? 1.05 : 0.55;
                    const beamGrp = new THREE.Group();
                    beamGrp.position.copy(midPt);
                    beamGrp.lookAt(endPt);
                    const outerCyl = new THREE.Mesh(
                        new THREE.CylinderGeometry(beamRad, beamRad, maxDist, 12, 1, true),
                        new THREE.MeshBasicMaterial({ color: bIdx % 2 === 0 ? col : (spec.accent || col), transparent: true, opacity: 0.85, side: THREE.DoubleSide })
                    );
                    outerCyl.rotation.x = Math.PI / 2;
                    const coreCyl = new THREE.Mesh(
                        new THREE.CylinderGeometry(beamRad * 0.36, beamRad * 0.36, maxDist, 10),
                        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98 })
                    );
                    coreCyl.rotation.x = Math.PI / 2;
                    beamGrp.add(outerCyl, coreCyl);
                    beamGrp.userData = { life: 1.0, type: 'stab' };
                    scene.add(beamGrp);
                    meleeEffects.push(beamGrp);
                    spawnImpactSparks(endPt, col);
                    spawnSpecialShockwave(new THREE.Vector3(endPt.x, Math.max(0.2, endPt.y - 0.5), endPt.z), col, wStyle === 'excalibur' ? 11.0 : 7.5);
                    const dmg = beamAngles.length > 1 ? 65 : (wStyle === 'excalibur' ? 155 : 140);
                    if (aiOpponents.length > 0) {
                        aiOpponents.forEach(bot => {
                            if (!bot.alive) return;
                            const bp = bot.rig.root.position.clone(); bp.y += 2.6;
                            const proj = bp.clone().sub(origin).dot(bDir);
                            if (proj >= 0 && proj <= maxDist + 1.5 && origin.clone().addScaledVector(bDir, proj).distanceTo(bp) < 2.6 + beamRad) {
                                damageAIOpponent(bot, dmg, bDir.x * 1.4, bDir.z * 1.4);
                            }
                        });
                    }
                    if (currentMode !== 'Online Practice' && typeof remotePlayers !== 'undefined') {
                        Object.values(remotePlayers).forEach(rp => {
                            const rpPos = rp.rig.root.position.clone(); rpPos.y += 2.6;
                            const proj = rpPos.clone().sub(origin).dot(bDir);
                            if (proj >= 0 && proj <= maxDist + 1.5 && origin.clone().addScaledVector(bDir, proj).distanceTo(rpPos) < 2.6 + beamRad) {
                                hitRemotePlayer(rp, dmg, bDir.x * 1.4, bDir.z * 1.4);
                            }
                        });
                    }
                });
                if (wStyle === 'crossbow') {
                    pPos.x = Math.max(-144, Math.min(144, pPos.x + fwd.x * 8));
                    pPos.z = Math.max(-144, Math.min(144, pPos.z + fwd.z * 8));
                }
                [2.5, 6.5, 11.5].forEach(rd => {
                    const ringFx = new THREE.Group();
                    ringFx.position.copy(origin).addScaledVector(aimDir, rd);
                    ringFx.lookAt(origin.clone().addScaledVector(aimDir, rd + 10));
                    const rMesh = new THREE.Mesh(
                        new THREE.TorusGeometry(0.95, 0.11, 8, 20),
                        new THREE.MeshBasicMaterial({ color: spec.accent || '#ffffff', transparent: true, opacity: 0.9, side: THREE.DoubleSide })
                    );
                    ringFx.add(rMesh);
                    ringFx.userData = { life: 0.95, type: 'stab' };
                    scene.add(ringFx);
                    meleeEffects.push(ringFx);
                });
                spawnImpactSparks(origin, col);
            } else if (ability.kind === 'flameRing') {
                meleeComboStep = 3; meleeAnim = 1.0;
                const ringRad = wStyle === 'hammer' ? 13.0 : wStyle === 'cannon' ? 12.0 : 10.0;
                spawnSpecialShockwave(pPos, col, ringRad);
                spawnSpecialShockwave(pPos, spec.accent, ringRad * 0.65);
                dealSpecialAoeDamage(pPos, ringRad, wStyle === 'flamethrower' ? 125 : 105, false);
                if (wStyle === 'lollipop') {
                    playerHP = Math.min(playerMaxHP, playerHP + 45);
                    updatePracticeHUD();
                }
                for (let i = 0; i < 8; i++) {
                    const a = (i / 8) * Math.PI * 2;
                    spawnImpactSparks(new THREE.Vector3(pPos.x + Math.cos(a) * 5, pPos.y + 1.5, pPos.z + Math.sin(a) * 5), col);
                }
            } else if (ability.kind === 'blinkStrike') {
                const blinkDist = wStyle === 'lightsaber' ? 18 : wStyle === 'twinblade' ? 16 : 14;
                spawnImpactSparks(origin, col);
                pPos.x = Math.max(-144, Math.min(144, pPos.x + fwd.x * blinkDist));
                pPos.z = Math.max(-144, Math.min(144, pPos.z + fwd.z * blinkDist));
                meleeComboStep = 3; meleeAnim = 1.0;
                spawnSpecialShockwave(pPos, col, 8.5);
                spawnImpactSparks(new THREE.Vector3(pPos.x, pPos.y + 3.0, pPos.z), spec.accent);
                dealSpecialAoeDamage(pPos, 9.5, wStyle === 'scythe' ? 130 : 115, false);
                if (wStyle === 'smg') {
                    spawnSpecialProjectile(new THREE.Vector3(pPos.x, pPos.y + 3.0, pPos.z), aimDir, { color: col, size: 0.45, speed: 3.4, dmg: 60, life: 45 });
                }
            }

            showToast(`[${slot.toUpperCase()}] ${ability.name}!`);
        }

        const btnSpecialQ = document.getElementById('btn-special-q');
        const btnSpecialE = document.getElementById('btn-special-e');
        if (btnSpecialQ) {
            btnSpecialQ.addEventListener('pointerdown', e => {
                if (e.pointerType === 'touch') lastTouchTime = Date.now();
                e.preventDefault(); e.stopPropagation();
                triggerWeaponSpecial('q');
            });
        }
        if (btnSpecialE) {
            btnSpecialE.addEventListener('pointerdown', e => {
                if (e.pointerType === 'touch') lastTouchTime = Date.now();
                e.preventDefault(); e.stopPropagation();
                triggerWeaponSpecial('e');
            });
        }

        let modeObjectiveGroup = null;
        let modeState = {
            blueScore: 0,
            redScore: 0,
            playerHasFlag: false,
            redFlagMesh: null,
            blueFlagMesh: null,
            hillMesh: null,
            hillRingMat: null,
            hillProgress: 0, // -100 enemy .. +100 player
            hillOwner: 'neutral', // 'neutral' | 'player' | 'enemy'
            kothEndTime: 0,
            kothHoldAccum: 0
        };

        function clearModeObjectives() {
            if (modeObjectiveGroup && scene) {
                scene.remove(modeObjectiveGroup);
            }
            if (modeState.redFlagMesh && modeState.redFlagMesh.parent) {
                modeState.redFlagMesh.parent.remove(modeState.redFlagMesh);
            }
            modeObjectiveGroup = null;
            modeState.playerHasFlag = false;
            modeState.redFlagMesh = null;
            modeState.blueFlagMesh = null;
            modeState.hillMesh = null;
            modeState.hillRingMat = null;
            const objHud = document.getElementById('mode-objective-hud');
            if (objHud) objHud.classList.add('hidden');
            const mmWrap = document.getElementById('minimap-wrap');
            if (mmWrap) mmWrap.classList.add('hidden');
            const sbEl = document.getElementById('scoreboard-overlay');
            if (sbEl) sbEl.classList.add('hidden');
        }

        function createFlagMesh(hexColor) {
            const g = new THREE.Group();
            const pole = new THREE.Mesh(
                new THREE.CylinderGeometry(0.14, 0.14, 7.5, 10),
                new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
            );
            pole.position.y = 3.75;
            const cloth = new THREE.Mesh(
                new THREE.BoxGeometry(3.2, 2.0, 0.14),
                new THREE.MeshBasicMaterial({ color: hexColor })
            );
            cloth.position.set(1.6, 6.2, 0);
            const finial = new THREE.Mesh(
                new THREE.SphereGeometry(0.32, 10, 10),
                new THREE.MeshBasicMaterial({ color: 0xffd02b })
            );
            finial.position.y = 7.6;
            g.add(pole, cloth, finial);
            return g;
        }

        function resetRedFlagToBase() {
            if (!modeState.redFlagMesh || !modeObjectiveGroup) return;
            if (modeState.redFlagMesh.parent) modeState.redFlagMesh.parent.remove(modeState.redFlagMesh);
            modeState.redFlagMesh.scale.setScalar(1.0);
            modeState.redFlagMesh.position.set(0, 0, -82);
            modeState.redFlagMesh.rotation.set(0, 0, 0);
            modeObjectiveGroup.add(modeState.redFlagMesh);
        }

        function updateModeObjectiveHUD() {
            const hud = document.getElementById('mode-objective-hud');
            const title = document.getElementById('mode-obj-title');
            const sub = document.getElementById('mode-obj-sub');
            const barWrap = document.getElementById('mode-obj-bar-wrap');
            const barFill = document.getElementById('mode-obj-bar-fill');
            if (!hud || !title || !sub) return;

            if (currentMode === 'Team Deathmatch') {
                hud.classList.remove('hidden');
                if (barWrap) barWrap.classList.add('hidden');
                title.innerHTML = `<span style="color:#38bdf8;">BLUE ${modeState.blueScore}</span> &mdash; <span style="color:#ff2a5f;">${modeState.redScore} RED</span>`;
                sub.textContent = 'Team Deathmatch • First to 15 KOs';
            } else if (currentMode === 'Capture the Flag') {
                hud.classList.remove('hidden');
                if (barWrap) barWrap.classList.add('hidden');
                title.innerHTML = `<span style="color:#38bdf8;">BLUE ${modeState.blueScore}/3</span> &mdash; <span style="color:#ff2a5f;">${modeState.redScore}/3 RED</span>`;
                sub.textContent = modeState.playerHasFlag ? 'CARRYING RED FLAG! Return to Blue Base!' : 'Grab the Red Flag (North) & bring it to Blue Base (South)!';
            } else if (currentMode === 'King of the Hill') {
                hud.classList.remove('hidden');
                if (barWrap) barWrap.classList.remove('hidden');
                const remSec = Math.max(0, Math.ceil((modeState.kothEndTime - Date.now()) / 1000));
                const mm = String(Math.floor(remSec / 60)).padStart(2, '0');
                const ss = String(remSec % 60).padStart(2, '0');
                const ownerLabel = modeState.hillOwner === 'player' ? 'CONTROLLED BY YOU' : modeState.hillOwner === 'enemy' ? 'CONTROLLED BY ENEMY' : 'CONTESTED / NEUTRAL';
                const ownerCol = modeState.hillOwner === 'player' ? '#00f5d4' : modeState.hillOwner === 'enemy' ? '#ff2a5f' : '#ffd02b';
                title.innerHTML = `<span style="color:#ffd02b;">${mm}:${ss}</span> &bull; <span style="color:${ownerCol};">${ownerLabel}</span>`;
                sub.textContent = 'Infinite Lives • Hold the center Hill when timer hits 00:00 to WIN!';
                if (barFill) {
                    const pct = Math.max(0, Math.min(100, (modeState.hillProgress + 100) / 2));
                    barFill.style.width = `${pct}%`;
                    barFill.style.background = modeState.hillOwner === 'player' ? '#00f5d4' : modeState.hillOwner === 'enemy' ? '#ff2a5f' : '#ffd02b';
                }
            } else if (currentMode === 'Boss Rush') {
                hud.classList.remove('hidden');
                if (barWrap) barWrap.classList.add('hidden');
                const aliveLeft = aiOpponents.filter(b => b.alive).length;
                title.innerHTML = `<span style="color:#f97316;">BOSS RUSH • WAVE ${bossRushWave}</span>`;
                sub.textContent = `Enemies Remaining: ${aliveLeft}${bossRushWave % 3 === 0 ? ' (BOSS WAVE!)' : ''}`;
            } else if (currentMode === '1v1 Ranked Duel') {
                hud.classList.remove('hidden');
                if (barWrap) barWrap.classList.add('hidden');
                title.innerHTML = `<span style="color:#f43f5e;">1v1 RANKED DUEL • ROUND ${duelRound}</span>`;
                sub.textContent = `YOU ${duelPlayerWins} — ${duelRivalWins} RIVAL (First to 2 Wins)`;
            } else {
                hud.classList.add('hidden');
            }
        }

        function setupModeObjectives(modeName) {
            clearModeObjectives();
            modeState.blueScore = 0;
            modeState.redScore = 0;
            modeState.playerHasFlag = false;
            modeState.hillProgress = 0;
            modeState.hillOwner = 'neutral';
            modeState.kothHoldAccum = 0;

            if (!scene) return;
            if (modeName === 'Team Deathmatch') {
                clearAIOpponents();
                modeState.myTeam = (MY_CLIENT_ID.charCodeAt(MY_CLIENT_ID.length - 1) % 2 === 0) ? 'blue' : 'red';
                gameRig.root.position.set(0, 0, modeState.myTeam === 'blue' ? 58 : -58);
                spawnProtectUntil = Date.now() + 1500;
                joinGlobalOnlineServer();
                updateModeObjectiveHUD();
                showToast(`Team Deathmatch (Online) • You are on ${modeState.myTeam.toUpperCase()} Team!`);
            } else if (modeName === 'Capture the Flag') {
                clearAIOpponents();
                modeState.myTeam = (MY_CLIENT_ID.charCodeAt(MY_CLIENT_ID.length - 1) % 2 === 0) ? 'blue' : 'red';
                modeObjectiveGroup = new THREE.Group();
                scene.add(modeObjectiveGroup);
                const bluePad = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 8.0, 0.3, 28), new THREE.MeshBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.72 }));
                bluePad.position.set(0, 0.15, 82);
                const redPad = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 8.0, 0.3, 28), new THREE.MeshBasicMaterial({ color: 0xe11d48, transparent: true, opacity: 0.72 }));
                redPad.position.set(0, 0.15, -82);
                modeState.blueFlagMesh = createFlagMesh(0x38bdf8);
                modeState.blueFlagMesh.position.set(0, 0, 82);
                modeState.redFlagMesh = createFlagMesh(0xff2a5f);
                modeState.redFlagMesh.position.set(0, 0, -82);
                modeObjectiveGroup.add(bluePad, redPad, modeState.blueFlagMesh, modeState.redFlagMesh);

                gameRig.root.position.set(0, 0, modeState.myTeam === 'blue' ? 72 : -72);
                spawnProtectUntil = Date.now() + 1500;
                joinGlobalOnlineServer();
                updateModeObjectiveHUD();
                showToast(`Capture the Flag (Online) • You are on ${modeState.myTeam.toUpperCase()} Team!`);
            } else if (modeName === 'King of the Hill') {
                clearAIOpponents();
                modeState.kothEndTime = Date.now() + 5 * 60 * 1000; // 5 minutes
                modeObjectiveGroup = new THREE.Group();
                scene.add(modeObjectiveGroup);
                modeState.hillRingMat = new THREE.MeshBasicMaterial({ color: 0xffd02b, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
                const hillZone = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 4.5, 36, 1, true), modeState.hillRingMat);
                hillZone.position.set(0, 2.25, 0);
                const hillFloor = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 0.25, 36), new THREE.MeshBasicMaterial({ color: 0xffd02b, transparent: true, opacity: 0.25 }));
                hillFloor.position.set(0, 0.14, 0);
                modeState.hillMesh = hillZone;
                modeObjectiveGroup.add(hillZone, hillFloor);

                const sp = getSafeRespawnPoint();
                gameRig.root.position.set(sp.x, 0, sp.z);
                spawnProtectUntil = Date.now() + 1500;
                joinGlobalOnlineServer();
                updateModeObjectiveHUD();
            }
        }

        let lastOnlineAIMap = '';
        function spinInvisibleAIMapWheel() {
            const maps = ['dojo', 'cyber', 'lava', 'sky'];
            const pool = maps.filter(m => m !== lastOnlineAIMap);
            // Invisible weighted spin simulation (random rotational velocity landing on a slice)
            const spinSteps = 18 + Math.floor(Math.random() * 24);
            let idx = Math.floor(Math.random() * pool.length);
            for (let s = 0; s < spinSteps; s++) {
                idx = (idx + 1) % pool.length;
            }
            const picked = pool[idx] || maps[0];
            lastOnlineAIMap = picked;
            applyArenaTheme(picked);
            const mapNames = { dojo: 'Neon Dojo', cyber: 'Cyber Rooftop', lava: 'Lava Pit', sky: 'Sky Temple' };
            showToast(`AI Selected Arena: ${mapNames[picked] || picked}`);
            return picked;
        }

        function startGame(modeName) {
            currentMode = modeName || 'Quick Match';
            if (typeof ONLINE_FIXED_ARENA_MODES !== 'undefined' && ONLINE_FIXED_ARENA_MODES.has(currentMode)) {
                spinInvisibleAIMapWheel();
            }
            playerMaxHP = 250;
            playerHP = playerMaxHP;
            ultimateCharge = 0;
            updateUltimateUI();
            playerLives = PLAYER_MAX_LIVES;
            playerHealTimer = 0;
            practiceKOs = 0;
            matchDamageDealt = 0;
            matchBestCombo = 0;
            matchShotsFired = 0;
            matchShotsHit = 0;
            if (typeof updateAccuracyHUD === 'function') updateAccuracyHUD();
            killstreakCount = 0;
            startBattleMusic();
            const topNavBar = document.getElementById('top-nav-bar');
            if (topNavBar) topNavBar.classList.add('hidden');
            document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
            document.getElementById('hud').classList.remove('hidden');
            document.getElementById('crosshair').classList.toggle('hidden', gameSettings && gameSettings.crosshair === 'hidden');
            applySettingsLive();
            const ab = document.getElementById('ability-bar');
            if (ab) ab.classList.remove('hidden');
            const wh = document.getElementById('weapon-hotbar');
            if (wh) wh.classList.remove('hidden');
            if (typeof updateWeaponHotbarUI === 'function') updateWeaponHotbarUI();
            specialCooldownEnd.q = 0;
            specialCooldownEnd.e = 0;
            forceFieldUntil = 0;
            forceFieldCooldownEnd = 0;
            if (playerForceFieldMesh) playerForceFieldMesh.visible = false;
            updateSpecialBarUI();
            document.getElementById('hud-mode').textContent = currentMode;
            updateLoadoutSummary();
            updatePracticeHUD();
            resetAmmo();
            if (typeof stopSpectating === 'function') stopSpectating();
            isFiring = false;
            optionsOpen = false;
            gameActive = true;
            currentScreen = 'game';
            resetInputState();
            updateMobileControlsVisibility();

            if (typeof THREE === 'undefined') {
                logStatus(`Started ${currentMode} (Three.js CDN did not load)`);
                return;
            }

            if (!renderer) {
                init3DWorld();
            } else {
                applyLoadoutToRig(gameRig, playerState.equipped);
            }
            gameRig.root.position.set(0, 0, 0);
            gameRig.root.rotation.y = 0;
            gameRig.leftLeg.rotation.z = 0;
            gameRig.rightLeg.rotation.z = 0;
            if (titleRivalRig) titleRivalRig.root.visible = false;
            velocityY = 0;
            isGrounded = true;
            targetRotation = 0;
            targetPitch = 0;

            if (currentMode === 'Practice Range') {
                clearModeObjectives();
                leaveGlobalOnlineServer();
                spawnPracticeAIOpponents();
            } else if (currentMode === 'Boss Rush') {
                clearModeObjectives();
                leaveGlobalOnlineServer();
                startBossRushWave(1);
            } else if (currentMode === '1v1 Ranked Duel') {
                clearModeObjectives();
                leaveGlobalOnlineServer();
                duelPlayerWins = 0; duelRivalWins = 0;
                startRankedDuelRound(1);
            } else if (currentMode === 'Online Practice') {
                clearModeObjectives();
                spawnPracticeAIOpponents();
                const sp = getSafeRespawnPoint();
                gameRig.root.position.set(sp.x, 0, sp.z);
                spawnProtectUntil = Date.now() + 1500;
                joinGlobalOnlineServer();
            } else if (currentMode === 'Quick Match') {
                clearModeObjectives();
                clearAIOpponents();
                const sp = getSafeRespawnPoint();
                gameRig.root.position.set(sp.x, 0, sp.z);
                spawnProtectUntil = Date.now() + 1500;
                joinGlobalOnlineServer();
            } else if (currentMode === 'Team Deathmatch' || currentMode === 'Capture the Flag' || currentMode === 'King of the Hill') {
                setupModeObjectives(currentMode);
            } else {
                clearModeObjectives();
                clearAIOpponents();
                leaveGlobalOnlineServer();
            }
            requestGamePointerLock();
        }

        function spawnDustPuff(x, z, baseY = 0) {
            if (!scene) return;
            if (!_sharedPuffGeo) _sharedPuffGeo = new THREE.SphereGeometry(0.38, 8, 8);
            const puffMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78 });
            const puff = new THREE.Mesh(_sharedPuffGeo, puffMat);
            puff.position.set(x + (Math.random() - 0.5) * 0.9, baseY + 0.35, z + (Math.random() - 0.5) * 0.9);
            puff.userData = {
                life: 1.0,
                vy: 0.045 + Math.random() * 0.03,
                vx: (Math.random() - 0.5) * 0.04,
                vz: (Math.random() - 0.5) * 0.04
            };
            scene.add(puff);
            dustPuffs.push(puff);
        }

        let healthChests = [];

        function playChestOpenSfx() {
            if (typeof gameSettings !== 'undefined' && !gameSettings.sfx) return;
            try {
                const ctx = getAudioCtx();
                const now = ctx.currentTime;
                // 1. Metallic latch click + wooden knock
                const click = ctx.createBufferSource();
                click.buffer = getNoiseBuffer();
                const hp = ctx.createBiquadFilter();
                hp.type = 'bandpass';
                hp.frequency.setValueAtTime(1900, now);
                hp.Q.value = 3.0;
                const cGain = ctx.createGain();
                cGain.gain.setValueAtTime(0.24, now);
                cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
                click.connect(hp);
                hp.connect(cGain);
                cGain.connect(ctx.destination);
                click.start(now);
                click.stop(now + 0.05);

                const knock = ctx.createOscillator();
                const kGain = ctx.createGain();
                knock.type = 'sine';
                knock.frequency.setValueAtTime(210, now + 0.02);
                knock.frequency.exponentialRampToValueAtTime(95, now + 0.11);
                kGain.gain.setValueAtTime(0.22, now + 0.02);
                kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
                knock.connect(kGain);
                kGain.connect(ctx.destination);
                knock.start(now + 0.02);
                knock.stop(now + 0.13);

                // 2. Soft harmonic heal/shield shimmer
                [523.25, 783.99, 1046.5].forEach((freq, i) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(freq, now + 0.06 + i * 0.05);
                    gain.gain.setValueAtTime(0.08, now + 0.06 + i * 0.05);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34 + i * 0.05);
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(now + 0.06 + i * 0.05);
                    osc.stop(now + 0.36 + i * 0.05);
                });
            } catch {}
        }

        function buildHealthChests() {
            healthChests = [];
            if (!scene) return;
            const chestMat = makeToonMat(0x7c3f18);
            const goldMat = makeToonMat(0xffd02b, 0xffa000, 0.35);
            const healthMat = makeToonMat(0x22c55e, 0x00ff88, 0.75);

            const coords = [
                [0, -48], [0, 48], [-48, 0], [48, 0],
                [-65, -65], [65, -65], [-65, 65], [65, 65],
                [-115, 0], [115, 0], [0, -115], [0, 115]
            ];
            coords.forEach(([cx, cz]) => {
                const group = new THREE.Group();
                group.position.set(cx, 0, cz);

                // Base wooden/gold chest box
                const base = addAnimeEdges(new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.35, 1.75), chestMat));
                base.position.y = 0.68;
                base.castShadow = true;
                base.receiveShadow = true;
                const trim = addAnimeEdges(new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.24, 1.88), goldMat));
                trim.position.y = 1.28;
                const clasp = addAnimeEdges(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.22), goldMat));
                clasp.position.set(0, 1.24, 0.94);

                // Hinged lid pivot at back edge
                const lidPivot = new THREE.Group();
                lidPivot.position.set(0, 1.36, -0.88);
                const lid = addAnimeEdges(new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.62, 1.78), chestMat));
                lid.position.set(0, 0.31, 0.88);
                const lidBand = addAnimeEdges(new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.18, 1.88), goldMat));
                lidBand.position.set(0, 0.56, 0.88);
                lidPivot.add(lid, lidBand);

                // Floating glowing emerald "+" health crystal above closed chest
                const beacon = new THREE.Group();
                beacon.position.set(0, 3.1, 0);
                const vBar = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.05, 0.32), healthMat), 1.12);
                const hBar = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.32, 0.32), healthMat), 1.12);
                beacon.add(vBar, hBar);

                group.add(base, trim, clasp, lidPivot, beacon);
                scene.add(group);

                healthChests.push({
                    group,
                    lidPivot,
                    beacon,
                    x: cx,
                    z: cz,
                    opened: false,
                    respawnAt: 0
                });
            });
        }

        function findNearestClosedChest() {
            if (!gameRig || healthChests.length === 0) return null;
            const p = gameRig.root.position;
            let best = null, bestD = 8.2;
            for (let i = 0; i < healthChests.length; i++) {
                const ch = healthChests[i];
                if (ch.opened) continue;
                const d = Math.hypot(p.x - ch.x, p.z - ch.z);
                if (d < bestD) {
                    bestD = d;
                    best = ch;
                }
            }
            return best;
        }

        function tryOpenNearbyChest() {
            if (!gameActive || !gameRig) return false;
            const ch = findNearestClosedChest();
            if (!ch) return false;

            ch.opened = true;
            ch.respawnAt = Date.now() + 20000; // Respawns after 20s
            ch.beacon.visible = false;

            const before = playerHP;
            playerHP = Math.min(playerMaxHP, playerHP + 100);
            const gained = Math.round(playerHP - before);
            updatePracticeHUD();
            playChestOpenSfx();
            spawnImpactSparks(new THREE.Vector3(ch.x, 2.2, ch.z), 0x22c55e);
            spawnImpactSparks(new THREE.Vector3(ch.x, 2.4, ch.z), 0xffd02b);
            showToast(gained > 0 ? `Opened Health Chest! +${gained} HP` : 'Opened Health Chest! (HP Full)');
            return true;
        }

        function updateHealthChests() {
            if (healthChests.length === 0) return;
            const now = Date.now();
            healthChests.forEach(ch => {
                if (ch.opened && now >= ch.respawnAt) {
                    ch.opened = false;
                    ch.beacon.visible = true;
                }
                const targetLid = ch.opened ? -1.45 : 0;
                ch.lidPivot.rotation.x += (targetLid - ch.lidPivot.rotation.x) * 0.18;
                if (!ch.opened && ch.beacon) {
                    ch.beacon.rotation.y += 0.04;
                    ch.beacon.position.y = 3.05 + Math.sin(animationTime * 2.2 + ch.x) * 0.28;
                }
            });

            const promptEl = document.getElementById('chest-prompt');
            if (promptEl) {
                const near = gameActive ? findNearestClosedChest() : null;
                promptEl.classList.toggle('hidden', !near);
            }
        }

        const chestPromptBtn = document.getElementById('chest-prompt');
        if (chestPromptBtn) {
            chestPromptBtn.addEventListener('pointerdown', e => {
                if (e.pointerType === 'touch') lastTouchTime = Date.now();
                e.preventDefault(); e.stopPropagation();
                tryOpenNearbyChest();
            });
        }

        let selectedArenaTheme = 'dojo';
        let arenaThemeRefs = null;
        let mapLayoutGroup = null;
        let arenaLavaZones = [];
        let lastLavaBurnAt = 0;
        let arenaJumpPads = [];
        let arenaBarrels = [];
        const ARENA_THEMES = {
            dojo:  { top: 0x38bdf8, mid: 0x93c5fd, bot: 0xffe4e6, fog: 0xe0f2fe, ground: 0xf5e6c8, ring1: 0xe11d48, ring2: 0xf59e0b, ring3: 0x1e293b, wall: 0xfef3c7, pillar: 0xfffbeb, sun: 0xfde047 },
            cyber: { top: 0x1e1b4b, mid: 0x4338ca, bot: 0xec4899, fog: 0x312e81, ground: 0x1e293b, ring1: 0x00f5d4, ring2: 0xf43f5e, ring3: 0xfacc15, wall: 0x312e81, pillar: 0x4f46e5, sun: 0xf472b6 },
            lava:  { top: 0x7c2d12, mid: 0xea580c, bot: 0xfbbf24, fog: 0x9a3412, ground: 0x292524, ring1: 0xf97316, ring2: 0xfacc15, ring3: 0xdc2626, wall: 0x44403c, pillar: 0x57534e, sun: 0xfef08a },
            sky:   { top: 0x0284c7, mid: 0x7dd3fc, bot: 0xfef9c3, fog: 0xe0f2fe, ground: 0xf0f9ff, ring1: 0xf59e0b, ring2: 0x0ea5e9, ring3: 0x6366f1, wall: 0xe0f2fe, pillar: 0xffffff, sun: 0xfef08a },
            frost: { top: 0x0369a1, mid: 0x67e8f9, bot: 0xe0f2fe, fog: 0xcffafe, ground: 0xe0f2fe, ring1: 0x06b6d4, ring2: 0x2563eb, ring3: 0x38bdf8, wall: 0xbae6fd, pillar: 0xe0f2fe, sun: 0xffffff }
        };

        function rebuildArenaLayout(themeId) {
            if (!scene || !arenaThemeRefs) return;
            if (mapLayoutGroup) scene.remove(mapLayoutGroup);
            mapLayoutGroup = new THREE.Group();
            scene.add(mapLayoutGroup);
            arenaColliders = [];
            arenaLavaZones = [];
            destructibleBlocks = [];

            const addSolidBox = (x, y, z, w, h, d, bodyCol, capMat, destructible = false) => {
                const colObj = {
                    minX: x - w / 2, maxX: x + w / 2,
                    minY: y, maxY: y + h + 0.25,
                    minZ: z - d / 2, maxZ: z + d / 2
                };
                arenaColliders.push(colObj);
                let box = null, cap = null;
                const crateWoodFrame = makeToonMat(themeId === 'dojo' ? 0xd97706 : (bodyCol || 0xd97706));
                const crateWoodCore = makeToonMat(themeId === 'dojo' ? 0xf59e0b : (bodyCol || 0xf59e0b));
                const platMat = makeToonMat(bodyCol || 0x4c5f98);
                const inkTrimMat = makeToonMat(0x18181b);

                if (destructible && Math.max(w, d) <= 13) {
                    // Sculpted 3D Sketched Cartoon Crate in rich colored cartoon timber + crisp black ink edges!
                    const crate = new THREE.Group();
                    crate.position.set(x, y + h / 2, z);
                    const core = addAnimeEdges(new THREE.Mesh(new THREE.BoxGeometry(w * 0.90, h * 0.90, d * 0.90), crateWoodCore));
                    core.castShadow = true; core.receiveShadow = true;
                    crate.add(core);

                    const postT = Math.max(0.32, Math.min(w, d) * 0.11);
                    // 4 vertical corner beams
                    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
                        const post = addAnimeEdges(new THREE.Mesh(new THREE.BoxGeometry(postT, h, postT), crateWoodFrame));
                        post.position.set(sx * (w * 0.5 - postT * 0.45), 0, sz * (d * 0.5 - postT * 0.45));
                        crate.add(post);
                    });
                    // Top & bottom perimeter rails
                    [-1, 1].forEach(sy => {
                        const railX1 = addAnimeEdges(new THREE.Mesh(new THREE.BoxGeometry(w, postT, postT), crateWoodFrame));
                        railX1.position.set(0, sy * (h * 0.5 - postT * 0.45), d * 0.5 - postT * 0.45);
                        const railX2 = railX1.clone(); railX2.position.z = -(d * 0.5 - postT * 0.45);
                        const railZ1 = addAnimeEdges(new THREE.Mesh(new THREE.BoxGeometry(postT, postT, d), crateWoodFrame));
                        railZ1.position.set(w * 0.5 - postT * 0.45, sy * (h * 0.5 - postT * 0.45), 0);
                        const railZ2 = railZ1.clone(); railZ2.position.x = -(w * 0.5 - postT * 0.45);
                        crate.add(railX1, railX2, railZ1, railZ2);
                    });
                    // Sculpted diagonal plank brace on front & back faces
                    const diagLen = Math.hypot(w * 0.82, h * 0.82);
                    const diagAng = Math.atan2(h * 0.82, w * 0.82);
                    [-1, 1].forEach(sz => {
                        const brace = addAnimeEdges(new THREE.Mesh(new THREE.BoxGeometry(diagLen, postT * 0.85, postT * 0.55), crateWoodFrame));
                        brace.position.set(0, 0, sz * (d * 0.46));
                        brace.rotation.z = sz * diagAng;
                        crate.add(brace);
                    });
                    mapLayoutGroup.add(crate);
                    box = crate;
                } else {
                    // Sculpted 3D Sketched Platform in vibrant arena color with stepped plinth & crisp ink cornice!
                    const plat = new THREE.Group();
                    plat.position.set(x, y + h / 2, z);
                    const mainBody = addAnimeEdges(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), platMat));
                    mainBody.castShadow = true; mainBody.receiveShadow = true;
                    plat.add(mainBody);
                    if (h >= 1.5) {
                        const plinth = addAnimeEdges(new THREE.Mesh(new THREE.BoxGeometry(w + 0.55, Math.min(0.65, h * 0.25), d + 0.55), inkTrimMat));
                        plinth.position.y = -h * 0.5 + Math.min(0.32, h * 0.125);
                        plat.add(plinth);
                    }
                    mapLayoutGroup.add(plat);
                    box = plat;
                    if (capMat) {
                        cap = addAnimeEdges(new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.28, d + 0.35), capMat));
                        cap.position.set(x, y + h + 0.14, z);
                        mapLayoutGroup.add(cap);
                    }
                }
                if (destructible) {
                    destructibleBlocks.push({
                        box, cap, collider: colObj,
                        pos: new THREE.Vector3(x, y, z),
                        hp: 160, maxHp: 160, alive: true, cracked: false
                    });
                }
            };

            const r1 = arenaThemeRefs.ring1Mat, r2 = arenaThemeRefs.ring2Mat, r3 = arenaThemeRefs.ring3Mat;

            if (themeId === 'cyber') {
                // CYBER ROOFTOP: Tall Neon Penthouses + Elevated Skybridges + Hologram Monoliths!
                const roofCol = 0x1e1b4b;
                // 4 Corner Rooftop Penthouses (tall platforms you can jump-pad onto)
                [[-52, -52], [52, -52], [-52, 52], [52, 52]].forEach(([px, pz], idx) => {
                    addSolidBox(px, 0, pz, 18, 7.2, 18, roofCol, idx % 2 === 0 ? r1 : r2);
                    // Glowing holo billboard spire on roof
                    const spire = addAnimeEdges(new THREE.Mesh(new THREE.BoxGeometry(2.4, 14, 2.4), makeDoodleBoxMat()));
                    spire.position.set(px, 14.2, pz);
                    mapLayoutGroup.add(spire);
                });
                // Elevated Skybridges connecting north-south and east-west penthouses
                addSolidBox(0, 6.2, -52, 86, 1.0, 6.5, 0x312e81, r1);
                addSolidBox(0, 6.2, 52, 86, 1.0, 6.5, 0x312e81, r2);
                addSolidBox(-52, 6.2, 0, 6.5, 1.0, 86, 0x312e81, r3);
                addSolidBox(52, 6.2, 0, 6.5, 1.0, 86, 0x312e81, r3);
                // Central Helipad Deck + AC Unit Cover
                addSolidBox(0, 0, 0, 20, 1.2, 20, 0x1e293b, r1);
                [[-22, 0], [22, 0], [0, -22], [0, 22]].forEach(([ax, az]) => {
                    addSolidBox(ax, 0, az, 6.5, 3.2, 6.5, 0x334155, r2, true);
                });
            } else if (themeId === 'sky') {
                // SKY TEMPLE: Floating Marble Sanctuary Islands + Golden Sky-Bridges + Celestial Obelisks!
                addSolidBox(0, 0, 0, 28, 2.2, 28, 0xf8fafc, r1);
                [[-44, -44], [44, -44], [-44, 44], [44, 44]].forEach(([sx, sz]) => {
                    addSolidBox(sx, 0, sz, 20, 5.2, 20, 0xe2e8f0, r1);
                    const obelisk = addAnimeEdges(new THREE.Mesh(new THREE.ConeGeometry(2.6, 15, 4), makeDoodleBoxMat()));
                    obelisk.position.set(sx, 12.7, sz);
                    mapLayoutGroup.add(obelisk);
                });
                // Golden Sky-Bridges
                addSolidBox(0, 4.2, -44, 70, 0.9, 6.0, 0xfef3c7, r1);
                addSolidBox(0, 4.2,  44, 70, 0.9, 6.0, 0xfef3c7, r1);
                addSolidBox(-44, 4.2, 0, 6.0, 0.9, 70, 0xfef3c7, r2);
                addSolidBox( 44, 4.2, 0, 6.0, 0.9, 70, 0xfef3c7, r2);
                [[-22, -22], [22, -22], [-22, 22], [22, 22]].forEach(([cx, cz]) => {
                    addSolidBox(cx, 0, cz, 5.5, 3.5, 5.5, 0xf1f5f9, r3, true);
                });
            } else if (themeId === 'frost') {
                // FROST CITADEL: Crystalline Ice Spires + Glacial Battlements + Frozen Keep!
                addSolidBox(0, 0, 0, 22, 1.5, 22, 0xbae6fd, r1);
                [[-42, 0], [42, 0], [0, -42], [0, 42]].forEach(([fx, fz]) => {
                    addSolidBox(fx, 0, fz, 18, 5.6, 10, 0x0284c7, r2);
                    const crystal = addAnimeEdges(new THREE.Mesh(new THREE.OctahedronGeometry(3.8, 0), makeDoodleBoxMat()));
                    crystal.position.set(fx, 9.6, fz);
                    mapLayoutGroup.add(crystal);
                });
                [[-30, -30], [30, -30], [-30, 30], [30, 30]].forEach(([ix, iz]) => {
                    addSolidBox(ix, 0, iz, 7.0, 4.2, 7.0, 0x38bdf8, r3, true);
                });
            } else if (themeId === 'lava') {
                // LAVA PIT: Molten Lava Hazard Pools + Obsidian Spires + Raised Center Caldera Bridge!
                const obsCol = 0x261717;
                // 4 Molten Lava Hazard Pools (step in = burn damage!)
                const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff4500 });
                const lavaGlowMat = new THREE.MeshBasicMaterial({ color: 0xffd02b, transparent: true, opacity: 0.7 });
                [[-36, -36, 18], [36, -36, 18], [-36, 36, 18], [36, 36, 18]].forEach(([lx, lz, rad]) => {
                    const pool = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 0.25, 24), lavaMat);
                    pool.position.set(lx, 0.14, lz);
                    const inner = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.65, rad * 0.65, 0.28, 20), lavaGlowMat);
                    inner.position.set(lx, 0.17, lz);
                    mapLayoutGroup.add(pool, inner);
                    arenaLavaZones.push({ x: lx, z: lz, radius: rad });
                });
                // Central Raised Volcanic Island + 4 Stone Bridges
                addSolidBox(0, 0, 0, 24, 3.2, 24, obsCol, r1);
                addSolidBox(0, 0, -26, 8, 2.2, 28, obsCol, r3);
                addSolidBox(0, 0, 26, 8, 2.2, 28, obsCol, r3);
                addSolidBox(-26, 0, 0, 28, 2.2, 8, obsCol, r3);
                addSolidBox(26, 0, 0, 28, 2.2, 8, obsCol, r3);
                // 8 Jagged Obsidian Rock Spires
                [[-72, -18], [72, 18], [-18, 72], [18, -72], [-88, -88], [88, -88], [-88, 88], [88, 88]].forEach(([sx, sz]) => {
                    // Real modeled .glb rock spire instead of ConeGeometry!
                    placeGLBProp('assets/models/rocks-large.glb', mapLayoutGroup, [sx, 0, sz], 9.5, sx * 0.1, true);
                    arenaColliders.push({ minX: sx - 5, maxX: sx + 5, minY: 0, maxY: 16, minZ: sz - 5, maxZ: sz + 5 });
                });
            } else {
                // NEON DOJO: Center Pagoda Stage + 4 Torii Gate Arches + Flanking Dojo Walls!
                const dojoCol = 0x4c5f98;
                // Center Dojo Pagoda Platform
                addSolidBox(0, 0, 0, 18, 2.2, 18, 0x3b4d82, r1);
                // 4 Sculpted 3D Vibrant Sketched Japanese Torii Gates (crimson columns, golden plaque, curved Kasagi roof!)
                [[0, -40, 0], [0, 40, 0], [-40, 0, Math.PI / 2], [40, 0, Math.PI / 2]].forEach(([tx, tz, ry]) => {
                    const torii = new THREE.Group();
                    const wMat = makeToonMat(0xe11d48);
                    const redMat = makeToonMat(0x18181b);
                    const goldMat = makeToonMat(0xfbbf24);
                    const inkMat = makeToonMat(0x141418);

                    [-7.5, 7.5].forEach(ox => {
                        // Sculpted stone pedestal plinth
                        const plinth = addAnimeEdges(new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.75, 1.9, 20), inkMat));
                        plinth.position.set(ox, 0.95, 0);
                        // Tapered smooth crimson column leaning subtly inward
                        const col = addAnimeEdges(new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.24, 12.6, 24), wMat));
                        col.position.set(ox * 0.97, 7.2, 0);
                        col.rotation.z = ox < 0 ? -0.04 : 0.04;
                        // Column collar ring
                        const collar = addAnimeEdges(new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.28, 0.55, 20), goldMat));
                        collar.position.set(ox * 0.95, 12.6, 0);
                        torii.add(plinth, col, collar);
                    });

                    // Lower Nuki crossbeam + center Gakuzuka plaque tablet
                    const beamMid = addAnimeEdges(new THREE.Mesh(new THREE.BoxGeometry(19.2, 1.05, 1.5), wMat));
                    beamMid.position.set(0, 10.6, 0);
                    const plaque = addAnimeEdges(new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.3, 1.75), inkMat));
                    plaque.position.set(0, 11.9, 0);
                    const plaqueInner = addAnimeEdges(new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.6, 1.85), goldMat));
                    plaqueInner.position.set(0, 11.9, 0);

                    // Sculpted curved upturned 3-piece Kasagi roof beam (white underside + crimson top cap!)
                    const roofCenter = addAnimeEdges(new THREE.Mesh(new THREE.BoxGeometry(15.6, 1.35, 2.3), wMat));
                    roofCenter.position.set(0, 13.3, 0);
                    const roofCapCenter = addAnimeEdges(new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.72, 2.55), redMat));
                    roofCapCenter.position.set(0, 14.25, 0);
                    [-1, 1].forEach(s => {
                        const wing = addAnimeEdges(new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.25, 2.3), wMat));
                        wing.position.set(s * 9.5, 13.9, 0);
                        wing.rotation.z = s * 0.24;
                        const wingCap = addAnimeEdges(new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.68, 2.55), redMat));
                        wingCap.position.set(s * 9.6, 14.8, 0);
                        wingCap.rotation.z = s * 0.24;
                        torii.add(wing, wingCap);
                    });

                    torii.add(beamMid, plaque, plaqueInner, roofCenter, roofCapCenter);
                    torii.position.set(tx, 0, tz);
                    torii.rotation.y = ry;
                    mapLayoutGroup.add(torii);
                    const cosR = Math.cos(ry), sinR = Math.sin(ry);
                    [-7.5, 7.5].forEach(ox => {
                        const wx = tx + ox * cosR;
                        const wz = tz - ox * sinR;
                        arenaColliders.push({ minX: wx - 1.5, maxX: wx + 1.5, minY: 0, maxY: 14.0, minZ: wz - 1.5, maxZ: wz + 1.5 });
                    });
                });
                // Inner Combat Cover & Outer Dojo Training Fortresses
                [
                    [-20, -20, 5.5, 3.4, 5.5, r1], [20, -20, 5.5, 3.4, 5.5, r2],
                    [-20, 20, 5.5, 3.4, 5.5, r2], [20, 20, 5.5, 3.4, 5.5, r1],
                    [-75, -75, 12, 4.5, 12, r1], [75, -75, 12, 4.5, 12, r2],
                    [-75, 75, 12, 4.5, 12, r2], [75, 75, 12, 4.5, 12, r1],
                    [-75, -28, 6, 3.2, 16, r3], [75, 28, 6, 3.2, 16, r3],
                    [-28, 75, 16, 3.2, 6, r1], [28, -75, 16, 3.2, 6, r2]
                ].forEach(([cx, cz, cw, ch, cd, mat]) => addSolidBox(cx, 0, cz, cw, ch, cd, dojoCol, mat, true));
            }
        }

        function applyArenaTheme(themeId) {
            selectedArenaTheme = ARENA_THEMES[themeId] ? themeId : 'dojo';
            const t = ARENA_THEMES[selectedArenaTheme];
            if (!arenaThemeRefs) return;
            arenaThemeRefs.skyMat.uniforms.topColor.value.setHex(t.top);
            arenaThemeRefs.skyMat.uniforms.midColor.value.setHex(t.mid);
            arenaThemeRefs.skyMat.uniforms.bottomColor.value.setHex(t.bot);
            if (scene && scene.fog) scene.fog.color.setHex(t.fog);
            if (scene) scene.background = new THREE.Color(t.mid);
            arenaThemeRefs.groundMat.color.setHex(t.ground);
            arenaThemeRefs.ring1Mat.color.setHex(t.ring1);
            arenaThemeRefs.ring2Mat.color.setHex(t.ring2);
            arenaThemeRefs.ring3Mat.color.setHex(t.ring3);
            arenaThemeRefs.wallMat.color.setHex(t.wall);
            arenaThemeRefs.pillarMat.color.setHex(t.pillar);
            arenaThemeRefs.sunMat.color.setHex(t.sun);
            rebuildArenaLayout(selectedArenaTheme);
        }

        function detonateBarrel(barrel) {
            if (!barrel || !barrel.alive) return;
            barrel.alive = false;
            barrel.respawnTimer = 720;
            barrel.mesh.visible = false;
            if (typeof trackQuestProgress === 'function') trackQuestProgress('barrels', 1);
            const pos = barrel.pos.clone();
            spawnSpecialShockwave(pos, 0xff2a5f, 14.5);
            spawnSpecialShockwave(pos, 0xffd02b, 9.5);
            spawnImpactSparks(new THREE.Vector3(pos.x, pos.y + 1.5, pos.z), 0xff6b2b);
            spawnImpactSparks(new THREE.Vector3(pos.x, pos.y + 1.5, pos.z), 0xffd02b);
            camShake = Math.max(camShake, 0.72);
            hitstopFrames = Math.max(hitstopFrames, 3);
            playHitSfx(true);
            aiOpponents.forEach(bot => {
                if (!bot.alive) return;
                const bp = bot.rig.root.position;
                const dx = bp.x - pos.x, dz = bp.z - pos.z;
                const d = Math.hypot(dx, dz) || 0.01;
                if (d < 14.5) {
                    damageAIOpponent(bot, Math.round(115 * (1 - d / 18)), (dx / d) * 1.8, (dz / d) * 1.8, false, 'Explosive Barrel');
                }
            });
            if (gameActive && gameRig) {
                const pp = gameRig.root.position;
                const d = Math.hypot(pp.x - pos.x, pp.z - pos.z);
                if (d < 10.5) {
                    damagePlayer(Math.round(32 * (1 - d / 13)), 'Explosive Barrel', 'Barrel Blast');
                }
            }
        }

        function buildArenaScenery() {
            // Vibrant Anime Sky Dome (expanded for huge 300x300 battleground!)
            const skyGeo = new THREE.SphereGeometry(460, 32, 20);
            const skyMat = new THREE.ShaderMaterial({
                side: THREE.BackSide,
                depthWrite: false,
                uniforms: {
                    topColor: { value: new THREE.Color(0x1642c8) },
                    midColor: { value: new THREE.Color(0x4bc3ff) },
                    bottomColor: { value: new THREE.Color(0xffb5d8) }
                },
                vertexShader: `
                    varying vec3 vWorldPosition;
                    void main() {
                        vec4 wp = modelMatrix * vec4(position, 1.0);
                        vWorldPosition = wp.xyz;
                        gl_Position = projectionMatrix * viewMatrix * wp;
                    }
                `,
                fragmentShader: `
                    uniform vec3 topColor;
                    uniform vec3 midColor;
                    uniform vec3 bottomColor;
                    varying vec3 vWorldPosition;
                    void main() {
                        float h = normalize(vWorldPosition).y;
                        vec3 col = mix(bottomColor, midColor, smoothstep(-0.05, 0.28, h));
                        col = mix(col, topColor, smoothstep(0.25, 0.85, h));
                        gl_FragColor = vec4(col, 1.0);
                    }
                `
            });
            scene.add(new THREE.Mesh(skyGeo, skyMat));

            // Stylized Glowing Anime Sun
            const sunMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
            const sun = new THREE.Mesh(
                new THREE.SphereGeometry(22, 24, 24),
                sunMat
            );
            sun.position.set(140, 120, -260);
            scene.add(sun);

            // Clean stark white paper sky (no procedural sphere clouds!)
            cloudsGroup = new THREE.Group();
            scene.add(cloudsGroup);

            // Pure Stark White Paper Arena Floor (zero grid lines — pure hand-drawn ink rings!)
            const groundMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
            const ground = new THREE.Mesh(
                new THREE.PlaneGeometry(310, 310),
                groundMat
            );
            ground.rotation.x = -Math.PI / 2;
            ground.receiveShadow = true;
            scene.add(ground);

            // Bold Hand-Drawn Black Ink Court Rings
            const ringCyanMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
            const ringRedMat = new THREE.MeshBasicMaterial({ color: 0x222222 });
            const ringGoldMat = new THREE.MeshBasicMaterial({ color: 0x111111 });

            const centerRing = new THREE.Mesh(new THREE.TorusGeometry(8.5, 0.20, 10, 48), ringCyanMat);
            centerRing.rotation.x = Math.PI / 2;
            centerRing.position.y = 0.08;
            scene.add(centerRing);

            const midRing = new THREE.Mesh(new THREE.TorusGeometry(45, 0.24, 10, 80), ringRedMat);
            midRing.rotation.x = Math.PI / 2;
            midRing.position.y = 0.07;
            scene.add(midRing);

            const outerRing = new THREE.Mesh(new THREE.TorusGeometry(98, 0.28, 10, 96), ringGoldMat);
            outerRing.rotation.x = Math.PI / 2;
            outerRing.position.y = 0.07;
            scene.add(outerRing);

            // Pure White Hand-Doodled Perimeter Arena Walls (300x300!)
            const wallMat = makeDoodleBoxMat();
            const wallSpecs = [
                { x: 0, z: -150, w: 300, d: 3.0, trim: ringCyanMat },
                { x: 0, z: 150, w: 300, d: 3.0, trim: ringRedMat },
                { x: -150, z: 0, w: 3.0, d: 300, trim: ringCyanMat },
                { x: 150, z: 0, w: 3.0, d: 300, trim: ringRedMat }
            ];
            wallSpecs.forEach(ws => {
                const wall = addAnimeEdges(new THREE.Mesh(new THREE.BoxGeometry(ws.w, 10, ws.d), wallMat));
                wall.position.set(ws.x, 5, ws.z);
                wall.receiveShadow = true;
                wall.castShadow = true;
                scene.add(wall);

                const trim = addAnimeEdges(new THREE.Mesh(new THREE.BoxGeometry(ws.w, 0.45, ws.d + 0.25), ws.trim));
                trim.position.set(ws.x, 10.2, ws.z);
                scene.add(trim);
            });

            // 8 Sculpted 3D Vibrant Sketched Pagoda Watch-Pillars around the perimeter!
            const pillarMat = makeDoodleBoxMat();
            const pillarRoofMat = makeToonMat(0xe11d48);
            const pillarGoldMat = makeToonMat(0xfbbf24);
            const pillarInkMat = makeToonMat(0x141418);
            [
                [-144, -144], [144, -144], [-144, 144], [144, 144],
                [0, -144], [0, 144], [-144, 0], [144, 0]
            ].forEach(([px, pz]) => {
                const pGrp = new THREE.Group();
                const baseStep = addAnimeEdges(new THREE.Mesh(new THREE.BoxGeometry(10.4, 2.6, 10.4), pillarInkMat));
                baseStep.position.y = 1.3;
                const shaft = addAnimeEdges(new THREE.Mesh(new THREE.CylinderGeometry(2.9, 3.7, 20, 8), pillarMat));
                shaft.position.y = 12.6;
                const lowerEave = addAnimeEdges(new THREE.Mesh(new THREE.ConeGeometry(7.8, 3.2, 4), pillarRoofMat));
                lowerEave.rotation.y = Math.PI / 4; lowerEave.position.y = 23.6;
                const roofTrim = addAnimeEdges(new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.7, 11.4), pillarInkMat));
                roofTrim.position.y = 22.1;
                const upperEave = addAnimeEdges(new THREE.Mesh(new THREE.ConeGeometry(5.2, 3.6, 4), pillarRoofMat));
                upperEave.rotation.y = Math.PI / 4; upperEave.position.y = 26.8;
                const spire = addAnimeEdges(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.55, 3.4, 10), pillarGoldMat));
                spire.position.y = 29.8;
                pGrp.add(baseStep, shaft, roofTrim, lowerEave, upperEave, spire);
                pGrp.position.set(px, 0, pz);
                scene.add(pGrp);
            });

            // Map-specific cover, skybridges, lava pools, and torii arches are built dynamically by rebuildArenaLayout()!
            buildHealthChests();

            // Store themeable material refs & apply active arena theme
            arenaThemeRefs = {
                skyMat,
                sunMat,
                groundMat,
                ring1Mat: ringCyanMat,
                ring2Mat: ringRedMat,
                ring3Mat: ringGoldMat,
                wallMat,
                pillarMat
            };
            applyArenaTheme(selectedArenaTheme);

            // 6 Glowing Jump Pads
            arenaJumpPads = [];
            [[-45, 0], [45, 0], [0, -45], [0, 45], [-75, -75], [75, 75]].forEach(([jx, jz]) => {
                const padGrp = new THREE.Group();
                const baseDisc = new THREE.Mesh(
                    new THREE.CylinderGeometry(3.0, 3.3, 0.32, 20),
                    new THREE.MeshBasicMaterial({ color: 0x0f172a })
                );
                const glowRing = new THREE.Mesh(
                    new THREE.TorusGeometry(2.6, 0.22, 8, 28),
                    new THREE.MeshBasicMaterial({ color: 0x00f5d4 })
                );
                glowRing.rotation.x = Math.PI / 2;
                glowRing.position.y = 0.22;
                const floatRing = new THREE.Mesh(
                    new THREE.TorusGeometry(1.7, 0.14, 8, 24),
                    new THREE.MeshBasicMaterial({ color: 0xffd02b, transparent: true, opacity: 0.85 })
                );
                floatRing.rotation.x = Math.PI / 2;
                floatRing.position.y = 0.85;
                padGrp.add(baseDisc, glowRing, floatRing);
                padGrp.position.set(jx, 0.16, jz);
                scene.add(padGrp);
                arenaJumpPads.push({ x: jx, z: jz, floatRing, cdUntil: 0 });
            });

            // 8 Sculpted 3D Bulging Cartoon Explosive Barrels (LatheGeometry curved belly + iron hoops!)
            arenaBarrels = [];
            const barrelPts = [
                new THREE.Vector2(0.01, -1.42),
                new THREE.Vector2(1.02, -1.42),
                new THREE.Vector2(1.16, -0.85),
                new THREE.Vector2(1.26, 0.0),
                new THREE.Vector2(1.16, 0.85),
                new THREE.Vector2(1.02, 1.42),
                new THREE.Vector2(0.88, 1.42),
                new THREE.Vector2(0.88, 1.28),
                new THREE.Vector2(0.01, 1.28)
            ];
            const barrelLatheGeo = new THREE.LatheGeometry(barrelPts, 28);
            const barrelHoopMat = makeToonMat(0x18181b);
            [[-22, -22], [22, -22], [-22, 22], [22, 22], [-58, 18], [58, -18], [18, 58], [-18, -58]].forEach(([bx, bz]) => {
                const brGrp = new THREE.Group();
                const body = addAnimeOutline(new THREE.Mesh(barrelLatheGeo, makeToonMat(0xe11d48)), 1.04);
                const stripe = new THREE.Mesh(
                    new THREE.CylinderGeometry(1.27, 1.27, 0.52, 28, 1, true),
                    makeToonMat(0xffd02b)
                );
                const hoopTop = new THREE.Mesh(new THREE.TorusGeometry(1.14, 0.075, 10, 28), barrelHoopMat);
                hoopTop.rotation.x = Math.PI / 2; hoopTop.position.y = 0.88;
                const hoopBot = hoopTop.clone(); hoopBot.position.y = -0.88;
                brGrp.add(body, stripe, hoopTop, hoopBot);
                brGrp.position.set(bx, 1.42, bz);
                scene.add(brGrp);
                arenaBarrels.push({
                    mesh: brGrp,
                    pos: new THREE.Vector3(bx, 0, bz),
                    alive: true,
                    respawnTimer: 0
                });
            });

            // Floating Anime Sparkles / Petals in Sky
            const pCount = 320;
            const positions = new Float32Array(pCount * 3);
            for (let i = 0; i < pCount; i++) {
                positions[i * 3] = (Math.random() - 0.5) * 300;
                positions[i * 3 + 1] = 2 + Math.random() * 55;
                positions[i * 3 + 2] = (Math.random() - 0.5) * 300;
            }
            const pGeo = new THREE.BufferGeometry();
            pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            const pMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.55, transparent: true, opacity: 0.75 });
            skyParticles = new THREE.Points(pGeo, pMat);
            scene.add(skyParticles);
        }

        function init3DWorld() {
            if (typeof THREE === 'undefined' || renderer) return;
            const container = document.getElementById('canvas-container');
            scene = new THREE.Scene();
            scene.background = new THREE.Color(0xffffff);
            scene.fog = new THREE.FogExp2(0x6ba8e8, 0.0018);

            const isSmallMobile = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) && Math.min(window.innerWidth, window.innerHeight) < 900;
            camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, isSmallMobile ? 520 : 680);
            renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
            renderer.setSize(window.innerWidth, window.innerHeight);
            renderer.shadowMap.enabled = !isSmallMobile;
            if (!isSmallMobile) {
                renderer.shadowMap.type = THREE.PCFSoftShadowMap;
            }
            container.appendChild(renderer.domElement);

            // Crisp Sunny Anime Lighting
            const hemi = new THREE.HemisphereLight(0xdff6ff, 0x3b4478, 0.85);
            scene.add(hemi);

            const dirLight = new THREE.DirectionalLight(0xfffaf0, 1.15);
            dirLight.position.set(28, 42, 22);
            dirLight.castShadow = !isSmallMobile;
            dirLight.shadow.mapSize.width = 1024;
            dirLight.shadow.mapSize.height = 1024;
            dirLight.shadow.camera.near = 2;
            dirLight.shadow.camera.far = 140;
            dirLight.shadow.camera.left = -54;
            dirLight.shadow.camera.right = 54;
            dirLight.shadow.camera.top = 54;
            dirLight.shadow.camera.bottom = -54;
            scene.add(dirLight);

            buildArenaScenery();

            gameRig = createStickmanRig();
            applyLoadoutToRig(gameRig, playerState.equipped);
            scene.add(gameRig.root);

            // Crimson Rival Stickman for the animated Title Screen duel (Samurai Kabuto + Reaper Scythe + Cloud Cloak!)
            titleRivalRig = createStickmanRig(0xff2a5f, 0x8a002b, 0xd91b4a);
            applyLoadoutToRig(titleRivalRig, {
                hats: 'hats-6',
                weapons: 'weapons-6',
                shirts: 'shirts-5',
                pants: 'pants-9'
            });
            scene.add(titleRivalRig.root);

            const syncRendererSize = () => {
                if (!camera || !renderer) return;
                camera.aspect = window.innerWidth / window.innerHeight;
                camera.updateProjectionMatrix();
                renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
                renderer.setSize(window.innerWidth, window.innerHeight);
                if (bloomComposer) bloomComposer.setSize(window.innerWidth, window.innerHeight);
            };
            window.addEventListener('resize', syncRendererSize);
            window.addEventListener('orientationchange', () => setTimeout(syncRendererSize, 120));

            bloomComposer = null;

            animate3D();
        }

