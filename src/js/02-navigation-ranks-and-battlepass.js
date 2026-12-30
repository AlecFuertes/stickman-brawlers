        // ============================================================
        // 2. NAVIGATION, ANIMATED TITLE SCREEN & TABS
        // ============================================================
        let gameActive = false;
        let currentScreen = 'title-screen';
        let titleDismissed = false;

        function playTitleChime() {
            try {
                if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
                if (audioCtx.state === 'suspended') audioCtx.resume();
                const now = audioCtx.currentTime;
                [440, 659.25, 880].forEach((freq, i) => {
                    const osc = audioCtx.createOscillator();
                    const gain = audioCtx.createGain();
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(freq, now + i * 0.06);
                    gain.gain.setValueAtTime(0.11, now + i * 0.06);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.28);
                    osc.connect(gain);
                    gain.connect(audioCtx.destination);
                    osc.start(now + i * 0.06);
                    osc.stop(now + i * 0.06 + 0.3);
                });
            } catch {}
        }

        function enterMainMenu() {
            openScreen('main-menu', 'Main Menu');
            if (typeof connectSocialClient === 'function') connectSocialClient();
            if (typeof syncFriendsFromCloud === 'function') syncFriendsFromCloud();
            const mm = document.getElementById('main-menu');
            if (mm) {
                mm.classList.remove('menu-enter');
                void mm.offsetWidth;
                mm.classList.add('menu-enter');
            }
        }

        function dismissTitleScreen() {
            if (titleDismissed) return;
            titleDismissed = true;
            playTitleChime();
            const ts = document.getElementById('title-screen');
            if (ts) {
                ts.classList.add('exiting');
                setTimeout(() => ts.classList.add('hidden'), 430);
            }
            if (!playerState.username) {
                openScreen('username-screen', 'Create Username');
                const input = document.getElementById('username-input');
                if (input) setTimeout(() => input.focus(), 80);
            } else {
                enterMainMenu();
            }
        }

        let signInReturnScreen = 'username-screen';

        function openSignInScreen(fromScreen) {
            signInReturnScreen = fromScreen || 'main-menu';
            openScreen('signin-screen', 'Sign In');
            const errEl = document.getElementById('signin-error');
            if (errEl) errEl.textContent = '';
            const uInp = document.getElementById('signin-username');
            const pInp = document.getElementById('signin-password');
            if (uInp) uInp.value = '';
            if (pInp) pInp.value = '';
            const backBtn = document.getElementById('btn-signin-back');
            if (backBtn) backBtn.classList.toggle('hidden', signInReturnScreen === 'username-screen');
            if (uInp) setTimeout(() => uInp.focus(), 60);
        }

        async function submitInitialUsername() {
            const input = document.getElementById('username-input');
            const pwInput = document.getElementById('password-input');
            const errEl = document.getElementById('username-error');
            const btn = document.getElementById('btn-save-username');
            const name = (input ? input.value : '').trim().slice(0, 18);
            const pw = pwInput ? pwInput.value : '';
            if (!name) {
                if (errEl) errEl.textContent = 'Please enter a username to continue.';
                if (input) input.focus();
                return;
            }
            if (pw.length < 3) {
                if (errEl) errEl.textContent = 'Please create a password (at least 3 characters).';
                if (pwInput) pwInput.focus();
                return;
            }
            const accts = loadAccounts();
            const key = name.toLowerCase();
            if (accts[key]) {
                if (errEl) errEl.textContent = 'Account already exists — click Sign In in the top right!';
                return;
            }

            if (btn) { btn.disabled = true; btn.textContent = 'Creating Account...'; }
            if (errEl) errEl.textContent = '';

            // Check cloud so we don't overwrite another player's cloud account
            const existingCloud = await cloudFetchAccount(name, 1600);
            if (existingCloud) {
                if (btn) { btn.disabled = false; btn.textContent = 'Create Account →'; }
                if (errEl) errEl.textContent = 'That username is already taken — click Sign In in the top right!';
                return;
            }

            // Initialize fresh account state for this new user (always 0/10 quests & Bronze I Lv.1)
            const fresh = createDefaultState();
            fresh.username = name;
            playerState = fresh;
            if (typeof getEmptyQuests === 'function') {
                const eq = getEmptyQuests();
                progState = { xp: 0, level: 1, questDate: new Date().toISOString().slice(0, 10), quests: eq.quests, claimed: eq.claimed };
                playerState.progression = progState;
                try { localStorage.removeItem(PROG_KEY); } catch {}
                if (typeof updateProgressionUI === 'function') updateProgressionUI();
            }
            applyDevUnlockIfOwner();

            const newAcct = {
                username: playerState.username,
                passwordHash: hashPassword(pw),
                coins: playerState.coins,
                owned: compactOwnedForStorage(playerState.owned, playerState.username),
                equipped: playerState.equipped,
                favorites: playerState.favorites || [],
                progression: playerState.progression,
                updatedAt: Date.now()
            };
            accts[key] = newAcct;
            saveAccounts(accts);
            saveState();
            cloudPublishAccount(newAcct);

            if (btn) { btn.disabled = false; btn.textContent = 'Create Account →'; }
            if (gameRig) applyLoadoutToRig(gameRig, playerState.equipped);
            if (lockerRig) applyLoadoutToRig(lockerRig, playerState.equipped);
            updateUsernameDisplays();
            updateCoinDisplays();
            updateLoadoutSummary();
            showToast(`Account created & synced to cloud! Welcome, ${name}!`);
            enterMainMenu();
        }

        async function submitSignIn() {
            const uInp = document.getElementById('signin-username');
            const pInp = document.getElementById('signin-password');
            const errEl = document.getElementById('signin-error');
            const btn = document.getElementById('btn-do-signin');
            const name = (uInp ? uInp.value : '').trim();
            const pw = pInp ? pInp.value : '';
            if (!name || !pw) {
                if (errEl) errEl.textContent = 'Please enter both your username and password.';
                return;
            }
            const accts = loadAccounts();
            const key = name.toLowerCase();
            let acct = accts[key] || null;

            if (btn) { btn.disabled = true; btn.textContent = 'Signing In...'; }
            if (errEl) errEl.textContent = '';

            // Check cloud account too (races dual brokers across any phone or computer!)
            const cloudAcct = await cloudFetchAccount(name, 4500);
            if (cloudAcct) {
                if (!acct) {
                    acct = cloudAcct;
                } else {
                    const cloudNewer = (cloudAcct.updatedAt || 0) >= (acct.updatedAt || 0);
                    const primary = cloudNewer ? cloudAcct : acct;
                    const secondary = cloudNewer ? acct : cloudAcct;
                    acct = {
                        ...secondary,
                        ...primary,
                        coins: Math.max(primary.coins || 0, secondary.coins || 0),
                        owned: mergeOwnedCompact(primary.owned, secondary.owned, primary.username),
                        progression: mergeProgressionData(secondary.progression, primary.progression),
                        updatedAt: Math.max(primary.updatedAt || 0, secondary.updatedAt || 0)
                    };
                }
                accts[key] = acct;
                saveAccounts(accts);
            }

            if (btn) { btn.disabled = false; btn.textContent = 'Sign In →'; }

            if (!acct) {
                if (errEl) errEl.textContent = 'Account not found locally or in cloud. Click "Create New Account" to re-register your username!';
                return;
            }
            if (acct.passwordHash !== hashPassword(pw)) {
                if (errEl) errEl.textContent = 'Incorrect password for this account.';
                return;
            }

            const def = createDefaultState();
            playerState = {
                username: acct.username,
                coins: typeof acct.coins === 'number' ? acct.coins : def.coins,
                owned: expandOwned(acct.owned, def.owned, acct.username),
                equipped: {
                    hats: acct.equipped?.hats !== undefined ? acct.equipped.hats : def.equipped.hats,
                    weapons: acct.equipped?.weapons || def.equipped.weapons,
                    secondaryWeapon: acct.equipped?.secondaryWeapon || undefined,
                    shirts: acct.equipped?.shirts !== undefined ? acct.equipped.shirts : def.equipped.shirts,
                    pants: acct.equipped?.pants !== undefined ? acct.equipped.pants : def.equipped.pants,
                    bodySkin: acct.equipped?.bodySkin || 'classic'
                },
                favorites: Array.isArray(acct.favorites) ? acct.favorites : [],
                friends: Array.isArray(acct.friends) ? acct.friends : [],
                friendRequests: Array.isArray(acct.friendRequests) ? acct.friendRequests : [],
                profile: Object.assign(getDefaultProfile(), acct.profile || {}),
                progression: (acct.progression && typeof acct.progression === 'object') ? acct.progression : undefined
            };
            applyDevUnlockIfOwner();
            if (typeof loadProgression === 'function') {
                progState = loadProgression();
                updateProgressionUI();
            }
            if (typeof syncClaimedBattlePassItems === 'function') syncClaimedBattlePassItems(false);
            try {
                localStorage.setItem(SAVE_KEY, JSON.stringify({
                    username: playerState.username,
                    coins: playerState.coins,
                    owned: compactOwnedForStorage(playerState.owned, playerState.username),
                    equipped: playerState.equipped,
                    favorites: playerState.favorites || [],
                    friends: playerState.friends || [],
                    friendRequests: playerState.friendRequests || [],
                    profile: playerState.profile || getDefaultProfile(),
                    progression: playerState.progression || progState
                }));
                localStorage.setItem(USERNAME_KEY, playerState.username);
            } catch {}
            if (typeof saveSocialData === 'function') {
                saveSocialData({ friends: playerState.friends, requests: playerState.friendRequests }, false);
            }
            if (typeof syncFriendsFromCloud === 'function') syncFriendsFromCloud();

            if (gameRig) applyLoadoutToRig(gameRig, playerState.equipped);
            if (lockerRig) applyLoadoutToRig(lockerRig, playerState.equipped);
            updateUsernameDisplays();
            updateCoinDisplays();
            updateLoadoutSummary();
            showToast(`Signed in as ${playerState.username}!`);
            enterMainMenu();
        }

        async function syncSignedInAccountWithCloud(manual = false) {
            if (!playerState || !playerState.username) {
                if (manual) showToast('Sign in to an account first!', true);
                return;
            }
            const accts = loadAccounts();
            const key = playerState.username.trim().toLowerCase();
            if (!accts[key]) {
                if (manual) showToast('Sign in with your password to enable cloud sync!', true);
                return;
            }
            const subEl = document.getElementById('cloud-sync-status-sub');
            if (subEl && manual) subEl.textContent = 'Syncing with cloud...';
            const cloudAcct = await cloudFetchAccount(playerState.username, 4500);
            const localUpdated = accts[key].updatedAt || 0;
            if (cloudAcct) {
                const cloudNewer = (cloudAcct.updatedAt || 0) > localUpdated + 1000;
                const def = createDefaultState();
                const mergedProg = mergeProgressionData(playerState.progression || progState, cloudAcct.progression);
                const mergedOwned = mergeOwnedCompact(playerState.owned, cloudAcct.owned, playerState.username);
                playerState.owned = expandOwned(mergedOwned, def.owned, playerState.username);
                playerState.progression = mergedProg;
                if (typeof loadProgression === 'function') progState = loadProgression();
                if (cloudNewer) {
                    playerState.coins = typeof cloudAcct.coins === 'number' ? Math.max(playerState.coins, cloudAcct.coins) : playerState.coins;
                    playerState.equipped = {
                        hats: cloudAcct.equipped?.hats !== undefined ? cloudAcct.equipped.hats : def.equipped.hats,
                        weapons: cloudAcct.equipped?.weapons || def.equipped.weapons,
                        secondaryWeapon: cloudAcct.equipped?.secondaryWeapon || undefined,
                        shirts: cloudAcct.equipped?.shirts !== undefined ? cloudAcct.equipped.shirts : def.equipped.shirts,
                        pants: cloudAcct.equipped?.pants !== undefined ? cloudAcct.equipped.pants : def.equipped.pants,
                        bodySkin: cloudAcct.equipped?.bodySkin || 'classic'
                    };
                    playerState.favorites = Array.isArray(cloudAcct.favorites) ? cloudAcct.favorites : [];
                    playerState.profile = Object.assign(getDefaultProfile(), cloudAcct.profile || {});
                }
                if (typeof syncClaimedBattlePassItems === 'function') syncClaimedBattlePassItems(false);
                if (gameRig) applyLoadoutToRig(gameRig, playerState.equipped);
                if (lockerRig) applyLoadoutToRig(lockerRig, playerState.equipped);
                updateCoinDisplays();
                updateLoadoutSummary();
                if (typeof updateProgressionUI === 'function') updateProgressionUI();
                saveState(true);
                if (manual) showToast(cloudNewer ? 'Synced & merged latest cloud save!' : 'Uploaded latest save to cloud!');
            } else {
                saveState(true);
                if (manual) showToast('Uploaded latest save to cloud!');
            }
        }
        const btnCloudSyncNow = document.getElementById('btn-cloud-sync-now');
        if (btnCloudSyncNow) btnCloudSyncNow.addEventListener('click', () => syncSignedInAccountWithCloud(true));
        const btnExportSaveCode = document.getElementById('btn-export-save-code');
        if (btnExportSaveCode) {
            btnExportSaveCode.addEventListener('click', () => {
                if (typeof progState !== 'undefined' && progState) playerState.progression = progState;
                const exportObj = {
                    v: 1,
                    username: playerState.username,
                    coins: playerState.coins,
                    owned: compactOwnedForStorage(playerState.owned, playerState.username),
                    equipped: playerState.equipped,
                    favorites: playerState.favorites || [],
                    profile: ensureProfile(),
                    progression: playerState.progression
                };
                try {
                    const code = btoa(unescape(encodeURIComponent(JSON.stringify(exportObj))));
                    if (navigator.clipboard && navigator.clipboard.writeText) {
                        navigator.clipboard.writeText(code).then(() => showToast('Save Code copied! Paste it on any device.')).catch(() => prompt('Copy your Save Code:', code));
                    } else {
                        prompt('Copy your Save Code:', code);
                    }
                } catch {
                    showToast('Could not export Save Code.', true);
                }
            });
        }
        const btnImportSaveCode = document.getElementById('btn-import-save-code');
        if (btnImportSaveCode) {
            btnImportSaveCode.addEventListener('click', () => {
                const raw = prompt('Paste your Stickman Rivals Save Code:');
                if (!raw || !raw.trim()) return;
                try {
                    const parsed = JSON.parse(decodeURIComponent(escape(atob(raw.trim()))));
                    if (!parsed || !parsed.username) { showToast('Invalid Save Code!', true); return; }
                    const def = createDefaultState();
                    playerState = {
                        username: parsed.username,
                        coins: typeof parsed.coins === 'number' ? parsed.coins : def.coins,
                        owned: expandOwned(parsed.owned, def.owned, parsed.username),
                        equipped: {
                            hats: parsed.equipped?.hats !== undefined ? parsed.equipped.hats : def.equipped.hats,
                            weapons: parsed.equipped?.weapons || def.equipped.weapons,
                            secondaryWeapon: parsed.equipped?.secondaryWeapon || undefined,
                            shirts: parsed.equipped?.shirts !== undefined ? parsed.equipped.shirts : def.equipped.shirts,
                            pants: parsed.equipped?.pants !== undefined ? parsed.equipped.pants : def.equipped.pants,
                            bodySkin: parsed.equipped?.bodySkin || 'classic'
                        },
                        favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
                        friends: playerState.friends || [],
                        friendRequests: playerState.friendRequests || [],
                        profile: Object.assign(getDefaultProfile(), parsed.profile || {}),
                        progression: (parsed.progression && typeof parsed.progression === 'object') ? parsed.progression : undefined
                    };
                    applyDevUnlockIfOwner();
                    if (typeof loadProgression === 'function') progState = loadProgression();
                    if (typeof syncClaimedBattlePassItems === 'function') syncClaimedBattlePassItems(false);
                    saveState(true);
                    if (gameRig) applyLoadoutToRig(gameRig, playerState.equipped);
                    if (lockerRig) applyLoadoutToRig(lockerRig, playerState.equipped);
                    updateUsernameDisplays();
                    updateCoinDisplays();
                    updateLoadoutSummary();
                    if (typeof updateProgressionUI === 'function') updateProgressionUI();
                    if (typeof renderProfileScreen === 'function') renderProfileScreen();
                    showToast(`Restored full save for ${playerState.username}!`);
                } catch {
                    showToast('Could not read Save Code — make sure you copied the full code.', true);
                }
            });
        }
        setTimeout(() => syncSignedInAccountWithCloud(false), 1800);

        const btnSaveUsername = document.getElementById('btn-save-username');
        if (btnSaveUsername) btnSaveUsername.addEventListener('click', submitInitialUsername);
        const usernameInputEl = document.getElementById('username-input');
        const passwordInputEl = document.getElementById('password-input');
        if (usernameInputEl) {
            usernameInputEl.addEventListener('keydown', e => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    if (passwordInputEl) passwordInputEl.focus();
                }
            });
        }
        if (passwordInputEl) {
            passwordInputEl.addEventListener('keydown', e => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    submitInitialUsername();
                }
            });
        }

        const btnDoSignin = document.getElementById('btn-do-signin');
        if (btnDoSignin) btnDoSignin.addEventListener('click', submitSignIn);
        const signinUserEl = document.getElementById('signin-username');
        const signinPassEl = document.getElementById('signin-password');
        if (signinUserEl) {
            signinUserEl.addEventListener('keydown', e => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    if (signinPassEl) signinPassEl.focus();
                }
            });
        }
        if (signinPassEl) {
            signinPassEl.addEventListener('keydown', e => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    submitSignIn();
                }
            });
        }

        const btnTopSignInCreate = document.getElementById('btn-top-signin-create');
        if (btnTopSignInCreate) btnTopSignInCreate.addEventListener('click', () => openSignInScreen('username-screen'));
        const btnTopSignInMenu = document.getElementById('btn-top-signin-menu');
        if (btnTopSignInMenu) btnTopSignInMenu.addEventListener('click', () => openSignInScreen('main-menu'));
        let deferredPwaPrompt = null;
        window.addEventListener('beforeinstallprompt', e => {
            e.preventDefault();
            deferredPwaPrompt = e;
            const instBtn = document.getElementById('btn-install-pwa');
            if (instBtn) instBtn.classList.remove('hidden');
        });
        function requestMobileFullscreen(force = false) {
            const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
            if (!force && !isTouchDevice) return;
            const docEl = document.documentElement;
            const req = docEl.requestFullscreen || docEl.webkitRequestFullscreen || docEl.msRequestFullscreen;
            if (req && !document.fullscreenElement && !document.webkitFullscreenElement) {
                try {
                    const p = req.call(docEl);
                    if (p && typeof p.then === 'function') {
                        p.then(() => {
                            if (screen.orientation && screen.orientation.lock) {
                                screen.orientation.lock('landscape').catch(() => {});
                            }
                        }).catch(() => {});
                    }
                } catch {}
            } else if (screen.orientation && screen.orientation.lock && isTouchDevice) {
                screen.orientation.lock('landscape').catch(() => {});
            }
        }
        const btnToggleFullscreen = document.getElementById('btn-toggle-fullscreen');
        if (btnToggleFullscreen) {
            const syncFsLabel = () => {
                const inFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
                btnToggleFullscreen.textContent = inFs ? 'Exit Fullscreen' : 'Go Fullscreen';
            };
            document.addEventListener('fullscreenchange', syncFsLabel);
            document.addEventListener('webkitfullscreenchange', syncFsLabel);
            btnToggleFullscreen.addEventListener('click', () => {
                if (document.fullscreenElement || document.webkitFullscreenElement) {
                    const ex = document.exitFullscreen || document.webkitExitFullscreen;
                    if (ex) try { ex.call(document); } catch {}
                } else {
                    requestMobileFullscreen(true);
                }
            });
        }
        const btnInstallPwa = document.getElementById('btn-install-pwa');
        if (btnInstallPwa) {
            btnInstallPwa.addEventListener('click', async () => {
                if (!deferredPwaPrompt) return;
                deferredPwaPrompt.prompt();
                try { await deferredPwaPrompt.userChoice; } catch {}
                deferredPwaPrompt = null;
                btnInstallPwa.classList.add('hidden');
            });
        }
        const titleStartFsEl = document.getElementById('btn-title-start');
        if (titleStartFsEl) titleStartFsEl.addEventListener('click', () => requestMobileFullscreen(false));
        const lobbyPlayFsEl = document.getElementById('btn-lobby-play');
        if (lobbyPlayFsEl) lobbyPlayFsEl.addEventListener('click', () => requestMobileFullscreen(false));

        const btnPopoutWindow = document.getElementById('btn-popout-window');
        if (btnPopoutWindow) {
            if (window.opener && window.name === 'StickmanRivalsWindow') {
                btnPopoutWindow.classList.add('hidden');
            }
            btnPopoutWindow.addEventListener('click', () => {
                const w = Math.min(1366, screen.availWidth - 40);
                const h = Math.min(820, screen.availHeight - 60);
                const left = Math.max(0, Math.floor((screen.availWidth - w) / 2));
                const top = Math.max(0, Math.floor((screen.availHeight - h) / 2));
                const win = window.open(
                    window.location.href,
                    'StickmanRivalsWindow',
                    `width=${w},height=${h},left=${left},top=${top},menubar=no,toolbar=no,location=no,status=no,resizable=yes`
                );
                if (!win) {
                    showToast('Popup blocked — allow popups for this site to pop out!', true);
                } else {
                    win.focus();
                }
            });
        }

        const btnTopSignOutMenu = document.getElementById('btn-top-signout-menu');
        if (btnTopSignOutMenu) {
            btnTopSignOutMenu.addEventListener('click', () => {
                // Save current account immediately (local + cloud) before signing out so zero progress is lost
                saveState(true);
                const signedOutName = playerState.username || 'Fighter';
                try {
                    localStorage.removeItem(SAVE_KEY);
                    localStorage.removeItem(USERNAME_KEY);
                } catch {}
                playerState = createDefaultState();
                playerState.username = '';
                if (gameRig) applyLoadoutToRig(gameRig, playerState.equipped);
                if (lockerRig) applyLoadoutToRig(lockerRig, playerState.equipped);
                updateUsernameDisplays();
                updateCoinDisplays();
                updateLoadoutSummary();
                showToast(`Signed out of ${signedOutName}.`);
                openSignInScreen('username-screen');
            });
        }
        const btnGotoCreate = document.getElementById('btn-goto-create');
        if (btnGotoCreate) {
            btnGotoCreate.addEventListener('click', () => {
                openScreen('username-screen', 'Create Account');
                const errEl = document.getElementById('username-error');
                if (errEl) errEl.textContent = '';
                if (usernameInputEl) { usernameInputEl.value = ''; setTimeout(() => usernameInputEl.focus(), 60); }
                if (passwordInputEl) passwordInputEl.value = '';
            });
        }
        const btnSigninBack = document.getElementById('btn-signin-back');
        if (btnSigninBack) {
            btnSigninBack.addEventListener('click', () => {
                if (signInReturnScreen === 'main-menu') enterMainMenu();
                else openScreen('username-screen', 'Create Account');
            });
        }

        const btnSettingsSaveName = document.getElementById('btn-settings-save-name');
        if (btnSettingsSaveName) {
            btnSettingsSaveName.addEventListener('click', () => {
                const inp = document.getElementById('settings-username-input');
                const name = (inp ? inp.value : '').trim().slice(0, 18);
                if (!name) {
                    showToast('Username cannot be empty', true);
                    return;
                }
                playerState.username = name;
                applyDevUnlockIfOwner();
                saveState();
                updateUsernameDisplays();
                updateCoinDisplays();
                showToast(`Username saved as ${name}!`);
            });
        }

        document.getElementById('title-screen').addEventListener('click', dismissTitleScreen);
        window.addEventListener('keydown', e => {
            if (currentScreen === 'title-screen' && !titleDismissed) {
                e.preventDefault();
                dismissTitleScreen();
            }
        });

        let optionsOpen = false;
        let offlinePausedAt = 0;

        function isOfflineMode() {
            return currentMode === 'Practice Range' || currentMode === 'Boss Rush' || currentMode === '1v1 Ranked Duel';
        }

        function isOfflineGamePaused() {
            return !!(optionsOpen && gameActive && currentScreen === 'game' && isOfflineMode());
        }

        function syncOptionsSfxButton() {
            const b = document.getElementById('btn-options-sfx');
            if (!b) return;
            const on = typeof gameSettings === 'undefined' || gameSettings.sfx;
            b.textContent = 'Sound Effects: ' + (on ? 'On' : 'Off');
        }

        function requestGamePointerLock() {
            const mobileOnly = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) &&
                !(window.matchMedia && window.matchMedia('(pointer: fine)').matches);
            if (mobileOnly || !renderer || !renderer.domElement) return;
            try {
                if (document.pointerLockElement !== renderer.domElement && renderer.domElement.requestPointerLock) {
                    const p = renderer.domElement.requestPointerLock();
                    if (p && typeof p.catch === 'function') p.catch(() => {});
                }
            } catch {}
        }

        function exitGamePointerLock() {
            try {
                if (document.pointerLockElement && document.exitPointerLock) {
                    document.exitPointerLock();
                }
            } catch {}
        }

        document.addEventListener('pointerlockchange', () => {
            if (document.pointerLockElement && (!gameActive || currentScreen !== 'game' || optionsOpen)) {
                exitGamePointerLock();
                return;
            }
            if (!document.pointerLockElement && gameActive && currentScreen === 'game' && !optionsOpen) {
                openOptionsMenu();
            }
        });

        function openOptionsMenu() {
            if (!gameActive || currentScreen !== 'game') return;
            const elim = document.getElementById('eliminated-screen');
            if (elim && !elim.classList.contains('hidden')) return;
            optionsOpen = true;
            const isPaused = isOfflineMode();
            if (isPaused && !offlinePausedAt) offlinePausedAt = Date.now();
            exitGamePointerLock();
            if (typeof resetInputState === 'function') resetInputState();
            syncOptionsSfxButton();
            const opt = document.getElementById('options-screen');
            if (typeof setGunScope === 'function') setGunScope(false);
            if (opt) {
                const h2 = opt.querySelector('h2');
                const p = opt.querySelector('p');
                if (h2) h2.textContent = isPaused ? 'PAUSED' : 'OPTIONS';
                if (p) p.innerHTML = isPaused
                    ? 'Game paused — press <b>ESC</b> or Resume to continue.'
                    : 'Online match is running — press <b>ESC</b> or Resume to jump back in.';
                opt.classList.remove('hidden');
            }
        }

        let inGameSettingsOpen = false;

        function openInGameSettings() {
            if (!gameActive || currentScreen !== 'game' || !optionsOpen) return;
            inGameSettingsOpen = true;
            if (typeof syncSettingsUI === 'function') syncSettingsUI();
            const opt = document.getElementById('options-screen');
            if (opt) opt.classList.add('hidden');
            const setScr = document.getElementById('settings-screen');
            if (setScr) {
                setScr.classList.add('in-game-overlay');
                setScr.classList.remove('hidden');
            }
        }

        function closeInGameSettings(returnToOptions = true) {
            inGameSettingsOpen = false;
            const setScr = document.getElementById('settings-screen');
            if (setScr) {
                setScr.classList.remove('in-game-overlay');
                setScr.classList.add('hidden');
            }
            syncOptionsSfxButton();
            if (returnToOptions && optionsOpen && gameActive && currentScreen === 'game') {
                const opt = document.getElementById('options-screen');
                if (opt) opt.classList.remove('hidden');
            }
        }

        function closeOptionsMenu(resumeLock = true) {
            if (inGameSettingsOpen) closeInGameSettings(false);
            if (offlinePausedAt > 0) {
                const delta = Math.max(0, Date.now() - offlinePausedAt);
                offlinePausedAt = 0;
                if (typeof specialCooldownEnd !== 'undefined') {
                    if (specialCooldownEnd.q > 0) specialCooldownEnd.q += delta;
                    if (specialCooldownEnd.e > 0) specialCooldownEnd.e += delta;
                }
                if (typeof forceFieldUntil === 'number' && forceFieldUntil > 0) forceFieldUntil += delta;
                if (typeof forceFieldCooldownEnd === 'number' && forceFieldCooldownEnd > 0) forceFieldCooldownEnd += delta;
                if (typeof spawnProtectUntil === 'number' && spawnProtectUntil > 0) spawnProtectUntil += delta;
                if (typeof comboExpiresAt === 'number' && comboExpiresAt > 0) comboExpiresAt += delta;
                if (typeof killstreakExpiresAt === 'number' && killstreakExpiresAt > 0) killstreakExpiresAt += delta;
            }
            optionsOpen = false;
            const opt = document.getElementById('options-screen');
            if (typeof setGunScope === 'function') setGunScope(false);
            if (opt) opt.classList.add('hidden');
            if (resumeLock && gameActive && currentScreen === 'game') {
                requestGamePointerLock();
            }
        }

        function toggleOptionsMenu() {
            if (inGameSettingsOpen) { closeInGameSettings(true); return; }
            if (optionsOpen) closeOptionsMenu();
            else openOptionsMenu();
        }

        function openScreen(screenId, label) {
            optionsOpen = false;
            inGameSettingsOpen = false;
            const setScrOverlay = document.getElementById('settings-screen');
            if (setScrOverlay) setScrOverlay.classList.remove('in-game-overlay');
            offlinePausedAt = 0;
            if (typeof stopSpectating === 'function') stopSpectating();
            exitGamePointerLock();
            document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
            document.getElementById('hud').classList.add('hidden');
            document.getElementById('crosshair').classList.add('hidden');
            if (typeof setGunScope === 'function') setGunScope(false);
            document.getElementById('speed-lines').classList.remove('active');
            const mc = document.getElementById('mobile-controls');
            if (mc) mc.classList.add('hidden');
            const ab = document.getElementById('ability-bar');
            if (ab) ab.classList.add('hidden');
            const wh = document.getElementById('weapon-hotbar');
            if (wh) wh.classList.add('hidden');
            const cp = document.getElementById('chest-prompt');
            if (cp) cp.classList.add('hidden');
            isFiring = false;
            gameActive = false;
            if (typeof resetInputState === 'function') resetInputState();
            if (typeof clearAIOpponents === 'function') clearAIOpponents();
            if (typeof leaveGlobalOnlineServer === 'function') leaveGlobalOnlineServer();
            if (typeof activeCoopRoomId !== 'undefined') activeCoopRoomId = null;
            if (typeof playerForceFieldMesh !== 'undefined' && playerForceFieldMesh) playerForceFieldMesh.visible = false;
            currentScreen = screenId;

            const TOP_NAV_SCREENS = new Set([
                'main-menu', 'locker-screen', 'store-screen',
                'battlepass-modal', 'quests-modal',
                'friends-screen', 'profile-screen', 'settings-screen'
            ]);
            const topNavBar = document.getElementById('top-nav-bar');
            if (topNavBar) {
                topNavBar.classList.toggle('hidden', !TOP_NAV_SCREENS.has(screenId));
            }
            const topQuitBtn = document.getElementById('btn-quit');
            if (topQuitBtn) {
                topQuitBtn.classList.toggle('hidden', screenId !== 'main-menu');
            }
            document.querySelectorAll('#top-nav-bar .top-tab').forEach(tab => {
                tab.classList.toggle('active', tab.getAttribute('data-tab') === screenId);
            });

            const target = document.getElementById(screenId);
            if (target) {
                target.classList.remove('hidden');
                logStatus('Opened ' + (label || screenId));
                if (screenId === 'locker-screen') {
                    const lp = document.getElementById('locker-preview-pane');
                    if (lp) lp.classList.add('hidden');
                    renderLocker();
                    if (typeof renderBodySkinPicker === 'function') renderBodySkinPicker();
                } else if (screenId === 'store-screen') {
                    const sp = document.getElementById('store-preview-pane');
                    if (sp) sp.classList.add('hidden');
                    storePreviewItem = null;
                    renderStore();
                    if (typeof updateStorePreviewPanel === 'function') updateStorePreviewPanel();
                } else if (screenId === 'battlepass-modal') {
                    selectedBpTier = null;
                    const bpp = document.getElementById('bp-preview-pane');
                    if (bpp) bpp.classList.add('hidden');
                    if (typeof renderBattlePassModal === 'function') renderBattlePassModal();
                } else if (screenId === 'quests-modal') {
                    if (typeof renderQuestsModal === 'function') renderQuestsModal();
                } else if (screenId === 'friends-screen' && typeof renderFriendsScreen === 'function') {
                    renderFriendsScreen();
                    if (typeof syncFriendsFromCloud === 'function') syncFriendsFromCloud();
                } else if (screenId === 'profile-screen' && typeof renderProfileScreen === 'function') {
                    renderProfileScreen();
                }
            } else {
                logStatus('ERROR: Missing screen ' + screenId);
            }
        }

        document.querySelectorAll('#top-nav-bar .top-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                const targetScreen = tab.getAttribute('data-tab');
                if (targetScreen) openScreen(targetScreen, tab.textContent.trim());
            });
        });

        // Marvel Rivals PLAY Lobby Match Launcher + Change Mode Picker
        let lobbySelectedMode = 'Practice Range';
        let lobbySelectedMap = 'dojo';
        let lobbySelectedMapLabel = 'Neon Dojo';
        const btnChangeMode = document.getElementById('btn-change-mode');
        const modePickerModal = document.getElementById('mode-picker-modal');
        const btnCloseModePicker = document.getElementById('btn-close-mode-picker');
        const lobbyRoomInput = document.getElementById('lobby-room-input');
        const btnLobbyGenRoom = document.getElementById('btn-lobby-gen-room');
        const btnLobbyClearRoom = document.getElementById('btn-lobby-clear-room');
        const btnLobbyPlay = document.getElementById('btn-lobby-play');

        const ONLINE_FIXED_ARENA_MODES = new Set(['Quick Match', 'Team Deathmatch', 'Capture the Flag', 'King of the Hill']);

        function updateLobbyModeBanner() {
            const titleEl = document.getElementById('lobby-current-mode');
            const subEl = document.getElementById('lobby-current-sub');
            const mapSec = document.getElementById('lobby-map-section');
            const isOnlineFixed = ONLINE_FIXED_ARENA_MODES.has(lobbySelectedMode);
            const roomVal = (lobbyRoomInput && lobbyRoomInput.value.trim().toUpperCase()) || '';
            if (mapSec) mapSec.classList.toggle('hidden', isOnlineFixed);
            if (titleEl) titleEl.textContent = lobbySelectedMode;
            if (subEl) {
                subEl.textContent = isOnlineFixed
                    ? `AI Map Spin • ${roomVal ? 'Room ' + roomVal : 'Public'}`
                    : `${lobbySelectedMapLabel} • ${roomVal ? 'Room ' + roomVal : 'Public'}`;
            }
        }

        if (btnChangeMode && modePickerModal) {
            btnChangeMode.addEventListener('click', () => {
                modePickerModal.classList.remove('hidden');
            });
        }
        if (btnCloseModePicker && modePickerModal) {
            btnCloseModePicker.addEventListener('click', () => {
                modePickerModal.classList.add('hidden');
            });
        }
        if (modePickerModal) {
            modePickerModal.addEventListener('click', e => {
                if (e.target === modePickerModal) modePickerModal.classList.add('hidden');
            });
        }
        document.querySelectorAll('#mode-picker-grid .mode-pick-card').forEach(card => {
            card.addEventListener('click', () => {
                lobbySelectedMode = card.getAttribute('data-mode') || 'Practice Range';
                document.querySelectorAll('#mode-picker-grid .mode-pick-card').forEach(c => c.classList.toggle('selected', c === card));
                updateLobbyModeBanner();
            });
        });
        document.querySelectorAll('#lobby-map-buttons .lobby-map-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                lobbySelectedMap = btn.getAttribute('data-map') || 'dojo';
                lobbySelectedMapLabel = btn.getAttribute('data-label') || 'Neon Dojo';
                document.querySelectorAll('#lobby-map-buttons .lobby-map-btn').forEach(b => b.classList.toggle('active', b === btn));
                if (typeof applyArenaTheme === 'function') {
                    applyArenaTheme(ONLINE_FIXED_ARENA_MODES.has(lobbySelectedMode) ? 'dojo' : lobbySelectedMap);
                }
                updateLobbyModeBanner();
            });
        });
        if (lobbyRoomInput) {
            lobbyRoomInput.addEventListener('input', () => {
                const v = lobbyRoomInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
                lobbyRoomInput.value = v;
                const privIn = document.getElementById('private-room-input');
                if (privIn) privIn.value = v;
                updateLobbyModeBanner();
            });
        }
        if (btnLobbyGenRoom) {
            btnLobbyGenRoom.addEventListener('click', () => {
                const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
                let code = '';
                for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
                if (lobbyRoomInput) lobbyRoomInput.value = code;
                const privIn = document.getElementById('private-room-input');
                if (privIn) privIn.value = code;
                updateLobbyModeBanner();
                showToast(`Private Room Code: ${code}`);
            });
        }
        if (btnLobbyClearRoom) {
            btnLobbyClearRoom.addEventListener('click', () => {
                if (lobbyRoomInput) lobbyRoomInput.value = '';
                const privIn = document.getElementById('private-room-input');
                if (privIn) privIn.value = '';
                updateLobbyModeBanner();
            });
        }
        if (btnLobbyPlay) {
            btnLobbyPlay.addEventListener('click', () => {
                if (lobbyRoomInput) {
                    const privIn = document.getElementById('private-room-input');
                    if (privIn) privIn.value = lobbyRoomInput.value.trim().toUpperCase();
                }
                if (typeof applyArenaTheme === 'function') {
                    applyArenaTheme(ONLINE_FIXED_ARENA_MODES.has(lobbySelectedMode) ? 'dojo' : lobbySelectedMap);
                }
                startGame(lobbySelectedMode);
            });
        }
        updateLobbyModeBanner();

        const btnGamesNav = document.getElementById('btn-games');
        if (btnGamesNav) btnGamesNav.addEventListener('click', () => openScreen('games-screen', 'Games'));
        const btnLockerNav = document.getElementById('btn-locker');
        if (btnLockerNav) btnLockerNav.addEventListener('click', () => openScreen('locker-screen', 'Locker Room'));
        const btnStoreNav = document.getElementById('btn-store');
        if (btnStoreNav) btnStoreNav.addEventListener('click', () => openScreen('store-screen', 'Item Store'));
        const btnFriendsNav = document.getElementById('btn-friends');
        if (btnFriendsNav) btnFriendsNav.addEventListener('click', () => openScreen('friends-screen', 'Friends & Co-op'));
        const btnProfileNav = document.getElementById('btn-profile');
        if (btnProfileNav) btnProfileNav.addEventListener('click', () => openScreen('profile-screen', 'Fighter Profile'));
        const btnSettingsNav = document.getElementById('btn-settings');
        if (btnSettingsNav) btnSettingsNav.addEventListener('click', () => openScreen('settings-screen', 'Settings'));
        const btnQuit = document.getElementById('btn-quit');
        if (btnQuit) {
            btnQuit.addEventListener('click', () => {
                saveState(true);
                if (typeof stopBattleMusic === 'function') stopBattleMusic();
                if (typeof leaveGlobalOnlineServer === 'function') leaveGlobalOnlineServer();
                try {
                    const exFs = document.exitFullscreen || document.webkitExitFullscreen;
                    if (exFs && (document.fullscreenElement || document.webkitFullscreenElement)) exFs.call(document);
                } catch {}
                try { window.open('', '_self'); } catch {}
                try { window.close(); } catch {}
                try { if (window.top && window.top !== window) window.top.close(); } catch {}
                setTimeout(() => {
                    if (!window.closed) openScreen('quit-screen', 'Quit Game');
                }, 150);
            });
        }

        document.querySelectorAll('[data-back]').forEach(btn => {
            btn.addEventListener('click', () => openScreen('main-menu', 'Main Menu'));
        });
        const hudOptionsTrigger = document.getElementById('hud-options-trigger');
        if (hudOptionsTrigger) hudOptionsTrigger.addEventListener('click', () => openOptionsMenu());
        const hudBotDiff = document.getElementById('hud-bot-diff');
        if (hudBotDiff) hudBotDiff.addEventListener('click', () => cycleBotDifficulty());
        const btnOptionsResume = document.getElementById('btn-options-resume');
        if (btnOptionsResume) btnOptionsResume.addEventListener('click', () => closeOptionsMenu());
        const btnOptionsSettings = document.getElementById('btn-options-settings');
        if (btnOptionsSettings) btnOptionsSettings.addEventListener('click', () => openInGameSettings());
        const btnSettingsBackOptions = document.getElementById('btn-settings-back-options');
        if (btnSettingsBackOptions) btnSettingsBackOptions.addEventListener('click', () => closeInGameSettings(true));
        const PROG_KEY = 'stickman_rivals_prog_v2';
        const ORIGINAL_QUESTS = [
            { id: 'airborne', title: 'Sky Striker', desc: 'Land 6 hits while airborne', target: 6, coins: 130, xp: 80 },
            { id: 'barrels',  title: 'Barrel Demolitionist', desc: 'Detonate 3 Explosive Barrels', target: 3, coins: 150, xp: 90 },
            { id: 'specials', title: 'Arcane Overdrive', desc: 'Unleash 6 Weapon Specials', target: 6, coins: 140, xp: 85 },
            { id: 'jumppads', title: 'Gravity Breaker', desc: 'Launch off 5 Jump Pads', target: 5, coins: 110, xp: 65 },
            { id: 'combo8',   title: 'Combo Architect', desc: 'Reach an 8-Hit Combo', target: 1, coins: 180, xp: 110 },
            { id: 'bosses',   title: 'Titan Slayer', desc: 'Defeat 2 Overlord Bosses', target: 2, coins: 260, xp: 160 },
            { id: 'flagCap',  title: 'Flag Runner', desc: 'Capture a Flag in Capture the Flag', target: 1, coins: 220, xp: 130 },
            { id: 'kothWin',  title: 'Hill Monarch', desc: 'Hold the Hill for 15s in King of the Hill', target: 15, coins: 210, xp: 125 },
            { id: 'streaks',  title: 'Unstoppable Force', desc: 'Score a Triple Kill streak', target: 1, coins: 190, xp: 115 },
            { id: 'dodges',   title: 'Shield Master', desc: 'Activate Force Field (L-Shift) 4 times', target: 4, coins: 135, xp: 80 }
        ];
        function getEmptyQuests() {
            const q = {}, c = {};
            ORIGINAL_QUESTS.forEach(item => { q[item.id] = 0; c[item.id] = false; });
            return { quests: q, claimed: c };
        }
        function getBpOwnedBackupKey() {
            const u = (playerState && playerState.username ? playerState.username : 'fighter').trim().toLowerCase();
            return 'sr_bp_owned_v1_' + u;
        }
        function loadProgression() {
            const today = new Date().toISOString().slice(0, 10) + '-r2';
            const empty = getEmptyQuests();
            const def = { xp: 0, level: 1, gamesPlayed: 0, bpOwned: false, bpTier: 1, bpClaimed: {}, questDate: today, quests: empty.quests, claimed: empty.claimed };
            try {
                // Load strictly from playerState (same place as equipped items & cloud account!)
                const p = (playerState && playerState.progression && typeof playerState.progression === 'object')
                    ? playerState.progression
                    : null;
                const backedBpOwned = localStorage.getItem(getBpOwnedBackupKey()) === '1';
                if (!p) {
                    if (backedBpOwned) def.bpOwned = true;
                    playerState.progression = def;
                    return def;
                }
                const merged = {
                    ...def,
                    ...p,
                    bpOwned: !!(p.bpOwned || backedBpOwned),
                    bpClaimed: { ...(p.bpClaimed || {}) },
                    quests: { ...empty.quests, ...(p.quests || {}) },
                    claimed: { ...empty.claimed, ...(p.claimed || {}) }
                };
                if (merged.questDate !== today) {
                    merged.questDate = today;
                    merged.quests = empty.quests;
                    merged.claimed = empty.claimed;
                }
                playerState.progression = merged;
                return merged;
            } catch {
                playerState.progression = def;
                return def;
            }
        }
        let progState = loadProgression();
        let matchDamageDealt = 0;
        let matchBestCombo = 0;
        let killstreakCount = 0;
        let killstreakExpiresAt = 0;
        const KILLSTREAK_WINDOW_MS = 10000;
        function registerKillstreakKO() {
            const now = Date.now();
            if (now > killstreakExpiresAt) killstreakCount = 0;
            killstreakCount++;
            killstreakExpiresAt = now + KILLSTREAK_WINDOW_MS;
            return killstreakCount;
        }
        let musicInterval = null;
        let musicStep = 0;

        let menuCharYaw = Math.PI;
        let menuCamDist = 9.8;
        let menuCamHeightOffset = 0;
        let menuDragging = false;
        let menuDragLastX = 0;
        let menuDragLastY = 0;
        window.addEventListener('pointerdown', e => {
            if (currentScreen !== 'main-menu') return;
            if (e.target && e.target.closest && e.target.closest('button, input, select, option, a, #top-nav-bar, #play-lobby-launcher, #main-rank-badge, .player-badge')) return;
            menuDragging = true;
            menuDragLastX = e.clientX;
            menuDragLastY = e.clientY;
            document.body.style.cursor = 'grabbing';
        });
        window.addEventListener('pointermove', e => {
            if (!menuDragging || currentScreen !== 'main-menu') return;
            const dx = e.clientX - menuDragLastX;
            const dy = e.clientY - menuDragLastY;
            menuDragLastX = e.clientX;
            menuDragLastY = e.clientY;
            menuCharYaw += dx * 0.014;
            menuCamHeightOffset = Math.max(-1.4, Math.min(2.2, menuCamHeightOffset + dy * 0.012));
        });
        window.addEventListener('pointerup', () => {
            if (menuDragging) {
                menuDragging = false;
                document.body.style.cursor = '';
            }
        });
        window.addEventListener('pointercancel', () => {
            if (menuDragging) {
                menuDragging = false;
                document.body.style.cursor = '';
            }
        });
        window.addEventListener('wheel', e => {
            if (currentScreen !== 'main-menu') return;
            if (e.target && e.target.closest && e.target.closest('#top-nav-bar, #play-lobby-launcher')) return;
            menuCamDist = Math.max(6.2, Math.min(13.5, menuCamDist + e.deltaY * 0.005));
        }, { passive: true });

        const RANK_TIERS = [
            { name: 'Bronze',      minLv: 1,  maxLv: 4,  color: '#f4a261' },
            { name: 'Iron',        minLv: 5,  maxLv: 8,  color: '#94a3b8' },
            { name: 'Silver',      minLv: 9,  maxLv: 12, color: '#e2e8f0' },
            { name: 'Sapphire',    minLv: 13, maxLv: 16, color: '#3b82f6' },
            { name: 'Gold',        minLv: 17, maxLv: 20, color: '#ffd02b' },
            { name: 'Emerald',     minLv: 21, maxLv: 24, color: '#10b981' },
            { name: 'Platinum',    minLv: 25, maxLv: 28, color: '#38bdf8' },
            { name: 'Obsidian',    minLv: 29, maxLv: 32, color: '#818cf8' },
            { name: 'Diamond',     minLv: 33, maxLv: 36, color: '#c084fc' },
            { name: 'Ruby',        minLv: 37, maxLv: 40, color: '#f43f5e' },
            { name: 'Master',      minLv: 41, maxLv: 44, color: '#f97316' },
            { name: 'Grandmaster', minLv: 45, maxLv: 48, color: '#ec4899' },
            { name: 'Legend',      minLv: 49, maxLv: 52, color: '#ff2a5f' }
        ];
        const ROMAN_SUB = ['1', '2', '3', '4'];

        function getRankInfo(lvl) {
            const clamped = Math.max(1, lvl || 1);
            const tierIdx = Math.min(RANK_TIERS.length - 1, Math.floor((clamped - 1) / 4));
            const subIdx = tierIdx === RANK_TIERS.length - 1
                ? Math.min(3, (clamped - 1) - tierIdx * 4)
                : (clamped - 1) % 4;
            const tierLv = subIdx + 1;
            const t = RANK_TIERS[tierIdx];
            return { tier: t.name, sub: ROMAN_SUB[subIdx], tierLv, totalLv: clamped, label: `${t.name} ${tierLv}`, color: t.color };
        }

        function getRankTier(lvl) {
            return getRankInfo(lvl).tier;
        }

        function getRankEmblemSVG(tier, size = 24) {
            const uid = 'rk_' + (tier || 'Bronze') + '_' + size;
            const templates = {
                Bronze: `<defs>
                        <linearGradient id="${uid}_m" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stop-color="#ffbe7b"/><stop offset="48%" stop-color="#cd7f32"/><stop offset="100%" stop-color="#6b3410"/>
                        </linearGradient>
                        <linearGradient id="${uid}_in" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stop-color="#5c2d0e"/><stop offset="100%" stop-color="#291204"/>
                        </linearGradient>
                    </defs>
                    <path d="M12 18 L5 22 L10 38 L16 34 Z M52 18 L59 22 L54 38 L48 34 Z" fill="#a65b23" stroke="#0c0e1c" stroke-width="2.4" stroke-linejoin="round"/>
                    <path d="M32 5 L53 14 L49 41 L32 59 L15 41 L11 14 Z" fill="url(#${uid}_m)" stroke="#0c0e1c" stroke-width="3" stroke-linejoin="round"/>
                    <path d="M32 11 L47 18 L44 38 L32 52 L20 38 L17 18 Z" fill="url(#${uid}_in)" stroke="#ffbe7b" stroke-width="1.5" stroke-linejoin="round"/>
                    <path d="M22 25 L32 17 L42 25 L39 29 L32 23 L25 29 Z" fill="#ffcf96" stroke="#0c0e1c" stroke-width="1.6" stroke-linejoin="round"/>
                    <polygon points="32,27 38,35 32,45 26,35" fill="#f4a261" stroke="#0c0e1c" stroke-width="1.8"/>
                    <polygon points="32,27 38,35 32,35" fill="#ffe6c2" opacity="0.85"/>`,
                Iron: `<defs>
                        <linearGradient id="${uid}_m" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stop-color="#cbd5e1"/><stop offset="50%" stop-color="#64748b"/><stop offset="100%" stop-color="#1e293b"/>
                        </linearGradient>
                    </defs>
                    <path d="M8 16 L16 20 L14 35 L7 30 Z M56 16 L48 20 L50 35 L57 30 Z" fill="#475569" stroke="#0c0e1c" stroke-width="2.2" stroke-linejoin="round"/>
                    <path d="M32 5 L52 13 L50 40 L32 59 L14 40 L12 13 Z" fill="url(#${uid}_m)" stroke="#0c0e1c" stroke-width="3" stroke-linejoin="round"/>
                    <path d="M32 11 L46 18 L44 38 L32 52 L20 38 L18 18 Z" fill="#0f172a" stroke="#94a3b8" stroke-width="1.5"/>
                    <path d="M22 21 L42 21 L38 28 L42 36 L32 45 L22 36 L26 28 Z" fill="#94a3b8" stroke="#0c0e1c" stroke-width="1.8" stroke-linejoin="round"/>
                    <line x1="32" y1="16" x2="32" y2="48" stroke="#e2e8f0" stroke-width="2"/>`,
                Silver: `<defs>
                        <linearGradient id="${uid}_m" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stop-color="#ffffff"/><stop offset="50%" stop-color="#cbd5e1"/><stop offset="100%" stop-color="#475569"/>
                        </linearGradient>
                        <linearGradient id="${uid}_in" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#0f172a"/>
                        </linearGradient>
                    </defs>
                    <path d="M4 15 L15 20 L13 31 L3 25 Z M6 27 L15 30 L14 40 L7 36 Z M60 15 L49 20 L51 31 L61 25 Z M58 27 L49 30 L50 40 L57 36 Z" fill="url(#${uid}_m)" stroke="#0c0e1c" stroke-width="2.2" stroke-linejoin="round"/>
                    <path d="M32 4 L52 13 L48 41 L32 60 L16 41 L12 13 Z" fill="url(#${uid}_m)" stroke="#0c0e1c" stroke-width="3" stroke-linejoin="round"/>
                    <path d="M32 10 L46 17 L43 38 L32 52 L21 38 L18 17 Z" fill="url(#${uid}_in)" stroke="#e2e8f0" stroke-width="1.5"/>
                    <path d="M21 26 L32 16 L43 26 L40 30 L32 23 L24 30 Z" fill="#f8fafc" stroke="#0c0e1c" stroke-width="1.6"/>
                    <path d="M23 36 L32 28 L41 36 L38 40 L32 34 L26 40 Z" fill="#38bdf8" stroke="#0c0e1c" stroke-width="1.6"/>
                    <polygon points="32,38 36,43 32,48 28,43" fill="#e0f2fe" stroke="#0c0e1c" stroke-width="1.4"/>`,
                Sapphire: `<defs>
                        <linearGradient id="${uid}_m" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stop-color="#e0f2fe"/><stop offset="45%" stop-color="#3b82f6"/><stop offset="100%" stop-color="#172554"/>
                        </linearGradient>
                        <linearGradient id="${uid}_g" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stop-color="#ffffff"/><stop offset="32%" stop-color="#60a5fa"/><stop offset="70%" stop-color="#1d4ed8"/><stop offset="100%" stop-color="#1e3a8a"/>
                        </linearGradient>
                    </defs>
                    <path d="M2 12 L17 17 L14 28 L3 21 Z M4 25 L16 29 L14 39 L6 34 Z M62 12 L47 17 L50 28 L61 21 Z M60 25 L48 29 L50 39 L58 34 Z" fill="url(#${uid}_m)" stroke="#0c0e1c" stroke-width="2.1" stroke-linejoin="round"/>
                    <polygon points="24,11 32,2 40,11 36,15 28,15" fill="#93c5fd" stroke="#0c0e1c" stroke-width="2.1" stroke-linejoin="round"/>
                    <polygon points="32,7 53,16 48,42 32,60 16,42 11,16" fill="url(#${uid}_m)" stroke="#0c0e1c" stroke-width="3" stroke-linejoin="round"/>
                    <polygon points="32,13 46,20 42,39 32,52 22,39 18,20" fill="#09112b" stroke="#93c5fd" stroke-width="1.6"/>
                    <polygon points="26,18 38,18 43,26 43,38 38,46 26,46 21,38 21,26" fill="url(#${uid}_g)" stroke="#0c0e1c" stroke-width="2.1" stroke-linejoin="round"/>
                    <polygon points="28,23 36,23 39,28 39,36 36,41 28,41 25,36 25,28" fill="#93c5fd" opacity="0.55"/>
                    <polygon points="26,18 38,18 36,23 28,23" fill="#ffffff" opacity="0.85"/>
                    <line x1="21" y1="26" x2="25" y2="28" stroke="#0c0e1c" stroke-width="1.3"/>
                    <line x1="43" y1="26" x2="39" y2="28" stroke="#0c0e1c" stroke-width="1.3"/>
                    <line x1="21" y1="38" x2="25" y2="36" stroke="#0c0e1c" stroke-width="1.3"/>
                    <line x1="43" y1="38" x2="39" y2="36" stroke="#0c0e1c" stroke-width="1.3"/>`,
                Gold: `<defs>
                        <linearGradient id="${uid}_m" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stop-color="#fff7ae"/><stop offset="45%" stop-color="#ffd02b"/><stop offset="100%" stop-color="#b45309"/>
                        </linearGradient>
                        <linearGradient id="${uid}_in" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stop-color="#451a03"/><stop offset="100%" stop-color="#1c0a00"/>
                        </linearGradient>
                    </defs>
                    <path d="M2 12 L16 18 L14 29 L3 23 Z M4 25 L15 29 L14 40 L6 36 Z M8 38 L17 40 L17 48 L11 45 Z M62 12 L48 18 L50 29 L61 23 Z M60 25 L49 29 L50 40 L58 36 Z M56 38 L47 40 L47 48 L53 45 Z" fill="url(#${uid}_m)" stroke="#0c0e1c" stroke-width="2.1" stroke-linejoin="round"/>
                    <path d="M25 9 L32 2 L39 9 L36 14 L28 14 Z" fill="#fff3b0" stroke="#0c0e1c" stroke-width="2.2" stroke-linejoin="round"/>
                    <path d="M32 7 L52 15 L48 42 L32 61 L16 42 L12 15 Z" fill="url(#${uid}_m)" stroke="#0c0e1c" stroke-width="3" stroke-linejoin="round"/>
                    <path d="M32 13 L46 19 L43 39 L32 53 L21 39 L18 19 Z" fill="url(#${uid}_in)" stroke="#ffd02b" stroke-width="1.6"/>
                    <polygon points="32,17 36.2,27 46.5,28 38.6,34.8 41,45 32,39.5 23,45 25.4,34.8 17.5,28 27.8,27" fill="url(#${uid}_m)" stroke="#0c0e1c" stroke-width="2" stroke-linejoin="round"/>
                    <polygon points="32,21 34.5,28 32,35 29.5,28" fill="#ffffff" opacity="0.85"/>`,
                Emerald: `<defs>
                        <linearGradient id="${uid}_m" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stop-color="#a7f3d0"/><stop offset="48%" stop-color="#10b981"/><stop offset="100%" stop-color="#064e3b"/>
                        </linearGradient>
                    </defs>
                    <path d="M2 11 L17 18 L14 29 L3 22 Z M4 24 L16 29 L14 40 L6 35 Z M8 37 L17 40 L16 49 L10 45 Z M62 11 L47 18 L50 29 L61 22 Z M60 24 L48 29 L50 40 L58 35 Z M56 37 L47 40 L48 49 L54 45 Z" fill="url(#${uid}_m)" stroke="#0c0e1c" stroke-width="2.1" stroke-linejoin="round"/>
                    <polygon points="24,11 32,2 40,11 36,15 28,15" fill="#6ee7b7" stroke="#0c0e1c" stroke-width="2.1"/>
                    <polygon points="32,7 53,15 48,42 32,61 16,42 11,15" fill="url(#${uid}_m)" stroke="#0c0e1c" stroke-width="3" stroke-linejoin="round"/>
                    <polygon points="32,13 46,20 42,39 32,53 22,39 18,20" fill="#022c22" stroke="#34d399" stroke-width="1.6"/>
                    <polygon points="32,17 42,24 42,38 32,47 22,38 22,24" fill="#34d399" stroke="#0c0e1c" stroke-width="2"/>
                    <polygon points="32,21 38,26 38,36 32,42 26,36 26,26" fill="#a7f3d0" opacity="0.85"/>`,
                Platinum: `<defs>
                        <linearGradient id="${uid}_m" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stop-color="#e0f2fe"/><stop offset="45%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#0369a1"/>
                        </linearGradient>
                        <linearGradient id="${uid}_c" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stop-color="#ffffff"/><stop offset="55%" stop-color="#00f5d4"/><stop offset="100%" stop-color="#0284c7"/>
                        </linearGradient>
                    </defs>
                    <path d="M2 10 L17 17 L14 28 L3 21 Z M3 23 L16 28 L14 39 L5 34 Z M7 36 L17 40 L16 49 L10 45 Z M62 10 L47 17 L50 28 L61 21 Z M61 23 L48 28 L50 39 L59 34 Z M57 36 L47 40 L48 49 L54 45 Z" fill="url(#${uid}_c)" stroke="#0c0e1c" stroke-width="2.1" stroke-linejoin="round"/>
                    <polygon points="22,12 26,4 32,10 38,4 42,12" fill="#e0f2fe" stroke="#0c0e1c" stroke-width="2.2" stroke-linejoin="round"/>
                    <polygon points="32,7 53,16 48,43 32,61 16,43 11,16" fill="url(#${uid}_m)" stroke="#0c0e1c" stroke-width="3" stroke-linejoin="round"/>
                    <polygon points="32,13 46,20 42,39 32,53 22,39 18,20" fill="#082f49" stroke="#7dd3fc" stroke-width="1.6"/>
                    <polygon points="32,16 43,32 32,49 21,32" fill="url(#${uid}_c)" stroke="#0c0e1c" stroke-width="2.2" stroke-linejoin="round"/>
                    <polygon points="32,16 43,32 32,32" fill="#ffffff" opacity="0.78"/>
                    <polygon points="32,23 37,32 32,41 27,32" fill="#ffffff" stroke="#0c0e1c" stroke-width="1.4"/>`,
                Obsidian: `<defs>
                        <linearGradient id="${uid}_m" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stop-color="#6366f1"/><stop offset="45%" stop-color="#1e1b4b"/><stop offset="100%" stop-color="#050510"/>
                        </linearGradient>
                    </defs>
                    <path d="M1 9 L17 17 L13 28 L2 20 Z M3 22 L16 28 L13 40 L5 34 Z M7 36 L17 41 L16 50 L9 45 Z M63 9 L47 17 L51 28 L62 20 Z M61 22 L48 28 L51 40 L59 34 Z M57 36 L47 41 L48 50 L55 45 Z" fill="#312e81" stroke="#0c0e1c" stroke-width="2.1" stroke-linejoin="round"/>
                    <polygon points="21,12 25,3 32,10 39,3 43,12" fill="#818cf8" stroke="#0c0e1c" stroke-width="2.2"/>
                    <polygon points="32,6 54,16 49,43 32,62 15,43 10,16" fill="url(#${uid}_m)" stroke="#0c0e1c" stroke-width="3" stroke-linejoin="round"/>
                    <polygon points="32,12 47,20 43,40 32,54 21,40 17,20" fill="#09071a" stroke="#818cf8" stroke-width="1.7"/>
                    <polygon points="32,16 41,28 32,48 23,28" fill="#6366f1" stroke="#0c0e1c" stroke-width="2"/>
                    <polygon points="32,21 37,29 32,42 27,29" fill="#c7d2fe"/>`,
                Diamond: `<defs>
                        <linearGradient id="${uid}_m" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stop-color="#f5d0fe"/><stop offset="45%" stop-color="#a855f7"/><stop offset="100%" stop-color="#4c1d95"/>
                        </linearGradient>
                        <linearGradient id="${uid}_g" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stop-color="#ffffff"/><stop offset="40%" stop-color="#00f5d4"/><stop offset="100%" stop-color="#38bdf8"/>
                        </linearGradient>
                    </defs>
                    <path d="M1 8 L17 16 L13 28 L2 20 Z M2 22 L16 28 L13 40 L4 34 Z M6 36 L17 41 L16 51 L9 46 Z M63 8 L47 16 L51 28 L62 20 Z M62 22 L48 28 L51 40 L60 34 Z M58 36 L47 41 L48 51 L55 46 Z" fill="url(#${uid}_m)" stroke="#0c0e1c" stroke-width="2.1" stroke-linejoin="round"/>
                    <polygon points="20,12 25,3 32,9 39,3 44,12" fill="#00f5d4" stroke="#0c0e1c" stroke-width="2.2" stroke-linejoin="round"/>
                    <polygon points="32,6 54,16 49,44 32,62 15,44 10,16" fill="url(#${uid}_m)" stroke="#0c0e1c" stroke-width="3" stroke-linejoin="round"/>
                    <polygon points="32,12 47,20 43,40 32,54 21,40 17,20" fill="#1e1038" stroke="#e879f9" stroke-width="1.6"/>
                    <polygon points="32,15 45,27 32,50 19,27" fill="url(#${uid}_g)" stroke="#0c0e1c" stroke-width="2.2" stroke-linejoin="round"/>
                    <polyline points="19,27 32,32 45,27" fill="none" stroke="#0c0e1c" stroke-width="1.6"/>
                    <line x1="32" y1="15" x2="32" y2="50" stroke="#0c0e1c" stroke-width="1.5"/>
                    <polygon points="32,15 45,27 32,32" fill="#ffffff" opacity="0.72"/>`,
                Ruby: `<defs>
                        <linearGradient id="${uid}_m" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stop-color="#ffd02b"/><stop offset="45%" stop-color="#e11d48"/><stop offset="100%" stop-color="#4c0519"/>
                        </linearGradient>
                        <linearGradient id="${uid}_g" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stop-color="#fff1f2"/><stop offset="30%" stop-color="#ff2a5f"/><stop offset="72%" stop-color="#be123c"/><stop offset="100%" stop-color="#4c0519"/>
                        </linearGradient>
                    </defs>
                    <path d="M1 8 L17 15 L14 27 L2 19 Z M2 21 L16 27 L13 39 L4 32 Z M6 35 L17 40 L16 51 L8 46 Z M63 8 L47 15 L50 27 L62 19 Z M62 21 L48 27 L51 39 L60 32 Z M58 35 L47 40 L48 51 L56 46 Z" fill="url(#${uid}_m)" stroke="#0c0e1c" stroke-width="2.1" stroke-linejoin="round"/>
                    <path d="M20 13 L25 3 L32 9 L39 3 L44 13 Z" fill="#ffd02b" stroke="#0c0e1c" stroke-width="2.2" stroke-linejoin="round"/>
                    <polygon points="32,8 54,17 48,44 32,62 16,44 10,17" fill="url(#${uid}_m)" stroke="#0c0e1c" stroke-width="3" stroke-linejoin="round"/>
                    <polygon points="32,14 47,21 43,40 32,54 21,40 17,21" fill="#21030d" stroke="#fda4af" stroke-width="1.7"/>
                    <polygon points="25,19 39,19 44,28 32,49 20,28" fill="url(#${uid}_g)" stroke="#0c0e1c" stroke-width="2.2" stroke-linejoin="round"/>
                    <polyline points="20,28 32,31 44,28" fill="none" stroke="#0c0e1c" stroke-width="1.5"/>
                    <polyline points="25,19 28,30 32,49 36,30 39,19" fill="none" stroke="#0c0e1c" stroke-width="1.4"/>
                    <polygon points="25,19 39,19 36,30 28,30" fill="#ffffff" opacity="0.45"/>
                    <polygon points="25,19 32,19 28,30 20,28" fill="#ffffff" opacity="0.65"/>`,
                Master: `<defs>
                        <linearGradient id="${uid}_m" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stop-color="#fed7aa"/><stop offset="45%" stop-color="#f97316"/><stop offset="100%" stop-color="#7c2d12"/>
                        </linearGradient>
                    </defs>
                    <path d="M1 7 L18 15 L14 27 L2 18 Z M1 20 L16 27 L13 39 L4 32 Z M5 35 L17 40 L16 51 L8 46 Z M63 7 L46 15 L50 27 L62 18 Z M63 20 L48 27 L51 39 L60 32 Z M59 35 L47 40 L48 51 L56 46 Z" fill="url(#${uid}_m)" stroke="#0c0e1c" stroke-width="2.1" stroke-linejoin="round"/>
                    <path d="M18 14 L22 2 L28 9 L32 2 L36 9 L42 2 L46 14 Z" fill="#ffd02b" stroke="#0c0e1c" stroke-width="2.2"/>
                    <polygon points="32,8 54,17 49,44 32,62 15,44 10,17" fill="url(#${uid}_m)" stroke="#0c0e1c" stroke-width="3" stroke-linejoin="round"/>
                    <polygon points="32,14 47,21 43,40 32,54 21,40 17,21" fill="#2c0f03" stroke="#fb923c" stroke-width="1.7"/>
                    <path d="M32 17 C39 24 43 31 39 40 C37 44 34 47 32 49 C30 47 27 44 25 40 C21 31 25 24 32 17 Z" fill="#ffd02b" stroke="#0c0e1c" stroke-width="2"/>
                    <path d="M32 25 C36 30 37 35 32 43 C27 35 28 30 32 25 Z" fill="#ffffff"/>`,
                Grandmaster: `<defs>
                        <linearGradient id="${uid}_m" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stop-color="#fbcfe8"/><stop offset="45%" stop-color="#ec4899"/><stop offset="100%" stop-color="#701a75"/>
                        </linearGradient>
                    </defs>
                    <path d="M1 6 L18 15 L14 27 L2 18 Z M1 20 L16 27 L13 39 L3 32 Z M5 35 L17 40 L16 52 L8 46 Z M63 6 L46 15 L50 27 L62 18 Z M63 20 L48 27 L51 39 L61 32 Z M59 35 L47 40 L48 52 L56 46 Z" fill="#f472b6" stroke="#0c0e1c" stroke-width="2.1" stroke-linejoin="round"/>
                    <ellipse cx="32" cy="7" rx="13" ry="3.5" fill="none" stroke="#ffd02b" stroke-width="2.6"/>
                    <polygon points="32,9 54,17 49,44 32,62 15,44 10,17" fill="url(#${uid}_m)" stroke="#0c0e1c" stroke-width="3" stroke-linejoin="round"/>
                    <polygon points="32,14 47,21 43,40 32,54 21,40 17,21" fill="#2e0628" stroke="#f9a8d4" stroke-width="1.8"/>
                    <polygon points="32,17 36,28 46,32 36,36 32,48 28,36 18,32 28,28" fill="#ffffff" stroke="#0c0e1c" stroke-width="2" stroke-linejoin="round"/>
                    <circle cx="32" cy="32" r="4.5" fill="#00f5d4" stroke="#0c0e1c" stroke-width="1.6"/>`,
                Legend: `<defs>
                        <linearGradient id="${uid}_r" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stop-color="#ff85a2"/><stop offset="45%" stop-color="#ff2a5f"/><stop offset="100%" stop-color="#7f1d1d"/>
                        </linearGradient>
                        <linearGradient id="${uid}_au" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stop-color="#fff7ae"/><stop offset="50%" stop-color="#ffd02b"/><stop offset="100%" stop-color="#ea580c"/>
                        </linearGradient>
                    </defs>
                    <path d="M1 6 L18 15 L14 27 L2 18 Z M1 20 L16 27 L13 39 L3 32 Z M5 35 L17 40 L16 52 L8 46 Z M63 6 L46 15 L50 27 L62 18 Z M63 20 L48 27 L51 39 L61 32 Z M59 35 L47 40 L48 52 L56 46 Z" fill="url(#${uid}_au)" stroke="#0c0e1c" stroke-width="2.1" stroke-linejoin="round"/>
                    <path d="M18 14 L21 3 L27 9 L32 1 L37 9 L43 3 L46 14 Z" fill="url(#${uid}_au)" stroke="#0c0e1c" stroke-width="2.3" stroke-linejoin="round"/>
                    <polygon points="32,9 54,17 49,44 32,62 15,44 10,17" fill="url(#${uid}_r)" stroke="#0c0e1c" stroke-width="3" stroke-linejoin="round"/>
                    <polygon points="32,14 47,21 43,40 32,54 21,40 17,21" fill="#2b0612" stroke="#ffd02b" stroke-width="1.8"/>
                    <path d="M21 36 L19 23 L26 28 L32 18 L38 28 L45 23 L43 36 Z" fill="url(#${uid}_au)" stroke="#0c0e1c" stroke-width="2" stroke-linejoin="round"/>
                    <rect x="21" y="37" width="22" height="5" rx="1.5" fill="#ffffff" stroke="#0c0e1c" stroke-width="1.8"/>
                    <polygon points="32,43 37,48 32,53 27,48" fill="#00f5d4" stroke="#0c0e1c" stroke-width="1.5"/>`
            };
            const inner = templates[tier] || templates.Bronze;
            return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" style="vertical-align:middle; margin-right:6px; filter:drop-shadow(2px 2px 0 #0c0e1c);">${inner}</svg>`;
        }

        function renderRanksModal() {
            const grid = document.getElementById('ranks-grid');
            if (!grid) return;
            const curTier = getRankTier(progState.level);
            grid.innerHTML = RANK_TIERS.map(t => {
                const isCur = t.name === curTier;
                return `<div style="background:rgba(255,255,255,0.05); border:2px solid ${isCur ? '#ffd02b' : 'rgba(255,255,255,0.12)'}; border-radius:12px; padding:12px; text-align:center;">
                    <div style="margin-bottom:6px;">${getRankEmblemSVG(t.name, 58)}</div>
                    <div style="font-weight:900; color:${t.color}; font-size:1rem;">${t.name}</div>
                    <div style="font-size:0.74rem; color:#cbd5e1; margin-top:2px;">${t.name} 1 &ndash; 4</div>
                    ${isCur ? '<div style="margin-top:5px; font-size:0.68rem; font-weight:900; color:#00f5d4;">CURRENT RANK</div>' : ''}
                </div>`;
            }).join('');
        }

        const mainRankBadgeBtn = document.getElementById('main-rank-badge');
        if (mainRankBadgeBtn) {
            mainRankBadgeBtn.addEventListener('click', () => {
                renderRanksModal();
                document.getElementById('ranks-modal').classList.remove('hidden');
            });
        }
        const btnCloseRanks = document.getElementById('btn-close-ranks');
        if (btnCloseRanks) {
            btnCloseRanks.addEventListener('click', () => {
                document.getElementById('ranks-modal').classList.add('hidden');
            });
        }

        function saveProgression() {
            playerState.progression = progState;
            saveState();
            updateProgressionUI();
        }

        function claimQuestReward(questId) {
            const q = ORIGINAL_QUESTS.find(item => item.id === questId);
            if (!q) return;
            const cur = Math.floor(progState.quests[q.id] || 0);
            if (cur < q.target || progState.claimed[q.id]) return;
            progState.claimed[q.id] = true;
            playerState.coins += q.coins;
            saveState();
            updateCoinDisplays();
            awardXP(q.xp);
            saveProgression();
            updateProgressionUI();
            renderQuestsModal();
            if (typeof playHitSfx === 'function') playHitSfx(true);
            showToast(`QUEST CLAIMED: ${q.title} (+${q.coins} SR Credits)`);
        }

        function renderQuestsModal() {
            const list = document.getElementById('quests-list');
            if (!list) return;
            const sortedQuests = [...ORIGINAL_QUESTS].sort((a, b) => {
                const aClaimed = !!progState.claimed[a.id];
                const bClaimed = !!progState.claimed[b.id];
                const aReady = !aClaimed && Math.floor(progState.quests[a.id] || 0) >= a.target;
                const bReady = !bClaimed && Math.floor(progState.quests[b.id] || 0) >= b.target;
                const aRank = aReady ? 0 : (aClaimed ? 2 : 1);
                const bRank = bReady ? 0 : (bClaimed ? 2 : 1);
                return aRank - bRank;
            });
            list.innerHTML = sortedQuests.map(q => {
                const cur = Math.min(q.target, Math.floor(progState.quests[q.id] || 0));
                const isClaimed = !!progState.claimed[q.id];
                const canClaim = cur >= q.target && !isClaimed;
                const pct = Math.round((cur / q.target) * 100);
                return `<div style="background:${canClaim ? 'rgba(255,208,43,0.10)' : 'rgba(255,255,255,0.05)'}; opacity:${isClaimed ? '0.68' : '1'}; border:1.5px solid ${isClaimed ? '#00f5d4' : canClaim ? '#ffd02b' : 'rgba(255,255,255,0.12)'}; border-radius:10px; padding:10px 12px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                        <div style="font-weight:900; color:${isClaimed ? '#00f5d4' : canClaim ? '#ffd02b' : '#fff'}; font-size:0.9rem;">${isClaimed ? '✓ ' : canClaim ? '★ ' : ''}${q.title}</div>
                        <div style="display:flex; align-items:center; gap:8px;">
                            <div style="font-size:0.76rem; font-weight:800; color:#ffd02b; display:inline-flex; align-items:center; gap:4px;">+${srCreditIcon(14)}${q.coins} &bull; +${q.xp} XP</div>
                            ${canClaim
                                ? `<button type="button" class="filter-btn active quest-claim-btn" data-claim-quest="${q.id}" style="padding:4px 12px; font-size:0.72rem;">Claim!</button>`
                                : isClaimed
                                    ? '<span style="font-size:0.72rem; font-weight:900; color:#00f5d4;">✓ CLAIMED</span>'
                                    : ''}
                        </div>
                    </div>
                    <div style="font-size:0.78rem; color:#b8c2e0; margin:2px 0 6px;">${q.desc} (${cur}/${q.target})</div>
                    <div style="height:6px; background:rgba(255,255,255,0.1); border-radius:99px; overflow:hidden;">
                        <div style="height:100%; width:${pct}%; background:${isClaimed ? '#00f5d4' : canClaim ? '#4ade80' : 'linear-gradient(90deg, #ff2a5f, #ffd02b)'};"></div>
                    </div>
                </div>`;
            }).join('');
            list.querySelectorAll('.quest-claim-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    claimQuestReward(btn.getAttribute('data-claim-quest'));
                });
            });
        }

        function getBattlePassTier() {
            const curLv = progState.level || 1;
            const curBp = progState.bpTier || 1;
            return Math.min(100, Math.max(curLv, curBp));
        }

        function updateProgressionUI() {
            const info = getRankInfo(progState.level);
            const badge = document.getElementById('main-rank-badge');
            if (badge) badge.innerHTML = `${getRankEmblemSVG(info.tier)}${info.label}`;
            const done = ORIGINAL_QUESTS.reduce((acc, q) => acc + (progState.claimed[q.id] ? 1 : 0), 0);
            const readyQuests = ORIGINAL_QUESTS.reduce((acc, q) => acc + (!progState.claimed[q.id] && (progState.quests[q.id] || 0) >= q.target ? 1 : 0), 0);
            const qSum = document.getElementById('main-quests-summary');
            if (qSum) qSum.textContent = `${done}/${ORIGINAL_QUESTS.length}`;
            const navQBadge = document.getElementById('nav-quests-badge');
            if (navQBadge) {
                navQBadge.textContent = readyQuests > 0 ? `${readyQuests} Ready` : `${done}/${ORIGINAL_QUESTS.length}`;
                navQBadge.classList.toggle('red', readyQuests > 0);
                navQBadge.classList.toggle('cyan', readyQuests === 0);
            }
            const bpTier = getBattlePassTier();
            const claimed = progState.bpClaimed || {};
            let unclaimedCount = 0;
            for (let t = 1; t <= bpTier; t++) {
                const tierObj = typeof BATTLE_PASS_TIERS !== 'undefined' ? BATTLE_PASS_TIERS[t - 1] : null;
                const canClaimTier = progState.bpOwned || (tierObj && typeof isFreeBattlePassTier === 'function' && isFreeBattlePassTier(tierObj));
                if (canClaimTier && !claimed[t]) unclaimedCount++;
            }
            const navBpBadge = document.getElementById('nav-bp-badge');
            if (navBpBadge) {
                navBpBadge.textContent = unclaimedCount > 0 ? `T${bpTier} • ${unclaimedCount}` : `T${bpTier}`;
            }
            const bpPill = document.getElementById('main-bp-pill');
            if (bpPill) {
                bpPill.innerHTML = `★ Battle Pass <span style="color:#fff; margin-left:4px;">T${bpTier}</span>${unclaimedCount > 0 ? ` <span style="background:#ff2a5f; color:#fff; font-size:0.68rem; padding:1px 6px; border-radius:999px; margin-left:4px;">${unclaimedCount}</span>` : ''}`;
            }
            const qm = document.getElementById('quests-modal');
            if (qm && !qm.classList.contains('hidden')) renderQuestsModal();
        }

        const questsPillBtn = document.getElementById('main-quests-pill');
        if (questsPillBtn) {
            questsPillBtn.addEventListener('click', () => {
                renderQuestsModal();
                document.getElementById('quests-modal').classList.remove('hidden');
            });
        }
        const BP_EXCLUSIVE_ITEMS = [
            // =========================================================================
            // THEME 1 (TIERS 1-50): ECLIPSE SHADOW (Obsidian, Eclipse Violet, Blood-Red)
            // =========================================================================
            // --- ECLIPSE SHADOW HATS (8) ---
            { id: 'bp-hat-7',  category: 'hats', name: 'Eclipse: Shadow Kitsune Mask',   style: 'kitsune',   color: '#0b0b14', accent: '#a855f7', rarity: 'epic',      price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: 'auraHalo' },
            { id: 'bp-hat-1',  category: 'hats', name: 'Eclipse: Dark Shogun Kabuto',    style: 'kabuto',    color: '#111827', accent: '#ff2a5f', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: 'goldHorns' },
            { id: 'bp-hat-15', category: 'hats', name: 'Eclipse: Phantom Spikes',        style: 'spikyhair', color: '#1e1038', accent: '#e879f9', rarity: 'epic',      price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: 'auraHalo' },
            { id: 'bp-hat-3',  category: 'hats', name: 'Eclipse: Umbral Assassin Hood',  style: 'hood',      color: '#090514', accent: '#a855f7', rarity: 'epic',      price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: 'auraHalo' },
            { id: 'bp-hat-11', category: 'hats', name: 'Eclipse: Obsidian Warlord Crest',style: 'spartan',   color: '#0b0b14', accent: '#ff2a5f', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: 'flameCrown' },
            { id: 'bp-hat-16', category: 'hats', name: 'Eclipse: Blood-Moon Mohawk',     style: 'mohawk',    color: '#1e1038', accent: '#ff2a5f', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: 'flameCrown' },
            { id: 'bp-hat-4',  category: 'hats', name: 'Eclipse: Shadow Demon Horns',    style: 'oni',       color: '#111827', accent: '#e879f9', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: 'flameCrown' },
            { id: 'bp-hat-6',  category: 'hats', name: 'Eclipse Ronin Hat',              style: 'strawhat',  color: '#090514', accent: '#a855f7', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: 'auraHalo' },
            // --- ECLIPSE SHADOW SHIRTS (8) ---
            { id: 'bp-shirt-15', category: 'shirts', name: 'Eclipse: Shadow Street Hoodie', style: 'hoodie',      color: '#0b0b14', accent: '#a855f7', rarity: 'epic',      price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: 'auraHalo' },
            { id: 'bp-shirt-13', category: 'shirts', name: 'Eclipse: Phantom Shinobi Garb', style: 'shinobi',     color: '#090514', accent: '#ff2a5f', rarity: 'epic',      price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: 'shoulderSpikes' },
            { id: 'bp-shirt-1',  category: 'shirts', name: 'Eclipse: Midnight Shogun Cloak',style: 'cloak',       color: '#111827', accent: '#a855f7', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: 'cape' },
            { id: 'bp-shirt-4',  category: 'shirts', name: 'Eclipse: Umbral Shadow Gi',     style: 'dragongi',    color: '#1e1038', accent: '#ff2a5f', rarity: 'epic',      price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: 'flameAura' },
            { id: 'bp-shirt-12', category: 'shirts', name: 'Eclipse: Obsidian Knight Plate',style: 'spartanarmor',color: '#0b0b14', accent: '#e879f9', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: 'cape' },
            { id: 'bp-shirt-3',  category: 'shirts', name: 'Eclipse: Dark Emperor Cuirass', style: 'samurai',     color: '#1e1038', accent: '#ff2a5f', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: 'shoulderSpikes' },
            { id: 'bp-shirt-7',  category: 'shirts', name: 'Eclipse: Shadow Bat Wings',     style: 'batwings',    color: '#090514', accent: '#a855f7', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: 'flameAura' },
            { id: 'bp-shirt-16', category: 'shirts', name: 'Eclipse: Overlord Shadow Cape', style: 'cape',        color: '#0b0b14', accent: '#ff2a5f', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: 'flameAura' },
            // --- ECLIPSE SHADOW PANTS (6) ---
            { id: 'bp-pants-10', category: 'pants', name: 'Eclipse: Shadow Hakama',        style: 'hakama',        color: '#090514', accent: '#a855f7', rarity: 'epic',      price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: 'goldTassels' },
            { id: 'bp-pants-1',  category: 'pants', name: 'Eclipse: Dark Samurai Greaves', style: 'samuraigreaves',color: '#111827', accent: '#ff2a5f', rarity: 'epic',      price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: 'goldTassels' },
            { id: 'bp-pants-12', category: 'pants', name: 'Eclipse: Phantom Shinobi Wraps',style: 'wraps',         color: '#0b0b14', accent: '#e879f9', rarity: 'epic',      price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: 'goldTassels' },
            { id: 'bp-pants-6',  category: 'pants', name: 'Eclipse: Nightfall Thrusters',  style: 'mechaboots',    color: '#1e1038', accent: '#ff2a5f', rarity: 'epic',      price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: 'thrusterJets' },
            { id: 'bp-pants-8',  category: 'pants', name: 'Eclipse: Obsidian Leg Plates',  style: 'spartanlegs',   color: '#090514', accent: '#a855f7', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: 'goldTassels' },
            { id: 'bp-pants-9',  category: 'pants', name: 'Eclipse: Shadow Strider Kicks', style: 'rocketsneakers',color: '#111827', accent: '#e879f9', rarity: 'epic',      price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: 'thrusterJets' },
            // --- ECLIPSE SHADOW WEAPONS (9) ---
            { id: 'bp-wep-15', category: 'weapons', name: 'Eclipse: Umbral Ripper Blade',  style: 'chainsaw',   color: '#111827', accent: '#a855f7', rarity: 'epic',      price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: null },
            { id: 'bp-wep-18', category: 'weapons', name: 'Eclipse: Midnight Shred Guitar',style: 'guitar',     color: '#0b0b14', accent: '#e879f9', rarity: 'epic',      price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: null },
            { id: 'bp-wep-1',  category: 'weapons', name: 'Eclipse: Shadow Moon Katana',   style: 'katana',     color: '#111827', accent: '#ff2a5f', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: null },
            { id: 'bp-wep-10', category: 'weapons', name: 'Eclipse: Blood-Moon Twinblade', style: 'twinblade',  color: '#090514', accent: '#ff2a5f', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: null },
            { id: 'bp-wep-4',  category: 'weapons', name: 'Eclipse: Dark Matter Buster',   style: 'buster',     color: '#1e1038', accent: '#a855f7', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: null },
            { id: 'bp-wep-13', category: 'weapons', name: 'Eclipse: Voidfire Cannon',      style: 'cannon',     color: '#111827', accent: '#e879f9', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: null },
            { id: 'bp-wep-6',  category: 'weapons', name: 'Eclipse: Nightwing Shadow Bow', style: 'bowblaster', color: '#1e1038', accent: '#ff2a5f', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: null },
            { id: 'bp-wep-17', category: 'weapons', name: 'Eclipse: Blackout Warhead RPG', style: 'rpg',        color: '#090514', accent: '#a855f7', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: null },
            { id: 'bp-wep-2',  category: 'weapons', name: 'Eclipse: Shadow Reaper Scythe', style: 'scythe',     color: '#0b0b14', accent: '#ff2a5f', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: null },
            { id: 'bp-wep-19', category: 'weapons', name: 'Eclipse Frost Halberd',         style: 'halberd',    color: '#0f172a', accent: '#38bdf8', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'eclipse', mod: null },

            // =========================================================================
            // THEME 2 (TIERS 51-100): CELESTIAL CYBER VANGUARD (Indigo, Cyan, Gold)
            // =========================================================================
            // --- CELESTIAL CYBER HATS (8) ---
            { id: 'bp-hat-14', category: 'hats', name: 'Cyber: Neon Pulse Catphones',      style: 'catphones', color: '#0f172a', accent: '#00f5d4', rarity: 'epic',      price: 0, bpExclusive: true, bpTheme: 'cyber', mod: 'holoRing' },
            { id: 'bp-hat-2',  category: 'hats', name: 'Cyber: Valkyrie Holo Visor',       style: 'visor',     color: '#0f172a', accent: '#00f5d4', rarity: 'epic',      price: 0, bpExclusive: true, bpTheme: 'cyber', mod: 'holoRing' },
            { id: 'bp-hat-8',  category: 'hats', name: 'Cyber: Apex Mecha Pilot Helm',     style: 'mecha',     color: '#0f172a', accent: '#38bdf8', rarity: 'epic',      price: 0, bpExclusive: true, bpTheme: 'cyber', mod: 'holoRing' },
            { id: 'bp-hat-10', category: 'hats', name: 'Cyber: Cryo Vanguard Helm',        style: 'viking',    color: '#0c4a6e', accent: '#00f5d4', rarity: 'epic',      price: 0, bpExclusive: true, bpTheme: 'cyber', mod: 'holoRing' },
            { id: 'bp-hat-13', category: 'hats', name: 'Celestial: Astral Tech Hat',       style: 'wizard',    color: '#1e1b4b', accent: '#00f5d4', rarity: 'epic',      price: 0, bpExclusive: true, bpTheme: 'cyber', mod: 'auraHalo' },
            { id: 'bp-hat-9',  category: 'hats', name: 'Celestial: Seraphim Cyber Halo',   style: 'halo',      color: '#ffd02b', accent: '#00f5d4', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'cyber', mod: 'auraHalo' },
            { id: 'bp-hat-12', category: 'hats', name: 'Celestial: Golden Astral Nemes',   style: 'pharaoh',   color: '#ffd02b', accent: '#38bdf8', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'cyber', mod: 'auraHalo' },
            { id: 'bp-hat-5',  category: 'hats', name: 'Celestial: Solar Emperor Crown',   style: 'crown',     color: '#ffd02b', accent: '#00f5d4', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'cyber', mod: 'auraHalo' },
            // --- CELESTIAL CYBER SHIRTS (8) ---
            { id: 'bp-shirt-2',  category: 'shirts', name: 'Cyber: Apex Vanguard Jacket',  style: 'cyberjacket', color: '#0f172a', accent: '#00f5d4', rarity: 'epic',      price: 0, bpExclusive: true, bpTheme: 'cyber', mod: 'neonWings' },
            { id: 'bp-shirt-10', category: 'shirts', name: 'Cyber: Titanium Mecha Suit',   style: 'mechasuit',   color: '#e2e8f0', accent: '#00f5d4', rarity: 'epic',      price: 0, bpExclusive: true, bpTheme: 'cyber', mod: 'neonWings' },
            { id: 'bp-shirt-11', category: 'shirts', name: 'Cyber: Cryo Vanguard Plate',   style: 'knightplate', color: '#0369a1', accent: '#e0f2fe', rarity: 'epic',      price: 0, bpExclusive: true, bpTheme: 'cyber', mod: 'neonWings' },
            { id: 'bp-shirt-9',  category: 'shirts', name: 'Cyber: Arachnid Mech Rig',     style: 'spiderlegs',  color: '#0f172a', accent: '#38bdf8', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'cyber', mod: 'neonWings' },
            { id: 'bp-shirt-8',  category: 'shirts', name: 'Cyber: Hyperion Twin Jetpack', style: 'jetpack',     color: '#0f172a', accent: '#00f5d4', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'cyber', mod: 'neonWings' },
            { id: 'bp-shirt-14', category: 'shirts', name: 'Celestial: Astral Tech Robe',  style: 'wizrobe',     color: '#1e1b4b', accent: '#ffd02b', rarity: 'epic',      price: 0, bpExclusive: true, bpTheme: 'cyber', mod: 'auraHalo' },
            { id: 'bp-shirt-5',  category: 'shirts', name: 'Celestial: Starlight Coat',    style: 'piratecoat',  color: '#1e1b4b', accent: '#ffd02b', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'cyber', mod: 'cape' },
            { id: 'bp-shirt-6',  category: 'shirts', name: 'Celestial: Archangel Wings',   style: 'wings',       color: '#ffd02b', accent: '#00f5d4', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'cyber', mod: 'auraHalo' },
            // --- CELESTIAL CYBER PANTS (7) ---
            { id: 'bp-pants-2',  category: 'pants', name: 'Cyber: Apex Strider Legs',      style: 'cyberlegs',   color: '#0f172a', accent: '#00f5d4', rarity: 'epic',      price: 0, bpExclusive: true, bpTheme: 'cyber', mod: 'thrusterJets' },
            { id: 'bp-pants-7',  category: 'pants', name: 'Cyber: Cryo Vanguard Greaves',  style: 'frostlegs',   color: '#0369a1', accent: '#e0f2fe', rarity: 'epic',      price: 0, bpExclusive: true, bpTheme: 'cyber', mod: 'iceSpikes' },
            { id: 'bp-pants-11', category: 'pants', name: 'Cyber: Starlight Lunar Legs',   style: 'spacelegs',   color: '#1e1b4b', accent: '#00f5d4', rarity: 'epic',      price: 0, bpExclusive: true, bpTheme: 'cyber', mod: 'thrusterJets' },
            { id: 'bp-pants-5',  category: 'pants', name: 'Cyber: Quantum Hover Skates',   style: 'hoverskates', color: '#0f172a', accent: '#00f5d4', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'cyber', mod: 'thrusterJets' },
            { id: 'bp-pants-13', category: 'pants', name: 'Cyber: Deep-Pulse Suit Legs',   style: 'wetsuit',     color: '#0f172a', accent: '#38bdf8', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'cyber', mod: 'iceSpikes' },
            { id: 'bp-pants-3',  category: 'pants', name: 'Celestial: Astral Knight Legs', style: 'knightlegs',  color: '#1e1b4b', accent: '#38bdf8', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'cyber', mod: 'iceSpikes' },
            { id: 'bp-pants-4',  category: 'pants', name: 'Celestial: Solar Gold Greaves', style: 'goldgreaves', color: '#ffd02b', accent: '#00f5d4', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'cyber', mod: 'goldTassels' },
            // --- CELESTIAL CYBER WEAPONS (9) ---
            { id: 'bp-wep-12', category: 'weapons', name: 'Cyber: Vortex Pulse Minigun',   style: 'minigun',    color: '#0f172a', accent: '#00f5d4', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'cyber', mod: null },
            { id: 'bp-wep-16', category: 'weapons', name: 'Cyber: Titan Volt Hammer',      style: 'hammer',     color: '#38bdf8', accent: '#ffd02b', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'cyber', mod: null },
            { id: 'bp-wep-3',  category: 'weapons', name: 'Cyber: Hyperion Omega Railgun', style: 'railgun',    color: '#00f5d4', accent: '#ffd02b', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'cyber', mod: null },
            { id: 'bp-wep-14', category: 'weapons', name: 'Celestial: Astral Tech Staff',  style: 'wizstaff',   color: '#1e1b4b', accent: '#00f5d4', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'cyber', mod: null },
            { id: 'bp-wep-11', category: 'weapons', name: 'Celestial: Raijin Volt Trident',style: 'trident',    color: '#ffd02b', accent: '#00f5d4', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'cyber', mod: null },
            { id: 'bp-wep-5',  category: 'weapons', name: 'Celestial: Starlight Halberd',  style: 'halberd',    color: '#38bdf8', accent: '#ffd02b', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'cyber', mod: null },
            { id: 'bp-wep-7',  category: 'weapons', name: 'Celestial: Kronos Star Mace',   style: 'mace',       color: '#38bdf8', accent: '#ffd02b', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'cyber', mod: null },
            { id: 'bp-wep-8',  category: 'weapons', name: 'Celestial: Galactic Star Saber',style: 'lightsaber', color: '#00f5d4', accent: '#ffd02b', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'cyber', mod: null },
            { id: 'bp-wep-9',  category: 'weapons', name: 'Celestial: Solar Excalibur',    style: 'excalibur',  color: '#ffd02b', accent: '#00f5d4', rarity: 'legendary', price: 0, bpExclusive: true, bpTheme: 'cyber', mod: null }
        ];
        BP_EXCLUSIVE_ITEMS.forEach(it => { ITEM_BY_ID[it.id] = it; });

        const BP_COST = 2000;
        const BP_MILESTONES = {
            // === THEME 1 (TIERS 1-50): ECLIPSE SHADOW ===
            1:   { reward: 'Eclipse: Shadow Kitsune Mask',    type: 'item', val: 'bp-hat-7' },
            2:   { reward: 'Eclipse: Shadow Street Hoodie',   type: 'item', val: 'bp-shirt-15' },
            3:   { reward: 'Eclipse: Shadow Hakama',          type: 'item', val: 'bp-pants-10' },
            5:   { reward: 'Eclipse: Dark Shogun Kabuto',     type: 'item', val: 'bp-hat-1' },
            6:   { reward: 'Eclipse: Shadow Strider Kicks',   type: 'item', val: 'bp-pants-9' },
            7:   { reward: 'Eclipse: Midnight Shred Guitar',  type: 'item', val: 'bp-wep-18' },
            9:   { reward: 'Eclipse: Phantom Shinobi Garb',   type: 'item', val: 'bp-shirt-13' },
            10:  { reward: 'Body Skin: Eclipse Phantom',      type: 'skin', val: 'oni' },
            11:  { reward: 'Eclipse: Phantom Spikes',         type: 'item', val: 'bp-hat-15' },
            13:  { reward: 'Eclipse: Umbral Ripper Blade',    type: 'item', val: 'bp-wep-15' },
            14:  { reward: 'Eclipse: Umbral Shadow Gi',       type: 'item', val: 'bp-shirt-4' },
            15:  { reward: 'Eclipse: Dark Samurai Greaves',   type: 'item', val: 'bp-pants-1' },
            17:  { reward: 'Eclipse: Umbral Assassin Hood',   type: 'item', val: 'bp-hat-3' },
            18:  { reward: 'Eclipse: Phantom Shinobi Wraps',  type: 'item', val: 'bp-pants-12' },
            19:  { reward: 'Eclipse: Shadow Moon Katana',     type: 'item', val: 'bp-wep-1' },
            20:  { reward: 'Body Skin: Umbral Dusk',          type: 'skin', val: 'sakuraspirit' },
            21:  { reward: 'Eclipse: Midnight Shogun Cloak',  type: 'item', val: 'bp-shirt-1' },
            23:  { reward: 'Eclipse: Nightfall Thrusters',    type: 'item', val: 'bp-pants-6' },
            25:  { reward: 'Eclipse: Blood-Moon Twinblade',   type: 'item', val: 'bp-wep-10' },
            27:  { reward: 'Eclipse: Obsidian Warlord Crest', type: 'item', val: 'bp-hat-11' },
            28:  { reward: 'Eclipse Frost Halberd',           type: 'item', val: 'bp-wep-19' },
            29:  { reward: 'Eclipse: Obsidian Leg Plates',    type: 'item', val: 'bp-pants-8' },
            30:  { reward: 'Body Skin: Lunar Shadow',         type: 'skin', val: 'emerald' },
            32:  { reward: 'Eclipse: Obsidian Knight Plate',  type: 'item', val: 'bp-shirt-12' },
            34:  { reward: 'Eclipse: Dark Matter Buster',     type: 'item', val: 'bp-wep-4' },
            35:  { reward: 'Eclipse: Blood-Moon Mohawk',      type: 'item', val: 'bp-hat-16' },
            37:  { reward: 'Eclipse: Dark Emperor Cuirass',   type: 'item', val: 'bp-shirt-3' },
            39:  { reward: 'Eclipse: Voidfire Cannon',        type: 'item', val: 'bp-wep-13' },
            40:  { reward: 'Body Skin: Blood Eclipse',        type: 'skin', val: 'bloodmoon' },
            42:  { reward: 'Eclipse: Shadow Demon Horns',     type: 'item', val: 'bp-hat-4' },
            43:  { reward: 'Eclipse: Shadow Bat Wings',       type: 'item', val: 'bp-shirt-7' },
            45:  { reward: 'Eclipse: Nightwing Shadow Bow',   type: 'item', val: 'bp-wep-6' },
            46:  { reward: 'Eclipse Ronin Hat',               type: 'item', val: 'bp-hat-6' },
            47:  { reward: 'Eclipse: Overlord Shadow Cape',   type: 'item', val: 'bp-shirt-16' },
            48:  { reward: 'Eclipse: Blackout Warhead RPG',   type: 'item', val: 'bp-wep-17' },
            49:  { reward: 'Eclipse: Shadow Reaper Scythe',   type: 'item', val: 'bp-wep-2' },
            50:  { reward: 'Body Skin: Eclipse Overlord',     type: 'skin', val: 'obsidianking' },

            // === THEME 2 (TIERS 51-100): CELESTIAL CYBER VANGUARD ===
            51:  { reward: 'Cyber: Neon Pulse Catphones',     type: 'item', val: 'bp-hat-14' },
            52:  { reward: 'Cyber: Apex Vanguard Jacket',     type: 'item', val: 'bp-shirt-2' },
            53:  { reward: 'Cyber: Apex Strider Legs',        type: 'item', val: 'bp-pants-2' },
            55:  { reward: 'Cyber: Valkyrie Holo Visor',      type: 'item', val: 'bp-hat-2' },
            57:  { reward: 'Cyber: Vortex Pulse Minigun',     type: 'item', val: 'bp-wep-12' },
            58:  { reward: 'Cyber: Titanium Mecha Suit',      type: 'item', val: 'bp-shirt-10' },
            60:  { reward: 'Body Skin: Cyber Pulse',          type: 'skin', val: 'cyberpulse' },
            62:  { reward: 'Cyber: Apex Mecha Pilot Helm',    type: 'item', val: 'bp-hat-8' },
            63:  { reward: 'Cyber: Cryo Vanguard Greaves',    type: 'item', val: 'bp-pants-7' },
            65:  { reward: 'Cyber: Cryo Vanguard Plate',      type: 'item', val: 'bp-shirt-11' },
            67:  { reward: 'Cyber: Titan Volt Hammer',        type: 'item', val: 'bp-wep-16' },
            69:  { reward: 'Cyber: Cryo Vanguard Helm',       type: 'item', val: 'bp-hat-10' },
            70:  { reward: 'Body Skin: Glacial Monarch',      type: 'skin', val: 'frostking' },
            72:  { reward: 'Cyber: Arachnid Mech Rig',        type: 'item', val: 'bp-shirt-9' },
            74:  { reward: 'Cyber: Starlight Lunar Legs',     type: 'item', val: 'bp-pants-11' },
            75:  { reward: 'Cyber: Hyperion Omega Railgun',   type: 'item', val: 'bp-wep-3' },
            77:  { reward: 'Cyber: Hyperion Twin Jetpack',    type: 'item', val: 'bp-shirt-8' },
            78:  { reward: 'Cyber: Quantum Hover Skates',     type: 'item', val: 'bp-pants-5' },
            79:  { reward: 'Celestial: Solar Emperor Crown',  type: 'item', val: 'bp-hat-5' },
            80:  { reward: 'Body Skin: Titanium Apex',        type: 'skin', val: 'mechaalloy' },
            82:  { reward: 'Celestial: Astral Tech Hat',      type: 'item', val: 'bp-hat-13' },
            83:  { reward: 'Celestial: Astral Tech Robe',     type: 'item', val: 'bp-shirt-14' },
            84:  { reward: 'Celestial: Astral Tech Staff',    type: 'item', val: 'bp-wep-14' },
            85:  { reward: 'Body Skin: Raijin Storm',         type: 'skin', val: 'thunderlord' },
            86:  { reward: 'Cyber: Deep-Pulse Suit Legs',     type: 'item', val: 'bp-pants-13' },
            87:  { reward: 'Celestial: Seraphim Cyber Halo',  type: 'item', val: 'bp-hat-9' },
            88:  { reward: 'Celestial: Raijin Volt Trident',  type: 'item', val: 'bp-wep-11' },
            89:  { reward: 'Celestial: Astral Knight Legs',   type: 'item', val: 'bp-pants-3' },
            90:  { reward: 'Body Skin: Abyssal Pulse',        type: 'skin', val: 'abyssal' },
            91:  { reward: 'Celestial: Golden Astral Nemes',  type: 'item', val: 'bp-hat-12' },
            92:  { reward: 'Celestial: Starlight Halberd',    type: 'item', val: 'bp-wep-5' },
            93:  { reward: 'Celestial: Starlight Coat',       type: 'item', val: 'bp-shirt-5' },
            94:  { reward: 'Celestial: Kronos Star Mace',     type: 'item', val: 'bp-wep-7' },
            95:  { reward: 'Body Skin: Astral Sovereign',     type: 'skin', val: 'void' },
            96:  { reward: 'Celestial: Solar Gold Greaves',   type: 'item', val: 'bp-pants-4' },
            97:  { reward: 'Celestial: Archangel Wings',      type: 'item', val: 'bp-shirt-6' },
            98:  { reward: 'Celestial: Galactic Star Saber',  type: 'item', val: 'bp-wep-8' },
            99:  { reward: 'Body Skin: Solar Emperor',        type: 'skin', val: 'solar' },
            100: { reward: 'Celestial: Solar Excalibur',      type: 'item', val: 'bp-wep-9' }
        };

        const BATTLE_PASS_TIERS = Array.from({ length: 100 }, (_, idx) => {
            const tier = idx + 1;
            if (BP_MILESTONES[tier]) return { tier, ...BP_MILESTONES[tier] };
            const coins = 75 + Math.floor(tier / 10) * 35;
            return { tier, reward: `${coins} SR Credits`, type: 'coins', val: coins };
        });

        function isFreeBattlePassTier(tierObj) {
            if (!tierObj) return false;
            return tierObj.type === 'coins' || tierObj.tier === 1;
        }

        function syncClaimedBattlePassItems(shouldSave = true) {
            progState.bpClaimed = progState.bpClaimed || {};
            if (String(playerState.username || '').trim().toLowerCase() === 'smartaleck!') {
                progState.bpOwned = true;
                progState.level = Math.max(progState.level || 1, 4);
                progState.bpTier = Math.max(progState.bpTier || 1, 4);
                progState.gamesPlayed = Math.max(progState.gamesPlayed || 0, 15);
                progState.bpClaimed[1] = true;
                progState.bpClaimed[2] = true;
                progState.bpClaimed[3] = true;
                progState.bpClaimed[28] = true;
                progState.bpClaimed[46] = true;
                progState.bpClaimed[80] = true;
                try { localStorage.setItem(getBpOwnedBackupKey(), '1'); } catch {}
            }
            const claimed = progState.bpClaimed;
            let changed = false;
            Object.keys(claimed).forEach(tKey => {
                if (!claimed[tKey]) return;
                const tierObj = BATTLE_PASS_TIERS.find(x => String(x.tier) === String(tKey));
                if (tierObj && tierObj.type === 'item') {
                    const bpObj = ITEM_BY_ID[tierObj.val];
                    if (bpObj && playerState.owned && Array.isArray(playerState.owned[bpObj.category])) {
                        if (!playerState.owned[bpObj.category].includes(bpObj.id)) {
                            playerState.owned[bpObj.category].unshift(bpObj.id);
                            changed = true;
                        }
                    }
                }
            });
            if (changed && shouldSave) saveState();
        }
        syncClaimedBattlePassItems(false);

        let selectedBpTier = 1;

        function claimBattlePassTier(tierNum) {
            const item = BATTLE_PASS_TIERS.find(x => x.tier === tierNum);
            if (!item) return;
            const isFree = isFreeBattlePassTier(item);
            if (!progState.bpOwned && !isFree) return;
            if (getBattlePassTier() < item.tier) return;
            progState.bpClaimed = progState.bpClaimed || {};
            if (progState.bpClaimed[tierNum]) return;
            progState.bpClaimed[tierNum] = true;
            if (item.type === 'coins') {
                playerState.coins += item.val;
                saveState();
                updateCoinDisplays();
            } else if (item.type === 'skin') {
                playerState.equipped.bodySkin = item.val;
                if (gameRig) applyLoadoutToRig(gameRig, playerState.equipped);
                if (lockerRig) applyLoadoutToRig(lockerRig, playerState.equipped);
                saveState();
            } else if (item.type === 'item') {
                const bpObj = ITEM_BY_ID[item.val];
                if (bpObj) {
                    if (!playerState.owned[bpObj.category].includes(bpObj.id)) {
                        playerState.owned[bpObj.category].unshift(bpObj.id);
                    }
                    playerState.equipped[bpObj.category] = bpObj.id;
                    if (gameRig) applyLoadoutToRig(gameRig, playerState.equipped);
                    if (lockerRig) applyLoadoutToRig(lockerRig, playerState.equipped);
                    saveState();
                    updateLoadoutSummary();
                }
            }
            saveProgression();
            if (typeof updateProgressionUI === 'function') updateProgressionUI();
            if (typeof renderLocker === 'function') renderLocker();
            if (typeof renderBodySkinPicker === 'function') renderBodySkinPicker();
            renderBattlePassModal();
            selectBattlePassPreview(tierNum);
            showToast(`Tier ${tierNum} Claimed: ${item.reward}!`);
        }

        function selectBattlePassPreview(tierNum) {
            selectedBpTier = tierNum;
            const t = BATTLE_PASS_TIERS.find(x => x.tier === tierNum);
            if (!t) return;
            const pane = document.getElementById('bp-preview-pane');
            if (pane) pane.classList.remove('hidden');
            const tierEl = document.getElementById('bp-preview-tier');
            const nameEl = document.getElementById('bp-preview-name');
            const descEl = document.getElementById('bp-preview-desc');
            const claimBtn = document.getElementById('btn-bp-preview-claim');
            const host = document.getElementById('bp-preview-canvas');
            const owned = !!progState.bpOwned;
            const curLv = getBattlePassTier();
            const isFree = isFreeBattlePassTier(t);
            const isClaimed = !!(progState.bpClaimed && progState.bpClaimed[t.tier]);
            const canClaim = (owned || isFree) && curLv >= t.tier && !isClaimed;

            if (tierEl) tierEl.textContent = `TIER ${t.tier} • ${isFree ? 'FREE REWARD' : '★ PASS EXCLUSIVE'}`;
            if (nameEl) nameEl.textContent = t.reward;

            if (t.type === 'coins') {
                if (host) {
                    host.innerHTML = `<div style="text-align:center;"><div style="filter:drop-shadow(0 0 18px rgba(251,219,44,0.55));">${srCreditIcon(84)}</div><div style="font-size:1.35rem; font-weight:900; color:#ffd02b; margin-top:8px;">+${t.val.toLocaleString()} SR Credits</div></div>`;
                }
                if (descEl) descEl.textContent = `SR Credits Bundle unlocked at Level ${t.tier}.`;
            } else if (t.type === 'skin') {
                const previewEq = Object.assign({}, playerState.equipped, { bodySkin: t.val });
                ensureLockerPreview('bp-preview-canvas', previewEq);
                if (descEl) descEl.textContent = `Battle Pass Exclusive Body Skin • Drag 3D preview to inspect!`;
            } else if (t.type === 'item') {
                const bpObj = ITEM_BY_ID[t.val];
                if (bpObj) {
                    const previewEq = Object.assign({}, playerState.equipped, { [bpObj.category]: bpObj.id });
                    ensureLockerPreview('bp-preview-canvas', previewEq);
                    const ultInfo = bpObj.category === 'weapons' && WEAPON_ULTIMATES[bpObj.style] ? ` • Ult: ${WEAPON_ULTIMATES[bpObj.style].name}` : '';
                    if (descEl) descEl.textContent = `${bpObj.rarity.toUpperCase()} Battle Pass Exclusive${ultInfo}`;
                }
            }

            if (claimBtn) {
                claimBtn.classList.toggle('hidden', !canClaim);
                claimBtn.onclick = () => claimBattlePassTier(t.tier);
            }

            document.querySelectorAll('#bp-list .bp-tier-card').forEach(el => {
                const tn = parseInt(el.getAttribute('data-tier-card'), 10);
                el.style.outline = tn === tierNum ? '2px solid #00f5d4' : 'none';
            });
        }

        function renderBattlePassModal() {
            const list = document.getElementById('bp-list');
            const buyBtn = document.getElementById('btn-buy-bp');
            const subEl = document.getElementById('bp-status-sub');
            if (!list) return;
            const curLv = getBattlePassTier();
            const owned = !!progState.bpOwned;
            const claimed = progState.bpClaimed || {};
            if (buyBtn) {
                buyBtn.classList.toggle('hidden', owned);
                buyBtn.innerHTML = `Buy Battle Pass (${srCreditIcon(15)} ${BP_COST.toLocaleString()})`;
            }
            if (subEl) {
                subEl.innerHTML = owned
                    ? `PASS UNLOCKED • Battle Pass Tier: ${curLv} / 100 • Level up to unlock new tiers!`
                    : `Battle Pass Tier: ${curLv} / 100 • Buy for ${srCreditIcon(14)} 2,000 SR Credits to claim all unlocked tiers!`;
            }
            list.innerHTML = BATTLE_PASS_TIERS.map(t => {
                const isFree = isFreeBattlePassTier(t);
                const unlocked = (owned || isFree) && curLv >= t.tier;
                const isClaimed = !!claimed[t.tier];
                const isSpecial = t.type === 'item' || t.type === 'skin';
                const isEclipseTheme = t.tier <= 50;
                const themeAccent = isEclipseTheme ? '#c084fc' : '#00f5d4';
                const themeBg = isSpecial
                    ? (isEclipseTheme ? 'rgba(168,85,247,0.12)' : 'rgba(0,245,212,0.10)')
                    : 'rgba(255,255,255,0.04)';
                const trackTag = isFree
                    ? '<span style="background:rgba(34,197,94,0.2); color:#4ade80; border:1px solid rgba(74,222,128,0.5); border-radius:4px; padding:0 4px; margin-left:4px; font-size:0.58rem;">FREE</span>'
                    : '<span style="background:rgba(255,208,43,0.16); color:#ffd02b; border:1px solid rgba(255,208,43,0.45); border-radius:4px; padding:0 4px; margin-left:4px; font-size:0.58rem;">PASS</span>';
                const banner = t.tier === 1
                    ? `<div style="grid-column:1 / -1; background:linear-gradient(90deg, rgba(15,10,32,0.88), rgba(168,85,247,0.28), rgba(255,42,95,0.18)); border:1.5px solid #a855f7; border-radius:10px; padding:8px 12px; font-weight:900; font-size:0.86rem; color:#e879f9; letter-spacing:0.6px;">🌑 PART 1 (TIERS 1–50): ECLIPSE SHADOW</div>`
                    : t.tier === 51
                        ? `<div style="grid-column:1 / -1; margin-top:6px; background:linear-gradient(90deg, rgba(15,23,42,0.75), rgba(0,245,212,0.22)); border:1.5px solid #00f5d4; border-radius:10px; padding:8px 12px; font-weight:900; font-size:0.86rem; color:#00f5d4; letter-spacing:0.6px;">⚡ PART 2 (TIERS 51–100): CELESTIAL CYBER VANGUARD</div>`
                        : '';
                let iconHtml = '';
                if (t.type === 'item') {
                    const bpItem = ITEM_BY_ID[t.val];
                    if (bpItem && typeof generateItemIcon === 'function') {
                        iconHtml = `<div style="width:58px; height:58px; margin:4px auto; border-radius:8px; overflow:hidden; border:1.5px solid rgba(255,255,255,0.18); background:#0c0f22; display:flex; align-items:center; justify-content:center;"><img src="${generateItemIcon(bpItem)}" alt="${t.reward}" style="width:54px; height:54px; object-fit:contain;"></div>`;
                    }
                } else if (t.type === 'skin' && typeof BODY_SKINS !== 'undefined') {
                    const sk = BODY_SKINS.find(s => s.id === t.val);
                    if (sk) {
                        const hexCol = '#' + sk.color.toString(16).padStart(6, '0');
                        const hexEm = '#' + sk.emissive.toString(16).padStart(6, '0');
                        iconHtml = `<div style="width:58px; height:58px; margin:4px auto; border-radius:8px; border:1.5px solid rgba(255,255,255,0.18); background:#0c0f22; display:flex; align-items:center; justify-content:center;"><div style="width:38px; height:38px; border-radius:50%; background:radial-gradient(circle at 32% 30%, ${sk.accent || '#fff'}, ${hexCol} 58%, ${hexEm} 100%); border:2px solid ${sk.accent || '#fff'}; box-shadow:0 0 10px ${hexEm};"></div></div>`;
                    }
                } else {
                    iconHtml = `<div style="width:58px; height:58px; margin:4px auto; border-radius:8px; border:1.5px solid rgba(255,208,43,0.25); background:rgba(255,208,43,0.08); display:flex; align-items:center; justify-content:center;">${srCreditIcon(36)}</div>`;
                }
                return `${banner}<div class="bp-tier-card" data-tier-card="${t.tier}" style="cursor:pointer; background:${themeBg}; border:1.5px solid ${isClaimed ? '#00f5d4' : unlocked ? (isFree ? '#4ade80' : '#ffd02b') : isSpecial ? themeAccent : 'rgba(255,255,255,0.10)'}; outline:${t.tier === selectedBpTier ? '2px solid #00f5d4' : 'none'}; border-radius:10px; padding:9px; display:flex; flex-direction:column; justify-content:space-between; gap:5px; text-align:center;">
                    <div>
                        <div style="font-size:0.66rem; font-weight:900; color:${isSpecial ? themeAccent : '#94a3b8'};">TIER ${t.tier}${trackTag}</div>
                        ${iconHtml}
                        <div style="font-size:0.78rem; font-weight:900; color:${isSpecial ? '#fff' : '#cbd5e1'}; margin-top:2px; line-height:1.2;">${t.reward}</div>
                    </div>
                    ${isClaimed
                        ? '<div style="font-size:0.7rem; font-weight:900; color:#00f5d4;">✓ CLAIMED</div>'
                        : unlocked
                            ? `<button type="button" class="filter-btn active bp-claim-btn" data-tier="${t.tier}" style="width:100%; padding:5px;">Claim${isFree ? ' Free!' : '!'}</button>`
                            : !owned && !isFree
                                ? '<div style="font-size:0.68rem; color:#ff6b81; font-weight:800;">LOCKED (2,000 SR Pass)</div>'
                                : `<div style="font-size:0.68rem; color:#64748b; font-weight:800;">Reach Lv.${t.tier}</div>`}
                </div>`;
            }).join('');
            list.querySelectorAll('.bp-tier-card').forEach(card => {
                card.addEventListener('click', e => {
                    if (e.target && e.target.closest && e.target.closest('.bp-claim-btn')) return;
                    const tn = parseInt(card.getAttribute('data-tier-card'), 10);
                    selectBattlePassPreview(tn);
                });
            });
            list.querySelectorAll('.bp-claim-btn').forEach(btn => {
                btn.addEventListener('click', e => {
                    e.stopPropagation();
                    claimBattlePassTier(parseInt(btn.getAttribute('data-tier'), 10));
                });
            });
        }

        const btnBuyBp = document.getElementById('btn-buy-bp');
        if (btnBuyBp) {
            btnBuyBp.addEventListener('click', () => {
                if (progState.bpOwned) return;
                if (playerState.coins < BP_COST) {
                    showToast(`Need ${BP_COST.toLocaleString()} SR Credits to unlock the Battle Pass!`, true);
                    return;
                }
                playerState.coins -= BP_COST;
                progState.bpOwned = true;
                playerState.progression = progState;
                try { localStorage.setItem(getBpOwnedBackupKey(), '1'); } catch {}
                saveState(true);
                updateProgressionUI();
                updateCoinDisplays();
                renderBattlePassModal();
                playHitSfx(true);
                showToast('SEASON 1 BATTLE PASS UNLOCKED! (100 Tiers)');
            });
        }

        const bpPillBtn = document.getElementById('main-bp-pill');
        if (bpPillBtn) {
            bpPillBtn.addEventListener('click', () => {
                renderBattlePassModal();
                document.getElementById('battlepass-modal').classList.remove('hidden');
                selectBattlePassPreview(selectedBpTier || 1);
            });
        }
        const btnCloseBpPreview = document.getElementById('btn-close-bp-preview');
        if (btnCloseBpPreview) {
            btnCloseBpPreview.addEventListener('click', () => {
                selectedBpTier = null;
                const pane = document.getElementById('bp-preview-pane');
                if (pane) pane.classList.add('hidden');
                document.querySelectorAll('#bp-list .bp-tier-card').forEach(el => { el.style.outline = 'none'; });
            });
        }
        const btnCloseBp = document.getElementById('btn-close-bp');
        if (btnCloseBp) {
            btnCloseBp.addEventListener('click', () => {
                document.getElementById('battlepass-modal').classList.add('hidden');
            });
        }

        let activeEmote = null; // { type: 'backflip'|'flex'|'spin', frames: 48 }
        let emoteCycleIdx = 0;
        function triggerEmote() {
            if (!gameActive || !gameRig) return;
            const types = ['backflip', 'flex', 'spin'];
            const type = types[emoteCycleIdx % types.length];
            emoteCycleIdx++;
            activeEmote = { type, frames: 48, maxFrames: 48 };
            const pos = gameRig.root.position;
            spawnSpecialShockwave(pos, 0xffd02b, 5.5);
            spawnImpactSparks(new THREE.Vector3(pos.x, pos.y + 3.0, pos.z), 0x00f5d4);
            playSpecialSfx();
            showToast(`Emote: ${type === 'backflip' ? 'Victory Backflip!' : type === 'flex' ? 'Power-Up Flex!' : 'Anime Spin Dance!'}`);
        }

        let bossRushWave = 1;
        function startBossRushWave(waveNum) {
            bossRushWave = waveNum;
            spawnPracticeAIOpponents();
            const isBossWave = waveNum % 3 === 0;
            aiOpponents.forEach((bot, idx) => {
                bot.maxHp = Math.round(bot.maxHp * (1 + (waveNum - 1) * 0.16));
                bot.hp = bot.maxHp;
                if (isBossWave && idx === 0) promoteBotToBoss(bot);
                updateBotHealthBar(bot);
            });
            updateModeObjectiveHUD();
            showToast(isBossWave ? `BOSS WAVE ${waveNum}! Defeat the Overlord!` : `WAVE ${waveNum} — Clear all fighters!`);
        }

        const btnCloseQuests = document.getElementById('btn-close-quests');
        if (btnCloseQuests) {
            btnCloseQuests.addEventListener('click', () => {
                document.getElementById('quests-modal').classList.add('hidden');
            });
        }

        function awardXP(amount) {
            // Leveling is now based on games played (every 5 games = 1 level up!)
            progState.xp = (progState.xp || 0) + amount;
            saveProgression();
        }

        function recordCompletedGameForLevel() {
            progState.gamesPlayed = (progState.gamesPlayed || 0) + 1;
            const oldLevel = progState.level || 1;
            const newLevel = 1 + Math.floor(progState.gamesPlayed / 5);
            if (newLevel > oldLevel) {
                const levelsGained = newLevel - oldLevel;
                progState.level = newLevel;
                progState.bpTier = Math.min(100, Math.max(progState.bpTier || oldLevel, oldLevel) + levelsGained);
                playerState.coins += 100 * levelsGained;
                saveState();
                updateCoinDisplays();
                const info = getRankInfo(progState.level);
                showToast(`LEVEL UP! ${info.label} • BATTLE PASS TIER ${progState.bpTier}! (+${100 * levelsGained} SR Credits)`);
                const bpModal = document.getElementById('battlepass-modal');
                if (bpModal && !bpModal.classList.contains('hidden')) renderBattlePassModal();
            }
            saveProgression();
            updateProgressionUI();
        }

        function trackQuestProgress(type, inc = 1) {
            const prev = progState.quests[type] || 0;
            progState.quests[type] = prev + inc;
            const r = ORIGINAL_QUESTS.find(q => q.id === type);
            if (r && !progState.claimed[type] && prev < r.target && progState.quests[type] >= r.target) {
                showToast(`QUEST READY TO CLAIM: ${r.title}! (Open Quests tab)`);
            }
            saveProgression();
            updateProgressionUI();
        }

        function startBattleMusic() {
            // In-game music removed by request
            stopBattleMusic();
        }

        function stopBattleMusic() {
            if (musicInterval) {
                clearInterval(musicInterval);
                musicInterval = null;
            }
        }

        function showMatchSummary(customTitle = '', didWin = false, leftEarly = false) {
            stopBattleMusic();
            clearModeObjectives();
            gameActive = false;
            isFiring = false;
            exitGamePointerLock();
            document.getElementById('hud').classList.add('hidden');
            document.getElementById('crosshair').classList.add('hidden');
            if (typeof setGunScope === 'function') setGunScope(false);
            const ab = document.getElementById('ability-bar');
            if (ab) ab.classList.add('hidden');
            const wh = document.getElementById('weapon-hotbar');
            if (wh) wh.classList.add('hidden');
            const mc = document.getElementById('mobile-controls');
            if (mc) mc.classList.add('hidden');
            const objHud = document.getElementById('mode-objective-hud');
            if (objHud) objHud.classList.add('hidden');
            const mmWrap = document.getElementById('minimap-wrap');
            if (mmWrap) mmWrap.classList.add('hidden');
            const sbEl = document.getElementById('scoreboard-overlay');
            if (sbEl) sbEl.classList.add('hidden');

            const isPracticeMode = (currentMode === 'Practice Range' || currentMode === 'Online Practice');
            const isOnlineEarlyQuit = !!(leftEarly && typeof isOnlineGameMode === 'function' && isOnlineGameMode() && (typeof playerLives === 'undefined' || playerLives > 0));
            if (!isPracticeMode && !isOnlineEarlyQuit) {
                recordCompletedGameForLevel();
                const matchCoins = didWin ? 40 : 10;
                playerState.coins += matchCoins;
                saveState();
                updateCoinDisplays();
            }
            const rewardEl = document.getElementById('summary-reward-pill');
            if (rewardEl) {
                const inRankGames = (progState.gamesPlayed || 0) % 5;
                if (isPracticeMode) {
                    rewardEl.innerHTML = `<span>PRACTICE MODE — NO SR CREDITS AWARDED</span>`;
                    rewardEl.style.borderColor = '#64748b';
                    rewardEl.style.color = '#94a3b8';
                } else if (isOnlineEarlyQuit) {
                    rewardEl.innerHTML = `<span>LEFT ONLINE MATCH EARLY — NO SR CREDITS AWARDED</span>`;
                    rewardEl.style.borderColor = '#ff2a5f';
                    rewardEl.style.color = '#ff6b81';
                } else {
                    rewardEl.innerHTML = didWin
                        ? `${srCreditIcon(18)}<span>+40 SR CREDITS — VICTORY! • Next Level: ${inRankGames}/5 Games</span>`
                        : `${srCreditIcon(18)}<span>+10 SR CREDITS — MATCH REWARD • Next Level: ${inRankGames}/5 Games</span>`;
                    rewardEl.style.borderColor = didWin ? '#ffd02b' : '#00f5d4';
                    rewardEl.style.color = didWin ? '#ffd02b' : '#00f5d4';
                }
            }

            document.getElementById('summary-mode-label').textContent = customTitle ? `${currentMode} — ${customTitle}` : currentMode;
            document.getElementById('summary-kos').textContent = practiceKOs;
            document.getElementById('summary-combo').textContent = `${matchBestCombo}x`;
            document.getElementById('summary-dmg').textContent = Math.round(matchDamageDealt).toLocaleString();
            const accEl = document.getElementById('summary-acc');
            if (accEl) {
                const acc = matchShotsFired > 0 ? Math.min(100, Math.round((matchShotsHit / matchShotsFired) * 100)) : 100;
                accEl.textContent = `${acc}%`;
            }
            const mvpBadge = document.getElementById('summary-mvp-badge');
            if (mvpBadge) {
                mvpBadge.textContent = didWin ? '★ VICTORY MVP' : practiceKOs >= 5 ? '★ TOP BRAWLER' : 'FIGHTER';
            }
            const sumInfo = getRankInfo(progState.level);
            document.getElementById('summary-rank').innerHTML = `${getRankEmblemSVG(sumInfo.tier)}${sumInfo.label}`;
            document.getElementById('match-summary-screen').classList.remove('hidden');
            ensureLockerPreview('summary-mvp-canvas', playerState.equipped);
            const bossBar = document.getElementById('boss-phase-bar');
            if (bossBar) bossBar.classList.add('hidden');
            const cHud = document.getElementById('combo-hud');
            if (cHud) cHud.classList.add('hidden');
        }

        function updateComboHudUI() {
            if (liveComboCount >= 2) {
                matchBestCombo = Math.max(matchBestCombo || 0, liveComboCount);
            }
        }

        function updateBossPhaseBar(bot) {
            const bar = document.getElementById('boss-phase-bar');
            if (bar) bar.classList.add('hidden');
        }

        // Phase 4: 3 Loadout Presets in the Locker
        document.querySelectorAll('.preset-save-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.getAttribute('data-preset'), 10);
                progState.presets = progState.presets || [null, null, null];
                progState.presets[idx] = Object.assign({}, playerState.equipped);
                saveProgression();
                showToast(`Saved Loadout Preset ${idx + 1}!`);
            });
        });
        document.querySelectorAll('.preset-load-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.getAttribute('data-preset'), 10);
                const p = progState.presets && progState.presets[idx];
                if (!p) { showToast(`Preset ${idx + 1} is empty — click Save ${idx + 1} first!`, true); return; }
                playerState.equipped = Object.assign({}, playerState.equipped, p);
                saveState();
                if (gameRig) applyLoadoutToRig(gameRig, playerState.equipped);
                if (lockerRig) applyLoadoutToRig(lockerRig, playerState.equipped);
                updateLoadoutSummary();
                renderLocker();
                showToast(`Equipped Loadout Preset ${idx + 1}!`);
            });
        });

        const btnOptionsLeave = document.getElementById('btn-options-leave');
        if (btnOptionsLeave) {
            btnOptionsLeave.addEventListener('click', () => {
                closeOptionsMenu(false);
                showMatchSummary('', false, true);
            });
        }
        const btnSummaryReplay = document.getElementById('btn-summary-replay');
        if (btnSummaryReplay) {
            btnSummaryReplay.addEventListener('click', () => {
                document.getElementById('match-summary-screen').classList.add('hidden');
                startGame(currentMode);
            });
        }
        const btnSummaryMenu = document.getElementById('btn-summary-menu');
        if (btnSummaryMenu) {
            btnSummaryMenu.addEventListener('click', () => {
                document.getElementById('match-summary-screen').classList.add('hidden');
                openScreen('main-menu', 'Main Menu');
            });
        }
        updateProgressionUI();
        const btnOptionsSfx = document.getElementById('btn-options-sfx');
        if (btnOptionsSfx) {
            btnOptionsSfx.addEventListener('click', () => {
                if (typeof gameSettings !== 'undefined') {
                    gameSettings.sfx = !gameSettings.sfx;
                    saveGameSettings();
                    syncSettingsUI();
                }
                syncOptionsSfxButton();
            });
        }

        let ultimateCharge = 0; // 0..100
        let bloomComposer = null;
        let destructibleBlocks = [];

        const WEAPON_ULTIMATES = {
            katana:       { name: 'Judgement Cut End',       c1: '#00f5d4', c2: '#38bdf8' },
            buster:       { name: 'Colossus Sky-Breaker',    c1: '#ff6b2b', c2: '#ffd02b' },
            scythe:       { name: "Reaper's Eclipse",        c1: '#a855f7', c2: '#ff2a5f' },
            excalibur:    { name: "Heaven's Judgement",      c1: '#ffd02b', c2: '#ffffff' },
            halberd:      { name: 'Absolute Zero Glacier',   c1: '#38bdf8', c2: '#e0f2fe' },
            spear:        { name: 'Thousand Dragon Lances',  c1: '#ff2a5f', c2: '#ffd02b' },
            trident:      { name: "Poseidon's Maelstrom",    c1: '#0284c7', c2: '#00f5d4' },
            hammer:       { name: 'Tectonic Cataclysm',      c1: '#f97316', c2: '#ffd02b' },
            battleaxe:    { name: 'Bloodlust Titan Spin',    c1: '#dc2626', c2: '#ff6b2b' },
            bostaff:      { name: 'Monkey King Sky-Pillar',  c1: '#ffd02b', c2: '#ef4444' },
            chainsaw:     { name: 'Hellsaw Overdrive',       c1: '#ef4444', c2: '#facc15' },
            gloves:       { name: '100-Fist Meteor Rush',    c1: '#f59e0b', c2: '#ff2a5f' },
            lightsaber:   { name: 'Force Singularity',       c1: '#38bdf8', c2: '#a855f7' },
            twinblade:    { name: 'Hyper Blade Tempest',     c1: '#00f5d4', c2: '#ff2a5f' },
            mace:         { name: 'Supernova Gravity Well',  c1: '#ffd02b', c2: '#a855f7' },
            wrench:       { name: 'Omega Turret Overload',   c1: '#f59e0b', c2: '#00f5d4' },
            lollipop:     { name: 'Sugar Rush Carnival',     c1: '#f472b6', c2: '#ffd02b' },
            guitar:       { name: 'Stadium Encore Blast',    c1: '#e879f9', c2: '#00f5d4' },
            blaster:      { name: 'Orbital Plasma Barrage',  c1: '#00f5d4', c2: '#38bdf8' },
            smg:          { name: 'Bullet Time Gun-Kata',    c1: '#38bdf8', c2: '#ffd02b' },
            railgun:      { name: 'Hyperion Death Cannon',   c1: '#00f5d4', c2: '#ffffff' },
            cannon:       { name: 'Pirate Broadside Armada', c1: '#ea580c', c2: '#ffd02b' },
            bowblaster:   { name: 'Celestial Arrow Eclipse', c1: '#ffd02b', c2: '#38bdf8' },
            minigun:      { name: 'Vulcan Chopper Storm',    c1: '#ff6b2b', c2: '#fde047' },
            shotgun:      { name: 'Doomsday Flak Wall',      c1: '#ef4444', c2: '#ffd02b' },
            wizstaff:     { name: 'Arcane Meteor Apocalypse',c1: '#a855f7', c2: '#00f5d4' },
            rpg:          { name: 'Tactical Nuke Strike',    c1: '#ff2a5f', c2: '#ffd02b' },
            flamethrower: { name: "Dragon's Inferno Ring",   c1: '#ff4500', c2: '#ffd02b' },
            crossbow:     { name: 'Phantom Mark Volley',     c1: '#a855f7', c2: '#38bdf8' },
            boomerang:    { name: 'Cyclone Boomerang Swarm', c1: '#00f5d4', c2: '#ffd02b' }
        };

        function getCurrentWeaponUltimate() {
            const w = ITEM_BY_ID[playerState.equipped.weapons] || CATALOG.weapons[0];
            const style = w ? w.style : 'blaster';
            return { style, ...(WEAPON_ULTIMATES[style] || WEAPON_ULTIMATES.blaster) };
        }

        function flashBotHit(bot) {
            if (!bot || !bot.rig || !bot.rig.skinMat) return;
            const sm = bot.rig.skinMat;
            if (!sm.userData) sm.userData = {};
            if (sm.userData.origEmissive === undefined) {
                sm.userData.origEmissive = sm.emissive.getHex();
                sm.userData.origEmInt = sm.emissiveIntensity;
            }
            sm.emissive.setHex(0xffffff);
            sm.emissiveIntensity = 0.95;
            clearTimeout(bot._flashTimer);
            bot._flashTimer = setTimeout(() => {
                if (sm && sm.userData) {
                    sm.emissive.setHex(sm.userData.origEmissive);
                    sm.emissiveIntensity = sm.userData.origEmInt;
                }
            }, 90);
        }

        let _ultWindowStart = 0;
        let _ultWindowAdded = 0;
        function addUltimateCharge(amount) {
            if (!gameActive || amount <= 0) return;
            // Cap burst gain within any 300ms window to max +12% so AoE / multi-pellet / multi-KO hits never spike 40%->100% instantly
            const now = Date.now();
            if (now - _ultWindowStart > 300) {
                _ultWindowStart = now;
                _ultWindowAdded = 0;
            }
            const allowed = Math.max(0, 12 - _ultWindowAdded);
            const grant = Math.min(amount, allowed);
            if (grant <= 0) return;
            _ultWindowAdded += grant;

            const prev = ultimateCharge;
            ultimateCharge = Math.min(100, ultimateCharge + grant);
            if (prev < 100 && ultimateCharge >= 100) {
                playSpecialSfx();
                const u = getCurrentWeaponUltimate();
                showToast(`ULTIMATE READY! Press [F] for ${u.name}!`);
            }
            updateUltimateUI();
        }

        function updateUltimateUI() {
            const btn = document.getElementById('btn-special-ult');
            const fill = document.getElementById('cd-fill-ult');
            const txt = document.getElementById('cd-text-ult');
            const nm = document.getElementById('special-name-ult');
            const u = getCurrentWeaponUltimate();
            if (nm) nm.textContent = u.name;
            if (fill) fill.style.width = `${Math.round(ultimateCharge)}%`;
            if (txt) txt.textContent = ultimateCharge >= 100 ? 'READY!' : `${Math.floor(ultimateCharge)}%`;
            if (btn) btn.classList.toggle('ult-ready', ultimateCharge >= 100);
        }

        function playUltimateSfx() {
            if (typeof gameSettings !== 'undefined' && !gameSettings.sfx) return;
            try {
                const ctx = getAudioCtx();
                const now = ctx.currentTime;
                // Massive anime sub-bass drop + rising power chord
                const sub = ctx.createOscillator();
                const sGain = ctx.createGain();
                sub.type = 'sawtooth';
                sub.frequency.setValueAtTime(160, now);
                sub.frequency.exponentialRampToValueAtTime(34, now + 0.75);
                sGain.gain.setValueAtTime(0.32, now);
                sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
                sub.connect(sGain); sGain.connect(ctx.destination);
                sub.start(now); sub.stop(now + 0.86);

                [220, 329.63, 440, 659.25].forEach((freq, i) => {
                    const o = ctx.createOscillator();
                    const g = ctx.createGain();
                    o.type = 'triangle';
                    o.frequency.setValueAtTime(freq, now + i * 0.04);
                    o.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 0.55);
                    g.gain.setValueAtTime(0.14, now + i * 0.04);
                    g.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
                    o.connect(g); g.connect(ctx.destination);
                    o.start(now + i * 0.04); o.stop(now + 0.72);
                });
            } catch {}
        }

        let activeMoveLabel = '';

        function triggerUltScreenFlash(col1, col2) {
            const fl = document.getElementById('ult-screen-flash');
            if (!fl) return;
            fl.style.background = `radial-gradient(circle at 50% 45%, #ffffff 0%, ${col2}cc 38%, ${col1}aa 100%)`;
            fl.classList.add('flash');
            setTimeout(() => fl.classList.remove('flash'), 170);
        }

        function spawnUltimateCastAura(pos, col1, col2) {
            if (!scene) return;
            const grp = new THREE.Group();
            grp.position.set(pos.x, pos.y, pos.z);
            const pil = new THREE.Mesh(
                new THREE.CylinderGeometry(2.6, 3.8, 36, 20, 1, true),
                new THREE.MeshBasicMaterial({ color: col1, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
            );
            pil.position.y = 18;
            const inner = new THREE.Mesh(
                new THREE.CylinderGeometry(1.1, 1.5, 36, 14),
                new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })
            );
            inner.position.y = 18;
            [4.5, 7.5, 10.5].forEach((r, idx) => {
                const ring = new THREE.Mesh(
                    new THREE.TorusGeometry(r, 0.28, 10, 36),
                    new THREE.MeshBasicMaterial({ color: idx % 2 === 0 ? col2 : col1, transparent: true, opacity: 0.9 })
                );
                ring.rotation.x = Math.PI / 2;
                ring.position.y = 0.6 + idx * 1.1;
                grp.add(ring);
            });
            grp.add(pil, inner);
            grp.userData = { life: 0.95, type: 'spin', dir: 2.2 };
            scene.add(grp);
            meleeEffects.push(grp);
            spawnSpecialShockwave(pos, col1, 12.0);
            spawnSpecialShockwave(pos, col2, 8.0);
            spawnImpactSparks(new THREE.Vector3(pos.x, pos.y + 3.0, pos.z), col1);
            spawnImpactSparks(new THREE.Vector3(pos.x, pos.y + 3.0, pos.z), col2);
        }

        function spawnUltSkyBeam(pos, col1, col2, radius = 3.6, height = 88, life = 1.15, fromRemote = false) {
            if (!scene) return;
            const pil = new THREE.Group();
            pil.position.set(pos.x, height * 0.5, pos.z);
            pil.add(new THREE.Mesh(
                new THREE.CylinderGeometry(radius, radius * 1.25, height, 20, 1, true),
                new THREE.MeshBasicMaterial({ color: col1, transparent: true, opacity: 0.82, side: THREE.DoubleSide })
            ));
            pil.add(new THREE.Mesh(
                new THREE.CylinderGeometry(radius * 0.45, radius * 0.55, height, 14),
                new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 })
            ));
            [0.2, 0.45, 0.7].forEach((f, idx) => {
                const halo = new THREE.Mesh(
                    new THREE.TorusGeometry(radius * (1.5 + idx * 0.4), 0.3, 8, 28),
                    new THREE.MeshBasicMaterial({ color: col2, transparent: true, opacity: 0.85 })
                );
                halo.rotation.x = Math.PI / 2;
                halo.position.y = -height * 0.5 + height * f * 0.35;
                pil.add(halo);
            });
            pil.userData = { life, type: 'spin', dir: 1.4 };
            scene.add(pil);
            meleeEffects.push(pil);
            if (!fromRemote && typeof broadcastMultiplayerEvent === 'function') {
                broadcastMultiplayerEvent({
                    type: 'skybeam',
                    x: pos.x, y: pos.y || 0, z: pos.z,
                    col1, col2, radius, height, life
                });
            }
        }

        function triggerHeroUltimate() {
            if (!gameActive || !gameRig || ultimateCharge < 100) return;
            ultimateCharge = 0;
            updateUltimateUI();

            const ult = getCurrentWeaponUltimate();
            activeMoveLabel = `ULT: ${ult.name}`;
            const wStyle = ult.style;
            const col1 = ult.c1, col2 = ult.c2;
            const pPos = gameRig.root.position.clone();
            const rotY = gameRig.root.rotation.y;
            const fwd = new THREE.Vector3(-Math.sin(rotY), 0, -Math.cos(rotY)).normalize();
            const origin = new THREE.Vector3(pPos.x, pPos.y + 3.2, pPos.z);
            const raycaster = new THREE.Raycaster();
            raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
            const aimPt = new THREE.Vector3();
            raycaster.ray.at(32, aimPt);
            const aimDir = aimPt.clone().sub(origin).normalize();
            const targetZone = new THREE.Vector3(
                Math.max(-135, Math.min(135, aimPt.x)),
                0,
                Math.max(-135, Math.min(135, aimPt.z))
            );

            // Weapon-Themed Anime Cut-In Banner + Full-Screen Flash + Cast Aura + Slow-Mo Punch
            const cutin = document.getElementById('ult-cutin-banner');
            const cutTxt = document.getElementById('ult-cutin-text');
            if (cutin && cutTxt) {
                cutTxt.textContent = ult.name.toUpperCase() + '!';
                cutin.style.background = `linear-gradient(90deg, transparent 0%, ${col1}f2 16%, ${col2}f8 50%, ${col1}f2 84%, transparent 100%)`;
                cutin.classList.add('show');
                setTimeout(() => cutin.classList.remove('show'), 1400);
            }
            triggerUltScreenFlash(col1, col2);
            spawnUltimateCastAura(pPos, col1, col2);
            if (typeof broadcastMultiplayerEvent === 'function') {
                broadcastMultiplayerEvent({
                    type: 'special_fx',
                    kind: 'ultimate',
                    moveName: ult.name,
                    style: wStyle,
                    x: pPos.x, y: pPos.y, z: pPos.z,
                    tx: targetZone.x, tz: targetZone.z,
                    dx: aimDir.x, dy: aimDir.y, dz: aimDir.z,
                    col1, col2
                }, 1);
            }
            const sl = document.getElementById('speed-lines');
            if (sl) { sl.classList.add('active'); setTimeout(() => sl.classList.remove('active'), 950); }
            forceFieldUntil = Math.max(forceFieldUntil, Date.now() + 3000);
            hitstopFrames = 7;
            slowMoFrames = Math.max(slowMoFrames, 14);
            camShake = 1.45;
            dynamicFovBoost = Math.max(dynamicFovBoost, 16.0);
            playUltimateSfx();

            // 30 SUPERCHARGED ANIME WEAPON ULTIMATES!
            if (wStyle === 'katana') {
                // JUDGEMENT CUT END: Time-freeze razor dome with 28 intersecting slash rings + multi-cut bursts + shattered glass detonation!
                const dome = new THREE.Group();
                dome.position.set(targetZone.x, 5.2, targetZone.z);
                dome.add(new THREE.Mesh(
                    new THREE.SphereGeometry(13.5, 24, 18),
                    new THREE.MeshBasicMaterial({ color: 0x050816, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
                ));
                for (let i = 0; i < 28; i++) {
                    const plane = new THREE.Mesh(
                        new THREE.TorusGeometry(13.2, 0.16, 8, 40),
                        new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? '#ffffff' : (i % 2 === 0 ? col1 : col2), transparent: true, opacity: 0.94 })
                    );
                    plane.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
                    dome.add(plane);
                }
                dome.userData = { life: 1.7, type: 'spin', dir: 2.8 };
                scene.add(dome); meleeEffects.push(dome);
                [0, 220, 440].forEach(ms => setTimeout(() => {
                    if (!gameActive || !scene) return;
                    dealSpecialAoeDamage(targetZone, 22.0, 65, true);
                    spawnImpactSparks(new THREE.Vector3(targetZone.x, 4.5, targetZone.z), col1);
                    playHitSfx(false);
                }, ms));
                setTimeout(() => {
                    if (!gameActive || !scene) return;
                    triggerUltScreenFlash('#ffffff', col1);
                    spawnSpecialShockwave(targetZone, col1, 28.0);
                    spawnSpecialShockwave(targetZone, '#ffffff', 20.0);
                    spawnUltSkyBeam(targetZone, col1, '#ffffff', 3.0, 65, 0.75);
                    dealSpecialAoeDamage(targetZone, 26.0, 280, false);
                    camShake = 1.65; hitstopFrames = 8; slowMoFrames = 14; playHitSfx(true);
                }, 660);
            } else if (wStyle === 'buster') {
                // COLOSSUS SKY-BREAKER: Giant 38-unit outlined spectral Greatsword plunges from the sky with 3 molten fissure shockwaves!
                const sword = new THREE.Group();
                const blade = new THREE.Mesh(new THREE.BoxGeometry(5.2, 30, 1.1), new THREE.MeshBasicMaterial({ color: col1, transparent: true, opacity: 0.92 }));
                blade.position.y = 15;
                const core = new THREE.Mesh(new THREE.BoxGeometry(1.8, 28, 1.35), new THREE.MeshBasicMaterial({ color: 0xffffff }));
                core.position.y = 15;
                const guard = new THREE.Mesh(new THREE.BoxGeometry(12.0, 2.0, 2.4), new THREE.MeshBasicMaterial({ color: col2 }));
                guard.position.y = 30.5;
                const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 8.5, 12), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
                hilt.position.y = 35.5;
                sword.add(blade, core, guard, hilt);
                sword.position.set(targetZone.x, 0, targetZone.z);
                sword.userData = { life: 1.9, type: 'overhead' };
                scene.add(sword); meleeEffects.push(sword);
                spawnUltSkyBeam(targetZone, col1, col2, 4.5, 90, 1.1);
                [0, 180, 380].forEach((ms, idx) => setTimeout(() => {
                    if (!gameActive || !scene) return;
                    const rad = 18 + idx * 8;
                    spawnSpecialShockwave(targetZone, idx % 2 === 0 ? col1 : col2, rad);
                    spawnImpactSparks(new THREE.Vector3(targetZone.x, 2.5, targetZone.z), col2);
                    dealSpecialAoeDamage(targetZone, rad, 125 + idx * 25, false);
                    camShake = 1.55; playHitSfx(true);
                }, ms));
            } else if (wStyle === 'scythe') {
                // REAPER'S ECLIPSE: Colossal Void Black Hole with dual accretion rings pulls everyone in, heals +150 HP, then supernovas!
                const bh = new THREE.Group();
                bh.position.set(targetZone.x, 5.0, targetZone.z);
                bh.add(new THREE.Mesh(new THREE.SphereGeometry(5.0, 26, 22), new THREE.MeshBasicMaterial({ color: 0x05010a })));
                const rim1 = new THREE.Mesh(new THREE.TorusGeometry(7.8, 0.55, 10, 36), new THREE.MeshBasicMaterial({ color: col1, transparent: true, opacity: 0.92 }));
                rim1.rotation.x = Math.PI / 2.4;
                const rim2 = new THREE.Mesh(new THREE.TorusGeometry(10.5, 0.35, 10, 36), new THREE.MeshBasicMaterial({ color: col2, transparent: true, opacity: 0.85 }));
                rim2.rotation.x = -Math.PI / 2.8; rim2.rotation.y = 0.6;
                bh.add(rim1, rim2);
                bh.userData = { life: 2.1, type: 'spin', dir: 2.2 };
                scene.add(bh); meleeEffects.push(bh);
                [0, 210, 420].forEach(ms => setTimeout(() => {
                    if (!gameActive || !scene) return;
                    dealSpecialAoeDamage(targetZone, 30.0, 55, true);
                    spawnSpecialShockwave(targetZone, col1, 14.0);
                    playerHP = Math.min(playerMaxHP, playerHP + 50);
                    updatePracticeHUD();
                }, ms));
                setTimeout(() => {
                    if (!gameActive || !scene) return;
                    triggerUltScreenFlash(col1, col2);
                    spawnSpecialShockwave(targetZone, col2, 30.0);
                    spawnSpecialShockwave(targetZone, col1, 22.0);
                    dealSpecialAoeDamage(targetZone, 28.0, 260, false);
                    camShake = 1.6; hitstopFrames = 7; playHitSfx(true);
                }, 720);
            } else if (wStyle === 'excalibur') {
                // HEAVEN'S JUDGEMENT: 7 colossal Golden Solar Sky-Pillars marching forward + mega Judgement Finale!
                for (let k = 0; k < 7; k++) {
                    setTimeout(() => {
                        if (!gameActive || !scene) return;
                        const pt = pPos.clone().addScaledVector(fwd, 9 + k * 10);
                        pt.y = 0;
                        const isLast = k === 6;
                        spawnUltSkyBeam(pt, col1, '#ffffff', isLast ? 6.0 : 3.6, 95, isLast ? 1.5 : 1.05);
                        spawnSpecialShockwave(pt, col1, isLast ? 26.0 : 15.0);
                        dealSpecialAoeDamage(pt, isLast ? 26.0 : 15.0, isLast ? 240 : 135, false);
                        if (isLast) { triggerUltScreenFlash('#ffffff', col1); camShake = 1.6; }
                        playHitSfx(true);
                    }, k * 120);
                }
            } else if (wStyle === 'halberd') {
                // ABSOLUTE ZERO GLACIER: 20 jagged 3D ice spires + frost dome + 22 blazing fast glacial shards shattering outward!
                const iceGrp = new THREE.Group();
                iceGrp.position.set(targetZone.x, 0, targetZone.z);
                for (let s = 0; s < 20; s++) {
                    const a = (s / 20) * Math.PI * 2;
                    const r = 4.5 + (s % 4) * 4.5;
                    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.8, 11 + (s % 4) * 3.5, 6), new THREE.MeshBasicMaterial({ color: s % 2 === 0 ? col1 : col2, transparent: true, opacity: 0.9 }));
                    spire.position.set(Math.cos(a) * r, 5.5, Math.sin(a) * r);
                    spire.rotation.z = (Math.random() - 0.5) * 0.35;
                    iceGrp.add(spire);
                }
                iceGrp.userData = { life: 2.0, type: 'stab' };
                scene.add(iceGrp); meleeEffects.push(iceGrp);
                spawnSpecialShockwave(targetZone, col1, 26.0);
                dealSpecialAoeDamage(targetZone, 24.0, 155, true);
                setTimeout(() => {
                    if (!gameActive || !scene) return;
                    triggerUltScreenFlash(col1, '#ffffff');
                    for (let i = 0; i < 22; i++) {
                        const a = (i / 22) * Math.PI * 2;
                        spawnSpecialProjectile(new THREE.Vector3(targetZone.x, 2.8, targetZone.z), new THREE.Vector3(Math.cos(a), 0.12, Math.sin(a)).normalize(), { color: i % 2 === 0 ? col1 : '#ffffff', size: 0.62, speed: 4.8, dmg: 80, life: 42 });
                    }
                    spawnSpecialShockwave(targetZone, '#ffffff', 28.0);
                    dealSpecialAoeDamage(targetZone, 26.0, 175, false);
                    camShake = 1.5; playHitSfx(true);
                }, 560);
            } else if (wStyle === 'spear') {
                // THOUSAND DRAGON LANCES: High sky-leap + glowing golden Gate halo unleashing 36 ultra-fast energy lances!
                velocityY = 1.25; isGrounded = false;
                const gate = new THREE.Group();
                gate.position.set(pPos.x, pPos.y + 7, pPos.z);
                gate.add(new THREE.Mesh(new THREE.TorusGeometry(7.5, 0.45, 10, 36), new THREE.MeshBasicMaterial({ color: col2, transparent: true, opacity: 0.9 })));
                gate.userData = { life: 1.6, type: 'spin', dir: 2.0 };
                scene.add(gate); meleeEffects.push(gate);
                for (let i = 0; i < 36; i++) {
                    setTimeout(() => {
                        if (!gameActive || !scene || !gameRig) return;
                        const ang = ((i % 12) / 11 - 0.5) * 0.62;
                        const d = aimDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
                        const lo = new THREE.Vector3(gameRig.root.position.x + (Math.random() - 0.5) * 7, gameRig.root.position.y + 3 + Math.random() * 4, gameRig.root.position.z + (Math.random() - 0.5) * 7);
                        spawnEnergyLance(lo, d, i % 2 === 0 ? col1 : col2, '#ffffff', 68);
                        if (i % 2 === 0) playShootSfx();
                    }, i * 24);
                }
            } else if (wStyle === 'trident') {
                // POSEIDON'S MAELSTROM: Colossal 5-ring spinning tidal whirlpool + 10 sky lightning bolts + central Leviathan Surge!
                const whirl = new THREE.Group();
                whirl.position.set(targetZone.x, 0.5, targetZone.z);
                [5, 9, 13, 18, 23].forEach((rad, i) => {
                    const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.65, 10, 40), new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? col1 : col2, transparent: true, opacity: 0.88 }));
                    ring.rotation.x = Math.PI / 2; ring.position.y = i * 1.5;
                    whirl.add(ring);
                });
                whirl.userData = { life: 2.4, type: 'spin', dir: 2.6 };
                scene.add(whirl); meleeEffects.push(whirl);
                for (let b = 0; b < 10; b++) {
                    setTimeout(() => {
                        if (!gameActive || !scene) return;
                        const a = (b / 10) * Math.PI * 2;
                        const lp = new THREE.Vector3(targetZone.x + Math.cos(a) * (b % 2 === 0 ? 11 : 6), 0, targetZone.z + Math.sin(a) * (b % 2 === 0 ? 11 : 6));
                        spawnUltSkyBeam(lp, col2, '#e0f2fe', 1.9, 76, 0.7);
                        spawnSpecialShockwave(lp, col2, 13.0);
                        dealSpecialAoeDamage(lp, 14.0, 105, true);
                        playHitSfx(true);
                    }, b * 105);
                }
                setTimeout(() => {
                    if (!gameActive || !scene) return;
                    spawnUltSkyBeam(targetZone, col1, col2, 5.5, 95, 1.2);
                    spawnSpecialShockwave(targetZone, col1, 28.0);
                    dealSpecialAoeDamage(targetZone, 26.0, 180, false);
                    camShake = 1.6; playHitSfx(true);
                }, 1050);
            } else if (wStyle === 'hammer') {
                // TECTONIC CATACLYSM: 4 escalating mega-quakes with erupting molten spires launching everyone sky-high!
                [0, 240, 480, 740].forEach((ms, idx) => setTimeout(() => {
                    if (!gameActive || !scene || !gameRig) return;
                    const cp = gameRig.root.position.clone();
                    const rad = 18 + idx * 7;
                    spawnSpecialShockwave(cp, idx % 2 === 0 ? col1 : col2, rad);
                    spawnSpecialShockwave(cp, '#ffffff', rad * 0.65);
                    if (idx === 3) { triggerUltScreenFlash(col1, col2); spawnUltSkyBeam(cp, col1, col2, 5.0, 80, 1.0); }
                    dealSpecialAoeDamage(cp, rad, 125 + idx * 35, false);
                    aiOpponents.forEach(bot => {
                        if (bot.alive && Math.hypot(bot.rig.root.position.x - cp.x, bot.rig.root.position.z - cp.z) < rad) {
                            bot.vy = 0.85 + idx * 0.22; bot.grounded = false;
                        }
                    });
                    camShake = 1.35 + idx * 0.18; playHitSfx(true);
                }, ms));
            } else if (wStyle === 'battleaxe') {
                // BLOODLUST TITAN SPIN: Colossal 4s berserker cyclone with 12 orbiting crimson blades + pulsing shockwaves + heavy lifesteal!
                const cycGrp = new THREE.Group();
                [4.0, 7.2, 10.6, 13.8].forEach((r, idx) => {
                    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.42, 10, 36), new THREE.MeshBasicMaterial({ color: idx % 2 === 0 ? col1 : col2, transparent: true, opacity: 0.9 }));
                    ring.rotation.x = Math.PI / 2; ring.position.y = 1.1 + idx * 1.6;
                    cycGrp.add(ring);
                });
                const shList = [];
                for (let s = 0; s < 12; s++) {
                    const a = (s / 12) * Math.PI * 2;
                    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.8, 0.32), new THREE.MeshBasicMaterial({ color: s % 2 === 0 ? col2 : col1 }));
                    blade.position.set(Math.cos(a) * 8.5, 2.6, Math.sin(a) * 8.5);
                    cycGrp.add(blade);
                    shList.push({ mesh: blade, angle: a, radius: 8.5, y: 2.6 });
                }
                cycGrp.position.copy(pPos);
                scene.add(cycGrp);
                if (activeCyclone && activeCyclone.group) scene.remove(activeCyclone.group);
                activeCyclone = { group: cycGrp, shards: shList, shardHits: {}, frames: 230, tickRate: 10, lifesteal: true, flingOut: false, color: col1, accent: col2 };
                [0, 600, 1200].forEach(ms => setTimeout(() => {
                    if (!gameActive || !scene || !gameRig) return;
                    spawnSpecialShockwave(gameRig.root.position, col1, 18.0);
                    dealSpecialAoeDamage(gameRig.root.position, 18.0, 90, false);
                }, ms));
            } else if (wStyle === 'bostaff') {
                // MONKEY KING SKY-PILLAR: Colossal 60-unit extending golden Ruyi Jingu Bang sweeps 360° twice + sky-shattering slam!
                const staff = new THREE.Group();
                staff.position.set(pPos.x, pPos.y + 2.6, pPos.z);
                const pole = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 62, 18), new THREE.MeshBasicMaterial({ color: col2 }));
                pole.rotation.z = Math.PI / 2;
                const cap1 = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 6.0, 18), new THREE.MeshBasicMaterial({ color: col1 }));
                cap1.rotation.z = Math.PI / 2; cap1.position.x = 29;
                const cap2 = cap1.clone(); cap2.position.x = -29;
                staff.add(pole, cap1, cap2);
                staff.userData = { life: 2.0, type: 'spin', dir: 3.0 };
                scene.add(staff); meleeEffects.push(staff);
                [0, 360].forEach((ms, idx) => setTimeout(() => {
                    if (!gameActive || !scene || !gameRig) return;
                    const cp = gameRig.root.position.clone();
                    spawnSpecialShockwave(cp, idx === 0 ? col1 : col2, 32.0);
                    dealSpecialAoeDamage(cp, 32.0, 165, false);
                    aiOpponents.forEach(bot => {
                        if (bot.alive && Math.hypot(bot.rig.root.position.x - cp.x, bot.rig.root.position.z - cp.z) < 32.0) {
                            bot.vy = 1.15; bot.grounded = false;
                        }
                    });
                    camShake = 1.5; playHitSfx(true);
                }, ms));
            } else if (wStyle === 'chainsaw') {
                // HELLSAW OVERDRIVE: 3 blazing waves of 16 giant spinning buzzsaw discs slicing outward 360° + 4.5s invuln!
                forceFieldUntil = Date.now() + 4500;
                [0, 260, 520].forEach((ms, wave) => setTimeout(() => {
                    if (!gameActive || !scene || !gameRig) return;
                    const o = new THREE.Vector3(gameRig.root.position.x, gameRig.root.position.y + 2.4, gameRig.root.position.z);
                    spawnSpecialShockwave(gameRig.root.position, col1, 16.0);
                    for (let i = 0; i < 16; i++) {
                        const a = (i / 16) * Math.PI * 2 + wave * 0.2;
                        spawnCrescentWave(o, new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), col1, col2, 110, 0.04);
                    }
                    playHitSfx(true);
                }, ms));
            } else if (wStyle === 'gloves') {
                // 100-FIST METEOR RUSH: Blink strike + 36 rapid-fire anime fist shockwaves + meteor uppercut & slam!
                gameRig.root.position.x = targetZone.x;
                gameRig.root.position.z = targetZone.z;
                spawnSpecialShockwave(targetZone, col1, 14.0);
                for (let i = 0; i < 36; i++) {
                    setTimeout(() => {
                        if (!gameActive || !scene || !gameRig) return;
                        const o = new THREE.Vector3(gameRig.root.position.x, gameRig.root.position.y + 2.8, gameRig.root.position.z);
                        const d = aimDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), (Math.random() - 0.5) * 0.5);
                        spawnSpecialProjectile(o, d, { color: i % 2 === 0 ? col1 : col2, size: 0.82, speed: 4.6, dmg: 44, life: 24 });
                        if (i % 3 === 0) playHitSfx(false);
                    }, i * 24);
                }
                setTimeout(() => {
                    if (!gameActive || !scene || !gameRig) return;
                    velocityY = 1.2; isGrounded = false;
                    triggerUltScreenFlash(col1, col2);
                    spawnUltSkyBeam(gameRig.root.position, col1, col2, 4.0, 70, 0.9);
                    spawnSpecialShockwave(gameRig.root.position, col1, 24.0);
                    dealSpecialAoeDamage(gameRig.root.position, 24.0, 220, false);
                    camShake = 1.6; playHitSfx(true);
                }, 880);
            } else if (wStyle === 'lightsaber') {
                // FORCE SINGULARITY: Levitates ALL enemies within 32u inside a glowing Force sphere, then slams them + 10-way Saber Star!
                spawnSpecialShockwave(pPos, col1, 32.0);
                spawnUltSkyBeam(pPos, col1, '#ffffff', 4.5, 65, 0.95);
                aiOpponents.forEach(bot => {
                    if (bot.alive && Math.hypot(bot.rig.root.position.x - pPos.x, bot.rig.root.position.z - pPos.z) < 32.0) {
                        bot.vy = 1.3; bot.grounded = false;
                    }
                });
                dealSpecialAoeDamage(pPos, 32.0, 110, true);
                setTimeout(() => {
                    if (!gameActive || !scene || !gameRig) return;
                    const o = new THREE.Vector3(gameRig.root.position.x, gameRig.root.position.y + 3.0, gameRig.root.position.z);
                    triggerUltScreenFlash(col1, '#ffffff');
                    for (let i = 0; i < 10; i++) {
                        const a = (i / 10) * Math.PI * 2;
                        spawnCrescentWave(o, new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), col1, '#ffffff', 140, 0.25);
                    }
                    spawnSpecialShockwave(gameRig.root.position, col2, 32.0);
                    dealSpecialAoeDamage(gameRig.root.position, 32.0, 220, false);
                    camShake = 1.6; playHitSfx(true);
                }, 520);
            } else if (wStyle === 'twinblade') {
                // HYPER BLADE TEMPEST: 7-point lightning star-blink slashes + colossal converging X-explosion!
                for (let b = 0; b < 7; b++) {
                    setTimeout(() => {
                        if (!gameActive || !scene || !gameRig) return;
                        const a = (b / 7) * Math.PI * 2;
                        const nx = Math.max(-140, Math.min(140, targetZone.x + Math.cos(a) * 11));
                        const nz = Math.max(-140, Math.min(140, targetZone.z + Math.sin(a) * 11));
                        gameRig.root.position.set(nx, pPos.y, nz);
                        spawnSpecialShockwave(gameRig.root.position, b % 2 === 0 ? col1 : col2, 12.0);
                        dealSpecialAoeDamage(targetZone, 19.0, 75, false);
                        playHitSfx(false);
                    }, b * 95);
                }
                setTimeout(() => {
                    if (!gameActive || !scene) return;
                    triggerUltScreenFlash(col1, col2);
                    spawnUltSkyBeam(targetZone, col1, col2, 4.2, 75, 1.0);
                    spawnSpecialShockwave(targetZone, col2, 26.0);
                    dealSpecialAoeDamage(targetZone, 24.0, 220, false);
                    camShake = 1.6; playHitSfx(true);
                }, 720);
            } else if (wStyle === 'mace') {
                // SUPERNOVA GRAVITY WELL: Colossal Pulsing Golden Star pulls enemies + heals +140 HP + 28 explosive starburst orbs!
                playerHP = Math.min(playerMaxHP, playerHP + 140);
                updatePracticeHUD();
                const star = new THREE.Group();
                star.position.set(targetZone.x, 8.5, targetZone.z);
                star.add(new THREE.Mesh(new THREE.OctahedronGeometry(4.2), new THREE.MeshBasicMaterial({ color: col1 })));
                star.add(new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.4, 10, 32), new THREE.MeshBasicMaterial({ color: col2 })));
                star.userData = { life: 1.8, type: 'spin', dir: 2.5 };
                scene.add(star); meleeEffects.push(star);
                spawnSpecialShockwave(targetZone, col1, 24.0);
                dealSpecialAoeDamage(targetZone, 28.0, 110, true);
                setTimeout(() => {
                    if (!gameActive || !scene) return;
                    triggerUltScreenFlash(col1, col2);
                    for (let i = 0; i < 28; i++) {
                        const a = (i / 28) * Math.PI * 2;
                        spawnSpecialProjectile(new THREE.Vector3(targetZone.x, 6.0, targetZone.z), new THREE.Vector3(Math.cos(a), -0.16, Math.sin(a)).normalize(), { color: i % 2 === 0 ? col1 : col2, size: 0.72, speed: 3.6, dmg: 78, explosive: true, life: 48 });
                    }
                    spawnSpecialShockwave(targetZone, col2, 28.0);
                    dealSpecialAoeDamage(targetZone, 28.0, 210, false);
                    camShake = 1.55; playHitSfx(true);
                }, 540);
            } else if (wStyle === 'wrench') {
                // OMEGA TURRET OVERLOAD: Deploys 4 Orbital Drone Turrets firing 16 rapid homing explosive plasma volleys + 4.5s Force Field!
                forceFieldUntil = Date.now() + 4500;
                const turretPos = [0, 1, 2, 3].map(i => {
                    const a = (i / 4) * Math.PI * 2;
                    return new THREE.Vector3(pPos.x + Math.cos(a) * 7.5, pPos.y + 2.2, pPos.z + Math.sin(a) * 7.5);
                });
                turretPos.forEach(tp => {
                    const tg = new THREE.Group();
                    tg.position.copy(tp);
                    tg.add(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 2.6, 12), new THREE.MeshBasicMaterial({ color: col1 })));
                    tg.add(new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 12), new THREE.MeshBasicMaterial({ color: col2 })));
                    tg.userData = { life: 5.5, type: 'spin', dir: 1.0 };
                    scene.add(tg); meleeEffects.push(tg);
                });
                for (let tick = 0; tick < 16; tick++) {
                    setTimeout(() => {
                        if (!gameActive || !scene) return;
                        turretPos.forEach(tp => {
                            let target = null, bestD = 68;
                            aiOpponents.forEach(b => {
                                if (!b.alive) return;
                                const d = b.rig.root.position.distanceTo(tp);
                                if (d < bestD) { bestD = d; target = b.rig.root.position.clone().add(new THREE.Vector3(0, 2.5, 0)); }
                            });
                            const dir = target ? target.sub(tp).normalize() : aimDir;
                            spawnSpecialProjectile(tp, dir, { color: col2, size: 0.48, speed: 5.2, dmg: 52, explosive: true, life: 44 });
                        });
                        playShootSfx();
                    }, tick * 340);
                }
            } else if (wStyle === 'lollipop') {
                // SUGAR RUSH CARNIVAL: Full Heal + 4.5s Invuln + 30 giant rainbow explosive jawbreakers + candy shockwave!
                playerHP = playerMaxHP;
                updatePracticeHUD();
                forceFieldUntil = Date.now() + 4500;
                const rainbow = [0xff2a5f, 0xffd02b, 0x00f5d4, 0xa855f7, 0x38bdf8];
                spawnSpecialShockwave(targetZone, 0xffd02b, 24.0);
                for (let i = 0; i < 30; i++) {
                    setTimeout(() => {
                        if (!gameActive || !scene) return;
                        const a = (i / 30) * Math.PI * 2;
                        const sp = new THREE.Vector3(targetZone.x + Math.cos(a) * (3 + Math.random() * 16), 26, targetZone.z + Math.sin(a) * (3 + Math.random() * 16));
                        spawnSpecialProjectile(sp, new THREE.Vector3(0, -1, 0), { color: rainbow[i % rainbow.length], size: 1.1, speed: 3.0, dmg: 95, explosive: true, life: 36 });
                    }, i * 36);
                }
            } else if (wStyle === 'guitar') {
                // STADIUM ENCORE BLAST: 5 colossal neon sound-wave rings (16u -> 40u) + vertical stage light beams!
                [0, 190, 380, 570, 760].forEach((ms, idx) => setTimeout(() => {
                    if (!gameActive || !scene || !gameRig) return;
                    const cp = gameRig.root.position.clone();
                    const rad = 16 + idx * 6;
                    spawnSpecialShockwave(cp, idx % 2 === 0 ? col1 : col2, rad);
                    if (idx % 2 === 0) spawnUltSkyBeam(cp, idx === 4 ? col2 : col1, '#ffffff', 3.0 + idx * 0.6, 75, 0.7);
                    dealSpecialAoeDamage(cp, rad, 95 + idx * 24, false);
                    camShake = 1.05 + idx * 0.1; playSpecialSfx();
                }, ms));
            } else if (wStyle === 'blaster') {
                // ORBITAL PLASMA BARRAGE: 12-beam spiral satellite strike converging into a giant center orbital cannon!
                for (let i = 0; i < 12; i++) {
                    setTimeout(() => {
                        if (!gameActive || !scene) return;
                        const a = (i / 12) * Math.PI * 2;
                        const pt = new THREE.Vector3(targetZone.x + Math.cos(a) * 12, 0, targetZone.z + Math.sin(a) * 12);
                        spawnUltSkyBeam(pt, i % 2 === 0 ? col1 : col2, '#ffffff', 2.6, 85, 0.9);
                        spawnSpecialShockwave(pt, col1, 13.0);
                        dealSpecialAoeDamage(pt, 13.0, 105, false);
                        playHitSfx(true);
                    }, i * 75);
                }
                setTimeout(() => {
                    if (!gameActive || !scene) return;
                    triggerUltScreenFlash(col1, '#ffffff');
                    spawnUltSkyBeam(targetZone, col2, '#ffffff', 6.2, 100, 1.35);
                    spawnSpecialShockwave(targetZone, col2, 28.0);
                    dealSpecialAoeDamage(targetZone, 26.0, 210, false);
                    camShake = 1.6; playHitSfx(true);
                }, 950);
            } else if (wStyle === 'smg') {
                // BULLET TIME GUN-KATA: 64 ultra-fast 360° dual-helix tracer rounds + stylish shockwave!
                for (let i = 0; i < 64; i++) {
                    setTimeout(() => {
                        if (!gameActive || !scene || !gameRig) return;
                        const a = i * 0.38;
                        const o = new THREE.Vector3(gameRig.root.position.x, gameRig.root.position.y + 2.9, gameRig.root.position.z);
                        spawnSpecialProjectile(o, new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), { color: i % 2 === 0 ? col1 : col2, size: 0.4, scaleZ: 3.6, speed: 6.2, dmg: 52, life: 45 });
                        if (i % 4 === 0) playShootSfx();
                    }, i * 16);
                }
            } else if (wStyle === 'railgun') {
                // HYPERION DEATH CANNON: Colossal 6u-thick triple-layered Mega-Beam (420 dmg + hits AI & online players + shatters all walls)!
                const endPt = origin.clone().addScaledVector(aimDir, 165);
                const midPt = origin.clone().addScaledVector(aimDir, 82.5);
                const beamGrp = new THREE.Group();
                beamGrp.position.copy(midPt); beamGrp.lookAt(endPt);
                const aura = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 165, 20, 1, true), new THREE.MeshBasicMaterial({ color: col2, transparent: true, opacity: 0.45, side: THREE.DoubleSide }));
                aura.rotation.x = Math.PI / 2;
                const outer = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 165, 20, 1, true), new THREE.MeshBasicMaterial({ color: col1, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
                outer.rotation.x = Math.PI / 2;
                const core = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 165, 16), new THREE.MeshBasicMaterial({ color: 0xffffff }));
                core.rotation.x = Math.PI / 2;
                beamGrp.add(aura, outer, core);
                for (let r = -65; r <= 65; r += 16) {
                    const ring = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.35, 8, 28), new THREE.MeshBasicMaterial({ color: col2, transparent: true, opacity: 0.9 }));
                    ring.position.z = r;
                    beamGrp.add(ring);
                }
                beamGrp.userData = { life: 1.85, type: 'stab' };
                scene.add(beamGrp); meleeEffects.push(beamGrp);
                aiOpponents.forEach(bot => {
                    if (!bot.alive) return;
                    const bp = bot.rig.root.position.clone(); bp.y += 2.6;
                    const proj = bp.clone().sub(origin).dot(aimDir);
                    if (proj >= 0 && proj <= 165 && origin.clone().addScaledVector(aimDir, proj).distanceTo(bp) < 7.5) {
                        damageAIOpponent(bot, 420, aimDir.x * 2.8, aimDir.z * 2.8);
                    }
                });
                if (currentMode !== 'Online Practice' && typeof remotePlayers !== 'undefined') {
                    Object.values(remotePlayers).forEach(rp => {
                        const rpPos = rp.rig.root.position.clone(); rpPos.y += 2.6;
                        const proj = rpPos.clone().sub(origin).dot(aimDir);
                        if (proj >= 0 && proj <= 165 && origin.clone().addScaledVector(aimDir, proj).distanceTo(rpPos) < 7.5) {
                            hitRemotePlayer(rp, 420, aimDir.x * 2.8, aimDir.z * 2.8);
                        }
                    });
                }
                destructibleBlocks.forEach(blk => {
                    if (!blk.alive) return;
                    const proj = blk.pos.clone().sub(origin).dot(aimDir);
                    if (proj >= 0 && proj <= 165 && origin.clone().addScaledVector(aimDir, proj).distanceTo(blk.pos) < 8.5) {
                        damageDestructibleBlock(blk, 999);
                    }
                });
                triggerUltScreenFlash('#ffffff', col1);
                camShake = 1.8; hitstopFrames = 8; playHitSfx(true);
            } else if (wStyle === 'cannon') {
                // PIRATE BROADSIDE ARMADA: 22 massive explosive cannonballs carpet-bombing the arena!
                for (let i = 0; i < 22; i++) {
                    setTimeout(() => {
                        if (!gameActive || !scene || !gameRig) return;
                        const o = new THREE.Vector3(gameRig.root.position.x, gameRig.root.position.y + 3.4, gameRig.root.position.z);
                        const d = aimDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), (Math.random() - 0.5) * 0.72);
                        d.y += 0.22;
                        spawnSpecialProjectile(o, d.normalize(), { color: i % 2 === 0 ? col1 : col2, size: 1.15, speed: 3.4, dmg: 130, explosive: true, life: 65 });
                        playHitSfx(false);
                    }, i * 50);
                }
            } else if (wStyle === 'bowblaster') {
                // CELESTIAL ARROW ECLIPSE: Giant Starlight Halo in the sky raining 44 blazing celestial arrows across a 30u zone!
                const halo = new THREE.Group();
                halo.position.set(targetZone.x, 30, targetZone.z);
                [12, 18].forEach((r, idx) => {
                    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.5, 10, 40), new THREE.MeshBasicMaterial({ color: idx === 0 ? col1 : col2, transparent: true, opacity: 0.9 }));
                    ring.rotation.x = Math.PI / 2; halo.add(ring);
                });
                halo.userData = { life: 2.0, type: 'spin', dir: 1.8 };
                scene.add(halo); meleeEffects.push(halo);
                for (let i = 0; i < 44; i++) {
                    setTimeout(() => {
                        if (!gameActive || !scene) return;
                        const drop = new THREE.Vector3(targetZone.x + (Math.random() - 0.5) * 30, 30 + Math.random() * 8, targetZone.z + (Math.random() - 0.5) * 30);
                        spawnEnergyLance(drop, new THREE.Vector3(0, -1, 0), i % 2 === 0 ? col1 : col2, '#ffffff', 75);
                        if (i % 3 === 0) playShootSfx();
                    }, i * 24);
                }
            } else if (wStyle === 'minigun') {
                // VULCAN CHOPPER STORM: Aerial hover unleashing 56 high-speed explosive rotary rounds!
                velocityY = 1.05; isGrounded = false;
                for (let i = 0; i < 56; i++) {
                    setTimeout(() => {
                        if (!gameActive || !scene || !gameRig) return;
                        const o = new THREE.Vector3(gameRig.root.position.x, gameRig.root.position.y + 3.0, gameRig.root.position.z);
                        const ang = Math.sin(i * 0.32) * 0.58;
                        const d = aimDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
                        spawnSpecialProjectile(o, d, { color: i % 2 === 0 ? col1 : col2, size: 0.48, scaleZ: 3.2, speed: 5.8, dmg: 46, explosive: i % 2 === 0, life: 52 });
                        if (i % 3 === 0) playShootSfx();
                    }, i * 19);
                }
            } else if (wStyle === 'shotgun') {
                // DOOMSDAY FLAK WALL: 4 consecutive 16-pellet high-speed explosive flak walls (64 shells)!
                [0, 190, 380, 570].forEach(ms => setTimeout(() => {
                    if (!gameActive || !scene || !gameRig) return;
                    const o = new THREE.Vector3(gameRig.root.position.x, gameRig.root.position.y + 3.0, gameRig.root.position.z);
                    spawnSpecialShockwave(gameRig.root.position, col1, 14.0);
                    for (let i = 0; i < 16; i++) {
                        const spread = (i - 7.5) * 0.062;
                        const d = aimDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), spread);
                        spawnSpecialProjectile(o, d, { color: i % 2 === 0 ? col1 : col2, size: 0.48, speed: 5.4, dmg: 50, explosive: true, life: 36 });
                    }
                    camShake = 1.15; playHitSfx(true);
                }, ms));
            } else if (wStyle === 'wizstaff') {
                // ARCANE METEOR APOCALYPSE: Colossal 3-ring Sky Magic Circle raining 20 arcane meteors + giant Super-Meteor!
                const circle = new THREE.Group();
                circle.position.set(targetZone.x, 26, targetZone.z);
                [9, 15, 21].forEach((r, idx) => {
                    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.52, 10, 40), new THREE.MeshBasicMaterial({ color: idx % 2 === 0 ? col1 : col2, transparent: true, opacity: 0.92 }));
                    ring.rotation.x = Math.PI / 2; circle.add(ring);
                });
                circle.userData = { life: 2.5, type: 'spin', dir: 1.8 };
                scene.add(circle); meleeEffects.push(circle);
                for (let m = 0; m < 20; m++) {
                    setTimeout(() => {
                        if (!gameActive || !scene) return;
                        const sp = new THREE.Vector3(targetZone.x + (Math.random() - 0.5) * 24, 26, targetZone.z + (Math.random() - 0.5) * 24);
                        spawnSpecialProjectile(sp, new THREE.Vector3(0, -1, 0), { color: m % 2 === 0 ? col1 : col2, size: 1.15, speed: 3.6, dmg: 105, explosive: true, life: 28 });
                        if (m % 2 === 0) playShootSfx();
                    }, m * 52);
                }
                setTimeout(() => {
                    if (!gameActive || !scene) return;
                    triggerUltScreenFlash(col1, col2);
                    spawnUltSkyBeam(targetZone, col1, col2, 5.5, 90, 1.1);
                    spawnSpecialShockwave(targetZone, col2, 30.0);
                    dealSpecialAoeDamage(targetZone, 28.0, 210, false);
                    camShake = 1.65; playHitSfx(true);
                }, 1100);
            } else if (wStyle === 'rpg') {
                // TACTICAL NUKE STRIKE: Blinding sky streak + colossal 3D Mushroom Cloud + triple shockwave (38u radius, 380 dmg)!
                const cloud = new THREE.Group();
                cloud.position.set(targetZone.x, 0, targetZone.z);
                const stem = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 7.2, 28, 20), new THREE.MeshBasicMaterial({ color: col1, transparent: true, opacity: 0.88 }));
                stem.position.y = 14;
                const cap = new THREE.Mesh(new THREE.SphereGeometry(15.5, 26, 20), new THREE.MeshBasicMaterial({ color: col2, transparent: true, opacity: 0.9 }));
                cap.scale.set(1.3, 0.65, 1.3); cap.position.y = 28;
                const ring = new THREE.Mesh(new THREE.TorusGeometry(13, 1.1, 12, 36), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }));
                ring.rotation.x = Math.PI / 2; ring.position.y = 16;
                cloud.add(stem, cap, ring);
                cloud.userData = { life: 2.3, type: 'stab' };
                scene.add(cloud); meleeEffects.push(cloud);
                spawnUltSkyBeam(targetZone, '#ffffff', col2, 5.2, 100, 0.9);
                triggerUltScreenFlash('#ffffff', col2);
                spawnSpecialShockwave(targetZone, col1, 38.0);
                spawnSpecialShockwave(targetZone, col2, 28.0);
                spawnSpecialShockwave(targetZone, '#ffffff', 18.0);
                dealSpecialAoeDamage(targetZone, 38.0, 380, false);
                camShake = 1.9; hitstopFrames = 9; slowMoFrames = 18; playHitSfx(true);
            } else if (wStyle === 'flamethrower') {
                // DRAGON'S INFERNO RING: 4 blazing expanding fire walls + 36 explosive dragon fireballs + central fire tornado!
                spawnUltSkyBeam(pPos, col1, col2, 4.5, 75, 1.4);
                [0, 200, 400, 600].forEach((ms, idx) => setTimeout(() => {
                    if (!gameActive || !scene || !gameRig) return;
                    const cp = gameRig.root.position.clone();
                    const o = new THREE.Vector3(cp.x, cp.y + 2.4, cp.z);
                    spawnSpecialShockwave(cp, idx % 2 === 0 ? col1 : col2, 16 + idx * 7);
                    dealSpecialAoeDamage(cp, 16 + idx * 6, 115, false);
                    for (let f = 0; f < 9; f++) {
                        const a = (f / 9) * Math.PI * 2 + idx * 0.35;
                        spawnSpecialProjectile(o, new THREE.Vector3(Math.cos(a), 0.04, Math.sin(a)), { color: f % 2 === 0 ? col1 : col2, size: 0.88, speed: 3.8, dmg: 72, explosive: true, life: 40 });
                    }
                    playHitSfx(true);
                }, ms));
            } else if (wStyle === 'crossbow') {
                // PHANTOM MARK VOLLEY: 12 piercing shadow bolts + instant blink behind target + massive Shadow Mark detonation!
                for (let i = 0; i < 12; i++) {
                    const ang = (i - 5.5) * 0.068;
                    const d = aimDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
                    spawnEnergyLance(origin, d, i % 2 === 0 ? col1 : col2, '#ffffff', 100);
                }
                setTimeout(() => {
                    if (!gameActive || !scene || !gameRig) return;
                    gameRig.root.position.x = Math.max(-140, Math.min(140, targetZone.x + fwd.x * 8));
                    gameRig.root.position.z = Math.max(-140, Math.min(140, targetZone.z + fwd.z * 8));
                    triggerUltScreenFlash(col1, col2);
                    spawnUltSkyBeam(targetZone, col1, col2, 4.2, 80, 1.0);
                    spawnSpecialShockwave(targetZone, col1, 26.0);
                    dealSpecialAoeDamage(targetZone, 24.0, 250, false);
                    camShake = 1.55; playHitSfx(true);
                }, 300);
            } else {
                // BOOMERANG — CYCLONE BOOMERANG SWARM: 3 waves of 10 giant glowing piercing boomerangs (30 total)!
                [0, 220, 440].forEach((ms, wave) => setTimeout(() => {
                    if (!gameActive || !scene || !gameRig) return;
                    const o = new THREE.Vector3(gameRig.root.position.x, gameRig.root.position.y + 2.6, gameRig.root.position.z);
                    spawnSpecialShockwave(gameRig.root.position, wave % 2 === 0 ? col1 : col2, 16.0);
                    for (let i = 0; i < 10; i++) {
                        const a = (i / 10) * Math.PI * 2 + wave * 0.3;
                        spawnCrescentWave(o, new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), col1, col2, 125, 0.08);
                    }
                    playSpecialSfx();
                }, ms));
            }
        }

        const btnSpecialUlt = document.getElementById('btn-special-ult');
        if (btnSpecialUlt) {
            btnSpecialUlt.addEventListener('pointerdown', e => {
                if (e.pointerType === 'touch') lastTouchTime = Date.now();
                e.preventDefault(); e.stopPropagation();
                triggerHeroUltimate();
            });
        }

        let pendingPracticeMode = null;
        document.querySelectorAll('.map-pick-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const mapId = btn.getAttribute('data-map') || 'dojo';
                document.getElementById('map-select-modal').classList.add('hidden');
                applyArenaTheme(mapId);
                startGame(pendingPracticeMode || 'Practice Range');
            });
        });
        const btnCancelMapSelect = document.getElementById('btn-cancel-map-select');
        if (btnCancelMapSelect) {
            btnCancelMapSelect.addEventListener('click', () => {
                document.getElementById('map-select-modal').classList.add('hidden');
            });
        }

        document.querySelectorAll('.mode-start').forEach(btn => {
            btn.addEventListener('click', () => {
                const modeName = btn.getAttribute('data-mode') || btn.textContent;
                if (modeName === 'Practice Range' || modeName === 'Online Practice' || modeName === 'Boss Rush') {
                    pendingPracticeMode = modeName;
                    const sub = document.getElementById('map-select-mode-sub');
                    if (sub) sub.textContent = `Choose which arena to play for ${modeName}`;
                    document.getElementById('map-select-modal').classList.remove('hidden');
                } else {
                    const maps = ['dojo', 'cyber', 'lava', 'sky', 'frost'];
                    const randMap = maps[Math.floor(Math.random() * maps.length)];
                    applyArenaTheme(randMap);
                    const mapNames = { dojo: 'Neon Dojo', cyber: 'Cyber Rooftop', lava: 'Lava Pit', sky: 'Sky Temple', frost: 'Frost Citadel' };
                    startGame(modeName);
                    showToast(`${modeName} • Map: ${mapNames[randMap]}`);
                }
            });
        });

        function setupTabs(containerId) {
            const container = document.getElementById(containerId);
            container.querySelectorAll('.tab-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    container.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                    const panel = container.closest('.panel-container');
                    panel.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
                    btn.classList.add('active');
                    const targetId = btn.getAttribute('data-target');
                    document.getElementById(targetId).classList.add('active');
                    if (containerId === 'store-tabs') {
                        renderStore();
                    } else if (containerId === 'locker-tabs') {
                        renderLocker();
                    }
                    logStatus('Switched tab to ' + btn.textContent);
                });
            });
        }
        setupTabs('locker-tabs');
        setupTabs('store-tabs');
        setupTabs('settings-tabs');

