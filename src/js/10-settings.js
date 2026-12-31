        // ============================================================
        // 7B. PERSISTENT CAMERA, CONTROLS, KEYBINDS & GENERAL SETTINGS
        // ============================================================
        const SETTINGS_KEY = 'stickman_rivals_settings_v1';
        function getDefaultSettings() {
            return {
                camDist: 11.2,
                camHeight: 5.6,
                camShoulder: 2.35,
                camFov: 58,
                camSmooth: 0.18,
                invertY: false,
                speedLines: true,
                mouseSens: 1.0,
                touchSens: 1.0,
                sfx: true,
                music: true,
                crosshair: 'classic', // 'classic' | 'dot' | 'hidden'
                keybinds: {
                    forward: 'KeyW',
                    backward: 'KeyS',
                    left: 'KeyA',
                    right: 'KeyD',
                    jump: 'Space',
                    specialQ: 'KeyQ',
                    specialE: 'KeyE',
                    forceField: 'ShiftLeft',
                    reload: 'KeyR'
                }
            };
        }

        function loadGameSettings() {
            const def = getDefaultSettings();
            try {
                const raw = localStorage.getItem(SETTINGS_KEY);
                if (!raw) return def;
                const p = JSON.parse(raw);
                return {
                    ...def,
                    ...p,
                    keybinds: { ...def.keybinds, ...(p.keybinds || {}) }
                };
            } catch {
                return def;
            }
        }

        let gameSettings = loadGameSettings();
        let listeningBindAction = null;

        function saveGameSettings() {
            try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(gameSettings)); } catch {}
        }

        function formatKeyLabel(code) {
            if (!code) return '?';
            if (code.startsWith('Key')) return code.slice(3);
            if (code.startsWith('Digit')) return code.slice(5);
            if (code === 'ShiftLeft') return 'L-Shift';
            if (code === 'ShiftRight') return 'R-Shift';
            if (code === 'ControlLeft') return 'L-Ctrl';
            if (code === 'ControlRight') return 'R-Ctrl';
            if (code === 'AltLeft') return 'L-Alt';
            if (code === 'Space') return 'Space';
            return code;
        }

        function applySettingsLive() {
            if (camera) {
                camera.fov = gameSettings.camFov;
                camera.updateProjectionMatrix();
            }
            const ch = document.getElementById('crosshair');
            if (ch) {
                ch.classList.toggle('style-dot', gameSettings.crosshair === 'dot');
                if (gameActive) {
                    ch.classList.toggle('hidden', gameSettings.crosshair === 'hidden');
                }
            }
            // Sync ability bar key badges with custom keybinds
            const qKey = document.querySelector('#btn-special-q .ability-key');
            const eKey = document.querySelector('#btn-special-e .ability-key');
            const sKey = document.querySelector('#btn-special-shift .ability-key');
            if (qKey) qKey.textContent = formatKeyLabel(gameSettings.keybinds.specialQ);
            if (eKey) eKey.textContent = formatKeyLabel(gameSettings.keybinds.specialE);
            if (sKey) sKey.textContent = formatKeyLabel(gameSettings.keybinds.forceField);
        }

        function syncSettingsUI() {
            const setSlider = (id, valId, val, fmt) => {
                const el = document.getElementById(id);
                const vEl = document.getElementById(valId);
                if (el) el.value = val;
                if (vEl) vEl.textContent = fmt(val);
            };
            setSlider('set-cam-dist', 'val-cam-dist', gameSettings.camDist, v => Number(v).toFixed(1));
            setSlider('set-cam-height', 'val-cam-height', gameSettings.camHeight, v => Number(v).toFixed(1));
            setSlider('set-cam-shoulder', 'val-cam-shoulder', gameSettings.camShoulder, v => Number(v).toFixed(2));
            setSlider('set-cam-fov', 'val-cam-fov', gameSettings.camFov, v => Math.round(v) + '°');
            setSlider('set-cam-smooth', 'val-cam-smooth', gameSettings.camSmooth, v => Number(v).toFixed(2));
            setSlider('set-mouse-sens', 'val-mouse-sens', gameSettings.mouseSens, v => Number(v).toFixed(1) + 'x');
            setSlider('set-touch-sens', 'val-touch-sens', gameSettings.touchSens, v => Number(v).toFixed(1) + 'x');

            const setToggle = (id, on, onTxt = 'On', offTxt = 'Off') => {
                const b = document.getElementById(id);
                if (!b) return;
                b.textContent = on ? onTxt : offTxt;
                b.classList.toggle('active-on', !!on);
            };
            setToggle('btn-set-invert-y', gameSettings.invertY);
            setToggle('btn-set-speed-lines', gameSettings.speedLines);
            setToggle('btn-set-sfx', gameSettings.sfx);
            setToggle('btn-set-music', gameSettings.music !== false);

            const chBtn = document.getElementById('btn-set-crosshair');
            if (chBtn) {
                chBtn.textContent = gameSettings.crosshair === 'dot' ? 'Neon Dot' : (gameSettings.crosshair === 'hidden' ? 'Hidden' : 'Classic +');
                chBtn.classList.toggle('active-on', gameSettings.crosshair !== 'hidden');
            }

            document.querySelectorAll('.keybind-btn').forEach(btn => {
                const act = btn.getAttribute('data-bind');
                btn.classList.remove('listening');
                btn.textContent = formatKeyLabel(gameSettings.keybinds[act]);
            });
            applySettingsLive();
        }

        function bindSlider(id, prop, valId, fmt) {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('input', () => {
                gameSettings[prop] = parseFloat(el.value);
                const vEl = document.getElementById(valId);
                if (vEl) vEl.textContent = fmt(gameSettings[prop]);
                saveGameSettings();
                applySettingsLive();
            });
        }
        bindSlider('set-cam-dist', 'camDist', 'val-cam-dist', v => v.toFixed(1));
        bindSlider('set-cam-height', 'camHeight', 'val-cam-height', v => v.toFixed(1));
        bindSlider('set-cam-shoulder', 'camShoulder', 'val-cam-shoulder', v => v.toFixed(2));
        bindSlider('set-cam-fov', 'camFov', 'val-cam-fov', v => Math.round(v) + '°');
        bindSlider('set-cam-smooth', 'camSmooth', 'val-cam-smooth', v => v.toFixed(2));
        bindSlider('set-mouse-sens', 'mouseSens', 'val-mouse-sens', v => v.toFixed(1) + 'x');
        bindSlider('set-touch-sens', 'touchSens', 'val-touch-sens', v => v.toFixed(1) + 'x');

        const bindToggleBtn = (id, prop) => {
            const b = document.getElementById(id);
            if (!b) return;
            b.addEventListener('click', () => {
                gameSettings[prop] = !gameSettings[prop];
                saveGameSettings();
                syncSettingsUI();
            });
        };
        bindToggleBtn('btn-set-invert-y', 'invertY');
        bindToggleBtn('btn-set-speed-lines', 'speedLines');
        bindToggleBtn('btn-set-sfx', 'sfx');
        bindToggleBtn('btn-set-music', 'music');

        const chToggleBtn = document.getElementById('btn-set-crosshair');
        if (chToggleBtn) {
            chToggleBtn.addEventListener('click', () => {
                gameSettings.crosshair = gameSettings.crosshair === 'classic' ? 'dot' : (gameSettings.crosshair === 'dot' ? 'hidden' : 'classic');
                saveGameSettings();
                syncSettingsUI();
            });
        }

        document.querySelectorAll('.keybind-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.keybind-btn').forEach(b => b.classList.remove('listening'));
                listeningBindAction = btn.getAttribute('data-bind');
                btn.classList.add('listening');
                btn.textContent = 'Press key...';
            });
        });

        const btnResetSettings = document.getElementById('btn-reset-settings');
        if (btnResetSettings) {
            btnResetSettings.addEventListener('click', () => {
                gameSettings = getDefaultSettings();
                listeningBindAction = null;
                saveGameSettings();
                syncSettingsUI();
                showToast('Settings reset to defaults!');
            });
        }

        syncSettingsUI();

        window.addEventListener('keydown', e => {
            if (listeningBindAction) {
                e.preventDefault();
                if (e.code !== 'Escape') {
                    gameSettings.keybinds[listeningBindAction] = e.code;
                    saveGameSettings();
                    showToast(`Bound ${listeningBindAction} to ${formatKeyLabel(e.code)}`);
                }
                listeningBindAction = null;
                syncSettingsUI();
                return;
            }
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
            if (e.code === 'Escape') {
                e.preventDefault();
                toggleOptionsMenu();
                return;
            }
            if (optionsOpen) return;
            const kb = gameSettings.keybinds;
            if (e.code === kb.forward || e.code === 'ArrowUp') moveForward = true;
            if (e.code === kb.backward || e.code === 'ArrowDown') moveBackward = true;
            if (e.code === kb.left || e.code === 'ArrowLeft') moveLeft = true;
            if (e.code === kb.right || e.code === 'ArrowRight') moveRight = true;
            if (e.code === kb.jump) { e.preventDefault(); triggerJump(); }
            if (e.code === kb.reload || e.code === 'KeyR') {
                e.preventDefault();
                if (!e.repeat) {
                    const cfgScope = getWeaponConfig();
                    if (cfgScope.isMelee) {
                        showToast('Equip a gun to use Scope (Hold R)!');
                    } else if (!isScoped) {
                        setGunScope(true);
                    }
                }
            }
            if (e.code === 'KeyT') startReload();
            if (e.code === kb.specialQ) triggerWeaponSpecial('q');
            if (e.code === kb.specialE) triggerWeaponSpecial('e');
            if (e.code === kb.forceField) { e.preventDefault(); triggerForceField(); }
            if (e.code === 'KeyF') { e.preventDefault(); triggerHeroUltimate(); }
            // Dodge dash removed
            if (e.code === 'Tab' && gameActive) {
                e.preventDefault();
                renderScoreboard();
                const sb = document.getElementById('scoreboard-overlay');
                if (sb) sb.classList.remove('hidden');
                return;
            }
            if (e.code === 'KeyB') triggerEmote();
            if (e.code === 'ControlLeft' || e.code === 'ControlRight' || e.code === 'KeyV') {
                if (!e.repeat) {
                    e.preventDefault();
                    toggleShiftLock();
                }
            }
            if (e.code === 'Digit1') swapWeaponSlot(1);
            if (e.code === 'Digit2') swapWeaponSlot(2);
        });
        window.addEventListener('wheel', e => {
            if (gameActive && !optionsOpen && Math.abs(e.deltaY) > 10) {
                swapWeaponSlot();
            }
        }, { passive: true });

        window.addEventListener('keyup', e => {
            const kb = gameSettings.keybinds;
            if (e.code === kb.forward || e.code === 'ArrowUp') moveForward = false;
            if (e.code === kb.backward || e.code === 'ArrowDown') moveBackward = false;
            if (e.code === kb.left || e.code === 'ArrowLeft') moveLeft = false;
            if (e.code === kb.right || e.code === 'ArrowRight') moveRight = false;
            if (e.code === kb.reload || e.code === 'KeyR') {
                if (isScoped) setGunScope(false);
            }
            if (e.code === 'Tab') {
                const sb = document.getElementById('scoreboard-overlay');
                if (sb) sb.classList.add('hidden');
            }
            if (e.code === 'Space' || e.code === 'KeyE') spectateUp = false;
            if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyQ') spectateDown = false;
        });

        let lastTouchTime = 0;
        let shiftLockEnabled = true;
        let freeOrbitDragging = false;
        let freeOrbitLastX = 0, freeOrbitLastY = 0;

        function updateShiftLockHUD() {
            const valEl = document.getElementById('hud-shiftlock-val');
            if (valEl) {
                valEl.textContent = shiftLockEnabled ? 'ON' : 'OFF';
                valEl.style.color = shiftLockEnabled ? '#00f5d4' : '#ff6b6b';
            }
            const ch = document.getElementById('crosshair');
            if (ch && gameActive && !isScoped) {
                const hideCh = (gameSettings && gameSettings.crosshair === 'hidden') || !shiftLockEnabled;
                ch.classList.toggle('hidden', hideCh);
            }
        }

        function toggleShiftLock(forceState) {
            shiftLockEnabled = (typeof forceState === 'boolean') ? forceState : !shiftLockEnabled;
            updateShiftLockHUD();
            if (!shiftLockEnabled) {
                if (typeof exitGamePointerLock === 'function') exitGamePointerLock();
            } else if (gameActive && !optionsOpen && !(typeof isTouchDevice === 'function' && isTouchDevice())) {
                if (typeof requestGamePointerLock === 'function') requestGamePointerLock();
            }
            if (typeof showToast === 'function') {
                showToast(`Shift Lock: ${shiftLockEnabled ? 'ON' : 'OFF'}`);
            }
        }

        const shiftLockHudBtn = document.getElementById('hud-shiftlock-toggle');
        if (shiftLockHudBtn) {
            shiftLockHudBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleShiftLock();
            });
        }

        window.addEventListener('mousedown', e => {
            if (spectating) {
                if (e.target && e.target.closest && e.target.closest('#spectate-hud, button')) return;
                if (e.button === 0) {
                    spectateDrag = true;
                    spectateLastX = e.clientX;
                    spectateLastY = e.clientY;
                }
                return;
            }
            if (!gameActive || optionsOpen || Date.now() - lastTouchTime < 700) return;
            if (e.target && e.target.closest && e.target.closest('#hud, #mobile-controls, #ability-bar, #options-screen, button')) return;
            if (shiftLockEnabled) {
                requestGamePointerLock();
            }
            if (e.button === 0) {
                isFiring = true;
                fireWeapon();
            } else if (e.button === 2) {
                if (!shiftLockEnabled) {
                    freeOrbitDragging = true;
                    freeOrbitLastX = e.clientX;
                    freeOrbitLastY = e.clientY;
                }
                if (!tryOpenNearbyChest() && shiftLockEnabled) {
                    // Right click opens nearby Health Chests!
                    showToast('Move closer to a glowing Health Chest to open it!');
                }
            }
        });

        window.addEventListener('contextmenu', e => {
            if (gameActive) e.preventDefault();
        });

        window.addEventListener('mouseup', e => {
            if (e.button === 0) spectateDrag = false;
            if (e.button === 2) freeOrbitDragging = false;
            if (Date.now() - lastTouchTime < 700) return;
            if (e.button === 0) isFiring = false;
        });

        window.addEventListener('mousemove', e => {
            if (spectating) {
                if (!spectateDrag) return;
                const sens = gameSettings ? gameSettings.mouseSens : 1.0;
                const inv = (gameSettings && gameSettings.invertY) ? -1 : 1;
                const dx = (typeof e.movementX === 'number' && e.movementX !== 0) ? e.movementX : (e.clientX - spectateLastX);
                const dy = (typeof e.movementY === 'number' && e.movementY !== 0) ? e.movementY : (e.clientY - spectateLastY);
                spectateLastX = e.clientX;
                spectateLastY = e.clientY;
                spectateYaw -= dx * 0.0045 * sens;
                spectatePitch = Math.max(-0.95, Math.min(1.15, spectatePitch + dy * 0.0035 * sens * inv));
                return;
            }
            if (!gameActive || optionsOpen || Date.now() - lastTouchTime < 700) return;
            const sens = gameSettings ? gameSettings.mouseSens : 1.0;
            const inv = (gameSettings && gameSettings.invertY) ? -1 : 1;
            if (!shiftLockEnabled) {
                if (!freeOrbitDragging) return;
                const dx = (typeof e.movementX === 'number' && e.movementX !== 0) ? e.movementX : (e.clientX - freeOrbitLastX);
                const dy = (typeof e.movementY === 'number' && e.movementY !== 0) ? e.movementY : (e.clientY - freeOrbitLastY);
                freeOrbitLastX = e.clientX;
                freeOrbitLastY = e.clientY;
                targetRotation -= dx * 0.0045 * sens;
                targetPitch = Math.max(-1.45, Math.min(0.95, targetPitch - dy * 0.0032 * sens * inv));
                return;
            }
            if (document.pointerLockElement) {
                targetRotation -= (e.movementX || 0) * 0.0028 * sens;
                targetPitch = Math.max(-1.45, Math.min(0.95, targetPitch - (e.movementY || 0) * 0.0022 * sens * inv));
            } else {
                const mouseX = (e.clientX / window.innerWidth) * 2 - 1;
                const mouseY = (e.clientY / window.innerHeight) * 2 - 1;
                targetRotation = -mouseX * Math.PI * sens;
                targetPitch = Math.max(-1.45, Math.min(0.95, -mouseY * 1.45 * inv * sens));
            }
        });

