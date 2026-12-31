        // ============================================================
        // FRIENDS & CO-OP INVITE SYSTEM (MQTT + PERSISTENT STORAGE)
        // ============================================================
        const SOCIAL_PREFIX = 'stickman-rivals/social-v1';
        let socialClient = null;
        let socialConnected = false;
        let socialClientUserKey = '';
        let socialPresenceInterval = null;
        let socialFallbackTimer = null;
        const pendingSocialPublishes = [];
        const friendPresence = {}; // key -> { name, status, ts }
        const incomingCoopInvites = []; // [{ fromKey, fromName, roomId, ts }]

        function getMyUserKey() {
            return (playerState.username || 'Fighter').trim().toLowerCase();
        }
        function encUserKey(k) {
            return encodeURIComponent(String(k || '').trim().toLowerCase());
        }
        function getSocialStorageKey() {
            return 'stickman_rivals_social_' + getMyUserKey();
        }
        function loadSocialData() {
            const mergedFriends = [];
            const seenF = new Set();
            const mergedReqs = [];
            const seenR = new Set();
            const addList = (arr, out, seen) => {
                if (!Array.isArray(arr)) return;
                arr.forEach(item => {
                    if (item && item.key && !seen.has(item.key)) {
                        seen.add(item.key);
                        out.push(item);
                    }
                });
            };
            addList(playerState.friends, mergedFriends, seenF);
            addList(playerState.friendRequests, mergedReqs, seenR);
            try {
                const raw = localStorage.getItem(getSocialStorageKey());
                if (raw) {
                    const p = JSON.parse(raw);
                    addList(p.friends, mergedFriends, seenF);
                    addList(p.requests, mergedReqs, seenR);
                }
            } catch {}
            return { friends: mergedFriends, requests: mergedReqs };
        }
        function cloudFriendsTopic(username) {
            return 'stickman-rivals/friends-v1/' + encodeURIComponent(username.trim().toLowerCase());
        }
        function cloudPublishFriends(username, friends, requests) {
            if (typeof mqtt === 'undefined' || !username) return;
            try {
                const payload = JSON.stringify({
                    friends: Array.isArray(friends) ? friends : [],
                    requests: Array.isArray(requests) ? requests : [],
                    updatedAt: Date.now()
                });
                const c = mqtt.connect('wss://broker.emqx.io:8084/mqtt', {
                    clientId: 'sr_frsave_' + Math.random().toString(36).slice(2, 9),
                    clean: true, connectTimeout: 4000, reconnectPeriod: 0
                });
                const done = setTimeout(() => { try { c.end(true); } catch {} }, 4500);
                c.on('connect', () => {
                    c.publish(cloudFriendsTopic(username), payload, { qos: 1, retain: true }, () => {
                        clearTimeout(done);
                        try { c.end(true); } catch {}
                    });
                });
                c.on('error', () => { clearTimeout(done); try { c.end(true); } catch {} });
            } catch {}
        }
        function syncFriendsFromCloud() {
            if (typeof mqtt === 'undefined' || !playerState.username) return;
            try {
                const topic = cloudFriendsTopic(playerState.username);
                const c = mqtt.connect('wss://broker.emqx.io:8084/mqtt', {
                    clientId: 'sr_frget_' + Math.random().toString(36).slice(2, 9),
                    clean: true, connectTimeout: 3500, reconnectPeriod: 0
                });
                let finished = false;
                const done = setTimeout(() => { if (!finished) { finished = true; try { c.end(true); } catch {} } }, 3500);
                c.on('connect', () => c.subscribe(topic, { qos: 1 }));
                c.on('message', (t, raw) => {
                    if (t !== topic || finished) return;
                    finished = true;
                    clearTimeout(done);
                    try {
                        const cloud = JSON.parse(raw.toString());
                        const local = loadSocialData();
                        const mergedF = [...local.friends];
                        const seenF = new Set(mergedF.map(x => String(x).trim().toLowerCase()));
                        (cloud.friends || []).forEach(f => {
                            const k = String(f).trim().toLowerCase();
                            if (k && !seenF.has(k)) { seenF.add(k); mergedF.push(f); }
                        });
                        const mergedR = [...local.requests];
                        const seenR = new Set(mergedR.map(x => String(x).trim().toLowerCase()));
                        (cloud.requests || []).forEach(r => {
                            const k = String(r).trim().toLowerCase();
                            if (k && !seenR.has(k) && !seenF.has(k)) { seenR.add(k); mergedR.push(r); }
                        });
                        saveSocialData({ friends: mergedF, requests: mergedR }, false);
                        if (typeof renderFriendsScreen === 'function') renderFriendsScreen();
                        if (typeof updateFriendsBadge === 'function') updateFriendsBadge();
                    } catch {}
                    try { c.end(true); } catch {}
                });
                c.on('error', () => { if (!finished) { finished = true; clearTimeout(done); try { c.end(true); } catch {} } });
            } catch {}
        }

        function saveSocialData(data, syncCloud = true) {
            try {
                localStorage.setItem(getSocialStorageKey(), JSON.stringify(data));
            } catch {}
            playerState.friends = Array.isArray(data.friends) ? data.friends : [];
            playerState.friendRequests = Array.isArray(data.requests) ? data.requests : [];
            if (syncCloud) {
                if (playerState.username) cloudPublishFriends(playerState.username, playerState.friends, playerState.friendRequests);
                saveState(true);
            }
        }
        function updateFriendsBadge() {
            const badge = document.getElementById('friends-badge');
            if (!badge) return;
            const data = loadSocialData();
            const count = data.requests.length + incomingCoopInvites.length;
            badge.textContent = count;
            badge.classList.toggle('hidden', count === 0);
        }
        function connectSocialClient(brokerIdx = 0) {
            if (typeof mqtt === 'undefined') return;
            const myKey = getMyUserKey();
            if (socialClient && socialConnected && socialClientUserKey === myKey) return;
            if (socialClient && socialClientUserKey === myKey && brokerIdx === 0) return;
            socialConnected = false;
            socialClientUserKey = myKey;
            clearTimeout(socialFallbackTimer);
            clearInterval(socialPresenceInterval);
            try {
                if (socialClient) socialClient.end(true);
            } catch {}
            const brokerUrl = MP_BROKERS[brokerIdx % MP_BROKERS.length];
            try {
                const sc = mqtt.connect(brokerUrl, {
                    clientId: 'srs_' + encUserKey(myKey).slice(0, 12) + '_' + Math.random().toString(36).slice(2, 7),
                    clean: true,
                    connectTimeout: 5000,
                    reconnectPeriod: 5000
                });
                socialClient = sc;
                socialFallbackTimer = setTimeout(() => {
                    if (!socialConnected && socialClient === sc && brokerIdx + 1 < MP_BROKERS.length) {
                        connectSocialClient(brokerIdx + 1);
                    }
                }, 4500);
                sc.on('connect', () => {
                    if (socialClient !== sc) return;
                    clearTimeout(socialFallbackTimer);
                    socialConnected = true;
                    const encMe = encUserKey(getMyUserKey());
                    sc.subscribe(`${SOCIAL_PREFIX}/inbox/${encMe}`);
                    sc.subscribe(`${SOCIAL_PREFIX}/req/${encMe}/+`);
                    sc.subscribe(`${SOCIAL_PREFIX}/acc/${encMe}/+`);
                    sc.subscribe(`${SOCIAL_PREFIX}/presence/+`);
                    while (pendingSocialPublishes.length > 0) {
                        const item = pendingSocialPublishes.shift();
                        try { sc.publish(item.topic, item.payload, item.opts); } catch {}
                    }
                    const pubPresence = () => {
                        if (!socialConnected || socialClient !== sc) return;
                        try {
                            const k = getMyUserKey();
                            const prof = typeof ensureProfile === 'function' ? ensureProfile() : null;
                            const statusStr = (prof && !prof.showOnline) ? 'Offline' : (gameActive ? 'In Game' : 'Online');
                            sc.publish(`${SOCIAL_PREFIX}/presence/${encUserKey(k)}`, JSON.stringify({
                                key: k,
                                name: playerState.username || 'Fighter',
                                status: statusStr,
                                emblem: prof ? prof.emblem : '🥷',
                                color: prof ? prof.color : '#a855f7',
                                avatarImage: prof ? (prof.avatarImage || '') : '',
                                ts: Date.now()
                            }), { qos: 0 });
                        } catch {}
                    };
                    pubPresence();
                    clearInterval(socialPresenceInterval);
                    socialPresenceInterval = setInterval(pubPresence, 6000);
                });
                sc.on('message', (topic, payload) => {
                    try {
                        const raw = payload.toString();
                        if (!raw) return;
                        const msg = JSON.parse(raw);
                        if (!msg) return;
                        if (topic.includes('/presence/')) {
                            if (msg.key && msg.key !== getMyUserKey()) {
                                friendPresence[msg.key] = {
                                    name: msg.name || msg.key,
                                    status: msg.status || 'Online',
                                    emblem: msg.emblem || '',
                                    color: msg.color || '',
                                    avatarImage: msg.avatarImage || '',
                                    ts: Date.now()
                                };
                                if (typeof friendProfileCache !== 'undefined') {
                                    friendProfileCache[msg.key] = {
                                        ...(friendProfileCache[msg.key] || {}),
                                        emblem: msg.emblem || (friendProfileCache[msg.key]?.emblem) || '🥷',
                                        color: msg.color || (friendProfileCache[msg.key]?.color) || '#a855f7',
                                        avatarImage: msg.avatarImage !== undefined ? msg.avatarImage : (friendProfileCache[msg.key]?.avatarImage || '')
                                    };
                                }
                                if (currentScreen === 'friends-screen') renderFriendsScreen();
                            }
                            return;
                        }
                        if (topic.includes('/inbox/') || topic.includes('/req/') || topic.includes('/acc/')) {
                            const encMe = encUserKey(getMyUserKey());
                            if (msg.type === 'friend_req' && msg.fromKey && msg.fromKey !== getMyUserKey()) {
                                const prof = typeof ensureProfile === 'function' ? ensureProfile() : null;
                                if (prof && prof.allowFriendReqs === false) return;
                                const data = loadSocialData();
                                const alreadyFriend = data.friends.some(f => f.key === msg.fromKey);
                                const alreadyReq = data.requests.some(r => r.key === msg.fromKey);
                                if (alreadyFriend) {
                                    try { sc.publish(`${SOCIAL_PREFIX}/req/${encMe}/${encUserKey(msg.fromKey)}`, '', { qos: 1, retain: true }); } catch {}
                                } else if (!alreadyReq) {
                                    data.requests.push({ key: msg.fromKey, name: msg.fromName || msg.fromKey, ts: Date.now() });
                                    saveSocialData(data);
                                    updateFriendsBadge();
                                    showToast(`Friend request from ${msg.fromName || msg.fromKey}!`);
                                    if (currentScreen === 'friends-screen') renderFriendsScreen();
                                }
                            } else if (msg.type === 'friend_accept' && msg.fromKey && msg.fromKey !== getMyUserKey()) {
                                const data = loadSocialData();
                                if (!data.friends.some(f => f.key === msg.fromKey)) {
                                    data.friends.push({ key: msg.fromKey, name: msg.fromName || msg.fromKey });
                                    saveSocialData(data);
                                    showToast(`${msg.fromName || msg.fromKey} accepted your friend request!`);
                                    if (currentScreen === 'friends-screen') renderFriendsScreen();
                                }
                                try { sc.publish(`${SOCIAL_PREFIX}/acc/${encMe}/${encUserKey(msg.fromKey)}`, '', { qos: 1, retain: true }); } catch {}
                            } else if (msg.type === 'coop_invite' && msg.roomId && msg.fromKey) {
                                const prof = typeof ensureProfile === 'function' ? ensureProfile() : null;
                                if (prof && prof.allowCoopInvites === false) return;
                                const existing = incomingCoopInvites.findIndex(inv => inv.fromKey === msg.fromKey);
                                if (existing >= 0) incomingCoopInvites.splice(existing, 1);
                                incomingCoopInvites.unshift({ fromKey: msg.fromKey, fromName: msg.fromName || msg.fromKey, roomId: msg.roomId, ts: Date.now() });
                                updateFriendsBadge();
                                showCoopInviteBanner(incomingCoopInvites[0]);
                                if (currentScreen === 'friends-screen') renderFriendsScreen();
                            }
                        }
                    } catch {}
                });
            } catch {}
        }

        function sendSocialInbox(targetKey, payload, subTopic = 'inbox') {
            if (!targetKey) return;
            connectSocialClient();
            const encTarget = encUserKey(targetKey);
            const encMe = encUserKey(getMyUserKey());
            const body = JSON.stringify(payload);
            const topic = subTopic === 'req'
                ? `${SOCIAL_PREFIX}/req/${encTarget}/${encMe}`
                : subTopic === 'acc'
                    ? `${SOCIAL_PREFIX}/acc/${encTarget}/${encMe}`
                    : `${SOCIAL_PREFIX}/inbox/${encTarget}`;
            const opts = (subTopic === 'req' || subTopic === 'acc') ? { qos: 1, retain: true } : { qos: 1 };
            if (socialClient && socialConnected) {
                try {
                    socialClient.publish(topic, body, opts);
                    if (subTopic !== 'inbox') {
                        socialClient.publish(`${SOCIAL_PREFIX}/inbox/${encTarget}`, body, { qos: 1 });
                    }
                } catch {}
            } else {
                pendingSocialPublishes.push({ topic, payload: body, opts });
                if (subTopic !== 'inbox') {
                    pendingSocialPublishes.push({ topic: `${SOCIAL_PREFIX}/inbox/${encTarget}`, payload: body, opts: { qos: 1 } });
                }
            }
        }

        function showCoopInviteBanner(invite) {
            const banner = document.getElementById('coop-invite-banner');
            const textEl = document.getElementById('coop-invite-banner-text');
            if (!banner || !textEl || !invite) return;
            textEl.textContent = `${invite.fromName} invited you to Co-op vs AI!`;
            banner.dataset.roomId = invite.roomId;
            banner.dataset.fromKey = invite.fromKey;
            banner.classList.remove('hidden');
        }

        function joinCoopInvite(roomId, fromKey) {
            const idx = incomingCoopInvites.findIndex(i => i.roomId === roomId || i.fromKey === fromKey);
            if (idx >= 0) incomingCoopInvites.splice(idx, 1);
            const banner = document.getElementById('coop-invite-banner');
            if (banner) banner.classList.add('hidden');
            updateFriendsBadge();
            activeCoopRoomId = roomId;
            startGame('Online Practice');
        }

        async function sendFriendRequestByUsername(rawName) {
            const clean = (rawName || '').trim();
            if (!clean) { showToast('Enter a username first!', true); return false; }
            const targetKey = clean.toLowerCase();
            if (targetKey === getMyUserKey()) { showToast('You cannot friend yourself!', true); return false; }
            const data = loadSocialData();
            if (data.friends.some(f => f.key === targetKey)) {
                showToast(`${clean} is already your friend!`);
                return false;
            }

            const btn = document.getElementById('btn-send-friend-req');
            const origText = btn ? btn.textContent : '+ Add Friend';
            if (btn) { btn.disabled = true; btn.textContent = 'Checking...'; }

            let foundName = null;
            const pres = friendPresence[targetKey];
            if (pres && (Date.now() - pres.ts < 60000)) {
                foundName = pres.name || clean;
            }
            if (!foundName) {
                const localAccts = loadAccounts();
                if (localAccts[targetKey]) {
                    foundName = localAccts[targetKey].username || clean;
                }
            }
            if (!foundName) {
                const cloudAcct = await cloudFetchAccount(clean, 2400);
                if (cloudAcct && cloudAcct.username) {
                    foundName = cloudAcct.username;
                }
            }

            if (btn) { btn.disabled = false; btn.textContent = origText; }

            if (!foundName) {
                showToast(`Player "${clean}" does not exist!`, true);
                return false;
            }

            sendSocialInbox(targetKey, {
                type: 'friend_req',
                fromKey: getMyUserKey(),
                fromName: playerState.username || 'Fighter'
            }, 'req');
            showToast(`Friend request sent to ${foundName}!`);
            return true;
        }

        function acceptFriendRequest(fromKey) {
            const data = loadSocialData();
            const idx = data.requests.findIndex(r => r.key === fromKey);
            if (idx < 0) return;
            const req = data.requests.splice(idx, 1)[0];
            if (!data.friends.some(f => f.key === req.key)) {
                data.friends.push({ key: req.key, name: req.name });
            }
            saveSocialData(data);
            if (socialClient && socialConnected) {
                try { socialClient.publish(`${SOCIAL_PREFIX}/req/${encUserKey(getMyUserKey())}/${encUserKey(req.key)}`, '', { qos: 1, retain: true }); } catch {}
            }
            sendSocialInbox(req.key, {
                type: 'friend_accept',
                fromKey: getMyUserKey(),
                fromName: playerState.username || 'Fighter'
            }, 'acc');
            updateFriendsBadge();
            renderFriendsScreen();
            showToast(`Added ${req.name} as a friend!`);
        }

        function declineFriendRequest(fromKey) {
            const data = loadSocialData();
            data.requests = data.requests.filter(r => r.key !== fromKey);
            saveSocialData(data);
            if (socialClient && socialConnected) {
                try { socialClient.publish(`${SOCIAL_PREFIX}/req/${encUserKey(getMyUserKey())}/${encUserKey(fromKey)}`, '', { qos: 1, retain: true }); } catch {}
            }
            updateFriendsBadge();
            renderFriendsScreen();
        }

        function removeFriend(friendKey) {
            const data = loadSocialData();
            data.friends = data.friends.filter(f => f.key !== friendKey);
            saveSocialData(data);
            renderFriendsScreen();
        }

        function inviteFriendToCoop(friendKey, friendName) {
            const roomId = getMyUserKey().replace(/[^a-z0-9]/g, '') + '_' + Math.random().toString(36).slice(2, 7);
            sendSocialInbox(friendKey, {
                type: 'coop_invite',
                fromKey: getMyUserKey(),
                fromName: playerState.username || 'Fighter',
                roomId
            });
            showToast(`Invited ${friendName} to Co-op vs AI!`);
            activeCoopRoomId = roomId;
            startGame('Online Practice');
        }

        const friendProfileCache = {};
        const friendProfileFetching = new Set();

        function getFriendProfileData(key, name) {
            const pres = friendPresence[key];
            if (pres && (pres.avatarImage || pres.emblem || pres.color)) {
                return {
                    avatarImage: pres.avatarImage || '',
                    emblem: pres.emblem || '🥷',
                    color: pres.color || '#a855f7'
                };
            }
            if (friendProfileCache[key]) return friendProfileCache[key];
            try {
                const accts = typeof loadAccounts === 'function' ? loadAccounts() : {};
                const localAcct = accts[key] || accts[(name || '').trim().toLowerCase()];
                if (localAcct && localAcct.profile) {
                    friendProfileCache[key] = {
                        avatarImage: localAcct.profile.avatarImage || '',
                        emblem: localAcct.profile.emblem || '🥷',
                        color: localAcct.profile.color || '#a855f7'
                    };
                    return friendProfileCache[key];
                }
            } catch {}
            return { avatarImage: '', emblem: '🥷', color: '#a855f7' };
        }

        function hydrateFriendProfile(key, name) {
            if (!key || friendProfileCache[key] || friendProfileFetching.has(key)) return;
            if (typeof cloudFetchAccount !== 'function') return;
            friendProfileFetching.add(key);
            cloudFetchAccount(name || key, 3500).then(acct => {
                if (acct && acct.profile) {
                    friendProfileCache[key] = {
                        avatarImage: acct.profile.avatarImage || '',
                        emblem: acct.profile.emblem || '🥷',
                        color: acct.profile.color || '#a855f7'
                    };
                    if (currentScreen === 'friends-screen') renderFriendsScreen();
                } else {
                    friendProfileCache[key] = getFriendProfileData(key, name);
                }
            }).catch(() => {});
        }

        function renderFriendAvatarHTML(prof, size = 40, onlineColor = '') {
            const col = (prof && prof.color) || '#a855f7';
            const inner = (prof && prof.avatarImage)
                ? `<img src="${prof.avatarImage}" alt="Avatar" style="width:100%; height:100%; border-radius:50%; object-fit:cover; display:block;">`
                : `<span style="font-size:${Math.round(size * 0.5)}px; line-height:1;">${(prof && prof.emblem) || '🥷'}</span>`;
            const dot = onlineColor
                ? `<span style="position:absolute; right:-1px; bottom:-1px; width:12px; height:12px; border-radius:50%; background:${onlineColor}; border:2px solid #0c0e1c;"></span>`
                : '';
            return `<div style="position:relative; width:${size}px; height:${size}px; flex-shrink:0;">
                <div style="width:100%; height:100%; border-radius:50%; background:${col}; border:2.5px solid #fff; box-shadow:0 0 10px ${col}66; display:flex; align-items:center; justify-content:center; overflow:hidden;">${inner}</div>
                ${dot}
            </div>`;
        }

        const RECENT_PLAYERS_KEY = 'sr_recent_players_v1';
        let activeFriendsSubtab = 'friends';

        function loadRecentPlayers() {
            try {
                const raw = localStorage.getItem(RECENT_PLAYERS_KEY);
                const arr = raw ? JSON.parse(raw) : [];
                return Array.isArray(arr) ? arr : [];
            } catch { return []; }
        }

        function saveRecentPlayers(list) {
            try { localStorage.setItem(RECENT_PLAYERS_KEY, JSON.stringify(list.slice(0, 25))); } catch {}
        }

        function recordRecentPlayer(name, mode = '') {
            const clean = String(name || '').trim();
            if (!clean || clean.toLowerCase() === 'fighter') return;
            const key = clean.toLowerCase();
            if (typeof getMyUserKey === 'function' && key === getMyUserKey()) return;
            const list = loadRecentPlayers().filter(p => p && p.key !== key);
            list.unshift({ key, name: clean, mode: mode || (typeof currentMode !== 'undefined' ? currentMode : 'Online Match'), ts: Date.now() });
            saveRecentPlayers(list);
            if (currentScreen === 'friends-screen') renderFriendsScreen();
        }

        function formatTimeAgoShort(ts) {
            const diff = Math.max(0, Math.floor((Date.now() - (ts || Date.now())) / 1000));
            if (diff < 60) return 'Just now';
            if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
            if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
            return `${Math.floor(diff / 86400)}d ago`;
        }

        function setFriendsSubtab(tab) {
            activeFriendsSubtab = tab || 'friends';
            const tabs = {
                friends: document.getElementById('friends-tab-friends'),
                requests: document.getElementById('friends-tab-requests'),
                recent: document.getElementById('friends-tab-recent')
            };
            Object.entries(tabs).forEach(([k, el]) => {
                if (!el) return;
                const on = k === activeFriendsSubtab;
                el.classList.toggle('active', on);
                el.style.display = on ? 'flex' : 'none';
            });
            document.querySelectorAll('#friends-subtabs .tab-btn').forEach(btn => {
                btn.classList.toggle('active', btn.getAttribute('data-ftab') === activeFriendsSubtab);
            });
        }

        document.querySelectorAll('#friends-subtabs .tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                setFriendsSubtab(btn.getAttribute('data-ftab'));
            });
        });

        const btnClearRecentPlayers = document.getElementById('btn-clear-recent-players');
        if (btnClearRecentPlayers) {
            btnClearRecentPlayers.addEventListener('click', () => {
                saveRecentPlayers([]);
                renderFriendsScreen();
                showToast('Recent players cleared.');
            });
        }

        function renderFriendsScreen() {
            connectSocialClient();
            const data = loadSocialData();
            const recentListData = loadRecentPlayers();
            const invSec = document.getElementById('coop-invites-section');
            const invList = document.getElementById('coop-invites-list');
            const reqSec = document.getElementById('friend-requests-section');
            const reqList = document.getElementById('friend-requests-list');
            const frList = document.getElementById('friends-list');
            const recList = document.getElementById('recent-players-list');

            const fTabBtn = document.getElementById('ftab-btn-friends');
            const rTabBtn = document.getElementById('ftab-btn-requests');
            const pTabBtn = document.getElementById('ftab-btn-recent');
            if (fTabBtn) fTabBtn.textContent = `Friends (${data.friends.length})`;
            if (rTabBtn) rTabBtn.textContent = `Requests (${data.requests.length})`;
            if (pTabBtn) pTabBtn.textContent = `Recent Players (${recentListData.length})`;
            setFriendsSubtab(activeFriendsSubtab);

            if (invSec && invList) {
                invSec.classList.toggle('hidden', incomingCoopInvites.length === 0);
                invList.innerHTML = '';
                incomingCoopInvites.forEach(inv => {
                    hydrateFriendProfile(inv.fromKey, inv.fromName);
                    const fProf = getFriendProfileData(inv.fromKey, inv.fromName);
                    const row = document.createElement('div');
                    row.style.cssText = 'display:flex; justify-content:space-between; align-items:center; background:rgba(168,85,247,0.16); border:1px solid rgba(168,85,247,0.5); border-radius:10px; padding:10px 14px; gap:10px; flex-wrap:wrap;';
                    row.innerHTML = `<div style="display:flex; align-items:center; gap:10px;">${renderFriendAvatarHTML(fProf, 36)}<span style="color:#fff; font-weight:700;">${inv.fromName} invited you to Co-op!</span></div>`;
                    const btns = document.createElement('div');
                    btns.style.cssText = 'display:flex; gap:8px;';
                    const joinB = document.createElement('button');
                    joinB.className = 'username-submit-btn';
                    joinB.style.cssText = 'width:auto; margin:0; padding:6px 14px; font-size:0.85rem; background:linear-gradient(135deg, #00f5d4, #0ea5e9); color:#0b0e1c;';
                    joinB.textContent = 'Join Co-op';
                    joinB.onclick = () => joinCoopInvite(inv.roomId, inv.fromKey);
                    const disB = document.createElement('button');
                    disB.className = 'back-btn';
                    disB.style.cssText = 'padding:6px 10px; font-size:0.85rem;';
                    disB.textContent = 'Dismiss';
                    disB.onclick = () => {
                        const i = incomingCoopInvites.indexOf(inv);
                        if (i >= 0) incomingCoopInvites.splice(i, 1);
                        updateFriendsBadge();
                        renderFriendsScreen();
                    };
                    btns.append(joinB, disB);
                    row.appendChild(btns);
                    invList.appendChild(row);
                });
            }

            const reqHdr = document.getElementById('friend-requests-header');
            if (reqHdr) reqHdr.textContent = `Friend Requests (${data.requests.length})`;
            if (reqSec && reqList) {
                reqSec.classList.remove('hidden');
                reqList.innerHTML = '';
                if (data.requests.length === 0) {
                    reqList.innerHTML = '<div style="color:rgba(255,255,255,0.5); font-size:0.9rem; padding:4px 0;">No pending friend requests.</div>';
                }
                data.requests.forEach(r => {
                    hydrateFriendProfile(r.key, r.name);
                    const fProf = getFriendProfileData(r.key, r.name);
                    const row = document.createElement('div');
                    row.style.cssText = 'display:flex; justify-content:space-between; align-items:center; background:rgba(255,208,43,0.12); border:1px solid rgba(255,208,43,0.4); border-radius:10px; padding:10px 14px; gap:10px; flex-wrap:wrap;';
                    row.innerHTML = `<div style="display:flex; align-items:center; gap:10px;">${renderFriendAvatarHTML(fProf, 36)}<span style="color:#fff; font-weight:700;">${r.name}</span></div>`;
                    const btns = document.createElement('div');
                    btns.style.cssText = 'display:flex; gap:8px;';
                    const accB = document.createElement('button');
                    accB.className = 'username-submit-btn';
                    accB.style.cssText = 'width:auto; margin:0; padding:6px 14px; font-size:0.85rem;';
                    accB.textContent = 'Accept';
                    accB.onclick = () => acceptFriendRequest(r.key);
                    const decB = document.createElement('button');
                    decB.className = 'back-btn';
                    decB.style.cssText = 'padding:6px 10px; font-size:0.85rem;';
                    decB.textContent = 'Decline';
                    decB.onclick = () => declineFriendRequest(r.key);
                    btns.append(accB, decB);
                    row.appendChild(btns);
                    reqList.appendChild(row);
                });
            }

            if (frList) {
                frList.innerHTML = '';
                if (data.friends.length === 0) {
                    frList.innerHTML = '<div style="color:rgba(255,255,255,0.55); font-size:0.92rem; padding:12px 0;">No friends yet. Add a friend by their username above!</div>';
                } else {
                    const now = Date.now();
                    data.friends.forEach(f => {
                        hydrateFriendProfile(f.key, f.name);
                        const fProf = getFriendProfileData(f.key, f.name);
                        const pres = friendPresence[f.key];
                        const isOnline = pres && (now - pres.ts < 15000);
                        const statusText = isOnline ? pres.status : 'Offline';
                        const statusColor = isOnline ? '#00f5d4' : '#64748b';
                        const row = document.createElement('div');
                        row.style.cssText = 'display:flex; justify-content:space-between; align-items:center; background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.12); border-radius:10px; padding:10px 14px; flex-wrap:wrap; gap:10px;';
                        row.innerHTML = `<div style="display:flex; align-items:center; gap:12px;">
                            ${renderFriendAvatarHTML(fProf, 42, statusColor)}
                            <div>
                                <div style="color:#fff; font-weight:800; font-size:1rem;">${f.name}</div>
                                <div style="color:${statusColor}; font-size:0.78rem; font-weight:700;">● ${statusText}</div>
                            </div>
                        </div>`;
                        const btns = document.createElement('div');
                        btns.style.cssText = 'display:flex; gap:8px;';
                        const invB = document.createElement('button');
                        invB.className = 'username-submit-btn';
                        invB.style.cssText = 'width:auto; margin:0; padding:6px 14px; font-size:0.85rem; background:linear-gradient(135deg, #a855f7, #6366f1);';
                        invB.textContent = 'Invite to Co-op';
                        invB.onclick = () => inviteFriendToCoop(f.key, f.name);
                        const remB = document.createElement('button');
                        remB.className = 'back-btn';
                        remB.style.cssText = 'padding:6px 10px; font-size:0.85rem;';
                        remB.textContent = 'Remove';
                        remB.onclick = () => removeFriend(f.key);
                        btns.append(invB, remB);
                        row.appendChild(btns);
                        frList.appendChild(row);
                    });
                }
            }
            if (recList) {
                recList.innerHTML = '';
                if (recentListData.length === 0) {
                    recList.innerHTML = '<div style="color:rgba(255,255,255,0.55); font-size:0.92rem; padding:12px 0;">No recent players yet. Play an online match to see players you met!</div>';
                } else {
                    const friendKeys = new Set(data.friends.map(f => f.key));
                    const reqKeys = new Set(data.requests.map(r => r.key));
                    recentListData.forEach(rp => {
                        hydrateFriendProfile(rp.key, rp.name);
                        const fProf = getFriendProfileData(rp.key, rp.name);
                        const pres = friendPresence[rp.key];
                        const isOnline = pres && (Date.now() - pres.ts < 15000);
                        const statusColor = isOnline ? '#00f5d4' : '#64748b';
                        const row = document.createElement('div');
                        row.style.cssText = 'display:flex; justify-content:space-between; align-items:center; background:rgba(255,255,255,0.06); border:1px solid rgba(56,189,248,0.22); border-radius:10px; padding:10px 14px; flex-wrap:wrap; gap:10px;';
                        row.innerHTML = `<div style="display:flex; align-items:center; gap:12px;">
                            ${renderFriendAvatarHTML(fProf, 40, isOnline ? statusColor : '')}
                            <div>
                                <div style="color:#fff; font-weight:800; font-size:0.98rem;">${rp.name}</div>
                                <div style="color:#94a3b8; font-size:0.76rem; font-weight:700;">${rp.mode || 'Online Match'} &bull; ${formatTimeAgoShort(rp.ts)}</div>
                            </div>
                        </div>`;
                        const btns = document.createElement('div');
                        btns.style.cssText = 'display:flex; gap:8px; align-items:center;';
                        if (friendKeys.has(rp.key)) {
                            const tag = document.createElement('span');
                            tag.style.cssText = 'font-size:0.76rem; font-weight:900; color:#00f5d4; padding:4px 10px; border:1.5px solid #00f5d4;';
                            tag.textContent = '✓ Friends';
                            btns.appendChild(tag);
                        } else if (reqKeys.has(rp.key)) {
                            const accB = document.createElement('button');
                            accB.className = 'username-submit-btn';
                            accB.style.cssText = 'width:auto; margin:0; padding:6px 14px; font-size:0.82rem;';
                            accB.textContent = 'Accept Request';
                            accB.onclick = () => acceptFriendRequest(rp.key);
                            btns.appendChild(accB);
                        } else {
                            const addB = document.createElement('button');
                            addB.className = 'username-submit-btn';
                            addB.style.cssText = 'width:auto; margin:0; padding:6px 14px; font-size:0.82rem; background:linear-gradient(135deg, #00f5d4, #0ea5e9); color:#0b0e1c;';
                            addB.textContent = '+ Add Friend';
                            addB.onclick = () => sendFriendRequestByUsername(rp.name);
                            btns.appendChild(addB);
                        }
                        row.appendChild(btns);
                        recList.appendChild(row);
                    });
                }
            }
            updateFriendsBadge();
        }

        const btnSendFriendReq = document.getElementById('btn-send-friend-req');
        const friendAddInput = document.getElementById('friend-add-input');
        if (btnSendFriendReq) {
            btnSendFriendReq.addEventListener('click', async () => {
                if (!friendAddInput) return;
                const ok = await sendFriendRequestByUsername(friendAddInput.value);
                if (ok) friendAddInput.value = '';
            });
        }
        if (friendAddInput) {
            friendAddInput.addEventListener('keydown', async e => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    const ok = await sendFriendRequestByUsername(friendAddInput.value);
                    if (ok) friendAddInput.value = '';
                }
            });
        }
        const btnBannerAccept = document.getElementById('btn-coop-banner-accept');
        if (btnBannerAccept) {
            btnBannerAccept.addEventListener('click', () => {
                const banner = document.getElementById('coop-invite-banner');
                if (banner && banner.dataset.roomId) joinCoopInvite(banner.dataset.roomId, banner.dataset.fromKey);
            });
        }
        const btnBannerDismiss = document.getElementById('btn-coop-banner-dismiss');
        if (btnBannerDismiss) {
            btnBannerDismiss.addEventListener('click', () => {
                const banner = document.getElementById('coop-invite-banner');
                if (banner) banner.classList.add('hidden');
            });
        }
        function isOnlinePracticeHost() {
            if (currentMode !== 'Online Practice') return true;
            if (!mpConnected || typeof remotePlayers === 'undefined') return true;
            const now = Date.now();
            const ids = Object.keys(remotePlayers).filter(id => now - remotePlayers[id].lastSeen < 7000);
            for (let i = 0; i < ids.length; i++) {
                if (ids[i] < MY_CLIENT_ID) return false;
            }
            return true;
        }
        let mpLastAISync = 0;
        function publishAIState(force = false) {
            if (!mpClient || !mpConnected || currentMode !== 'Online Practice' || !isOnlinePracticeHost() || aiOpponents.length === 0) return;
            const now = Date.now();
            if (!force && now - mpLastAISync < 80) return;
            mpLastAISync = now;
            try {
                const bots = aiOpponents.map(b => ({
                    idx: b.idx,
                    x: Math.round(b.rig.root.position.x * 100) / 100,
                    y: Math.round(b.rig.root.position.y * 100) / 100,
                    z: Math.round(b.rig.root.position.z * 100) / 100,
                    vx: Math.round((b.netVx || 0) * 1000) / 1000,
                    vz: Math.round((b.netVz || 0) * 1000) / 1000,
                    ry: Math.round(b.rig.root.rotation.y * 1000) / 1000,
                    hp: Math.round(b.hp),
                    alive: !!b.alive
                }));
                mpClient.publish(`${getRoomPrefix()}/ai/state`, JSON.stringify({ id: MY_CLIENT_ID, bots }), { qos: 0 });
            } catch {}
        }
        let lastAIStateAt = 0;
        const MP_BROKERS = [
            'wss://broker.emqx.io:8084/mqtt',
            'wss://broker.hivemq.com:8884/mqtt'
        ];
        const REMOTE_SKINS = [
            [0x00e5ff, 0x006080, 0x0284c7],
            [0xff2a5f, 0x8a002b, 0xd91b4a],
            [0xc084fc, 0x581c87, 0x9333ea],
            [0x34d399, 0x065f46, 0x059669],
            [0xff9f1c, 0x9a3412, 0xea580c],
            [0xf472b6, 0x9d174d, 0xdb2777]
        ];
        let mpClient = null;
        let mpConnected = false;
        let mpSyncInterval = null;
        let mpFallbackTimer = null;
        let mpLastFullSync = 0;
        let mpLastIdleSent = 0;
        let myWorldVx = 0, myWorldVz = 0;
        let remotePlayers = {};

        function updateOnlineHUD(statusText = null) {
            const box = document.getElementById('hud-online-stats');
            if (!box) return;
            const isOnlineMode = isOnlineGameMode();
            box.classList.toggle('hidden', !isOnlineMode);
            if (!isOnlineMode) return;

            const statusEl = document.getElementById('hud-server-status');
            const countEl = document.getElementById('hud-online-count');
            if (statusEl && statusText !== null) {
                statusEl.textContent = statusText;
                statusEl.style.color = statusText === 'Live Global' ? '#00f5d4' : (statusText === 'Offline' ? '#ff6b81' : '#ffd02b');
            }
            if (countEl) {
                countEl.textContent = (1 + Object.keys(remotePlayers).length) + ' in arena';
            }
        }

        function createFloatingNameplate(nameText) {
            const group = new THREE.Group();
            group.position.set(0, 6.45, 0);

            // Name canvas texture
            const c = document.createElement('canvas');
            c.width = 256;
            c.height = 64;
            const ctx = c.getContext('2d');
            ctx.fillStyle = 'rgba(12, 14, 28, 0.82)';
            ctx.beginPath();
            ctx.roundRect(8, 8, 240, 48, 12);
            ctx.fill();
            ctx.strokeStyle = '#00f5d4';
            ctx.lineWidth = 4;
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 28px Segoe UI, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText((nameText || 'Fighter').slice(0, 16), 128, 33);

            const tex = new THREE.CanvasTexture(c);
            const namePlane = new THREE.Mesh(
                new THREE.PlaneGeometry(3.2, 0.78),
                new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })
            );
            namePlane.position.y = 0.48;

            const bg = new THREE.Mesh(
                new THREE.PlaneGeometry(2.3, 0.30),
                new THREE.MeshBasicMaterial({ color: 0x0c0e1c, side: THREE.DoubleSide })
            );
            const fill = new THREE.Mesh(
                new THREE.PlaneGeometry(2.14, 0.20),
                new THREE.MeshBasicMaterial({ color: 0x00f5d4, side: THREE.DoubleSide })
            );
            fill.position.z = 0.02;

            group.add(namePlane, bg, fill);
            return { group, fill, fillMat: fill.material, namePlane, tex };
        }

        function spawnRemoteMeleeVfx(rp, meleeTypeArg, colorHex, scaleMult = 1.0, comboStep = 0) {
            if (!scene || !rp || !rp.rig) return;
            const fxGroup = new THREE.Group();
            fxGroup.position.copy(rp.rig.root.position);
            fxGroup.position.y += 3.2;
            fxGroup.rotation.y = rp.rig.root.rotation.y;
            fxGroup.scale.setScalar(scaleMult);
            const mat = new THREE.MeshBasicMaterial({ color: colorHex || '#00f5d4', transparent: true, opacity: 0.9, side: THREE.DoubleSide });
            if (comboStep === 3) {
                const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.14, 8, 28), mat);
                ring.rotation.x = Math.PI / 2;
                fxGroup.add(ring);
                fxGroup.userData = { life: 1.0, type: 'spin', dir: 1 };
            } else if (meleeTypeArg === 'swing') {
                const arc = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.14, 8, 22, Math.PI * 0.9), mat);
                arc.rotation.x = Math.PI / 2;
                arc.rotation.z = Math.PI * 0.55;
                arc.position.z = -1.2;
                fxGroup.add(arc);
                fxGroup.userData = { life: 1.0, type: 'swing', dir: comboStep % 2 === 0 ? 1 : -1 };
            } else {
                const tip = new THREE.Mesh(new THREE.ConeGeometry(0.30, 1.7, 10), mat);
                tip.rotation.x = -Math.PI / 2;
                tip.position.set(0.35, 0, -3.5);
                fxGroup.add(tip);
                fxGroup.userData = { life: 1.0, type: 'stab' };
            }
            scene.add(fxGroup);
            meleeEffects.push(fxGroup);
        }

        function getOrCreateRemotePlayer(id, data) {
            let rp = remotePlayers[id];
            if (!rp && scene) {
                let hash = 0;
                for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) | 0;
                const skin = REMOTE_SKINS[Math.abs(hash) % REMOTE_SKINS.length];
                const rig = createStickmanRig(skin[0], skin[1], skin[2]);
                const equipped = data.equipped || { hats: 'hats-1', weapons: 'weapons-1', shirts: 'shirts-3', pants: 'pants-1' };
                applyLoadoutToRig(rig, equipped);
                rig.root.traverse(o => { if (o.isMesh) o.castShadow = false; });
                const nameplate = createFloatingNameplate(data.name || 'Fighter');
                rig.root.add(nameplate.group);
                rig.root.position.set(data.x || 0, data.y || 0, data.z || 0);
                scene.add(rig.root);

                rp = {
                    id,
                    name: data.name || 'Fighter',
                    rig,
                    nameplate,
                    equippedKey: JSON.stringify(equipped),
                    tx: data.x || 0,
                    ty: data.y || 0,
                    tz: data.z || 0,
                    vx: data.vx || 0,
                    vy: data.vy || 0,
                    vz: data.vz || 0,
                    try: data.ry || 0,
                    moving: false,
                    grounded: true,
                    hp: typeof data.hp === 'number' ? data.hp : playerMaxHP,
                    runPhase: 0,
                    meleeAnim: 0,
                    meleeType: 'swing',
                    meleeComboStep: 0,
                    lastPacketAt: Date.now(),
                    lastSeen: Date.now()
                };
                remotePlayers[id] = rp;
                if (typeof recordRecentPlayer === 'function') recordRecentPlayer(rp.name, currentMode);
                if (typeof ONLINE_FIXED_ARENA_MODES !== 'undefined' && ONLINE_FIXED_ARENA_MODES.has(currentMode)) {
                    const allIds = [MY_CLIENT_ID, ...Object.keys(remotePlayers)].sort();
                    if (allIds[0] === MY_CLIENT_ID && typeof broadcastMultiplayerEvent === 'function') {
                        broadcastMultiplayerEvent({ type: 'room_map', mapId: selectedArenaTheme }, 1);
                    }
                }
                updateOnlineHUD();
                showToast(`${rp.name} joined the arena!`);
            }
            return rp;
        }

        function removeRemotePlayer(id) {
            const rp = remotePlayers[id];
            if (!rp) return;
            if (scene && rp.rig && rp.rig.root) scene.remove(rp.rig.root);
            if (rp.nameplate && rp.nameplate.tex) rp.nameplate.tex.dispose();
            delete remotePlayers[id];
            updateOnlineHUD();
        }

        function clearAllRemotePlayers() {
            Object.keys(remotePlayers).forEach(removeRemotePlayer);
        }

        function broadcastMultiplayerEvent(evt, qosLevel = 0) {
            if (!mpClient || !mpConnected || !gameActive || !isOnlineGameMode()) return;
            try {
                evt.id = MY_CLIENT_ID;
                evt.name = playerState.username || 'Fighter';
                mpClient.publish(`${getRoomPrefix()}/event/${MY_CLIENT_ID}`, JSON.stringify(evt), { qos: qosLevel });
            } catch {}
        }

        function hitRemotePlayer(rp, dmg, kbX, kbZ, moveName = '') {
            if (!rp || currentMode === 'Online Practice') return;
            if (rp.koProtectUntil && Date.now() < rp.koProtectUntil) return;
            const resolvedMove = moveName || activeMoveLabel || (ITEM_BY_ID[playerState.equipped.weapons] || {}).name || 'KO';
            const hitPos = rp.rig.root.position.clone();
            hitPos.y += 3.2;

            // If remote player currently has Force Field active, show shield spark and do not drain HP
            if (rp.forceFieldUntil && Date.now() < rp.forceFieldUntil) {
                spawnImpactSparks(hitPos, '#38bdf8');
                playHitSfx(false);
                return;
            }

            spawnImpactSparks(hitPos, '#00f5d4');
            playHitSfx(false);
            matchDamageDealt += Math.round(dmg || 0);

            // Optimistically preview HP bar without guessing KO (victim confirms actual KO via player_ko!)
            const estHp = Math.max(1, rp.hp - dmg);
            const ratio = Math.max(0.02, Math.min(1, estHp / playerMaxHP));
            rp.nameplate.fill.scale.x = ratio;
            rp.nameplate.fill.position.x = -(1 - ratio) * 1.07;
            rp.nameplate.fillMat.color.setHex(ratio > 0.5 ? 0x00f5d4 : ratio > 0.25 ? 0xffd02b : 0xff2a5f);

            broadcastMultiplayerEvent({
                type: 'hit',
                targetId: rp.id,
                dmg,
                kbX,
                kbZ,
                attackerId: MY_CLIENT_ID,
                attackerName: playerState.username || 'Fighter',
                moveName: resolvedMove
            }, 1);
        }

        function connectToBroker(brokerIdx = 0) {
            if (typeof mqtt === 'undefined') {
                updateOnlineHUD('Offline');
                return;
            }
            if (mpClient) {
                try { mpClient.end(true); } catch {}
                mpClient = null;
            }
            clearTimeout(mpFallbackTimer);
            const url = MP_BROKERS[brokerIdx % MP_BROKERS.length];
            updateOnlineHUD('Connecting...');

            try {
                const client = mqtt.connect(url, {
                    clientId: MY_CLIENT_ID,
                    clean: true,
                    connectTimeout: 5000,
                    reconnectPeriod: 4000
                });
                mpClient = client;

                mpFallbackTimer = setTimeout(() => {
                    if (!mpConnected && brokerIdx + 1 < MP_BROKERS.length && gameActive && isOnlineGameMode()) {
                        connectToBroker(brokerIdx + 1);
                    }
                }, 5200);

                client.on('connect', () => {
                    if (mpClient !== client) return;
                    clearTimeout(mpFallbackTimer);
                    mpConnected = true;
                    updateOnlineHUD('Live Global');
                    const prefix = getRoomPrefix();
                    client.subscribe(`${prefix}/state/+`);
                    client.subscribe(`${prefix}/event/+`);
                    if (currentMode === 'Online Practice') client.subscribe(`${prefix}/ai/state`);
                    // Immediately publish presence
                    mpLastFullSync = 0;
                    publishMyState(true);
                    clearInterval(mpSyncInterval);
                    const isMobilePerf = (typeof isTouchDevice === 'function' && isTouchDevice());
                    mpSyncInterval = setInterval(() => {
                        publishMyState(false);
                        if (currentMode === 'Online Practice') publishAIState(false);
                    }, isMobilePerf ? 90 : 60);
                });

                client.on('message', (topic, payload) => {
                    if ((!gameActive && !spectating) || !isOnlineGameMode()) return;
                    try {
                        const msg = JSON.parse(payload.toString());
                        if (!msg || !msg.id || msg.id === MY_CLIENT_ID) return;

                        if (topic.endsWith('/ai/state') && currentMode === 'Online Practice' && !isOnlinePracticeHost()) {
                            lastAIStateAt = Date.now();
                            if (Array.isArray(msg.bots)) {
                                msg.bots.forEach(sb => {
                                    const bot = aiOpponents[sb.idx];
                                    if (!bot) return;
                                    bot.tx = sb.x;
                                    bot.ty = sb.y;
                                    bot.tz = sb.z;
                                    bot.netVx = typeof sb.vx === 'number' ? sb.vx : 0;
                                    bot.netVz = typeof sb.vz === 'number' ? sb.vz : 0;
                                    bot.lastPktAt = lastAIStateAt;
                                    bot.try = sb.ry;
                                    bot.hp = sb.hp;
                                    bot.alive = !!sb.alive;
                                    bot.rig.root.visible = bot.alive;
                                });
                            }
                            return;
                        }

                        if (topic.includes('/state/')) {
                            const rp = getOrCreateRemotePlayer(msg.id, msg);
                            if (!rp) return;
                            rp.tx = typeof msg.x === 'number' ? msg.x : rp.tx;
                            rp.ty = typeof msg.y === 'number' ? msg.y : rp.ty;
                            rp.tz = typeof msg.z === 'number' ? msg.z : rp.tz;
                            rp.vx = typeof msg.vx === 'number' ? msg.vx : 0;
                            rp.vy = typeof msg.vy === 'number' ? msg.vy : 0;
                            rp.vz = typeof msg.vz === 'number' ? msg.vz : 0;
                            rp.try = typeof msg.ry === 'number' ? msg.ry : rp.try;
                            rp.moving = !!msg.moving;
                            rp.grounded = msg.grounded !== false;
                            const prevHp = rp.hp;
                            rp.hp = typeof msg.hp === 'number' ? msg.hp : rp.hp;
                            rp.lastPacketAt = Date.now();
                            rp.lastSeen = Date.now();
                            // Update HP bar only when HP changed
                            if (rp.hp !== prevHp) {
                                const ratio = Math.max(0, Math.min(1, rp.hp / playerMaxHP));
                                rp.nameplate.fill.scale.x = Math.max(0.001, ratio);
                                rp.nameplate.fill.position.x = -(1 - ratio) * 1.07;
                                rp.nameplate.fillMat.color.setHex(ratio > 0.5 ? 0x00f5d4 : ratio > 0.25 ? 0xffd02b : 0xff2a5f);
                            }
                            // Sync loadout changes if any
                            if (msg.equipped) {
                                const key = JSON.stringify(msg.equipped);
                                if (key !== rp.equippedKey) {
                                    rp.equippedKey = key;
                                    applyLoadoutToRig(rp.rig, msg.equipped);
                                }
                            }
                        } else if (topic.includes('/event/')) {
                            if (msg.type === 'leave') {
                                removeRemotePlayer(msg.id);
                            } else if (msg.type === 'respawn') {
                                const rp = remotePlayers[msg.id];
                                if (rp) {
                                    rp.tx = typeof msg.x === 'number' ? msg.x : rp.tx;
                                    rp.ty = 0;
                                    rp.tz = typeof msg.z === 'number' ? msg.z : rp.tz;
                                    rp.vx = 0; rp.vy = 0; rp.vz = 0;
                                    rp.hp = playerMaxHP;
                                    rp.koProtectUntil = Date.now() + 1500;
                                    rp.rig.root.position.set(rp.tx, 0, rp.tz);
                                }
                            } else if (msg.type === 'melee') {
                                const rp = remotePlayers[msg.id];
                                if (rp) {
                                    rp.meleeAnim = 1.0;
                                    rp.meleeType = msg.meleeType || 'swing';
                                    rp.meleeComboStep = msg.comboStep || 0;
                                    spawnRemoteMeleeVfx(rp, rp.meleeType, msg.color, msg.scale || 1.0, rp.meleeComboStep);
                                }
                            } else if (msg.type === 'ai_melee_hit' && currentMode === 'Online Practice') {
                                if (msg.targetId === MY_CLIENT_ID && gameActive) {
                                    damagePlayer(msg.dmg || 12, msg.botName || 'Bot');
                                }
                            } else if (msg.type === 'ai_shoot' && currentMode === 'Online Practice' && !isOnlinePracticeHost() && scene) {
                                if (!window._sharedBoltGeo) window._sharedBoltGeo = new THREE.SphereGeometry(0.26, 8, 8);
                                const boltMat = new THREE.MeshBasicMaterial({ color: msg.color || 0xff2a5f });
                                const bolt = addAnimeOutline(new THREE.Mesh(window._sharedBoltGeo, boltMat), 1.22);
                                bolt.scale.set(0.85, 0.85, 2.0);
                                bolt.position.set(msg.x, msg.y, msg.z);
                                bolt.lookAt(msg.x + msg.vx, msg.y + msg.vy, msg.z + msg.vz);
                                bolt.userData = {
                                    vx: msg.vx, vy: msg.vy, vz: msg.vz,
                                    color: msg.color || 0xff2a5f,
                                    fromAI: true,
                                    dmg: msg.dmg || 10,
                                    life: 95
                                };
                                scene.add(bolt);
                                projectiles.push(bolt);
                            } else if (msg.type === 'ai_hit' && currentMode === 'Online Practice' && isOnlinePracticeHost()) {
                                const bot = aiOpponents[msg.botIdx];
                                if (bot) damageAIOpponent(bot, msg.dmg || 20, msg.kbX || 0, msg.kbZ || 0, true, msg.moveName || 'Strike', msg.name || 'Teammate');
                            } else if (msg.type === 'ai_ko' && currentMode === 'Online Practice' && !isOnlinePracticeHost()) {
                                practiceKOs++;
                                updatePracticeHUD();
                                showToast(`Team KO! ${msg.botName || 'Bot'}`);
                            } else if (msg.type === 'shoot' && scene) {
                                if (!window._sharedBoltGeo) window._sharedBoltGeo = new THREE.SphereGeometry(0.26, 8, 8);
                                const boltMat = new THREE.MeshBasicMaterial({ color: msg.color || '#ff2a5f' });
                                const bolt = addAnimeOutline(new THREE.Mesh(window._sharedBoltGeo, boltMat), 1.22);
                                const sz = (msg.size || 0.26) / 0.26;
                                bolt.scale.set(0.85 * sz, 0.85 * sz, (msg.beamStretch || 2.0) * sz);
                                bolt.position.set(msg.x, msg.y, msg.z);
                                bolt.lookAt(msg.x + msg.vx, msg.y + msg.vy, msg.z + msg.vz);
                                bolt.userData = {
                                    vx: msg.vx, vy: msg.vy, vz: msg.vz,
                                    color: msg.color || '#ff2a5f',
                                    explosive: !!msg.explosive,
                                    dmg: 14,
                                    fromRemote: true,
                                    attackerName: msg.name || 'Rival',
                                    life: 85
                                };
                                scene.add(bolt);
                                projectiles.push(bolt);
                            } else if (msg.type === 'hit' && msg.targetId === MY_CLIENT_ID) {
                                damagePlayer(msg.dmg || 15, msg.attackerName || 'Rival', msg.moveName || 'Attack', msg.attackerId || msg.id || '');
                                if (gameRig) {
                                    gameRig.root.position.x = Math.max(-145, Math.min(145, gameRig.root.position.x + (msg.kbX || 0) * 1.1));
                                    gameRig.root.position.z = Math.max(-145, Math.min(145, gameRig.root.position.z + (msg.kbZ || 0) * 1.1));
                                }
                            } else if (msg.type === 'player_ko') {
                                const victimRp = remotePlayers[msg.victimId];
                                if (victimRp) {
                                    victimRp.hp = playerMaxHP;
                                    victimRp.koProtectUntil = Date.now() + 1500;
                                    victimRp.nameplate.fill.scale.x = 1;
                                    victimRp.nameplate.fill.position.x = 0;
                                    victimRp.nameplate.fillMat.color.setHex(0x00f5d4);
                                }
                                if (msg.killerId === MY_CLIENT_ID && msg.victimId !== MY_CLIENT_ID) {
                                    practiceKOs++;
                                    registerKillstreakKO();
                                    if (killstreakCount === 3 && typeof trackQuestProgress === 'function') trackQuestProgress('streaks', 1);
                                    addUltimateCharge(10);
                                    awardXP(30);
                                    if (typeof recordWeaponMasteryKO === 'function') recordWeaponMasteryKO(playerState.equipped.weapons);
                                    if (currentMode === 'Team Deathmatch') {
                                        if (modeState.myTeam === 'red') modeState.redScore++;
                                        else modeState.blueScore++;
                                        broadcastMultiplayerEvent({ type: 'tdm_score', blue: modeState.blueScore, red: modeState.redScore }, 1);
                                        updateModeObjectiveHUD();
                                        const myScore = modeState.myTeam === 'red' ? modeState.redScore : modeState.blueScore;
                                        if (myScore >= 15) {
                                            showMatchSummary(`${modeState.myTeam.toUpperCase()} TEAM WINS!`, true);
                                            return;
                                        }
                                    }
                                    updatePracticeHUD();
                                    playHitSfx(true);
                                    if (typeof pushKillfeed === 'function') pushKillfeed(playerState.username || 'You', msg.victimName || 'Rival', msg.moveName || 'KO');
                                    if (killstreakCount >= 2) {
                                        const streakName = killstreakCount >= 8 ? 'UNSTOPPABLE' : killstreakCount >= 5 ? 'RAMPAGE' : killstreakCount === 4 ? 'QUAD KILL' : killstreakCount === 3 ? 'TRIPLE KILL' : 'DOUBLE KILL';
                                        showToast(`${streakName}! (${killstreakCount}x in 10s)`);
                                    } else {
                                        showToast(`KO! ${msg.victimName || 'Rival'}`);
                                    }
                                } else if (msg.killerId && msg.victimId !== MY_CLIENT_ID && typeof pushKillfeed === 'function') {
                                    pushKillfeed(msg.killerName || 'Rival', msg.victimName || 'Rival', msg.moveName || 'KO');
                                }
                            } else if (msg.type === 'room_map' && msg.mapId && typeof ARENA_THEMES !== 'undefined' && ARENA_THEMES[msg.mapId]) {
                                if (typeof ONLINE_FIXED_ARENA_MODES !== 'undefined' && ONLINE_FIXED_ARENA_MODES.has(currentMode) && selectedArenaTheme !== msg.mapId) {
                                    applyArenaTheme(msg.mapId);
                                    const mapNames = { dojo: 'Neon Dojo', cyber: 'Cyber Rooftop', lava: 'Lava Pit', sky: 'Sky Temple' };
                                    showToast(`Arena: ${mapNames[msg.mapId] || msg.mapId}`);
                                }
                            } else if (msg.type === 'shockwave' && scene) {
                                if (typeof spawnSpecialShockwave === 'function') {
                                    spawnSpecialShockwave(new THREE.Vector3(msg.x || 0, msg.y || 0, msg.z || 0), msg.color || '#00f5d4', msg.radius || 8.0, true);
                                }
                            } else if (msg.type === 'skybeam' && scene) {
                                if (typeof spawnUltSkyBeam === 'function') {
                                    spawnUltSkyBeam(new THREE.Vector3(msg.x || 0, msg.y || 0, msg.z || 0), msg.col1 || '#ffd02b', msg.col2 || '#ffffff', msg.radius || 3.6, msg.height || 88, msg.life || 1.1, true);
                                }
                            } else if (msg.type === 'forcefield' && scene) {
                                const rp = remotePlayers[msg.id];
                                if (rp && rp.rig && rp.rig.root && typeof createForceFieldMesh === 'function') {
                                    if (!rp.forceFieldMesh) {
                                        rp.forceFieldMesh = createForceFieldMesh();
                                        rp.rig.root.add(rp.forceFieldMesh);
                                    }
                                    rp.forceFieldMesh.visible = true;
                                    rp.forceFieldUntil = Date.now() + (msg.duration || 5000);
                                }
                            } else if (msg.type === 'special_fx' && scene) {
                                const rp = remotePlayers[msg.id];
                                const castPos = new THREE.Vector3(msg.x || 0, msg.y || 0, msg.z || 0);
                                const tz = new THREE.Vector3(msg.tx || castPos.x, 0, msg.tz || castPos.z);
                                const c1 = msg.col1 || '#00f5d4';
                                const c2 = msg.col2 || '#ffd02b';
                                if (typeof spawnFloatingDmg === 'function') {
                                    const label = msg.kind === 'ultimate'
                                        ? `★ ${msg.moveName || 'ULTIMATE'}!`
                                        : `${(msg.slot || 'Q').toUpperCase()}: ${msg.moveName || 'Special'}`;
                                    spawnFloatingDmg(new THREE.Vector3(castPos.x, castPos.y + 6.4, castPos.z), label, msg.kind === 'ultimate', c2);
                                }
                                if (msg.kind === 'ultimate') {
                                    if (typeof playUltimateSfx === 'function') playUltimateSfx();
                                    if (typeof spawnUltimateCastAura === 'function') spawnUltimateCastAura(castPos, c1, c2);
                                    if (msg.style === 'katana') {
                                        const dome = new THREE.Group();
                                        dome.position.set(tz.x, 5.2, tz.z);
                                        for (let i = 0; i < 16; i++) {
                                            const pl = new THREE.Mesh(new THREE.TorusGeometry(13.0, 0.16, 8, 32), new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? c1 : '#ffffff', transparent: true, opacity: 0.9 }));
                                            pl.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
                                            dome.add(pl);
                                        }
                                        dome.userData = { life: 1.6, type: 'spin', dir: 2.5 };
                                        scene.add(dome); meleeEffects.push(dome);
                                    } else if (msg.style === 'buster') {
                                        const sw = new THREE.Group();
                                        const bl = new THREE.Mesh(new THREE.BoxGeometry(5.2, 30, 1.1), new THREE.MeshBasicMaterial({ color: c1, transparent: true, opacity: 0.9 }));
                                        bl.position.y = 15;
                                        const gd = new THREE.Mesh(new THREE.BoxGeometry(12.0, 2.0, 2.4), new THREE.MeshBasicMaterial({ color: c2 }));
                                        gd.position.y = 30.5;
                                        sw.add(bl, gd); sw.position.set(tz.x, 0, tz.z);
                                        sw.userData = { life: 1.8, type: 'overhead' };
                                        scene.add(sw); meleeEffects.push(sw);
                                    } else if (msg.style === 'scythe') {
                                        const bh = new THREE.Group();
                                        bh.position.set(tz.x, 5.0, tz.z);
                                        bh.add(new THREE.Mesh(new THREE.SphereGeometry(5.0, 20, 16), new THREE.MeshBasicMaterial({ color: 0x05010a })));
                                        const r1 = new THREE.Mesh(new THREE.TorusGeometry(7.8, 0.55, 8, 28), new THREE.MeshBasicMaterial({ color: c1, transparent: true, opacity: 0.9 }));
                                        r1.rotation.x = Math.PI / 2.4; bh.add(r1);
                                        bh.userData = { life: 2.0, type: 'spin', dir: 2.2 };
                                        scene.add(bh); meleeEffects.push(bh);
                                    } else if (msg.style === 'rpg') {
                                        const cl = new THREE.Group();
                                        cl.position.set(tz.x, 0, tz.z);
                                        const st = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 7.2, 28, 16), new THREE.MeshBasicMaterial({ color: c1, transparent: true, opacity: 0.85 }));
                                        st.position.y = 14;
                                        const cp = new THREE.Mesh(new THREE.SphereGeometry(15.5, 20, 16), new THREE.MeshBasicMaterial({ color: c2, transparent: true, opacity: 0.88 }));
                                        cp.scale.set(1.3, 0.65, 1.3); cp.position.y = 28;
                                        cl.add(st, cp); cl.userData = { life: 2.2, type: 'stab' };
                                        scene.add(cl); meleeEffects.push(cl);
                                    } else if (msg.style === 'railgun') {
                                        const orig = new THREE.Vector3(castPos.x, castPos.y + 3.2, castPos.z);
                                        const dir = new THREE.Vector3(msg.dx || 0, msg.dy || 0, msg.dz || -1).normalize();
                                        const endP = orig.clone().addScaledVector(dir, 165);
                                        const midP = orig.clone().addScaledVector(dir, 82.5);
                                        const bg = new THREE.Group();
                                        bg.position.copy(midP); bg.lookAt(endP);
                                        const out = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 165, 16, 1, true), new THREE.MeshBasicMaterial({ color: c1, transparent: true, opacity: 0.88, side: THREE.DoubleSide }));
                                        out.rotation.x = Math.PI / 2;
                                        const cor = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 165, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
                                        cor.rotation.x = Math.PI / 2;
                                        bg.add(out, cor); bg.userData = { life: 1.8, type: 'stab' };
                                        scene.add(bg); meleeEffects.push(bg);
                                    } else if (msg.style === 'wizstaff' || msg.style === 'trident' || msg.style === 'bowblaster') {
                                        const ringGrp = new THREE.Group();
                                        ringGrp.position.set(tz.x, msg.style === 'trident' ? 1.0 : 26, tz.z);
                                        [9, 15, 21].forEach((rad, idx) => {
                                            const rg = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.5, 8, 32), new THREE.MeshBasicMaterial({ color: idx % 2 === 0 ? c1 : c2, transparent: true, opacity: 0.9 }));
                                            rg.rotation.x = Math.PI / 2; ringGrp.add(rg);
                                        });
                                        ringGrp.userData = { life: 2.2, type: 'spin', dir: 2.0 };
                                        scene.add(ringGrp); meleeEffects.push(ringGrp);
                                    } else if (msg.style === 'bostaff') {
                                        const stf = new THREE.Group();
                                        stf.position.set(castPos.x, castPos.y + 2.6, castPos.z);
                                        const pl = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 62, 14), new THREE.MeshBasicMaterial({ color: c2 }));
                                        pl.rotation.z = Math.PI / 2; stf.add(pl);
                                        stf.userData = { life: 1.9, type: 'spin', dir: 3.0 };
                                        scene.add(stf); meleeEffects.push(stf);
                                    }
                                    if (rp) rp.meleeAnim = 1.0;
                                } else {
                                    if (typeof playSpecialSfx === 'function') playSpecialSfx();
                                    spawnImpactSparks(new THREE.Vector3(castPos.x, castPos.y + 3.0, castPos.z), c1);
                                    if (rp) {
                                        rp.meleeAnim = 1.0;
                                        spawnRemoteMeleeVfx(rp, 'swing', c1, 1.45, 3);
                                    }
                                }
                            }
                        }
                    } catch {}
                });

                client.on('offline', () => {
                    if (mpClient === client) {
                        mpConnected = false;
                        updateOnlineHUD('Reconnecting...');
                    }
                });
            } catch {
                updateOnlineHUD('Offline');
            }
        }

        function publishMyState(force = false) {
            if (!mpClient || !mpConnected || !gameActive || !isOnlineGameMode() || !gameRig) return;
            const now = Date.now();
            const isActiveMove = moveForward || moveBackward || moveLeft || moveRight || Math.hypot(joyX, joyY) > 0.1 || !isGrounded || !!activeDash;
            if (!force && !isActiveMove && now - mpLastIdleSent < 220) return;
            mpLastIdleSent = now;

            const p = gameRig.root.position;
            const payload = {
                id: MY_CLIENT_ID,
                name: playerState.username || 'Fighter',
                x: Math.round(p.x * 100) / 100,
                y: Math.round(p.y * 100) / 100,
                z: Math.round(p.z * 100) / 100,
                vx: Math.round(myWorldVx * 1000) / 1000,
                vy: Math.round(velocityY * 1000) / 1000,
                vz: Math.round(myWorldVz * 1000) / 1000,
                ry: Math.round(gameRig.root.rotation.y * 1000) / 1000,
                moving: isActiveMove,
                grounded: isGrounded,
                hp: Math.round(playerHP),
                lives: playerLives
            };
            if (force || now - mpLastFullSync > 8000) {
                mpLastFullSync = now;
                payload.equipped = playerState.equipped;
            }
            try {
                mpClient.publish(`${getRoomPrefix()}/state/${MY_CLIENT_ID}`, JSON.stringify(payload), { qos: 0 });
            } catch {}
        }

        function joinGlobalOnlineServer() {
            clearAllRemotePlayers();
            updateOnlineHUD('Connecting...');
            connectToBroker(0);
        }

        function leaveGlobalOnlineServer() {
            clearInterval(mpSyncInterval);
            clearTimeout(mpFallbackTimer);
            mpSyncInterval = null;
            if (mpClient && mpConnected) {
                try {
                    mpClient.publish(`${getRoomPrefix()}/event/${MY_CLIENT_ID}`, JSON.stringify({ type: 'leave', id: MY_CLIENT_ID }), { qos: 0 });
                } catch {}
            }
            if (mpClient) {
                try { mpClient.end(true); } catch {}
                mpClient = null;
            }
            mpConnected = false;
            clearAllRemotePlayers();
            const box = document.getElementById('hud-online-stats');
            if (box) box.classList.add('hidden');
        }

        window.addEventListener('beforeunload', leaveGlobalOnlineServer);

        function updateRemotePlayers() {
            if ((!gameActive && !spectating) || !isOnlineGameMode()) return;
            const now = Date.now();

            Object.keys(remotePlayers).forEach(id => {
                const rp = remotePlayers[id];
                if (now - rp.lastSeen > 7000) {
                    removeRemotePlayer(id);
                    return;
                }
                const root = rp.rig.root;
                const prevX = root.position.x;
                const prevZ = root.position.z;

                // Dead-reckoning prediction between packets (up to 280ms) so movement is 60fps smooth!
                const pktAge = now - rp.lastPacketAt;
                if (pktAge < 280) {
                    const damp = pktAge > 160 ? 0.92 : 1.0;
                    rp.tx = Math.max(-145, Math.min(145, rp.tx + rp.vx * damp));
                    rp.tz = Math.max(-145, Math.min(145, rp.tz + rp.vz * damp));
                    if (!rp.grounded) {
                        rp.vy -= 0.026;
                        rp.ty = Math.max(0, rp.ty + rp.vy);
                    }
                }

                const gap = Math.hypot(rp.tx - root.position.x, rp.tz - root.position.z);
                if (gap > 18) {
                    // Instant snap on respawn or blink strike
                    root.position.set(rp.tx, rp.ty, rp.tz);
                } else {
                    root.position.x += (rp.tx - root.position.x) * 0.24;
                    root.position.y += (rp.ty - root.position.y) * 0.24;
                    root.position.z += (rp.tz - root.position.z) * 0.24;
                }

                let diff = rp.try - root.rotation.y;
                while (diff > Math.PI) diff -= Math.PI * 2;
                while (diff < -Math.PI) diff += Math.PI * 2;
                root.rotation.y += diff * 0.42;

                if (camera && rp.nameplate && rp.nameplate.group) {
                    rp.nameplate.group.lookAt(camera.position);
                }

                const distMoved = Math.hypot(root.position.x - prevX, root.position.z - prevZ);
                if ((rp.moving || distMoved > 0.03) && rp.grounded) {
                    rp.runPhase += Math.max(distMoved, 0.18) / 2.2;
                    const ls = Math.sin(rp.runPhase), lc = Math.cos(rp.runPhase);
                    const rs = -ls, rc = -lc;
                    rp.rig.leftLeg.rotation.x = ls * 0.95;
                    rp.rig.rightLeg.rotation.x = rs * 0.95;
                    rp.rig.leftKnee.rotation.x = -(0.06 + Math.max(0, lc) * 1.1);
                    rp.rig.rightKnee.rotation.x = -(0.06 + Math.max(0, rc) * 1.1);
                    rp.rig.leftArm.rotation.x = -ls * 0.95;
                    rp.rig.leftElbow.rotation.x = 0.85;
                } else if (!rp.grounded) {
                    rp.rig.leftLeg.rotation.x = 0.60;
                    rp.rig.rightLeg.rotation.x = 0.25;
                    rp.rig.leftKnee.rotation.x = -1.10;
                    rp.rig.rightKnee.rotation.x = -0.80;
                } else {
                    rp.rig.leftLeg.rotation.x *= 0.85;
                    rp.rig.rightLeg.rotation.x *= 0.85;
                    rp.rig.leftKnee.rotation.x *= 0.85;
                    rp.rig.rightKnee.rotation.x *= 0.85;
                }

                if (rp.meleeAnim > 0.01) {
                    rp.meleeAnim = Math.max(0, rp.meleeAnim - 0.085);
                    const t = 1 - rp.meleeAnim;
                    const s = Math.sin(t * Math.PI);
                    if (rp.meleeComboStep === 3) {
                        rp.rig.rightArm.rotation.x = 1.45;
                        rp.rig.rightArm.rotation.y = 1.1;
                        rp.rig.body.rotation.y = t * Math.PI * 2;
                    } else if (rp.meleeType === 'swing') {
                        rp.rig.rightArm.rotation.x = 1.45;
                        rp.rig.rightArm.rotation.y = (-1.5 + t * 3.0) * (rp.meleeComboStep % 2 === 0 ? 1 : -1);
                        rp.rig.rightElbow.rotation.x = 0.25;
                    } else {
                        rp.rig.rightArm.rotation.x = 0.45 + s * 1.15;
                        rp.rig.rightElbow.rotation.x = 1.2 - s * 1.1;
                    }
                } else {
                    rp.meleeAnim = 0;
                    rp.rig.rightArm.rotation.x = 0.35;
                    rp.rig.rightArm.rotation.y *= 0.85;
                    rp.rig.rightElbow.rotation.x = 1.2;
                    rp.rig.body.rotation.y *= 0.85;
                }
            });
        }

