        // ============================================================
        // 6B. REAL-TIME GLOBAL ONLINE MULTIPLAYER (PLAY NOW! SERVER)
        // ============================================================
        const MY_CLIENT_ID = 'sr_' + Math.random().toString(36).slice(2, 9) + '_' + Date.now().toString(36);
        const MP_ROOM_PREFIX = 'stickman-rivals/global-arena-v1';
        let activeCoopRoomId = null;
        function isOnlineGameMode() {
            return currentMode === 'Quick Match'
                || currentMode === 'Online Practice'
                || currentMode === 'Team Deathmatch'
                || currentMode === 'Capture the Flag'
                || currentMode === 'King of the Hill';
        }
        let privateRoomCode = '';
        const privRoomInp = document.getElementById('private-room-input');
        const btnGenRoom = document.getElementById('btn-gen-room-code');
        const btnClrRoom = document.getElementById('btn-clear-room-code');
        if (privRoomInp) {
            privRoomInp.addEventListener('input', () => {
                privateRoomCode = privRoomInp.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4);
                privRoomInp.value = privateRoomCode;
            });
        }
        if (btnGenRoom) {
            btnGenRoom.addEventListener('click', () => {
                const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
                let code = '';
                for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
                privateRoomCode = code;
                if (privRoomInp) privRoomInp.value = code;
                showToast(`Private Room Code: ${code} — share with friends!`);
            });
        }
        if (btnClrRoom) {
            btnClrRoom.addEventListener('click', () => {
                privateRoomCode = '';
                if (privRoomInp) privRoomInp.value = '';
                showToast('Switched to Public Matchmaking');
            });
        }

        function pushKillfeed(killer, victim, weaponName = '') {
            const kf = document.getElementById('killfeed');
            if (!kf) return;
            const item = document.createElement('div');
            item.className = 'kf-item';
            item.innerHTML = `<span style="color:#00f5d4;">${killer}</span> <span style="color:#ffd02b;">[${weaponName || 'KO'}]</span> <span style="color:#ff6b81;">${victim}</span>`;
            kf.appendChild(item);
            while (kf.children.length > 5) kf.removeChild(kf.firstChild);
            setTimeout(() => { if (item.parentNode) item.parentNode.removeChild(item); }, 4500);
        }

        function renderScoreboard() {
            const tbody = document.getElementById('scoreboard-tbody');
            const lbl = document.getElementById('scoreboard-room-label');
            if (!tbody) return;
            if (lbl) lbl.textContent = privateRoomCode ? `PRIVATE ROOM: ${privateRoomCode}` : `${currentMode.toUpperCase()} • PUBLIC`;
            const rows = [{ name: (playerState.username || 'You') + ' (You)', role: 'Player', kos: practiceKOs, dmg: Math.round(matchDamageDealt), isMe: true }];
            if (typeof remotePlayers !== 'undefined') {
                Object.values(remotePlayers).forEach(rp => {
                    rows.push({ name: rp.name || 'Fighter', role: 'Online', kos: '—', dmg: '—', isMe: false });
                });
            }
            aiOpponents.forEach(bot => {
                rows.push({ name: bot.name, role: bot.isBoss ? 'BOSS' : 'Bot', kos: '—', dmg: `${Math.round(bot.hp)}/${bot.maxHp} HP`, isMe: false });
            });
            tbody.innerHTML = rows.map(r => `<tr style="color:${r.isMe ? '#ffd02b' : '#e2e8f0'};"><td>${r.name}</td><td>${r.role}</td><td>${r.kos}</td><td>${r.dmg}</td></tr>`).join('');
        }

        function updateMinimap() {
            const wrap = document.getElementById('minimap-wrap');
            const cv = document.getElementById('minimap-canvas');
            if (!wrap || !cv) return;
            wrap.classList.toggle('hidden', !gameActive);
            if (!gameActive || !gameRig) return;
            const ctx = cv.getContext('2d');
            const w = cv.width, h = cv.height, cx = w / 2, cy = h / 2;
            const scale = 0.58; // radar radius ~110 world units
            ctx.clearRect(0, 0, w, h);
            // Subtle radar rings
            ctx.strokeStyle = 'rgba(0, 245, 212, 0.22)';
            ctx.lineWidth = 1;
            [24, 48].forEach(r => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); });
            const pp = gameRig.root.position;
            const yaw = gameRig.root.rotation.y;
            const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
            const toRadar = (wx, wz) => {
                const dx = wx - pp.x, dz = wz - pp.z;
                const rx = (dx * cosY - dz * sinY) * scale;
                const ry = (dx * sinY + dz * cosY) * scale;
                const d = Math.hypot(rx, ry);
                const maxR = cx - 8;
                if (d > maxR) return [cx + (rx / d) * maxR, cy + (ry / d) * maxR];
                return [cx + rx, cy + ry];
            };
            // Health chests (green)
            if (typeof healthChests !== 'undefined') {
                ctx.fillStyle = '#22c55e';
                healthChests.forEach(ch => {
                    if (!ch.ready) return;
                    const [rx, ry] = toRadar(ch.x, ch.z);
                    ctx.fillRect(rx - 2, ry - 2, 4, 4);
                });
            }
            // Explosive barrels (orange)
            if (typeof arenaBarrels !== 'undefined') {
                ctx.fillStyle = '#ff6b2b';
                arenaBarrels.forEach(br => {
                    if (!br.alive) return;
                    const [rx, ry] = toRadar(br.pos.x, br.pos.z);
                    ctx.beginPath(); ctx.arc(rx, ry, 2.5, 0, Math.PI * 2); ctx.fill();
                });
            }
            // Mode objectives (CTF Flags / KotH Hill)
            if (currentMode === 'Capture the Flag') {
                const [bx, by] = toRadar(0, 82);
                ctx.fillStyle = '#38bdf8'; ctx.fillRect(bx - 4, by - 4, 8, 8);
                const [rx, ry] = toRadar(0, -82);
                ctx.fillStyle = '#ff2a5f'; ctx.fillRect(rx - 4, ry - 4, 8, 8);
            } else if (currentMode === 'King of the Hill') {
                const [hx, hy] = toRadar(0, 0);
                ctx.strokeStyle = '#ffd02b'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(hx, hy, 9, 0, Math.PI * 2); ctx.stroke();
            }
            // Bots (red / gold boss)
            aiOpponents.forEach(bot => {
                if (!bot.alive) return;
                const [rx, ry] = toRadar(bot.rig.root.position.x, bot.rig.root.position.z);
                ctx.fillStyle = bot.isBoss ? '#ffd02b' : '#ff2a5f';
                ctx.beginPath(); ctx.arc(rx, ry, bot.isBoss ? 4.5 : 3.2, 0, Math.PI * 2); ctx.fill();
            });
            // Remote online players (cyan)
            if (typeof remotePlayers !== 'undefined') {
                ctx.fillStyle = '#38bdf8';
                Object.values(remotePlayers).forEach(rp => {
                    if (!rp.rig || !rp.rig.root) return;
                    const [rx, ry] = toRadar(rp.rig.root.position.x, rp.rig.root.position.z);
                    ctx.beginPath(); ctx.arc(rx, ry, 3.8, 0, Math.PI * 2); ctx.fill();
                });
            }
            // Player center chevron pointing up (forward)
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.moveTo(cx, cy - 6); ctx.lineTo(cx - 4.5, cy + 4.5); ctx.lineTo(cx + 4.5, cy + 4.5);
            ctx.closePath(); ctx.fill();
        }

        function getRoomPrefix() {
            const slug = currentMode.toLowerCase().replace(/[^a-z0-9]+/g, '-');
            if (privateRoomCode && privateRoomCode.length > 0) {
                return `stickman-rivals/private-${privateRoomCode}-${slug}`;
            }
            if (currentMode === 'Online Practice') {
                return activeCoopRoomId ? `stickman-rivals/coop-room-${activeCoopRoomId}` : 'stickman-rivals/online-practice-v1';
            }
            if (currentMode === 'Team Deathmatch') return 'stickman-rivals/tdm-v1';
            if (currentMode === 'Capture the Flag') return 'stickman-rivals/ctf-v1';
            if (currentMode === 'King of the Hill') return 'stickman-rivals/koth-v1';
            return MP_ROOM_PREFIX;
        }

