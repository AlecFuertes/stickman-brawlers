        // ============================================================
        // 7. MOBILE / TOUCH CONTROLS (VIRTUAL JOYSTICK + DRAG AIM)
        // ============================================================
        const TOUCH_MODE_KEY = 'stickman_rivals_touch_mode';
        let mobileControlMode = localStorage.getItem(TOUCH_MODE_KEY) || 'auto'; // 'auto' | 'on' | 'off'
        let joyX = 0, joyY = 0;
        let joyTouchId = null;
        let lookTouchId = null, lookLastX = 0, lookLastY = 0;
        let fireTouchId = null, fireLastX = 0, fireLastY = 0;

        function isTouchDevice() {
            return ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) ||
                (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
        }

        function shouldShowMobileControls() {
            if (mobileControlMode === 'on') return true;
            if (mobileControlMode === 'off') return false;
            return isTouchDevice();
        }

        function updateMobileControlsVisibility() {
            const mc = document.getElementById('mobile-controls');
            if (!mc) return;
            const show = gameActive && shouldShowMobileControls();
            mc.classList.toggle('hidden', !show);
        }

        function updateMobileToggleButton() {
            const btn = document.getElementById('btn-toggle-mobile-controls');
            if (!btn) return;
            const label = mobileControlMode === 'on' ? 'Always On' : mobileControlMode === 'off' ? 'Off' : 'Auto (Touch Devices)';
            btn.textContent = 'Mobile Touch Controls: ' + label;
        }

        const mobileToggleBtn = document.getElementById('btn-toggle-mobile-controls');
        if (mobileToggleBtn) {
            updateMobileToggleButton();
            mobileToggleBtn.addEventListener('click', () => {
                mobileControlMode = mobileControlMode === 'auto' ? 'on' : mobileControlMode === 'on' ? 'off' : 'auto';
                try { localStorage.setItem(TOUCH_MODE_KEY, mobileControlMode); } catch {}
                updateMobileToggleButton();
                updateMobileControlsVisibility();
            });
        }

        function resetJoystickVisual() {
            joyX = 0;
            joyY = 0;
            joyTouchId = null;
            const knob = document.getElementById('mobile-joy-knob');
            if (knob) knob.style.transform = 'translate(-50%, -50%)';
        }

        function resetInputState() {
            moveForward = false;
            moveBackward = false;
            moveLeft = false;
            moveRight = false;
            isFiring = false;
            lookTouchId = null;
            fireTouchId = null;
            resetJoystickVisual();
            document.querySelectorAll('.touch-btn').forEach(b => b.classList.remove('pressed'));
        }

        window.addEventListener('blur', resetInputState);
        window.addEventListener('keydown', e => {
            if (!gameActive || !gameRig) return;
            if ((e.code === 'KeyX' || e.code === 'ControlLeft') && !isGrounded) {
                triggerAirGroundSlam();
            }
        });

        (function setupMobileTouchBindings() {
            const joyZone = document.getElementById('mobile-joy-zone');
            const joyBase = document.getElementById('mobile-joy-base');
            const joyKnob = document.getElementById('mobile-joy-knob');
            const fireBtn = document.getElementById('btn-touch-fire');
            const jumpBtn = document.getElementById('btn-touch-jump');
            const reloadBtn = document.getElementById('btn-touch-reload');
            const scopeBtn = document.getElementById('btn-touch-scope');
            const dashBtn = document.getElementById('btn-touch-dash');

            function updateJoystickFromClient(clientX, clientY) {
                if (!joyBase || !joyKnob) return;
                const rect = joyBase.getBoundingClientRect();
                const cx = rect.left + rect.width / 2;
                const cy = rect.top + rect.height / 2;
                const maxR = Math.max(12, rect.width * 0.42);
                const rawDx = clientX - cx;
                const rawDy = clientY - cy;
                const dist = Math.hypot(rawDx, rawDy);
                const ux = dist > 0.001 ? rawDx / dist : 0;
                const uy = dist > 0.001 ? rawDy / dist : 0;
                const clampedDist = Math.min(dist, maxR);
                const dx = ux * clampedDist;
                const dy = uy * clampedDist;
                joyKnob.style.transform = `translate(-50%, -50%) translate(${dx}px, ${dy}px)`;
                const deadzone = 0.12;
                const mag = clampedDist / maxR;
                if (mag < deadzone) {
                    joyX = 0;
                    joyY = 0;
                } else {
                    const boosted = Math.min(1, (mag - deadzone) / (0.35 - deadzone));
                    joyX = ux * boosted;
                    joyY = uy * boosted;
                }
            }

            if (joyZone) {
                joyZone.addEventListener('pointerdown', e => {
                    if (!gameActive || optionsOpen) return;
                    if (e.pointerType === 'touch') lastTouchTime = Date.now();
                    e.preventDefault();
                    e.stopPropagation();
                    if (document.pointerLockElement && typeof exitGamePointerLock === 'function') {
                        exitGamePointerLock();
                    }
                    if (joyTouchId === null) {
                        joyTouchId = e.pointerId;
                        if (joyZone.setPointerCapture) {
                            try { joyZone.setPointerCapture(e.pointerId); } catch {}
                        }
                        updateJoystickFromClient(e.clientX, e.clientY);
                    }
                });
            }

            if (fireBtn) {
                fireBtn.addEventListener('pointerdown', e => {
                    if (!gameActive || optionsOpen) return;
                    if (e.pointerType === 'touch') lastTouchTime = Date.now();
                    e.preventDefault();
                    e.stopPropagation();
                    if (fireTouchId === null) {
                        fireTouchId = e.pointerId;
                        fireLastX = e.clientX;
                        fireLastY = e.clientY;
                        if (fireBtn.setPointerCapture) {
                            try { fireBtn.setPointerCapture(e.pointerId); } catch {}
                        }
                    }
                    fireBtn.classList.add('pressed');
                    isFiring = true;
                    fireWeapon();
                });
                const stopFire = e => {
                    if (fireTouchId !== null && e.pointerId !== fireTouchId) return;
                    if (e.pointerType === 'touch') lastTouchTime = Date.now();
                    e.preventDefault();
                    fireTouchId = null;
                    fireBtn.classList.remove('pressed');
                    isFiring = false;
                };
                fireBtn.addEventListener('pointerup', stopFire);
                fireBtn.addEventListener('pointercancel', stopFire);
            }

            if (jumpBtn) {
                jumpBtn.addEventListener('pointerdown', e => {
                    if (!gameActive || optionsOpen) return;
                    if (e.pointerType === 'touch') lastTouchTime = Date.now();
                    e.preventDefault();
                    e.stopPropagation();
                    jumpBtn.classList.add('pressed');
                    triggerJump();
                });
                const stopJump = e => {
                    if (e.pointerType === 'touch') lastTouchTime = Date.now();
                    jumpBtn.classList.remove('pressed');
                };
                jumpBtn.addEventListener('pointerup', stopJump);
                jumpBtn.addEventListener('pointercancel', stopJump);
                jumpBtn.addEventListener('pointerleave', stopJump);
            }

            if (reloadBtn) {
                reloadBtn.addEventListener('pointerdown', e => {
                    if (!gameActive || optionsOpen) return;
                    if (e.pointerType === 'touch') lastTouchTime = Date.now();
                    e.preventDefault();
                    e.stopPropagation();
                    reloadBtn.classList.add('pressed');
                    startReload();
                });
                const stopReload = e => {
                    if (e.pointerType === 'touch') lastTouchTime = Date.now();
                    reloadBtn.classList.remove('pressed');
                };
                reloadBtn.addEventListener('pointerup', stopReload);
                reloadBtn.addEventListener('pointercancel', stopReload);
                reloadBtn.addEventListener('pointerleave', stopReload);
            }

            if (scopeBtn) {
                scopeBtn.addEventListener('pointerdown', e => {
                    if (!gameActive || optionsOpen) return;
                    if (e.pointerType === 'touch') lastTouchTime = Date.now();
                    e.preventDefault();
                    e.stopPropagation();
                    scopeBtn.classList.add('pressed');
                    toggleGunScope();
                });
                const stopScope = e => {
                    if (e.pointerType === 'touch') lastTouchTime = Date.now();
                    scopeBtn.classList.remove('pressed');
                };
                scopeBtn.addEventListener('pointerup', stopScope);
                scopeBtn.addEventListener('pointercancel', stopScope);
                scopeBtn.addEventListener('pointerleave', stopScope);
            }

            if (dashBtn) {
                dashBtn.addEventListener('pointerdown', e => {
                    if (!gameActive || optionsOpen) return;
                    if (e.pointerType === 'touch') lastTouchTime = Date.now();
                    e.preventDefault();
                    e.stopPropagation();
                    dashBtn.classList.add('pressed');
                    triggerDodgeDash();
                });
                const stopDash = e => {
                    if (e.pointerType === 'touch') lastTouchTime = Date.now();
                    dashBtn.classList.remove('pressed');
                };
                dashBtn.addEventListener('pointerup', stopDash);
                dashBtn.addEventListener('pointercancel', stopDash);
                dashBtn.addEventListener('pointerleave', stopDash);
            }

            // Prevent browser pinch-zoom and double-tap zoom on mobile devices
            ['gesturestart', 'gesturechange', 'gestureend'].forEach(ev => {
                document.addEventListener(ev, e => e.preventDefault(), { passive: false });
            });
            let _lastTapEnd = 0;
            document.addEventListener('touchstart', e => {
                if (e.touches && e.touches.length > 1) e.preventDefault();
            }, { passive: false });
            document.addEventListener('touchmove', e => {
                if (e.touches && e.touches.length > 1) e.preventDefault();
            }, { passive: false });
            document.addEventListener('touchend', e => {
                const now = Date.now();
                const tag = e.target && e.target.tagName;
                if (now - _lastTapEnd < 320 && tag !== 'INPUT' && tag !== 'TEXTAREA') {
                    e.preventDefault();
                }
                _lastTapEnd = now;
            }, { passive: false });

            // Global pointer handlers: keep joystick tracking + touch-drag anywhere else to aim camera
            window.addEventListener('pointerdown', e => {
                if (e.pointerType === 'touch') lastTouchTime = Date.now();
                if (!gameActive || optionsOpen) return;
                if (e.pointerType === 'touch' && mobileControlMode === 'auto') {
                    const mc = document.getElementById('mobile-controls');
                    if (mc && mc.classList.contains('hidden')) mc.classList.remove('hidden');
                }
                if (e.pointerType !== 'touch') return;
                if (e.target && e.target.closest && e.target.closest('#hud, #mobile-joy-zone, .touch-btn, button')) return;
                if (lookTouchId === null) {
                    lookTouchId = e.pointerId;
                    lookLastX = e.clientX;
                    lookLastY = e.clientY;
                }
            });

            window.addEventListener('pointermove', e => {
                if (!gameActive || optionsOpen) return;
                if (e.pointerId === joyTouchId) {
                    if (e.pointerType === 'touch') lastTouchTime = Date.now();
                    e.preventDefault();
                    updateJoystickFromClient(e.clientX, e.clientY);
                } else if (e.pointerId === fireTouchId) {
                    if (e.pointerType === 'touch') lastTouchTime = Date.now();
                    e.preventDefault();
                    const dx = e.clientX - fireLastX;
                    const dy = e.clientY - fireLastY;
                    fireLastX = e.clientX;
                    fireLastY = e.clientY;
                    const tSens = gameSettings ? gameSettings.touchSens : 1.0;
                    const inv = (gameSettings && gameSettings.invertY) ? -1 : 1;
                    targetRotation -= dx * 0.0085 * tSens;
                    targetPitch = Math.max(-1.45, Math.min(0.95, targetPitch - dy * 0.0055 * tSens * inv));
                } else if (e.pointerId === lookTouchId) {
                    lastTouchTime = Date.now();
                    e.preventDefault();
                    const dx = e.clientX - lookLastX;
                    const dy = e.clientY - lookLastY;
                    lookLastX = e.clientX;
                    lookLastY = e.clientY;
                    const tSens = gameSettings ? gameSettings.touchSens : 1.0;
                    const inv = (gameSettings && gameSettings.invertY) ? -1 : 1;
                    targetRotation -= dx * 0.0085 * tSens;
                    targetPitch = Math.max(-1.45, Math.min(0.95, targetPitch - dy * 0.0055 * tSens * inv));
                }
            });

            function handlePointerEnd(e) {
                if (e.pointerType === 'touch') lastTouchTime = Date.now();
                if (e.pointerId === joyTouchId) {
                    resetJoystickVisual();
                }
                if (e.pointerId === lookTouchId) {
                    lookTouchId = null;
                }
                if (e.pointerId === fireTouchId) {
                    fireTouchId = null;
                    if (fireBtn) fireBtn.classList.remove('pressed');
                    isFiring = false;
                }
            }
            window.addEventListener('pointerup', handlePointerEnd);
            window.addEventListener('pointercancel', handlePointerEnd);
        })();

        let lastAnimTime = performance.now();
        function animate3D() {
            requestAnimationFrame(animate3D);
            if (typeof updateDoodleWobbleTime === 'function') updateDoodleWobbleTime();
            const nowAnim = performance.now();
            const dtScale = Math.min(3.5, Math.max(1.0, ((nowAnim - lastAnimTime) / 1000) * 60));
            lastAnimTime = nowAnim;

            if (isOfflineGamePaused()) {
                if (bloomComposer && scene && camera) bloomComposer.render();
                else if (renderer && scene && camera) renderer.render(scene, camera);
                return;
            }

            const comboHudEl = document.getElementById('combo-hud');
            if (comboHudEl && !comboHudEl.classList.contains('hidden')) {
                const rem = comboExpiresAt - Date.now();
                if (rem <= 0 || !gameActive) {
                    comboHudEl.classList.add('hidden');
                    comboCount = 0;
                } else {
                    const fill = document.getElementById('combo-bar-fill');
                    if (fill) fill.style.width = `${Math.max(0, Math.min(100, (rem / 3200) * 100))}%`;
                }
            }

            if (hitstopFrames > 0) {
                hitstopFrames--;
                if (bloomComposer && scene && camera) bloomComposer.render();
            else if (renderer && scene && camera) renderer.render(scene, camera);
                return;
            }
            animationTime += 0.05;

            if (skyParticles) {
                skyParticles.rotation.y += selectedArenaTheme === 'cyber' ? 0.0004 : 0.0012;
                const posAttr = skyParticles.geometry && skyParticles.geometry.attributes && skyParticles.geometry.attributes.position;
                if (posAttr) {
                    if (selectedArenaTheme === 'lava') {
                        // Rising glowing volcanic embers!
                        skyParticles.material.color.setHex(0xff8c2b);
                        for (let i = 0; i < posAttr.count; i++) {
                            let y = posAttr.getY(i) + 0.14;
                            if (y > 58) y = 1.5;
                            posAttr.setY(i, y);
                        }
                        posAttr.needsUpdate = true;
                    } else if (selectedArenaTheme === 'cyber') {
                        // Falling neon cyber rain!
                        skyParticles.material.color.setHex(0x00f5d4);
                        for (let i = 0; i < posAttr.count; i++) {
                            let y = posAttr.getY(i) - 0.35;
                            if (y < 1.0) y = 58;
                            posAttr.setY(i, y);
                        }
                        posAttr.needsUpdate = true;
                    } else {
                        // Drifting pink sakura petals on Neon Dojo!
                        skyParticles.material.color.setHex(0xffb7d5);
                        for (let i = 0; i < posAttr.count; i++) {
                            let y = posAttr.getY(i) - 0.05;
                            if (y < 1.5) y = 56;
                            posAttr.setY(i, y);
                        }
                        posAttr.needsUpdate = true;
                    }
                }
            }
            if (cloudsGroup) {
                cloudsGroup.rotation.y += 0.00035;
            }
            if (typeof arenaJumpPads !== 'undefined' && arenaJumpPads.length > 0) {
                const nowMs = Date.now();
                arenaJumpPads.forEach((pad, idx) => {
                    pad.floatRing.position.y = 0.85 + Math.sin(animationTime * 2 + idx) * 0.25;
                    pad.floatRing.rotation.z += 0.04;
                    if (gameActive && gameRig && nowMs > pad.cdUntil) {
                        const pp = gameRig.root.position;
                        if (Math.hypot(pp.x - pad.x, pp.z - pad.z) < 3.4 && pp.y <= 1.2 && velocityY <= 0.1) {
                            pad.cdUntil = nowMs + 500;
                            velocityY = 1.22;
                            isGrounded = false;
                            spawnSpecialShockwave(new THREE.Vector3(pad.x, 0.2, pad.z), 0x00f5d4, 7.5);
                            playSpecialSfx();
                            if (typeof trackQuestProgress === 'function') trackQuestProgress('jumppads', 1);
                        }
                    }
                    if (aiOpponents.length > 0) {
                        aiOpponents.forEach(bot => {
                            if (!bot.alive || !bot.grounded) return;
                            const bp = bot.rig.root.position;
                            if (Math.hypot(bp.x - pad.x, bp.z - pad.z) < 3.2 && bp.y <= 1.2) {
                                bot.vy = 1.08;
                                bot.grounded = false;
                                spawnSpecialShockwave(new THREE.Vector3(pad.x, 0.2, pad.z), 0xffd02b, 5.5);
                            }
                        });
                    }
                });
            }
            if (typeof arenaBarrels !== 'undefined' && arenaBarrels.length > 0) {
                arenaBarrels.forEach(br => {
                    if (!br.alive) {
                        br.respawnTimer--;
                        if (br.respawnTimer <= 0) {
                            br.alive = true;
                            br.mesh.visible = true;
                            spawnImpactSparks(new THREE.Vector3(br.pos.x, 1.5, br.pos.z), 0xffd02b);
                        }
                    }
                });
            }
            if (gameActive && gameRig && arenaLavaZones.length > 0) {
                const pp = gameRig.root.position;
                if (pp.y <= 0.6 && Date.now() - lastLavaBurnAt > 650) {
                    for (let l = 0; l < arenaLavaZones.length; l++) {
                        const lz = arenaLavaZones[l];
                        if (Math.hypot(pp.x - lz.x, pp.z - lz.z) < lz.radius) {
                            lastLavaBurnAt = Date.now();
                            damagePlayer(10, 'Molten Lava');
                            spawnFloatingDmg(new THREE.Vector3(pp.x, pp.y + 3.2, pp.z), 'LAVA!', false, '#ff6b2b');
                            break;
                        }
                    }
                }
            }
            // Live Mode Objectives Tick (CTF flag pickup/capture & KotH 5-minute hill control)
            if (gameActive && gameRig) {
                const pp = gameRig.root.position;
                if (currentMode === 'Capture the Flag' && modeState.redFlagMesh) {
                    if (!modeState.playerHasFlag) {
                        if (Math.hypot(pp.x - 0, pp.z - (-82)) < 4.8) {
                            modeState.playerHasFlag = true;
                            if (modeState.redFlagMesh.parent) modeState.redFlagMesh.parent.remove(modeState.redFlagMesh);
                            modeState.redFlagMesh.scale.setScalar(0.55);
                            modeState.redFlagMesh.position.set(0, 0.8, 0.75);
                            gameRig.body.add(modeState.redFlagMesh);
                            playSpecialSfx();
                            showToast('YOU HAVE THE RED FLAG! Return to Blue Base (South)!');
                            updateModeObjectiveHUD();
                        }
                    } else {
                        if (Math.hypot(pp.x - 0, pp.z - 82) < 7.5) {
                            modeState.playerHasFlag = false;
                            modeState.blueScore++;
                            resetRedFlagToBase();
                            awardXP(55);
                            trackQuestProgress('flagCap', 1);
                            playHitSfx(true);
                            showToast(`FLAG CAPTURED! Blue ${modeState.blueScore}/3`);
                            updateModeObjectiveHUD();
                            if (modeState.blueScore >= 3) {
                                showMatchSummary('BLUE TEAM WINS CTF!', true);
                            }
                        }
                    }
                } else if (currentMode === 'King of the Hill') {
                    const playerInHill = Math.hypot(pp.x, pp.z) < 16.0;
                    let enemyInHill = false;
                    if (typeof remotePlayers !== 'undefined') {
                        Object.values(remotePlayers).forEach(rp => {
                            if (rp && rp.rig && rp.rig.root && Math.hypot(rp.rig.root.position.x, rp.rig.root.position.z) < 16.0) enemyInHill = true;
                        });
                    }
                    if (playerInHill && !enemyInHill) {
                        modeState.hillProgress = Math.min(100, modeState.hillProgress + 0.9);
                    } else if (enemyInHill && !playerInHill) {
                        modeState.hillProgress = Math.max(-100, modeState.hillProgress - 0.65);
                    }
                    if (modeState.hillProgress >= 45) modeState.hillOwner = 'player';
                    else if (modeState.hillProgress <= -45) modeState.hillOwner = 'enemy';
                    else modeState.hillOwner = 'neutral';

                    if (modeState.hillRingMat) {
                        modeState.hillRingMat.color.setHex(modeState.hillOwner === 'player' ? 0x00f5d4 : modeState.hillOwner === 'enemy' ? 0xff2a5f : 0xffd02b);
                    }
                    if (modeState.hillOwner === 'player') {
                        modeState.kothHoldAccum += 1 / 60;
                        if (modeState.kothHoldAccum >= 1) {
                            modeState.kothHoldAccum -= 1;
                            trackQuestProgress('kothWin', 1);
                        }
                    }
                    updateModeObjectiveHUD();
                    if (Date.now() >= modeState.kothEndTime) {
                        if (modeState.hillOwner === 'player') {
                            awardXP(95);
                            showMatchSummary('KING OF THE HILL VICTORY!', true);
                        } else {
                            showMatchSummary('TIME UP — ENEMY HELD THE HILL!', false);
                        }
                    }
                }
            }

            // Update anime footstep dust puffs
            for (let i = dustPuffs.length - 1; i >= 0; i--) {
                const p = dustPuffs[i];
                p.userData.life -= 0.045;
                p.position.x += p.userData.vx;
                p.position.y += p.userData.vy;
                p.position.z += p.userData.vz;
                const sc = 1 + (1 - p.userData.life) * 1.4;
                p.scale.setScalar(sc);
                p.material.opacity = Math.max(0, p.userData.life * 0.75);
                if (p.userData.life <= 0) {
                    scene.remove(p);
                    p.material.dispose();
                    dustPuffs.splice(i, 1);
                }
            }

            // Update projectiles & check cover/wall/floor collisions
            if (fireCooldown > 0) fireCooldown--;
            if (recoilKick > 0.01) recoilKick *= 0.78; else recoilKick = 0;
            if (gameActive && isFiring && fireCooldown <= 0) fireWeapon();

            for (let i = projectiles.length - 1; i >= 0; i--) {
                const b = projectiles[i];
                const stepDist = Math.hypot(b.userData.vx, b.userData.vy, b.userData.vz);
                const subSteps = Math.max(1, Math.min(6, Math.ceil(stepDist / 1.8)));
                const svx = b.userData.vx / subSteps;
                const svy = b.userData.vy / subSteps;
                const svz = b.userData.vz / subSteps;
                b.userData.life--;

                let hit = false;
                const hitRad = b.userData.hitRadius || 1.65;
                for (let step = 0; step < subSteps && !hit; step++) {
                    b.position.x += svx;
                    b.position.y += svy;
                    b.position.z += svz;

                    hit = b.position.y <= 0.15 || Math.abs(b.position.x) >= 149 || Math.abs(b.position.z) >= 149;
                    if (!hit) {
                        for (let c = 0; c < arenaColliders.length; c++) {
                            const col = arenaColliders[c];
                            if (b.position.x >= col.minX && b.position.x <= col.maxX &&
                                b.position.y >= col.minY && b.position.y <= col.maxY &&
                                b.position.z >= col.minZ && b.position.z <= col.maxZ) {
                                hit = true;
                                break;
                            }
                        }
                    }

                    if (!hit) {
                        if (typeof arenaBarrels !== 'undefined' && arenaBarrels.length > 0) {
                            for (let brIdx = 0; brIdx < arenaBarrels.length; brIdx++) {
                                const br = arenaBarrels[brIdx];
                                if (br.alive && Math.hypot(b.position.x - br.pos.x, b.position.z - br.pos.z) < 2.0 && b.position.y < 3.5) {
                                    hit = true;
                                    detonateBarrel(br);
                                    break;
                                }
                            }
                        }
                        if (!hit && !b.userData.fromAI && !b.userData.fromRemote) {
                            if (aiOpponents.length > 0) {
                                for (let a = 0; a < aiOpponents.length; a++) {
                                    const bot = aiOpponents[a];
                                    if (!bot.alive) continue;
                                    if (b.userData.hitSet && b.userData.hitSet.has('bot-' + bot.idx)) continue;
                                    const bp = bot.rig.root.position;
                                    const bScale = bot.rig.root.scale.y || 1.0;
                                    const distXZ = Math.hypot(b.position.x - bp.x, b.position.z - bp.z);
                                    if (distXZ < hitRad * bScale && b.position.y >= bp.y - 0.8 && b.position.y <= bp.y + 6.2 * bScale) {
                                        if (b.userData.hitSet) b.userData.hitSet.add('bot-' + bot.idx);
                                        const spd = Math.hypot(b.userData.vx, b.userData.vz) || 1;
                                        const isHeadshot = !!b.userData.isGunBullet && distXZ < 1.18 * bScale && b.position.y >= bp.y + 4.05 * bScale && b.position.y <= bp.y + 6.15 * bScale;
                                        const dealtDmg = isHeadshot ? Math.round((b.userData.dmg || 25) * 1.85) : (b.userData.dmg || 25);
                                        const hitMove = isHeadshot ? `${b.userData.moveName || 'Gun Shot'} (Headshot)` : (b.userData.moveName || '');
                                        if (isHeadshot) {
                                            spawnImpactSparks(b.position, 0xffd02b);
                                            spawnFloatingDmg(new THREE.Vector3(bp.x, bp.y + 6.0 * bScale, bp.z), `HEADSHOT!`, true, '#ffd02b');
                                            playHitSfx(true);
                                        }
                                        damageAIOpponent(bot, dealtDmg, b.userData.vx / spd, b.userData.vz / spd, false, hitMove);
                                        if (b.userData.shotTracker && !b.userData.shotTracker.hitCounted) {
                                            b.userData.shotTracker.hitCounted = true;
                                            matchShotsHit++;
                                            if (typeof updateAccuracyHUD === 'function') updateAccuracyHUD();
                                        }
                                        if (!b.userData.pierce) { hit = true; break; }
                                    }
                                }
                            }
                            if (!hit && currentMode !== 'Online Practice' && typeof remotePlayers !== 'undefined') {
                                const rList = Object.values(remotePlayers);
                                for (let r = 0; r < rList.length; r++) {
                                    const rp = rList[r];
                                    if (b.userData.hitSet && b.userData.hitSet.has('rp-' + rp.id)) continue;
                                    const rpPos = rp.rig.root.position;
                                    const distXZ = Math.hypot(b.position.x - rpPos.x, b.position.z - rpPos.z);
                                    if (distXZ < hitRad && b.position.y >= rpPos.y - 0.8 && b.position.y <= rpPos.y + 6.2) {
                                        if (b.userData.hitSet) b.userData.hitSet.add('rp-' + rp.id);
                                        const spd = Math.hypot(b.userData.vx, b.userData.vz) || 1;
                                        const isHeadshot = !!b.userData.isGunBullet && distXZ < 1.18 && b.position.y >= rpPos.y + 4.05 && b.position.y <= rpPos.y + 6.15;
                                        const dealtDmg = isHeadshot ? Math.round((b.userData.dmg || 25) * 1.85) : (b.userData.dmg || 25);
                                        const hitMove = isHeadshot ? `${b.userData.moveName || 'Gun Shot'} (Headshot)` : (b.userData.moveName || '');
                                        if (isHeadshot) {
                                            spawnImpactSparks(b.position, 0xffd02b);
                                            spawnFloatingDmg(new THREE.Vector3(rpPos.x, rpPos.y + 6.0, rpPos.z), `HEADSHOT!`, true, '#ffd02b');
                                            playHitSfx(true);
                                        }
                                        hitRemotePlayer(rp, dealtDmg, b.userData.vx / spd, b.userData.vz / spd, hitMove);
                                        if (b.userData.shotTracker && !b.userData.shotTracker.hitCounted) {
                                            b.userData.shotTracker.hitCounted = true;
                                            matchShotsHit++;
                                            if (typeof updateAccuracyHUD === 'function') updateAccuracyHUD();
                                        }
                                        if (!b.userData.pierce) { hit = true; break; }
                                    }
                                }
                            }
                        } else if (!hit && (b.userData.fromAI || (b.userData.fromRemote && currentMode !== 'Online Practice')) && gameRig && gameActive) {
                            const pp = gameRig.root.position;
                            const distXZ = Math.hypot(b.position.x - pp.x, b.position.z - pp.z);
                            if (distXZ < 1.35 && b.position.y >= pp.y - 0.2 && b.position.y <= pp.y + 5.4) {
                                hit = true;
                                if (b.userData.fromAI) damagePlayer(b.userData.dmg || 10, b.userData.attackerName || 'AI Bot', b.userData.moveName || 'Blaster Shot');
                            }
                        }
                    }
                }

                if (hit || b.userData.life <= 0) {
                    if (hit) {
                        spawnImpactSparks(b.position, b.userData.color);
                        if (b.userData.explosive) {
                            spawnImpactSparks(b.position, 0xffd02b);
                            spawnImpactSparks(b.position, 0xff2a5f);
                            // Explosive splash damage to nearby Practice Range AI
                            if (!b.userData.fromAI && aiOpponents.length > 0) {
                                aiOpponents.forEach(bot => {
                                    if (!bot.alive) return;
                                    const bp = bot.rig.root.position;
                                    const sd = Math.hypot(b.position.x - bp.x, b.position.z - bp.z);
                                    if (sd < 5.5) {
                                        damageAIOpponent(bot, 32, (bp.x - b.position.x) / (sd || 1), (bp.z - b.position.z) / (sd || 1), false, b.userData.moveName || 'Explosive Blast');
                                        if (b.userData.shotTracker && !b.userData.shotTracker.hitCounted) {
                                            b.userData.shotTracker.hitCounted = true;
                                            matchShotsHit++;
                                            if (typeof updateAccuracyHUD === 'function') updateAccuracyHUD();
                                        }
                                    }
                                });
                            }
                        }
                    }
                    scene.remove(b);
                    projectiles.splice(i, 1);
                }
            }

            // Update anime impact sparks
            for (let i = impactSparks.length - 1; i >= 0; i--) {
                const s = impactSparks[i];
                s.userData.life -= 0.07;
                s.position.x += s.userData.vx;
                s.position.y += s.userData.vy;
                s.position.z += s.userData.vz;
                s.userData.vy -= 0.02;
                s.scale.setScalar(Math.max(0.01, s.userData.life * (s.userData.baseScale || 1)));
                s.material.opacity = Math.max(0, s.userData.life);
                if (s.userData.life <= 0) {
                    scene.remove(s);
                    s.material.dispose();
                    impactSparks.splice(i, 1);
                }
            }

            // Update melee animation timer & anime slash/stab VFX
            if (meleeAnim > 0.01) {
                const decay = meleeComboStep === 3 ? 0.058 : 0.085;
                meleeAnim = Math.max(0, meleeAnim - decay);
                if (meleeAnim === 0 && meleeComboStep === 3 && gameRig) {
                    // Cleanly wrap full 360° back to 0 so it never unwinds backward
                    gameRig.body.rotation.y = 0;
                }
            } else {
                meleeAnim = 0;
            }
            for (let i = meleeEffects.length - 1; i >= 0; i--) {
                const fx = meleeEffects[i];
                fx.userData.life -= 0.08;
                if (fx.userData.type === 'swing') {
                    fx.rotation.y += fx.userData.dir * 0.16;
                    const sc = 1 + (1 - fx.userData.life) * 0.45;
                    fx.scale.setScalar(sc);
                } else if (fx.userData.type === 'spin') {
                    fx.rotation.y += fx.userData.dir * 0.34;
                    const sc = 1 + (1 - fx.userData.life) * 0.55;
                    fx.scale.setScalar(sc);
                } else if (fx.userData.type === 'overhead') {
                    fx.rotation.x -= 0.12;
                    const sc = 1 + (1 - fx.userData.life) * 0.40;
                    fx.scale.setScalar(sc);
                } else {
                    fx.translateZ(-0.22);
                    const sc = 1 + (1 - fx.userData.life) * 0.35;
                    fx.scale.set(sc, sc, 1 + (1 - fx.userData.life) * 0.6);
                }
                fx.children.forEach(ch => {
                    if (ch.material) ch.material.opacity = Math.max(0, fx.userData.life * 0.9);
                });
                if (fx.userData.life <= 0) {
                    scene.remove(fx);
                    fx.children.forEach(ch => {
                        if (ch.geometry) ch.geometry.dispose();
                        if (ch.material) ch.material.dispose();
                    });
                    meleeEffects.splice(i, 1);
                }
            }

            if (gameRig) {
                updateRigCosmeticAnimations(gameRig, animationTime * 0.4);
                const stickman = gameRig.root;
                const speedLinesEl = document.getElementById('speed-lines');

                if (gameActive) {
                    const baseSpeed = (typeof isTouchDevice === 'function' && isTouchDevice()) ? 0.50 : 0.48;
                    const speed = baseSpeed * dtScale;
                    if (ultimateCharge < 100) {
                        ultimateCharge = Math.min(100, ultimateCharge + 0.014);
                        if (Math.random() < 0.12) updateUltimateUI();
                    }
                    let moving = false;
                    let strafeDir = 0;
                    const prevX = stickman.position.x;
                    const prevZ = stickman.position.z;
                    let inputX = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0) + joyX;
                    let inputZ = (moveBackward ? 1 : 0) - (moveForward ? 1 : 0) + joyY;
                    const inputMag = Math.hypot(inputX, inputZ);
                    if (inputMag > 1) {
                        inputX /= inputMag;
                        inputZ /= inputMag;
                    }
                    let moveWorldX = 0, moveWorldZ = 0;
                    if (inputMag > 0.01) {
                        if (shiftLockEnabled || isScoped) {
                            stickman.translateX(inputX * speed);
                            stickman.translateZ(inputZ * speed);
                            strafeDir = inputX;
                        } else {
                            // Free-camera (Shift Lock OFF): move relative to camera yaw & smoothly turn character toward run direction!
                            const camFwdX = -Math.sin(targetRotation);
                            const camFwdZ = -Math.cos(targetRotation);
                            const camRightX = Math.cos(targetRotation);
                            const camRightZ = -Math.sin(targetRotation);
                            moveWorldX = camRightX * inputX - camFwdX * inputZ;
                            moveWorldZ = camRightZ * inputX - camFwdZ * inputZ;
                            stickman.position.x += moveWorldX * speed;
                            stickman.position.z += moveWorldZ * speed;
                            strafeDir = 0;
                        }
                        moving = true;
                    }

                    // Active Dragon Dash / Flash-Step Dash multi-frame motion, trail rings & slicing hitbox!
                    if (activeCyclone) {
                        activeCyclone.frames--;
                        activeCyclone.group.position.copy(stickman.position);
                        activeCyclone.group.rotation.y += activeCyclone.flingOut ? 0.36 : 0.28;
                        // Continuous inward pull (or outward fling for Tempest Spin) + pulsing vortex damage
                        const cycPos = stickman.position;
                        if (aiOpponents.length > 0) {
                            aiOpponents.forEach(bot => {
                                if (!bot.alive) return;
                                const bp = bot.rig.root.position;
                                const dx = cycPos.x - bp.x;
                                const dz = cycPos.z - bp.z;
                                const d = Math.hypot(dx, dz);
                                if (activeCyclone.flingOut) {
                                    if (d > 0.2 && d < 14.5) {
                                        bp.x -= (dx / d) * 0.42;
                                        bp.z -= (dz / d) * 0.42;
                                    }
                                } else if (d > 2.2 && d < 14.5) {
                                    bp.x += (dx / d) * 0.28;
                                    bp.z += (dz / d) * 0.28;
                                }
                            });
                        }
                        // Spinning orbiting shards deal contact damage when sweeping through enemies
                        if (activeCyclone.shards && activeCyclone.shards.length > 0) {
                            const grpRot = activeCyclone.group.rotation.y;
                            const nowMs = Date.now();
                            activeCyclone.shards.forEach((sh, sIdx) => {
                                sh.mesh.rotation.y += 0.22;
                                sh.mesh.rotation.x += 0.14;
                                const worldAng = sh.angle - grpRot;
                                const sx = cycPos.x + Math.cos(worldAng) * sh.radius;
                                const sz = cycPos.z + Math.sin(worldAng) * sh.radius;
                                const sy = cycPos.y + sh.y;
                                if (aiOpponents.length > 0) {
                                    aiOpponents.forEach((bot, bIdx) => {
                                        if (!bot.alive) return;
                                        const bp = bot.rig.root.position;
                                        const dist = Math.hypot(bp.x - sx, bp.z - sz);
                                        if (dist < 2.6 && Math.abs(bp.y + 2.0 - sy) < 4.0) {
                                            const hitKey = `b_${bIdx}_${sIdx}`;
                                            if (!activeCyclone.shardHits[hitKey] || nowMs - activeCyclone.shardHits[hitKey] > 260) {
                                                activeCyclone.shardHits[hitKey] = nowMs;
                                                const tx = -Math.sin(worldAng);
                                                const tz = -Math.cos(worldAng);
                                                damageAIOpponent(bot, 18, tx * 0.45, tz * 0.45);
                                                spawnImpactSparks(new THREE.Vector3(sx, sy, sz), activeCyclone.accent);
                                                playHitSfx(false);
                                            }
                                        }
                                    });
                                }
                                if (currentMode !== 'Online Practice' && typeof remotePlayers !== 'undefined') {
                                    Object.entries(remotePlayers).forEach(([rpId, rp]) => {
                                        const rpPos = rp.rig.root.position;
                                        const dist = Math.hypot(rpPos.x - sx, rpPos.z - sz);
                                        if (dist < 2.6 && Math.abs(rpPos.y + 2.0 - sy) < 4.0) {
                                            const hitKey = `r_${rpId}_${sIdx}`;
                                            if (!activeCyclone.shardHits[hitKey] || nowMs - activeCyclone.shardHits[hitKey] > 260) {
                                                activeCyclone.shardHits[hitKey] = nowMs;
                                                const tx = -Math.sin(worldAng);
                                                const tz = -Math.cos(worldAng);
                                                hitRemotePlayer(rp, 18, tx * 0.45, tz * 0.45);
                                                spawnImpactSparks(new THREE.Vector3(sx, sy, sz), activeCyclone.accent);
                                            }
                                        }
                                    });
                                }
                            });
                        }
                        const tickRate = activeCyclone.tickRate || 20;
                        if (activeCyclone.frames % tickRate === 0 && activeCyclone.frames > 0) {
                            dealSpecialAoeDamage(cycPos, 11.5, 32, true);
                            if (activeCyclone.lifesteal) {
                                playerHP = Math.min(playerMaxHP, playerHP + 12);
                                updatePracticeHUD();
                            }
                            spawnSpecialShockwave(cycPos, activeCyclone.color, 7.5);
                            spawnImpactSparks(new THREE.Vector3(cycPos.x, cycPos.y + 2.5, cycPos.z), activeCyclone.accent);
                        }
                        if (activeCyclone.frames <= 0) {
                            spawnSpecialShockwave(cycPos, activeCyclone.accent, activeCyclone.flingOut ? 15.0 : 13.0);
                            dealSpecialAoeDamage(cycPos, activeCyclone.flingOut ? 14.5 : 12.5, activeCyclone.flingOut ? 65 : 50, false);
                            scene.remove(activeCyclone.group);
                            activeCyclone = null;
                        }
                    }

                    if (activeDash) {
                        stickman.position.x += activeDash.dirX * activeDash.speed * dtScale;
                        stickman.position.z += activeDash.dirZ * activeDash.speed * dtScale;
                        moving = true;
                        if (speedLinesEl) speedLinesEl.classList.add('active');

                        // Trail sparks + anime wind ring every 2 frames
                        if (activeDash.frames % 2 === 0) {
                            const trailPos = new THREE.Vector3(stickman.position.x, stickman.position.y + 2.6, stickman.position.z);
                            spawnImpactSparks(trailPos, activeDash.frames % 4 === 0 ? activeDash.color : activeDash.accent);
                            spawnDustPuff(stickman.position.x, stickman.position.z, stickman.position.y);
                            const ringFx = new THREE.Group();
                            ringFx.position.copy(trailPos);
                            ringFx.rotation.y = stickman.rotation.y;
                            const rMat = new THREE.MeshBasicMaterial({ color: activeDash.color, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
                            const rMesh = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.10, 8, 22), rMat);
                            ringFx.add(rMesh);
                            ringFx.userData = { life: 0.75, type: 'stab' };
                            scene.add(ringFx);
                            meleeEffects.push(ringFx);
                        }

                        // Slice enemies along dash path (once per target for crisp 115 dmg + knockback)
                        aiOpponents.forEach(bot => {
                            if (!bot.alive || activeDash.hitSet.has(bot.idx)) return;
                            const bp = bot.rig.root.position;
                            if (Math.hypot(bp.x - stickman.position.x, bp.z - stickman.position.z) < 5.2) {
                                activeDash.hitSet.add(bot.idx);
                                damageAIOpponent(bot, 115, activeDash.dirX * 1.8, activeDash.dirZ * 1.8);
                            }
                        });
                        if (typeof remotePlayers !== 'undefined') {
                            Object.values(remotePlayers).forEach(rp => {
                                if (activeDash.hitSet.has(rp.id)) return;
                                const bp = rp.rig.root.position;
                                if (Math.hypot(bp.x - stickman.position.x, bp.z - stickman.position.z) < 5.2) {
                                    activeDash.hitSet.add(rp.id);
                                    hitRemotePlayer(rp, 115, activeDash.dirX * 1.8, activeDash.dirZ * 1.8);
                                }
                            });
                        }

                        activeDash.frames--;
                        if (activeDash.frames <= 0) {
                            spawnSpecialShockwave(stickman.position, activeDash.color, 7.2);
                            spawnMeleeVfx('swing', activeDash.accent, 2.0, 0);
                            activeDash = null;
                        }
                    }

                    // Keep within 300x300 arena walls
                    stickman.position.x = Math.max(-145, Math.min(145, stickman.position.x));
                    stickman.position.z = Math.max(-145, Math.min(145, stickman.position.z));

                    // Solid 3D obstacle collision + landing on top of cover blocks!
                    const playerR = 0.90;
                    let groundY = 0;
                    for (let i = 0; i < arenaColliders.length; i++) {
                        const col = arenaColliders[i];
                        const inX = stickman.position.x + playerR > col.minX && stickman.position.x - playerR < col.maxX;
                        const inZ = stickman.position.z + playerR > col.minZ && stickman.position.z - playerR < col.maxZ;
                        if (inX && inZ) {
                            const overlapsY = (stickman.position.y + 4.6) > col.minY && stickman.position.y < (col.maxY - 0.45);
                            if (stickman.position.y >= col.maxY - 0.65 && velocityY <= 0.05) {
                                // Standing on or landing on top of the obstacle / skybridge
                                groundY = Math.max(groundY, col.maxY);
                            } else if (overlapsY) {
                                // Solid side collision - must go around or jump over!
                                const pushLeft = (stickman.position.x + playerR) - col.minX;
                                const pushRight = col.maxX - (stickman.position.x - playerR);
                                const pushFront = (stickman.position.z + playerR) - col.minZ;
                                const pushBack = col.maxZ - (stickman.position.z - playerR);
                                const minPush = Math.min(pushLeft, pushRight, pushFront, pushBack);
                                if (minPush === pushLeft) stickman.position.x = col.minX - playerR;
                                else if (minPush === pushRight) stickman.position.x = col.maxX + playerR;
                                else if (minPush === pushFront) stickman.position.z = col.minZ - playerR;
                                else stickman.position.z = col.maxZ + playerR;
                            }
                        }
                    }

                    // Gravity & vertical landing
                    velocityY -= 0.026;
                    stickman.position.y += velocityY;
                    if (stickman.position.y <= groundY) {
                        if (!isGrounded && velocityY < -0.18) {
                            landingSquash = Math.min(1.0, Math.abs(velocityY) * 1.45);
                            spawnDustPuff(stickman.position.x, stickman.position.z, groundY);
                            spawnDustPuff(stickman.position.x, stickman.position.z, groundY);
                            if (airSlamActive) {
                                airSlamActive = false;
                                const sPos = new THREE.Vector3(stickman.position.x, groundY, stickman.position.z);
                                landingSquash = 1.0;
                                camShake = Math.max(camShake, 0.72);
                                dynamicFovBoost = Math.max(dynamicFovBoost, 8.0);
                                spawnSpecialShockwave(sPos, '#00f5d4', 12.0);
                                spawnSpecialShockwave(sPos, '#ffd02b', 7.5);
                                spawnImpactSparks(new THREE.Vector3(sPos.x, sPos.y + 1.5, sPos.z), 0x00f5d4);
                                dealSpecialAoeDamage(sPos, 11.5, 68, false);
                                registerComboHit(68);
                                aiOpponents.forEach(b => {
                                    if (!b.alive) return;
                                    const d = Math.hypot(b.rig.root.position.x - sPos.x, b.rig.root.position.z - sPos.z);
                                    if (d < 11.5) { b.vy = 0.58; b.grounded = false; }
                                });
                                playHitSfx(true);
                            }
                            if (pendingMeteorSlam) {
                                const slam = pendingMeteorSlam;
                                pendingMeteorSlam = null;
                                const slamStyle = slam.style || 'buster';
                                const landPos = new THREE.Vector3(stickman.position.x, groundY, stickman.position.z);
                                const impactPos = new THREE.Vector3(stickman.position.x, groundY + 1.4, stickman.position.z);
                                const quakeRadius = slamStyle === 'hammer' ? 20.0 : slamStyle === 'rpg' ? 18.0 : slamStyle === 'mace' ? 17.0 : slamStyle === 'gloves' ? 14.0 : 15.5;
                                const quakeDmg = slamStyle === 'rpg' ? 175 : slamStyle === 'hammer' ? 165 : slamStyle === 'mace' ? 150 : 145;
                                const burstCount = (slamStyle === 'halberd' || slamStyle === 'gloves') ? 12 : 8;
                                landingSquash = 1.0;
                                meleeComboStep = 2;
                                meleeAnim = 1.0;
                                spawnSpecialShockwave(landPos, slam.color, quakeRadius + 1.0);
                                spawnSpecialShockwave(landPos, slam.accent, quakeRadius * 0.72);
                                spawnSpecialShockwave(landPos, '#ffffff', 7.0);
                                spawnImpactSparks(impactPos, slam.color);
                                spawnImpactSparks(impactPos, slam.accent);
                                spawnImpactSparks(impactPos, 0xffd02b);
                                for (let d = 0; d < burstCount; d++) {
                                    const ang = (d / burstCount) * Math.PI * 2;
                                    spawnDustPuff(landPos.x + Math.cos(ang) * 3.0, landPos.z + Math.sin(ang) * 3.0, groundY);
                                    spawnSpecialProjectile(impactPos, new THREE.Vector3(Math.cos(ang), slamStyle === 'halberd' ? 0.22 : 0.35, Math.sin(ang)).normalize(), {
                                        color: d % 2 === 0 ? slam.color : slam.accent,
                                        size: slamStyle === 'halberd' ? 0.50 : slamStyle === 'rpg' ? 0.52 : 0.42,
                                        speed: slamStyle === 'halberd' ? 1.85 : slamStyle === 'gloves' ? 1.95 : 1.55,
                                        dmg: slamStyle === 'halberd' ? 42 : slamStyle === 'rpg' ? 50 : 35,
                                        life: slamStyle === 'halberd' ? 28 : 24,
                                        explosive: slamStyle === 'rpg'
                                    });
                                }
                                dealSpecialAoeDamage(landPos, quakeRadius, quakeDmg, false);
                                if (slamStyle === 'hammer' && aiOpponents.length > 0) {
                                    aiOpponents.forEach(bot => {
                                        if (!bot.alive) return;
                                        const bp = bot.rig.root.position;
                                        const dx = bp.x - landPos.x;
                                        const dz = bp.z - landPos.z;
                                        const dist = Math.hypot(dx, dz);
                                        if (dist > 0.1 && dist < quakeRadius) {
                                            bp.x += (dx / dist) * 5.0;
                                            bp.z += (dz / dist) * 5.0;
                                            bp.y += 2.2;
                                        }
                                    });
                                } else if (slamStyle === 'mace') {
                                    playerHP = Math.min(playerMaxHP, playerHP + 25);
                                    updatePracticeHUD();
                                }
                                playHitSfx(true);
                                if (camera) camera.position.y += 1.4;
                            }
                        }
                        stickman.position.y = groundY;
                        velocityY = 0;
                        isGrounded = true;
                        jumpsUsed = 0;
                        airSwingCount = 0;
                        airSlamActive = false;
                    } else {
                        isGrounded = false;
                        if (pendingMeteorSlam) {
                            if (pendingMeteorSlam.stage === 'rising' && (velocityY <= 0.08 || Date.now() - pendingMeteorSlam.startedAt > 300)) {
                                pendingMeteorSlam.stage = 'hover';
                                pendingMeteorSlam.hoverUntil = Date.now() + 260;
                                velocityY = 0.02;
                            }
                            if (pendingMeteorSlam.stage === 'hover') {
                                velocityY = 0.024; // Counteract gravity so player hangs suspended at peak height
                                if (Date.now() >= pendingMeteorSlam.hoverUntil) {
                                    pendingMeteorSlam.stage = 'diving';
                                    velocityY = -1.45;
                                    meleeComboStep = 2;
                                    meleeAnim = 1.0;
                                }
                            }
                            if (pendingMeteorSlam.stage === 'diving') {
                                velocityY = Math.min(velocityY, -1.45);
                                spawnImpactSparks(new THREE.Vector3(stickman.position.x, stickman.position.y + 2.5, stickman.position.z), pendingMeteorSlam.color);
                                if (speedLinesEl) speedLinesEl.classList.add('active');
                            }
                        }
                    }
                    if (landingSquash > 0.01) landingSquash *= 0.80; else landingSquash = 0;

                    if (shiftLockEnabled || isScoped || isFiring || meleeAnim > 0.5) {
                        stickman.rotation.y = targetRotation;
                    } else if (moving && (Math.abs(moveWorldX) > 0.001 || Math.abs(moveWorldZ) > 0.001)) {
                        const desiredCharYaw = Math.atan2(-moveWorldX, -moveWorldZ);
                        let yawDiff = desiredCharYaw - stickman.rotation.y;
                        while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
                        while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
                        stickman.rotation.y += yawDiff * 0.24;
                    }

                    // Distance-locked stride phase: planted foot sweeps backward at the EXACT same speed the body moves forward (zero sliding!)
                    myWorldVx = stickman.position.x - prevX;
                    myWorldVz = stickman.position.z - prevZ;
                    const distMoved = Math.hypot(myWorldVx, myWorldVz);
                    if (moving && isGrounded && distMoved > 0.001) {
                        const prevStep = Math.floor(runPhase / Math.PI);
                        runPhase += distMoved / 2.25;
                        const currStep = Math.floor(runPhase / Math.PI);
                        if (currStep !== prevStep) {
                            // Dust burst on every grounded foot push-off!
                            spawnDustPuff(stickman.position.x, stickman.position.z, stickman.position.y);
                        }
                    }
                    if (speedLinesEl) speedLinesEl.classList.toggle('active', (!gameSettings || gameSettings.speedLines) && moving && distMoved > 0.01);

                    // Ground-gripping sprint cycle: firm straight-leg plant during stance, lifted folded knee during swing
                    const lPhase = runPhase;
                    const rPhase = runPhase + Math.PI;
                    function sprintLegAngles(phase) {
                        const s = Math.sin(phase);
                        const c = Math.cos(phase);
                        // Thigh sweeps from forward plant (+1.05) smoothly back through stance to push-off (-0.95)
                        const thigh = s * 1.00 + 0.05;
                        // During stance (c < 0, foot sweeping front->back on ground): leg stays firm & straight to grip floor!
                        // During swing (c > 0, foot moving back->front in air): knee folds high so foot clears the floor!
                        const swingLift = Math.max(0, c);
                        const knee = -(0.06 + swingLift * 1.25);
                        return { thigh, knee };
                    }

                    const lStride = sprintLegAngles(lPhase);
                    const rStride = sprintLegAngles(rPhase);
                    const idleBreath = Math.sin(animationTime * 1.8);
                    let lThighTarget = moving ? lStride.thigh : (0.08 + idleBreath * 0.04 + landingSquash * 0.45);
                    let rThighTarget = moving ? rStride.thigh : (-0.06 - idleBreath * 0.03 + landingSquash * 0.45);
                    let lKneeTarget = moving ? lStride.knee : (-0.12 - idleBreath * 0.04 - landingSquash * 0.85);
                    let rKneeTarget = moving ? rStride.knee : (-0.12 - idleBreath * 0.04 - landingSquash * 0.85);
                    let lArmTarget = moving ? -Math.sin(runPhase) * 1.15 : (-0.12 + idleBreath * 0.08);
                    let lElbowTarget = moving ? (1.05 + Math.max(0, -Math.sin(runPhase)) * 0.45) : (0.42 + idleBreath * 0.06);
                    let lArmYawTarget = 0;

                    if (!isGrounded) {
                        if (velocityY > 0.08) {
                            // Explosive rising anime leap (front knee driven high, trailing leg extended)
                            lThighTarget = 1.05;
                            rThighTarget = -0.35;
                            lKneeTarget = -1.35;
                            rKneeTarget = -0.45;
                            lArmTarget = 0.75;
                            lElbowTarget = 0.65;
                        } else {
                            // Airborne falling balance pose
                            lThighTarget = 0.55;
                            rThighTarget = 0.30;
                            lKneeTarget = -0.95;
                            rKneeTarget = -0.80;
                            lArmTarget = -0.45;
                            lElbowTarget = 0.55;
                        }
                    }

                    // Right arm aims ranged weapons (with varied recoil kicks) OR executes full-body 4-move melee combos!
                    const recoilYaw = recoilKick > 0 ? (shootAnimVariant === 1 ? -0.32 : shootAnimVariant === 2 ? 0.26 : 0) * recoilKick : 0;
                    let rArmTarget = (moving ? (0.35 + Math.sin(runPhase) * 0.25) : (0.30 + idleBreath * 0.06)) + targetPitch * 0.85 + recoilKick * (shootAnimVariant === 0 ? 0.68 : 0.48);
                    let rElbowTarget = Math.max(0.05, (moving ? (1.18 - Math.sin(runPhase) * 0.18) : (1.22 - idleBreath * 0.05)) + targetPitch * 0.15 + recoilKick * (shootAnimVariant === 2 ? 0.65 : 0.40));
                    let rArmYawTarget = recoilYaw;
                    let meleeTwist = recoilYaw * 0.55;
                    let meleeLean = recoilKick * 0.14;
                    let meleeBank = recoilYaw * 0.35;
                    let meleeHop = -landingSquash * 0.35;

                    const equippedWeaponObj = ITEM_BY_ID[playerState.equipped.weapons];
                    const isMinigunHeld = equippedWeaponObj && equippedWeaponObj.style === 'minigun';
                    let lArmRollTarget = -0.30;
                    if (isMinigunHeld) {
                        // Right hand on rear grip, left hand reaches across & up onto the top carry handle
                        lArmTarget = rArmTarget + 1.13;
                        lElbowTarget = Math.max(0.10, rElbowTarget - 0.70);
                        lArmYawTarget = -0.58 + recoilYaw * 0.5;
                        lArmRollTarget = 0.18;
                    }

                    if (meleeAnim > 0) {
                        const t = 1 - meleeAnim; // 0 -> 1
                        const easeOut = 1 - Math.pow(1 - t, 3);
                        const pulse = Math.sin(t * Math.PI);

                        // Dynamic forward micro-lunge on strike frames
                        if (t < 0.42 && meleeComboStep !== 3) {
                            stickman.translateZ(-0.14);
                        }

                        if (meleeComboStep === 3) {
                            // Move 4 Finisher: Airborne 360° whirlwind anime tornado spin!
                            rArmTarget = 1.50;
                            rElbowTarget = 0.12;
                            rArmYawTarget = meleeSwingDir * 1.25;
                            lArmTarget = 1.35;
                            lElbowTarget = 0.25;
                            lArmYawTarget = -meleeSwingDir * 1.15;
                            meleeTwist = meleeSwingDir * (t * Math.PI * 2);
                            meleeLean = -0.26 * pulse;
                            meleeBank = meleeSwingDir * 0.24 * pulse;
                            meleeHop = pulse * 0.62;
                            lThighTarget = 0.55 * pulse;
                            rThighTarget = -0.35 * pulse;
                            lKneeTarget = -1.05 * pulse;
                            rKneeTarget = -0.75 * pulse;
                        } else if (meleeType === 'swing') {
                            if (meleeComboStep === 0) {
                                // Move 1: Wide horizontal right-to-left anime slash with off-hand whip
                                rArmTarget = 1.52;
                                rElbowTarget = 0.18;
                                rArmYawTarget = -1.75 + easeOut * 3.50;
                                lArmTarget = -0.95 * pulse;
                                lElbowTarget = 0.75;
                                meleeTwist = -0.82 + easeOut * 1.64;
                                meleeLean = -0.22 * pulse;
                                meleeBank = -0.18 * pulse;
                                meleeHop = -0.14 * pulse;
                                if (!moving && isGrounded) {
                                    lThighTarget = 0.52 * pulse; rThighTarget = -0.45 * pulse;
                                    lKneeTarget = -0.55 * pulse; rKneeTarget = -0.25 * pulse;
                                }
                            } else if (meleeComboStep === 1) {
                                // Move 2: Snappy diagonal reverse-backhand slash
                                rArmTarget = 1.05 + easeOut * 0.95;
                                rElbowTarget = 0.38 - pulse * 0.28;
                                rArmYawTarget = 1.75 - easeOut * 3.50;
                                lArmTarget = 0.75 * pulse;
                                lElbowTarget = 0.95;
                                meleeTwist = 0.85 - easeOut * 1.70;
                                meleeLean = -0.24 * pulse;
                                meleeBank = 0.22 * pulse;
                                meleeHop = -0.12 * pulse;
                                if (!moving && isGrounded) {
                                    lThighTarget = -0.45 * pulse; rThighTarget = 0.55 * pulse;
                                    lKneeTarget = -0.25 * pulse; rKneeTarget = -0.60 * pulse;
                                }
                            } else {
                                // Move 3: Leaping overhead vertical anime cleave slam!
                                rArmTarget = 2.95 - easeOut * 2.55;
                                rElbowTarget = 0.22 + pulse * 0.30;
                                rArmYawTarget = 0;
                                lArmTarget = 2.45 - easeOut * 2.35;
                                lElbowTarget = 0.35;
                                meleeTwist = -0.22 * pulse;
                                meleeLean = 0.34 - easeOut * 0.78;
                                meleeHop = pulse * 0.68 - Math.max(0, t - 0.65) * 0.55;
                                lThighTarget = 0.65 * pulse; rThighTarget = -0.25 * pulse;
                                lKneeTarget = -0.95 * pulse; rKneeTarget = -0.55 * pulse;
                            }
                        } else {
                            if (meleeComboStep === 0) {
                                // Move 1: Deep forward spear lunge stab with off-hand counterbalance
                                rArmTarget = 0.40 + pulse * 1.25;
                                rElbowTarget = 1.30 - pulse * 1.25;
                                lArmTarget = -1.05 * pulse;
                                lElbowTarget = 0.65;
                                meleeTwist = -0.52 * pulse;
                                meleeLean = -0.34 * pulse;
                                meleeBank = -0.12 * pulse;
                                meleeHop = -0.18 * pulse;
                                if (!moving && isGrounded) {
                                    lThighTarget = 0.68 * pulse; rThighTarget = -0.58 * pulse;
                                    lKneeTarget = -0.70 * pulse; rKneeTarget = -0.20 * pulse;
                                }
                            } else if (meleeComboStep === 1) {
                                // Move 2: Wide sweeping polearm slash across the front
                                rArmTarget = 1.46;
                                rElbowTarget = 0.20;
                                rArmYawTarget = -1.65 + easeOut * 3.30;
                                lArmTarget = -0.85 * pulse;
                                lElbowTarget = 0.70;
                                meleeTwist = -0.78 + easeOut * 1.56;
                                meleeLean = -0.22 * pulse;
                                meleeBank = 0.18 * pulse;
                                meleeHop = -0.12 * pulse;
                            } else {
                                // Move 3: Explosive rising upward spear uppercut lunge!
                                rArmTarget = 0.30 + easeOut * 2.10;
                                rElbowTarget = 1.20 - pulse * 1.12;
                                rArmYawTarget = -0.40 + easeOut * 0.80;
                                lArmTarget = -0.95 * pulse;
                                lElbowTarget = 0.85;
                                meleeTwist = -0.55 + easeOut * 1.10;
                                meleeLean = -0.32 * pulse;
                                meleeHop = pulse * 0.58;
                                lThighTarget = 0.75 * pulse; rThighTarget = -0.35 * pulse;
                                lKneeTarget = -1.05 * pulse; rKneeTarget = -0.45 * pulse;
                            }
                        }
                    }

                    if (activeDash) {
                        // Low aerodynamic anime dragon-pierce dash pose!
                        rArmTarget = 1.62;
                        rElbowTarget = 0.05;
                        rArmYawTarget = 0;
                        lArmTarget = -1.35;
                        lElbowTarget = 0.25;
                        lThighTarget = 0.85;
                        rThighTarget = -0.95;
                        lKneeTarget = -0.95;
                        rKneeTarget = -0.35;
                        meleeLean = -0.58;
                        meleeTwist = -0.32;
                        meleeHop = 0.22;
                    }

                    if (pendingMeteorSlam) {
                        if (pendingMeteorSlam.stage === 'rising' || pendingMeteorSlam.stage === 'hover') {
                            // Weapon rises high overhead as player ascends to peak height
                            const riseT = Math.min(1, (Date.now() - pendingMeteorSlam.startedAt) / 240);
                            rArmTarget = 1.35 + riseT * 1.45;
                            rElbowTarget = 0.22;
                            rArmYawTarget = 0;
                            lArmTarget = 1.55 + riseT * 0.85;
                            lElbowTarget = 0.35;
                            meleeLean = 0.24 * riseT;
                        } else {
                            // At peak height, bring the weapon crashing straight down in a heavy slam!
                            rArmTarget = 0.42;
                            rElbowTarget = 0.14;
                            rArmYawTarget = 0;
                            lArmTarget = 0.45;
                            lElbowTarget = 0.25;
                            meleeLean = -0.45;
                            meleeTwist = 0.25;
                        }
                    }

                    const armLerp = (meleeAnim > 0 || activeDash || pendingMeteorSlam) ? 0.65 : 0.34;
                    gameRig.leftLeg.rotation.x += (lThighTarget - gameRig.leftLeg.rotation.x) * 0.65;
                    gameRig.rightLeg.rotation.x += (rThighTarget - gameRig.rightLeg.rotation.x) * 0.65;
                    gameRig.leftKnee.rotation.x += (lKneeTarget - gameRig.leftKnee.rotation.x) * 0.65;
                    gameRig.rightKnee.rotation.x += (rKneeTarget - gameRig.rightKnee.rotation.x) * 0.65;
                    gameRig.leftArm.rotation.x += (lArmTarget - gameRig.leftArm.rotation.x) * armLerp;
                    gameRig.leftArm.rotation.y += (lArmYawTarget - gameRig.leftArm.rotation.y) * armLerp;
                    gameRig.leftArm.rotation.z += (lArmRollTarget - gameRig.leftArm.rotation.z) * armLerp;
                    gameRig.leftElbow.rotation.x += (lElbowTarget - gameRig.leftElbow.rotation.x) * armLerp;
                    gameRig.rightArm.rotation.x += (rArmTarget - gameRig.rightArm.rotation.x) * armLerp;
                    gameRig.rightArm.rotation.y += (rArmYawTarget - gameRig.rightArm.rotation.y) * armLerp;
                    gameRig.rightElbow.rotation.x += (rElbowTarget - gameRig.rightElbow.rotation.x) * armLerp;

                    // Plant firmly into the floor at mid-stance (cos^2 peak), lift off the floor on push-off!
                    const flightLift = Math.max(0, Math.abs(Math.sin(runPhase)) - 0.55) * 0.55;
                    const stanceDip = -0.10 * (1 - Math.abs(Math.sin(runPhase)));
                    const targetHop = (moving ? (flightLift + stanceDip) : (idleBreath * 0.06)) + meleeHop;
                    gameRig.body.position.y += (targetHop - gameRig.body.position.y) * 0.36;

                    const targetLean = (moving ? -0.24 : 0) + meleeLean;
                    const targetTwist = (moving ? Math.sin(runPhase) * 0.14 : 0) + meleeTwist;
                    const targetBank = (moving ? (-strafeDir * 0.13 + Math.cos(runPhase) * 0.05) : 0) + meleeBank;
                    const bodyLerp = meleeAnim > 0 ? 0.38 : 0.22;
                    gameRig.body.rotation.x += (targetLean - gameRig.body.rotation.x) * bodyLerp;
                    if (meleeAnim > 0 && meleeComboStep === 3) {
                        // Direct full 360° rotation with zero lerp lag
                        gameRig.body.rotation.y = meleeTwist;
                    } else {
                        gameRig.body.rotation.y += (targetTwist - gameRig.body.rotation.y) * bodyLerp;
                    }
                    gameRig.body.rotation.z += (targetBank - gameRig.body.rotation.z) * bodyLerp;

                    // Expressive Cartoon Squash-and-Stretch Physics (volume-preserving jump stretch, bouncy land squash, dash & attack pop!)
                    let targetSy = 1.32;
                    let targetSx = 1.32;
                    let targetSz = 1.32;
                    if (activeDash) {
                        targetSy = 1.32 * 0.90;
                        targetSx = 1.32 * 0.96;
                        targetSz = 1.32 * 1.18;
                    } else if (!isGrounded) {
                        const jumpStretch = Math.min(0.16, Math.max(-0.08, velocityY * 0.14));
                        targetSy = 1.32 * (1 + jumpStretch);
                        const inv = 1 / Math.sqrt(1 + jumpStretch);
                        targetSx = 1.32 * inv;
                        targetSz = 1.32 * inv;
                    } else if (landingSquash > 0.01) {
                        const sq = Math.min(0.26, landingSquash * 0.28);
                        targetSy = 1.32 * (1 - sq);
                        const inv = 1 / Math.sqrt(1 - sq);
                        targetSx = 1.32 * inv;
                        targetSz = 1.32 * inv;
                    } else if (meleeAnim > 0) {
                        const pop = Math.sin((1 - meleeAnim) * Math.PI) * 0.08;
                        targetSy = 1.32 * (1 + pop);
                        targetSx = 1.32 * (1 - pop * 0.45);
                        targetSz = 1.32 * (1 + pop * 0.55);
                    } else if (moving) {
                        const strideBounce = Math.abs(Math.sin(runPhase)) * 0.055;
                        targetSy = 1.32 * (1 + strideBounce);
                        targetSx = 1.32 * (1 - strideBounce * 0.45);
                        targetSz = 1.32 * (1 - strideBounce * 0.45);
                    } else {
                        targetSy = 1.32 * (1 + idleBreath * 0.025);
                        targetSx = 1.32 * (1 - idleBreath * 0.012);
                        targetSz = 1.32 * (1 - idleBreath * 0.012);
                    }
                    gameRig.body.scale.x += (targetSx - gameRig.body.scale.x) * 0.28;
                    gameRig.body.scale.y += (targetSy - gameRig.body.scale.y) * 0.28;
                    gameRig.body.scale.z += (targetSz - gameRig.body.scale.z) * 0.28;

                    // Over-the-right-shoulder camera (Shift Lock ON) or centered free-orbit camera (Shift Lock OFF)
                    const rotY = (shiftLockEnabled || isScoped) ? stickman.rotation.y : targetRotation;
                    const pitch = targetPitch;
                    const shoulderOffset = (shiftLockEnabled || isScoped) ? (gameSettings ? gameSettings.camShoulder : 2.35) : 0;
                    const rightX = Math.cos(rotY) * shoulderOffset;
                    const rightZ = -Math.sin(rotY) * shoulderOffset;
                    const forwardX = -Math.sin(rotY);
                    const forwardZ = -Math.cos(rotY);

                    const pivotX = stickman.position.x + rightX * 0.45;
                    const pivotY = stickman.position.y + 4.35;
                    const pivotZ = stickman.position.z + rightZ * 0.45;

                    const camDist = isScoped ? 0.0 : (gameSettings ? gameSettings.camDist : 11.2);
                    const camHeight = isScoped ? 4.75 : (gameSettings ? gameSettings.camHeight : 5.6);
                    const horizDist = camDist * Math.cos(pitch);
                    let desiredX = isScoped
                        ? (stickman.position.x + forwardX * 0.55)
                        : (stickman.position.x - forwardX * horizDist + rightX);
                    let desiredZ = isScoped
                        ? (stickman.position.z + forwardZ * 0.55)
                        : (stickman.position.z - forwardZ * horizDist + rightZ);
                    let desiredY = isScoped
                        ? (stickman.position.y + 4.75)
                        : Math.max(1.5, stickman.position.y + camHeight - Math.sin(pitch) * 6.5);

                    // 1. Ray-clip against outer perimeter arena walls (±147.0 inner clearance)
                    const camWallLimit = 147.0;
                    const dxCam = desiredX - pivotX;
                    const dyCam = desiredY - pivotY;
                    const dzCam = desiredZ - pivotZ;
                    let bestT = 1.0;

                    if (dxCam !== 0) {
                        if (desiredX > camWallLimit) bestT = Math.min(bestT, (camWallLimit - pivotX) / dxCam);
                        else if (desiredX < -camWallLimit) bestT = Math.min(bestT, (-camWallLimit - pivotX) / dxCam);
                    }
                    if (dzCam !== 0) {
                        if (desiredZ > camWallLimit) bestT = Math.min(bestT, (camWallLimit - pivotZ) / dzCam);
                        else if (desiredZ < -camWallLimit) bestT = Math.min(bestT, (-camWallLimit - pivotZ) / dzCam);
                    }

                    // 2. Slab ray-clip against all cover walls & bunkers in arenaColliders
                    const pad = 0.75;
                    for (let i = 0; i < arenaColliders.length; i++) {
                        const col = arenaColliders[i];
                        let tMin = 0.0, tMax = bestT;
                        const slabs = [
                            [pivotX, dxCam, col.minX - pad, col.maxX + pad],
                            [pivotY, dyCam, col.minY - pad, col.maxY + pad],
                            [pivotZ, dzCam, col.minZ - pad, col.maxZ + pad]
                        ];
                        let hitBox = true;
                        for (let s = 0; s < 3; s++) {
                            const [p, d, mn, mx] = slabs[s];
                            if (Math.abs(d) < 1e-6) {
                                if (p < mn || p > mx) { hitBox = false; break; }
                            } else {
                                let t1 = (mn - p) / d;
                                let t2 = (mx - p) / d;
                                if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
                                tMin = Math.max(tMin, t1);
                                tMax = Math.min(tMax, t2);
                                if (tMin > tMax) { hitBox = false; break; }
                            }
                        }
                        if (hitBox && tMin >= 0 && tMin < bestT) {
                            bestT = Math.max(0.18, tMin - 0.03);
                        }
                    }

                    desiredX = Math.max(-camWallLimit, Math.min(camWallLimit, pivotX + dxCam * bestT));
                    desiredY = Math.max(1.5, pivotY + dyCam * bestT);
                    desiredZ = Math.max(-camWallLimit, Math.min(camWallLimit, pivotZ + dzCam * bestT));

                    const baseSmooth = gameSettings ? gameSettings.camSmooth : 0.18;
                    const camLerp = isScoped ? 0.55 : (bestT < 0.99 ? Math.max(0.45, baseSmooth) : baseSmooth);
                    camera.position.x += (desiredX - camera.position.x) * camLerp;
                    camera.position.y += (desiredY - camera.position.y) * camLerp;
                    camera.position.z += (desiredZ - camera.position.z) * camLerp;

                    // Dynamic Combat FOV (unique Gun Scope ADS zoom, dash boost, finisher zoom punch, slow-mo KO!)
                    const baseFov = isScoped ? currentScopeFov : (gameSettings ? gameSettings.camFov : 65);
                    const targetFov = baseFov + (isScoped ? 0 : dynamicFovBoost) - (slowMoFrames > 0 ? 7.5 : 0);
                    if (Math.abs(camera.fov - targetFov) > 0.08) {
                        camera.fov += (targetFov - camera.fov) * 0.16;
                        camera.updateProjectionMatrix();
                    }
                    dynamicFovBoost *= 0.88;
                    if (dynamicFovBoost < 0.05) dynamicFovBoost = 0;
                    if (slowMoFrames > 0) slowMoFrames--;

                    // Expire 10s multi-kill window & update Killstreak Anime Power Aura (3+ streak)
                    if (killstreakCount > 0 && killstreakExpiresAt > 0 && Date.now() > killstreakExpiresAt) {
                        killstreakCount = 0;
                        killstreakExpiresAt = 0;
                    }
                    if (killstreakCount >= 3 && gameRig) {
                        if (!gameRig._streakAura) {
                            const auraGeo = new THREE.TorusGeometry(1.55, 0.09, 8, 28);
                            const auraMat = new THREE.MeshBasicMaterial({ color: 0xffd02b, transparent: true, opacity: 0.82 });
                            const auraRing = new THREE.Mesh(auraGeo, auraMat);
                            auraRing.rotation.x = Math.PI / 2;
                            auraRing.position.y = 0.22;
                            gameRig.root.add(auraRing);
                            gameRig._streakAura = auraRing;
                        }
                        const auraCol = killstreakCount >= 8 ? 0xff2a5f : killstreakCount >= 5 ? 0x00f5d4 : 0xffd02b;
                        gameRig._streakAura.visible = true;
                        gameRig._streakAura.material.color.setHex(auraCol);
                        gameRig._streakAura.rotation.z += 0.09;
                        const s = 1.0 + Math.sin(Date.now() * 0.012) * 0.14;
                        gameRig._streakAura.scale.set(s, s, 1);
                        if (Math.random() < 0.28) {
                            spawnImpactSparks(new THREE.Vector3(
                                stickman.position.x + (Math.random() - 0.5) * 2.4,
                                stickman.position.y + 0.5 + Math.random() * 2.5,
                                stickman.position.z + (Math.random() - 0.5) * 2.4
                            ), auraCol);
                        }
                    } else if (gameRig && gameRig._streakAura) {
                        gameRig._streakAura.visible = false;
                    }

                    // Combo timer decay
                    if (liveComboCount > 0 && Date.now() > liveComboUntil) {
                        liveComboCount = 0;
                        if (typeof updateComboHudUI === 'function') updateComboHudUI();
                    }

                    const lookDist = 14;
                    camera.lookAt(
                        stickman.position.x + rightX + forwardX * lookDist * Math.cos(pitch),
                        stickman.position.y + 4.0 + Math.sin(pitch) * lookDist,
                        stickman.position.z + rightZ + forwardZ * lookDist * Math.cos(pitch)
                    );
                    updateAIOpponents();
                    updateRemotePlayers();
                    updateHealthChests();
                    if (activeEmote && gameRig) {
                        activeEmote.frames--;
                        const prog = 1 - (activeEmote.frames / activeEmote.maxFrames);
                        if (activeEmote.type === 'backflip') {
                            gameRig.body.rotation.x = -prog * Math.PI * 2;
                            gameRig.body.position.y = Math.sin(prog * Math.PI) * 1.6;
                        } else if (activeEmote.type === 'spin') {
                            gameRig.body.rotation.y = prog * Math.PI * 4;
                            gameRig.leftArm.rotation.z = -1.2;
                            gameRig.rightArm.rotation.z = 1.2;
                        } else {
                            gameRig.leftArm.rotation.x = 1.4;
                            gameRig.rightArm.rotation.x = 1.4;
                            gameRig.leftElbow.rotation.x = 1.5;
                            gameRig.rightElbow.rotation.x = 1.5;
                        }
                        if (activeEmote.frames <= 0) {
                            gameRig.body.rotation.x = 0;
                            gameRig.body.rotation.y = 0;
                            gameRig.body.position.y = 0;
                            activeEmote = null;
                        }
                    }
                    updateSpecialBarUI();
                    updateForceFieldVisual();
                    updateMinimap();
                } else if (spectating) {
                    if (speedLinesEl) speedLinesEl.classList.remove('active');
                    stickman.visible = false;
                    updateAIOpponents();
                    updateRemotePlayers();
                    updateHealthChests();

                    const targets = getSpectateTargets();
                    if (spectateMode === 'player' && targets.length > 0) {
                        if (spectateTargetIdx >= targets.length) {
                            spectateTargetIdx = 0;
                            updateSpectateHUD();
                        }
                        const t = targets[spectateTargetIdx];
                        const tp = t.rig.root.position;
                        if (!spectateLookInitialized) {
                            spectateLookPos.set(tp.x, tp.y + 3.4, tp.z);
                            spectateLookInitialized = true;
                        } else {
                            spectateLookPos.x += (tp.x - spectateLookPos.x) * 0.22;
                            spectateLookPos.y += (tp.y + 3.4 - spectateLookPos.y) * 0.22;
                            spectateLookPos.z += (tp.z - spectateLookPos.z) * 0.22;
                        }
                        const orbitDist = 11.5;
                        camera.position.set(
                            Math.max(-146, Math.min(146, spectateLookPos.x + Math.sin(spectateYaw) * Math.cos(spectatePitch) * orbitDist)),
                            Math.max(2.0, Math.min(85, spectateLookPos.y + 1.0 + Math.sin(spectatePitch) * orbitDist)),
                            Math.max(-146, Math.min(146, spectateLookPos.z + Math.cos(spectateYaw) * Math.cos(spectatePitch) * orbitDist))
                        );
                        camera.lookAt(spectateLookPos.x, spectateLookPos.y, spectateLookPos.z);
                    } else {
                        if (spectateMode === 'player') {
                            spectateMode = 'free';
                            spectateFreePos.copy(camera.position);
                            updateSpectateHUD();
                        }
                        const fwdX = -Math.sin(spectateYaw) * Math.cos(spectatePitch);
                        const fwdY = -Math.sin(spectatePitch);
                        const fwdZ = -Math.cos(spectateYaw) * Math.cos(spectatePitch);
                        const rgtX = Math.cos(spectateYaw);
                        const rgtZ = -Math.sin(spectateYaw);
                        const flySpeed = 0.68;
                        if (moveForward) {
                            spectateFreePos.x += fwdX * flySpeed;
                            spectateFreePos.y += fwdY * flySpeed;
                            spectateFreePos.z += fwdZ * flySpeed;
                        }
                        if (moveBackward) {
                            spectateFreePos.x -= fwdX * flySpeed;
                            spectateFreePos.y -= fwdY * flySpeed;
                            spectateFreePos.z -= fwdZ * flySpeed;
                        }
                        if (moveRight) {
                            spectateFreePos.x += rgtX * flySpeed;
                            spectateFreePos.z += rgtZ * flySpeed;
                        }
                        if (moveLeft) {
                            spectateFreePos.x -= rgtX * flySpeed;
                            spectateFreePos.z -= rgtZ * flySpeed;
                        }
                        if (spectateUp) spectateFreePos.y += flySpeed * 0.8;
                        if (spectateDown) spectateFreePos.y -= flySpeed * 0.8;

                        spectateFreePos.x = Math.max(-146, Math.min(146, spectateFreePos.x));
                        spectateFreePos.y = Math.max(2.0, Math.min(85, spectateFreePos.y));
                        spectateFreePos.z = Math.max(-146, Math.min(146, spectateFreePos.z));

                        camera.position.lerp(spectateFreePos, 0.28);
                        camera.lookAt(
                            camera.position.x + fwdX * 14,
                            camera.position.y + fwdY * 14,
                            camera.position.z + fwdZ * 14
                        );
                    }
                } else if (currentScreen === 'title-screen') {
                    if (speedLinesEl) speedLinesEl.classList.remove('active');
                    if (titleRivalRig) titleRivalRig.root.visible = true;

                    // One-shot 2-Stickman Anime Intro: Sprint -> Leap -> FREEZE ON CLASH!
                    titleTime += 0.032;
                    const rival = titleRivalRig;
                    let clashShake = 0;

                    function setFighterPose(rig, x, y, facing, lThigh, rThigh, lKnee, rKnee, lArm, lElbow, rArm, rArmYaw, rElbow, lean, twist, lerpAmt = 0.4) {
                        rig.root.position.set(x, y, 0);
                        rig.root.rotation.y = facing;
                        rig.leftLeg.rotation.x += (lThigh - rig.leftLeg.rotation.x) * lerpAmt;
                        rig.rightLeg.rotation.x += (rThigh - rig.rightLeg.rotation.x) * lerpAmt;
                        rig.leftKnee.rotation.x += (lKnee - rig.leftKnee.rotation.x) * lerpAmt;
                        rig.rightKnee.rotation.x += (rKnee - rig.rightKnee.rotation.x) * lerpAmt;
                        rig.leftArm.rotation.x += (lArm - rig.leftArm.rotation.x) * lerpAmt;
                        rig.leftElbow.rotation.x += (lElbow - rig.leftElbow.rotation.x) * lerpAmt;
                        rig.rightArm.rotation.x += (rArm - rig.rightArm.rotation.x) * lerpAmt;
                        rig.rightArm.rotation.y += (rArmYaw - rig.rightArm.rotation.y) * lerpAmt;
                        rig.rightElbow.rotation.x += (rElbow - rig.rightElbow.rotation.x) * lerpAmt;
                        rig.body.position.y = 0;
                        rig.body.rotation.x += (lean - rig.body.rotation.x) * lerpAmt;
                        rig.body.rotation.y += (twist - rig.body.rotation.y) * lerpAmt;
                        rig.body.rotation.z *= 0.85;
                    }

                    if (titleTime < 2.35) {
                        // Phase 1: Start far back (±16.5) and charge across the arena with grounded strides
                        const p = titleTime / 2.35;
                        const distTraveled = p * 12.65;
                        const dist = 16.5 - distTraveled; // 16.5 -> 3.85
                        const ph = distTraveled / 2.05; // Distance-locked floor grip!
                        const ls = Math.sin(ph), lc = Math.cos(ph);
                        const rs = -ls, rc = -lc;
                        const lThigh = ls * 1.05 + 0.05;
                        const rThigh = rs * 1.05 + 0.05;
                        const lKnee = -(0.06 + Math.max(0, lc) * 1.25);
                        const rKnee = -(0.06 + Math.max(0, rc) * 1.25);
                        const hop = Math.max(0, Math.abs(ls) - 0.55) * 0.45 - 0.08 * (1 - Math.abs(ls));

                        setFighterPose(gameRig, -dist, hop, -Math.PI / 2, lThigh, rThigh, lKnee, rKnee, -ls * 1.15, 1.15, 0.55, -0.35, 1.05, -0.26, ls * 0.16, 0.72);
                        if (rival) setFighterPose(rival, dist, hop, Math.PI / 2, rThigh, lThigh, rKnee, lKnee, -rs * 1.15, 1.15, 0.55, 0.35, 1.05, -0.26, -ls * 0.16, 0.72);
                        if (Math.random() < 0.25) {
                            spawnDustPuff(-dist, 0, 0);
                            spawnDustPuff(dist, 0, 0);
                        }
                    } else if (titleTime < 2.90) {
                        // Phase 2: Leap into dramatic mid-air clash, stopping right as weapons are about to hit!
                        const p = (titleTime - 2.35) / 0.55; // 0 -> 1
                        const ease = 1 - Math.pow(1 - p, 2);
                        const dist = 3.85 - ease * 0.80; // 3.85 -> 3.05
                        const arcY = Math.sin(ease * Math.PI * 0.5) * 1.55;

                        setFighterPose(gameRig, -dist, arcY, -Math.PI / 2, 0.75, -0.55, -1.10, -0.55, -0.65, 0.95, 1.42, -0.55 + ease * 0.65, 0.24, -0.24, -0.35 + ease * 0.50, 0.55);
                        if (rival) setFighterPose(rival, dist, arcY, Math.PI / 2, -0.55, 0.75, -0.55, -1.10, -0.65, 0.95, 1.42, 0.55 - ease * 0.65, 0.24, -0.24, 0.35 - ease * 0.50, 0.55);
                    } else {
                        // Phase 3: DRAMATIC CLOSE-UP FREEZE RIGHT AS WEAPONS ARE ABOUT TO HIT!
                        if (!titleClashed) {
                            titleClashed = true;
                            spawnImpactSparks(new THREE.Vector3(0, 4.7, 0), 0x00f5d4);
                            spawnImpactSparks(new THREE.Vector3(0, 4.7, 0), 0xffd02b);
                            spawnImpactSparks(new THREE.Vector3(0, 4.7, 0), 0xff2a5f);
                        }
                        const postClash = titleTime - 2.90;
                        if (postClash < 0.25) {
                            clashShake = (0.25 - postClash) * 0.85;
                        }
                        // Freeze both fighters cleanly at x = ±3.05 right as weapons are about to collide
                        setFighterPose(gameRig, -3.05, 1.55, -Math.PI / 2, 0.75, -0.55, -1.10, -0.55, -0.65, 0.95, 1.42, 0.10, 0.24, -0.24, 0.15, 0.35);
                        if (rival) setFighterPose(rival, 3.05, 1.55, Math.PI / 2, -0.55, 0.75, -0.55, -1.10, -0.65, 0.95, 1.42, -0.10, 0.24, -0.24, -0.15, 0.35);
                    }

                    // Single continuous smooth-eased camera movement from wide establishing shot -> tight high-angle clash close-up!
                    const camP = Math.min(1, titleTime / 2.90);
                    const camEase = camP < 0.5 ? 2 * camP * camP : 1 - Math.pow(-2 * camP + 2, 2) / 2;
                    camera.position.x = 0.25 * camEase + (Math.random() - 0.5) * clashShake;
                    camera.position.y = 5.0 + (6.8 - 5.0) * camEase + (Math.random() - 0.5) * clashShake;
                    camera.position.z = 18.5 + (5.4 - 18.5) * camEase;
                    camera.lookAt(0, 3.0 + (4.65 - 3.0) * camEase, 0);
                } else {
                    if (speedLinesEl) speedLinesEl.classList.remove('active');
                    if (titleRivalRig) titleRivalRig.root.visible = false;
                    // Smoothly glide into Main Menu Lobby Showcase (standing cleanly ON TOP of any center platform!)
                    let menuGroundY = 0;
                    for (let c = 0; c < arenaColliders.length; c++) {
                        const col = arenaColliders[c];
                        if (0 >= col.minX && 0 <= col.maxX && 0 >= col.minZ && 0 <= col.maxZ) {
                            menuGroundY = Math.max(menuGroundY, col.maxY);
                        }
                    }
                    stickman.position.set(0, menuGroundY, 0);
                    stickman.rotation.y += (menuCharYaw - stickman.rotation.y) * 0.22;
                    gameRig.leftLeg.rotation.x *= 0.85;
                    gameRig.rightLeg.rotation.x *= 0.85;
                    gameRig.leftLeg.rotation.z *= 0.85;
                    gameRig.rightLeg.rotation.z *= 0.85;
                    gameRig.leftKnee.rotation.x += (-0.08 - gameRig.leftKnee.rotation.x) * 0.15;
                    gameRig.rightKnee.rotation.x += (-0.08 - gameRig.rightKnee.rotation.x) * 0.15;
                    const menuWep = ITEM_BY_ID[playerState.equipped.weapons];
                    const isMenuMg = menuWep && menuWep.style === 'minigun';
                    gameRig.leftArm.rotation.x += ((isMenuMg ? 1.38 : -0.10) - gameRig.leftArm.rotation.x) * 0.15;
                    gameRig.leftArm.rotation.y += ((isMenuMg ? -0.58 : 0) - gameRig.leftArm.rotation.y) * 0.15;
                    gameRig.leftArm.rotation.z += ((isMenuMg ? 0.18 : -0.30) - gameRig.leftArm.rotation.z) * 0.15;
                    gameRig.leftElbow.rotation.x += ((isMenuMg ? 0.52 : 0.35) - gameRig.leftElbow.rotation.x) * 0.15;
                    gameRig.rightArm.rotation.x += (0.25 - gameRig.rightArm.rotation.x) * 0.15;
                    gameRig.rightArm.rotation.y *= 0.85;
                    gameRig.rightArm.rotation.z += (0.30 - gameRig.rightArm.rotation.z) * 0.15;
                    gameRig.rightElbow.rotation.x += (1.25 - gameRig.rightElbow.rotation.x) * 0.15;
                    gameRig.body.position.y = 0;
                    gameRig.body.rotation.x *= 0.85;
                    gameRig.body.rotation.y *= 0.85;
                    gameRig.body.rotation.z *= 0.85;
                    gameRig.body.scale.set(1.35, 1.35, 1.35);

                    camera.position.x += (0.4 - camera.position.x) * 0.12;
                    camera.position.y += ((menuGroundY + 4.2 + menuCamHeightOffset) - camera.position.y) * 0.12;
                    camera.position.z += (menuCamDist - camera.position.z) * 0.12;
                    camera.lookAt(0.4, menuGroundY + 3.0, 0);
                }
            }

            let shakeX = 0, shakeY = 0;
            if (camShake > 0.01 && camera && gameActive) {
                shakeX = (Math.random() - 0.5) * camShake;
                shakeY = (Math.random() - 0.5) * camShake;
                camera.position.x += shakeX;
                camera.position.y += shakeY;
                camShake *= 0.78;
            } else {
                camShake = 0;
            }
            if (bloomComposer && scene && camera) bloomComposer.render();
            else if (renderer && scene && camera) renderer.render(scene, camera);
            if (shakeX || shakeY) {
                camera.position.x -= shakeX;
                camera.position.y -= shakeY;
            }
        }

        // Initial UI & Live 3D Lobby Boot
        updateUsernameDisplays();
        updateCoinDisplays();
        updateLoadoutSummary();
        init3DWorld();

        // Register minimal Service Worker + Android native Install App button
        if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
            navigator.serviceWorker.register('./sw.js').catch(() => {});
        }
        let deferredInstallPrompt = null;
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            deferredInstallPrompt = e;
            let btn = document.getElementById('pwa-install-btn');
            if (!btn) {
                btn = document.createElement('button');
                btn.id = 'pwa-install-btn';
                btn.textContent = '📲 Install App';
                btn.style.cssText = 'position:fixed;bottom:14px;left:14px;z-index:9999;padding:10px 16px;border-radius:10px;border:2px solid #00f5d4;background:rgba(8,10,20,0.92);color:#00f5d4;font-weight:900;font-size:14px;letter-spacing:0.6px;cursor:pointer;box-shadow:0 4px 16px rgba(0,245,212,0.35);';
                btn.addEventListener('click', async () => {
                    if (!deferredInstallPrompt) return;
                    deferredInstallPrompt.prompt();
                    try { await deferredInstallPrompt.userChoice; } catch {}
                    deferredInstallPrompt = null;
                    btn.remove();
                });
                document.body.appendChild(btn);
            }
        });
        window.addEventListener('appinstalled', () => {
            const btn = document.getElementById('pwa-install-btn');
            if (btn) btn.remove();
        });
