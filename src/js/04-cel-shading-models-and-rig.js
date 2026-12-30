        // ============================================================
        // 4. ANIME CEL-SHADING HELPERS & SHARED 3D STICKMAN RIG
        // ============================================================
        let _toonGradientMap = null;
        let _inkOutlineMat = null;
        let _inkEdgeMat = null;

        function getToonGradientMap() {
            if (_toonGradientMap) return _toonGradientMap;
            const data = new Uint8Array([115, 200, 255]);
            const tex = new THREE.DataTexture(data, 3, 1, THREE.LuminanceFormat);
            tex.minFilter = THREE.NearestFilter;
            tex.magFilter = THREE.NearestFilter;
            tex.needsUpdate = true;
            _toonGradientMap = tex;
            return tex;
        }

        const BODY_SKINS = [
            { id: 'classic', name: 'Classic Gold',  color: 0xffd02b, emissive: 0xd95800, emInt: 0.20, shoe: 0xffb71c, pattern: null,        accent: '#ffd02b', opacity: 1.0, starter: true, price: 0, rarity: 'common' },
            { id: 'shadow',  name: 'Shadow Ink',    color: 0x16192c, emissive: 0xff2a5f, emInt: 0.35, shoe: 0x0b0d18, pattern: 'cyber',     accent: '#ff2a5f', opacity: 1.0, price: 400, rarity: 'rare' },
            { id: 'chrome',  name: 'Chrome Cyborg', color: 0xe2e8f0, emissive: 0x00f5d4, emInt: 0.28, shoe: 0x64748b, pattern: 'cyber',     accent: '#00f5d4', opacity: 1.0, price: 500, rarity: 'epic' },
            { id: 'magma',   name: 'Magma Cracks',  color: 0x261212, emissive: 0xff4500, emInt: 0.55, shoe: 0x450a0a, pattern: 'flames',    accent: '#ffd02b', opacity: 1.0, price: 550, rarity: 'epic' },
            { id: 'holo',    name: 'Neon Holo',     color: 0x00f5d4, emissive: 0x0ea5e9, emInt: 0.55, shoe: 0x0284c7, pattern: 'cyber',     accent: '#ffffff', opacity: 0.84, price: 650, rarity: 'epic' },
            { id: 'galaxy',  name: 'Galaxy',        color: 0x1e1b4b, emissive: 0xa855f7, emInt: 0.42, shoe: 0x3b0764, pattern: 'galaxy',    accent: '#00f5d4', opacity: 1.0, price: 750, rarity: 'legendary' },
            { id: 'frost',     name: 'Frost Crystal', color: 0xbae6fd, emissive: 0x38bdf8, emInt: 0.40, shoe: 0x0284c7, pattern: 'lightning', accent: '#ffffff', opacity: 1.0, price: 700, rarity: 'legendary' },
            { id: 'purewhite', name: 'Pure White',    color: 0xffffff, emissive: 0xe2e8f0, emInt: 0.25, shoe: 0xcbd5e1, pattern: null,        accent: '#ffffff', opacity: 1.0, rarity: 'legendary' },
            // Theme 1 (Tiers 1-50): Eclipse Shadow Skins
            { id: 'oni',          name: 'Eclipse Phantom',   color: 0x0f0b1e, emissive: 0xa855f7, emInt: 0.52, shoe: 0x090514, pattern: 'galaxy',    accent: '#a855f7', opacity: 1.0, bpOnly: true, bpTier: 10 },
            { id: 'sakuraspirit', name: 'Umbral Dusk',       color: 0x1a0b2e, emissive: 0xe879f9, emInt: 0.48, shoe: 0x0b0b14, pattern: 'flames',    accent: '#e879f9', opacity: 1.0, bpOnly: true, bpTier: 20 },
            { id: 'emerald',      name: 'Lunar Shadow',      color: 0x111827, emissive: 0xc084fc, emInt: 0.50, shoe: 0x090514, pattern: 'cyber',     accent: '#e879f9', opacity: 1.0, bpOnly: true, bpTier: 30 },
            { id: 'bloodmoon',    name: 'Blood Eclipse',     color: 0x14081a, emissive: 0xff2a5f, emInt: 0.56, shoe: 0x090514, pattern: 'galaxy',    accent: '#ff2a5f', opacity: 1.0, bpOnly: true, bpTier: 40 },
            { id: 'obsidianking', name: 'Eclipse Overlord',  color: 0x07070c, emissive: 0xff2a5f, emInt: 0.60, shoe: 0x111827, pattern: 'flames',    accent: '#a855f7', opacity: 1.0, bpOnly: true, bpTier: 50 },
            // Theme 2 (Tiers 51-100): Celestial Cyber Vanguard Skins
            { id: 'cyberpulse',   name: 'Cyber Pulse',       color: 0x0f172a, emissive: 0x00f5d4, emInt: 0.52, shoe: 0x0284c7, pattern: 'cyber',     accent: '#00f5d4', opacity: 1.0, bpOnly: true, bpTier: 60 },
            { id: 'frostking',    name: 'Glacial Monarch',   color: 0x0369a1, emissive: 0x7dd3fc, emInt: 0.50, shoe: 0x0c4a6e, pattern: 'lightning', accent: '#ffffff', opacity: 1.0, bpOnly: true, bpTier: 70 },
            { id: 'mechaalloy',   name: 'Titanium Apex',     color: 0xe2e8f0, emissive: 0x00f5d4, emInt: 0.42, shoe: 0x1e293b, pattern: 'cyber',     accent: '#ffd02b', opacity: 1.0, bpOnly: true, bpTier: 80 },
            { id: 'thunderlord',  name: 'Raijin Storm',      color: 0x1e1b4b, emissive: 0xfacc15, emInt: 0.52, shoe: 0x312e81, pattern: 'lightning', accent: '#00f5d4', opacity: 1.0, bpOnly: true, bpTier: 85 },
            { id: 'abyssal',      name: 'Abyssal Pulse',     color: 0x042f2e, emissive: 0x00f5d4, emInt: 0.52, shoe: 0x0f172a, pattern: 'cyber',     accent: '#38bdf8', opacity: 1.0, bpOnly: true, bpTier: 90 },
            { id: 'void',         name: 'Astral Sovereign',  color: 0x1e1b4b, emissive: 0x38bdf8, emInt: 0.55, shoe: 0x0f172a, pattern: 'galaxy',    accent: '#ffd02b', opacity: 1.0, bpOnly: true, bpTier: 95 },
            { id: 'solar',        name: 'Solar Emperor',     color: 0xffd02b, emissive: 0x00f5d4, emInt: 0.52, shoe: 0x1e1b4b, pattern: 'flames',    accent: '#ffffff', opacity: 1.0, bpOnly: true, bpTier: 99 }
        ];

        const _patternTexCache = {};
        function getPatternTexture(patternType, baseHex, accentHex) {
            if (!patternType) return null;
            const key = `${patternType}_${baseHex}_${accentHex}`;
            if (_patternTexCache[key]) return _patternTexCache[key];
            const cv = document.createElement('canvas');
            cv.width = 128; cv.height = 128;
            const ctx = cv.getContext('2d');
            const bgCol = typeof baseHex === 'number' ? '#' + baseHex.toString(16).padStart(6, '0') : (baseHex || '#252b54');
            const acCol = typeof accentHex === 'number' ? '#' + accentHex.toString(16).padStart(6, '0') : (accentHex || '#ffd02b');
            ctx.fillStyle = bgCol;
            ctx.fillRect(0, 0, 128, 128);

            if (patternType === 'flames') {
                ctx.fillStyle = acCol;
                for (let x = 0; x < 128; x += 22) {
                    ctx.beginPath();
                    ctx.moveTo(x, 128);
                    ctx.quadraticCurveTo(x + 8, 72, x + 11, 44);
                    ctx.quadraticCurveTo(x + 15, 76, x + 22, 128);
                    ctx.fill();
                }
                ctx.fillStyle = 'rgba(255,255,255,0.45)';
                for (let x = 6; x < 128; x += 22) {
                    ctx.beginPath();
                    ctx.moveTo(x, 128);
                    ctx.quadraticCurveTo(x + 5, 92, x + 7, 74);
                    ctx.quadraticCurveTo(x + 10, 96, x + 14, 128);
                    ctx.fill();
                }
            } else if (patternType === 'cyber') {
                ctx.strokeStyle = acCol;
                ctx.lineWidth = 3;
                for (let y = 16; y < 128; y += 26) {
                    ctx.beginPath();
                    ctx.moveTo(0, y); ctx.lineTo(42, y); ctx.lineTo(58, y + 12); ctx.lineTo(128, y + 12);
                    ctx.stroke();
                    ctx.fillStyle = acCol;
                    ctx.beginPath(); ctx.arc(42, y, 4, 0, Math.PI * 2); ctx.fill();
                    ctx.beginPath(); ctx.arc(96, y + 12, 3.5, 0, Math.PI * 2); ctx.fill();
                }
            } else if (patternType === 'lightning') {
                ctx.strokeStyle = acCol;
                ctx.lineWidth = 3.5;
                for (let i = 0; i < 4; i++) {
                    const sx = 14 + i * 32;
                    ctx.beginPath();
                    ctx.moveTo(sx, 0); ctx.lineTo(sx - 10, 42); ctx.lineTo(sx + 8, 48); ctx.lineTo(sx - 6, 94); ctx.lineTo(sx + 10, 128);
                    ctx.stroke();
                }
            } else if (patternType === 'galaxy') {
                const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 72);
                grad.addColorStop(0, acCol);
                grad.addColorStop(0.55, 'rgba(168,85,247,0.45)');
                grad.addColorStop(1, 'transparent');
                ctx.fillStyle = grad;
                ctx.fillRect(0, 0, 128, 128);
                ctx.fillStyle = '#ffffff';
                for (let s = 0; s < 34; s++) {
                    const sx = (s * 47 + 13) % 124, sy = (s * 73 + 29) % 124;
                    ctx.fillRect(sx, sy, s % 3 === 0 ? 3 : 2, s % 3 === 0 ? 3 : 2);
                }
            } else if (patternType === 'scales') {
                ctx.strokeStyle = acCol;
                ctx.lineWidth = 2.5;
                for (let row = 0; row < 7; row++) {
                    for (let col = 0; col < 6; col++) {
                        const cx = col * 24 + (row % 2 === 0 ? 0 : 12);
                        const cy = row * 20;
                        ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI); ctx.stroke();
                    }
                }
            } else if (patternType === 'camo') {
                const cols = [acCol, 'rgba(0,0,0,0.38)', 'rgba(255,255,255,0.2)'];
                for (let i = 0; i < 14; i++) {
                    ctx.fillStyle = cols[i % cols.length];
                    ctx.beginPath();
                    ctx.ellipse((i * 37) % 128, (i * 53) % 128, 22, 12, (i % 5) * 0.5, 0, Math.PI * 2);
                    ctx.fill();
                }
            } else {
                // Sleek anime racing/varsity diagonal stripes
                ctx.fillStyle = acCol;
                for (let x = -128; x < 256; x += 32) {
                    ctx.beginPath();
                    ctx.moveTo(x, 0); ctx.lineTo(x + 12, 0); ctx.lineTo(x + 76, 128); ctx.lineTo(x + 64, 128);
                    ctx.fill();
                }
            }

            const tex = new THREE.CanvasTexture(cv);
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            tex.needsUpdate = true;
            _patternTexCache[key] = tex;
            return tex;
        }

        // ============================================================
        // CUSTOM 3D .GLB / .GLTF MODEL LOADER (WITH AUTO ANIME TOON + OUTLINE)
        // Drop .glb models into models/ and map any item ID here!
        // Example: 'weapons-6': { url: 'models/katana.glb', scale: 1.0, pos: [0, 0, 0], rot: [0, 0, 0] }
        // ============================================================
        const CUSTOM_GLB_MODELS = {
            // Real Modeled CC0 .glb 3D Weapons (replaces procedural gun shapes!)
            'style:pistol':       { url: 'assets/models/blaster-a.glb', scale: 1.35, pos: [0, 0.08, -0.35], rot: [0, Math.PI, 0] },
            'style:smg':          { url: 'assets/models/blaster-b.glb', scale: 1.45, pos: [0, 0.08, -0.42], rot: [0, Math.PI, 0] },
            'style:shotgun':      { url: 'assets/models/blaster-d.glb', scale: 1.55, pos: [0, 0.08, -0.50], rot: [0, Math.PI, 0] },
            'style:railgun':      { url: 'assets/models/blaster-f.glb', scale: 1.65, pos: [0, 0.10, -0.55], rot: [0, Math.PI, 0] },
            'style:flamethrower': { url: 'assets/models/blaster-h.glb', scale: 1.55, pos: [0, 0.08, -0.45], rot: [0, Math.PI, 0] },
            'style:crossbow':     { url: 'assets/models/blaster-j.glb', scale: 1.50, pos: [0, 0.08, -0.48], rot: [0, Math.PI, 0] },
            'style:minigun':      { url: 'assets/models/blaster-m.glb', scale: 1.70, pos: [0, 0.10, -0.55], rot: [0, Math.PI, 0] },
            'style:rpg':          { url: 'assets/models/blaster-q.glb', scale: 1.75, pos: [0, 0.12, -0.52], rot: [0, Math.PI, 0] },
            'style:cannon':       { url: 'assets/models/cannon.glb',    scale: 0.95, pos: [0, 0.05, -0.45], rot: [0, Math.PI, 0] }
        };
        const _glbCache = {};
        let _gltfLoader = null;

        function getGLTFLoader() {
            if (!_gltfLoader && typeof THREE !== 'undefined' && typeof THREE.GLTFLoader === 'function') {
                _gltfLoader = new THREE.GLTFLoader();
            }
            return _gltfLoader;
        }

        function applyAnimeToonToGLB(rootObj, outlineScale = 1.045, forceWhite = false) {
            const gradMap = getToonGradientMap();
            const outlineMat = getInkOutlineMat();
            const meshes = [];
            rootObj.traverse(node => {
                if (node.isMesh && node.geometry) meshes.push(node);
            });
            meshes.forEach(mesh => {
                const srcMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
                const toonMat = new THREE.MeshToonMaterial({
                    color: forceWhite ? new THREE.Color(0xffffff) : ((srcMat && srcMat.color) ? srcMat.color.clone() : new THREE.Color(0xffffff)),
                    map: forceWhite ? null : ((srcMat && srcMat.map) ? srcMat.map : null),
                    emissive: (srcMat && srcMat.emissive && !forceWhite) ? srcMat.emissive.clone() : new THREE.Color(0x000000),
                    emissiveIntensity: (srcMat && typeof srcMat.emissiveIntensity === 'number' && !forceWhite) ? srcMat.emissiveIntensity : 0,
                    gradientMap: gradMap,
                    side: (srcMat && srcMat.side !== undefined) ? srcMat.side : THREE.FrontSide
                });
                mesh.material = toonMat;
                mesh.castShadow = true;
                mesh.receiveShadow = true;
                const outline = new THREE.Mesh(mesh.geometry, outlineMat);
                mesh.add(outline);
            });
        }

        // ============================================================
        // HAND-DRAWN 2.5D CHROMA-KEY SPRITE LOADER (AMONG US / DOODLE STYLE)
        // Strips #00FF00 chroma-key green cleanly & removes green edge spill!
        // ============================================================
        const _chromaSpriteCache = {};
        function loadChromaKeyTexture(url) {
            if (_chromaSpriteCache[url]) return _chromaSpriteCache[url];
            const cv = document.createElement('canvas');
            cv.width = 2; cv.height = 2;
            const tex = new THREE.CanvasTexture(cv);
            tex.minFilter = THREE.LinearFilter;
            tex.magFilter = THREE.LinearFilter;
            _chromaSpriteCache[url] = tex;

            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
                const w = img.naturalWidth || img.width;
                const h = img.naturalHeight || img.height;
                cv.width = w;
                cv.height = h;
                const ctx = cv.getContext('2d', { willReadFrequently: true });
                ctx.drawImage(img, 0, 0, w, h);
                const imgData = ctx.getImageData(0, 0, w, h);
                const d = imgData.data;
                for (let i = 0; i < d.length; i += 4) {
                    const r = d[i], g = d[i + 1], b = d[i + 2];
                    const maxRB = r > b ? r : b;
                    const greenExcess = g - maxRB;
                    if (g > 95 && greenExcess > 48) {
                        d[i + 3] = 0;
                    } else if (greenExcess > 12) {
                        // Soft anti-aliased edge + full green-spill removal!
                        const t = Math.min(1, (greenExcess - 12) / 36);
                        d[i + 3] = Math.round(255 * (1 - t));
                        d[i + 1] = maxRB;
                    }
                }
                ctx.putImageData(imgData, 0, 0);
                tex.image = cv;
                tex.needsUpdate = true;
            };
            img.onerror = (err) => console.warn('Could not load hand-drawn sprite:', url, err);
            img.src = url;
            return tex;
        }

        function placeDoodleSpriteProp(url, parent, pos, width, height) {
            const mat = new THREE.SpriteMaterial({
                map: loadChromaKeyTexture(url),
                transparent: true,
                alphaTest: 0.15,
                depthWrite: true
            });
            const sp = new THREE.Sprite(mat);
            sp.scale.set(width, height, 1);
            sp.position.set(pos[0], pos[1] + height * 0.48, pos[2]);
            parent.add(sp);
            return sp;
        }

        function placeGLBProp(url, parent, pos, scale = 1.0, rotY = 0, forceWhite = true) {
            const holder = new THREE.Group();
            holder.position.set(pos[0], pos[1], pos[2]);
            holder.rotation.y = rotY;
            parent.add(holder);
            loadAnimeGLB({ url, scale, forceWhite }, holder);
            return holder;
        }

        function loadAnimeGLB(cfg, mount) {
            if (!cfg || !cfg.url || !mount) return false;
            const loader = getGLTFLoader();
            if (!loader) return false;
            const url = cfg.url;
            const attachClone = (sceneObj) => {
                if (!mount) return;
                clearGroup(mount);
                const clone = sceneObj.clone(true);
                applyAnimeToonToGLB(clone, cfg.outlineScale || 1.045, !!cfg.forceWhite);
                const sc = cfg.scale !== undefined ? cfg.scale : 1.0;
                clone.scale.setScalar(sc);
                if (Array.isArray(cfg.pos)) clone.position.set(cfg.pos[0] || 0, cfg.pos[1] || 0, cfg.pos[2] || 0);
                if (Array.isArray(cfg.rot)) clone.rotation.set(cfg.rot[0] || 0, cfg.rot[1] || 0, cfg.rot[2] || 0);
                mount.add(clone);
            };
            if (_glbCache[url] && _glbCache[url].scene) {
                attachClone(_glbCache[url].scene);
                return true;
            }
            if (!_glbCache[url]) {
                _glbCache[url] = { scene: null, callbacks: [attachClone] };
                const onLoaded = (gltf) => {
                    _glbCache[url].scene = gltf.scene;
                    _glbCache[url].callbacks.forEach(cb => cb(gltf.scene));
                    _glbCache[url].callbacks = [];
                };
                const embeddedB64 = (typeof EMBEDDED_GLB_MODELS !== 'undefined') ? EMBEDDED_GLB_MODELS[url] : null;
                if (embeddedB64) {
                    try {
                        const binStr = atob(embeddedB64);
                        const bytes = new Uint8Array(binStr.length);
                        for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
                        loader.parse(bytes.buffer, '', onLoaded, err => {
                            console.warn('Could not parse embedded GLB model:', url, err);
                        });
                    } catch (err) {
                        console.warn('Could not decode embedded GLB model:', url, err);
                    }
                } else {
                    loader.load(url, onLoaded, undefined, err => {
                        console.warn('Could not load GLB model:', url, err);
                    });
                }
            } else {
                _glbCache[url].callbacks.push(attachClone);
            }
            return true;
        }

        function getCustomGLBConfig(item) {
            if (!item) return null;
            if (CUSTOM_GLB_MODELS[item.id]) return CUSTOM_GLB_MODELS[item.id];
            if (item.modelUrl) return { url: item.modelUrl, scale: item.modelScale || 1.0, pos: item.modelPos, rot: item.modelRot };
            return null;
        }

        function inferCosmeticPattern(item) {
            if (!item) return null;
            const txt = ((item.name || '') + ' ' + (item.style || '') + ' ' + (item.mod || '')).toLowerCase();
            if (/flame|fire|inferno|lava|magma|blaze|solar|phoenix/.test(txt)) return 'flames';
            if (/cyber|neon|tech|mech|holo|laser|plasma|circuit/.test(txt)) return 'cyber';
            if (/thunder|storm|volt|spark|lightning|shock/.test(txt)) return 'lightning';
            if (/dragon|samurai|ronin|shogun|knight|armor|scale/.test(txt)) return 'scales';
            return null;
        }

        function updateRigCosmeticAnimations(rig, t) {
            if (!rig) return;
            if (rig.auraGroup) {
                rig.auraGroup.rotation.y = t * 1.4;
                rig.auraGroup.children.forEach((ch, idx) => {
                    if (ch.userData && ch.userData.orbitOrb) {
                        ch.position.y = ch.userData.baseY + Math.sin(t * 3.2 + idx * 1.1) * 0.28;
                    }
                });
            }
            if (rig.waveParts && rig.waveParts.length > 0) {
                rig.waveParts.forEach((wp, idx) => {
                    wp.rotation.x = wp.userData.baseRx + Math.sin(t * 4.5 + idx) * 0.14;
                });
            }
        }

        function isBodySkinUnlocked(sk) {
            if (!sk) return false;
            if (sk.starter || sk.id === 'classic') return true;
            if ((sk.id === 'frost' || sk.id === 'purewhite') && String(playerState.username || '').trim().toLowerCase() === 'smartaleck!') return true;
            if (sk.bpOnly) {
                const bpClaimed = (typeof progState !== 'undefined' && progState.bpClaimed) ? progState.bpClaimed : {};
                return !!bpClaimed[sk.bpTier];
            }
            return false;
        }

        function renderBodySkinPicker() {
            const box = document.getElementById('locker-body-skins');
            if (!box) return;
            const cur = (playerState.equipped && playerState.equipped.bodySkin) || 'classic';
            const visibleSkins = BODY_SKINS.filter(sk => isBodySkinUnlocked(sk));
            box.innerHTML = visibleSkins.map(sk => {
                const active = sk.id === cur;
                const hex = '#' + sk.color.toString(16).padStart(6, '0');
                return `<button type="button" class="filter-btn ${active ? 'active' : ''}" data-bodyskin="${sk.id}" style="padding:4px 8px; font-size:0.7rem; display:inline-flex; align-items:center; gap:5px;"><span style="width:10px; height:10px; border-radius:50%; background:${hex}; border:1.5px solid ${sk.accent}; display:inline-block;"></span>${sk.name}</button>`;
            }).join('');
            box.querySelectorAll('[data-bodyskin]').forEach(btn => {
                btn.addEventListener('click', () => {
                    playerState.equipped.bodySkin = btn.getAttribute('data-bodyskin') || 'classic';
                    saveState();
                    if (gameRig) applyLoadoutToRig(gameRig, playerState.equipped);
                    if (lockerRig) applyLoadoutToRig(lockerRig, playerState.equipped);
                    renderBodySkinPicker();
                    showToast(`Equipped Body Skin: ${btn.textContent.trim()}`);
                });
            });
        }

        let _doodleHatchTex = null;
        function getDoodleHatchTexture() {
            if (_doodleHatchTex) return _doodleHatchTex;
            const cv = document.createElement('canvas');
            cv.width = 128; cv.height = 128;
            const ctx = cv.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, 128, 128);
            // Bold hand-sketched wobbly pen crosshatching strokes!
            ctx.strokeStyle = 'rgba(12, 12, 12, 0.36)';
            ctx.lineWidth = 2.0;
            for (let i = -128; i < 256; i += 12) {
                ctx.beginPath();
                ctx.moveTo(i, 0);
                ctx.quadraticCurveTo(i + 62 + ((i * 7) % 5), 64, i + 128, 128);
                ctx.stroke();
            }
            ctx.strokeStyle = 'rgba(12, 12, 12, 0.18)';
            ctx.lineWidth = 1.5;
            for (let i = -128; i < 256; i += 18) {
                ctx.beginPath();
                ctx.moveTo(i + 128, 0);
                ctx.quadraticCurveTo(i + 66 - ((i * 5) % 5), 64, i, 128);
                ctx.stroke();
            }
            const tex = new THREE.CanvasTexture(cv);
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(2, 2);
            _doodleHatchTex = tex;
            return tex;
        }

        function makeDoodleBoxMat() {
            // Pure matte white sketched paper shader (matches the stickman's exact sketched white paper theme!)
            return makeCartoonCelMat(0xffffff);
        }

        function makeCartoonCelMat(color = 0xffffff) {
            // Pure matte hand-sketched paper cel shader: ZERO glossy marble shine, clean flat fill + subtle sketched pencil shadow!
            const col = new THREE.Color(color);
            const em = new THREE.Color(0x000000);
            const mat = new THREE.ShaderMaterial({
                fog: false,
                uniforms: {
                    uColor: { value: col },
                    uEmissive: { value: em },
                    uEmissiveIntensity: { value: 0.0 },
                    uOpacity: { value: 1.0 }
                },
                vertexShader: `
                    varying vec3 vNormalView;
                    void main() {
                        vNormalView = normalize(normalMatrix * normal);
                        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                    }
                `,
                fragmentShader: `
                    uniform vec3 uColor;
                    uniform vec3 uEmissive;
                    uniform float uEmissiveIntensity;
                    uniform float uOpacity;
                    varying vec3 vNormalView;
                    void main() {
                        vec3 N = normalize(vNormalView);
                        vec3 L = normalize(vec3(0.45, 0.75, 0.50));
                        float ndotl = dot(N, L);

                        // Pure matte comic-book cel fill + crisp hand-drawn diagonal pen hatching ONLY inside the deep shadow band
                        float lit = smoothstep(0.04, 0.14, ndotl);
                        float deepShadow = 1.0 - smoothstep(-0.18, 0.04, ndotl);
                        vec3 shadowCol = uColor * vec3(0.84, 0.86, 0.90);
                        // Crisp comic-book diagonal ink hatch strokes (clean wide spacing, zero moire!)
                        float stripe = fract((gl_FragCoord.x + gl_FragCoord.y) * 0.11);
                        float hatch = (1.0 - smoothstep(0.0, 0.18, stripe)) * deepShadow;
                        vec3 sketchedShadow = mix(shadowCol, shadowCol * 0.72, hatch * 0.65);
                        vec3 col = mix(sketchedShadow, uColor, lit);

                        col += uEmissive * uEmissiveIntensity;
                        gl_FragColor = vec4(col, uOpacity);
                    }
                `,
                transparent: false
            });
            // Compatibility properties so applyLoadoutToRig() body skins work seamlessly!
            mat.color = mat.uniforms.uColor.value;
            mat.emissive = mat.uniforms.uEmissive.value;
            Object.defineProperty(mat, 'emissiveIntensity', {
                get: () => mat.uniforms.uEmissiveIntensity.value,
                set: (v) => { mat.uniforms.uEmissiveIntensity.value = Number(v) || 0; }
            });
            Object.defineProperty(mat, 'opacity', {
                get: () => mat.uniforms.uOpacity.value,
                set: (v) => { mat.uniforms.uOpacity.value = (v === undefined ? 1.0 : v); }
            });
            mat.map = null;
            return mat;
        }

        let _bodySilhouetteOutlineMat = null;
        function getBodySilhouetteOutlineMat() {
            if (!_bodySilhouetteOutlineMat) {
                // Clean, crisp outer-only black ink outline (depthWrite: false so body fills paint cleanly over internal joint seams!)
                _bodySilhouetteOutlineMat = new THREE.ShaderMaterial({
                    side: THREE.BackSide,
                    depthWrite: false,
                    depthTest: true,
                    fog: false,
                    uniforms: { thickness: { value: 0.045 } },
                    vertexShader: `
                        uniform float thickness;
                        void main() {
                            vec3 p = position + normalize(normal) * thickness;
                            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
                        }
                    `,
                    fragmentShader: `
                        void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); }
                    `
                });
            }
            return _bodySilhouetteOutlineMat;
        }

        function makeToonMat(color, emissive = 0x000000, emissiveIntensity = 0) {
            return new THREE.MeshToonMaterial({
                color,
                emissive,
                emissiveIntensity,
                gradientMap: getToonGradientMap()
            });
        }

        let _thickBoxOutlineMat = null;
        let _itemDoodleOutlineMat = null;
        const _doodleMarkerTexCache = {};

        function getDoodleMarkerTexture(colorHex) {
            const key = typeof colorHex === 'number' ? colorHex.toString(16).padStart(6, '0') : String(colorHex || 'ffffff');
            if (_doodleMarkerTexCache[key]) return _doodleMarkerTexCache[key];
            const cv = document.createElement('canvas');
            cv.width = 256; cv.height = 256;
            const ctx = cv.getContext('2d');
            // Silky-smooth hand-drawn cartoon marker fill (clean soft shading, zero harsh stripes!)
            const grad = ctx.createLinearGradient(0, 0, 256, 256);
            grad.addColorStop(0.0, '#ffffff');
            grad.addColorStop(0.65, '#f9f9fb');
            grad.addColorStop(1.0, '#eceef4');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, 256, 256);
            // Soft curved cartoon marker highlight arc (like hand-drawn cel-shaded stickers!)
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
            ctx.lineCap = 'round';
            ctx.lineWidth = 10;
            ctx.beginPath();
            ctx.moveTo(38, 36);
            ctx.quadraticCurveTo(96, 20, 148, 44);
            ctx.stroke();
            const tex = new THREE.CanvasTexture(cv);
            tex.minFilter = THREE.LinearFilter;
            tex.magFilter = THREE.LinearFilter;
            _doodleMarkerTexCache[key] = tex;
            return tex;
        }

        function makeSmoothRoundedBoxGeo(w, h, d) {
            // Seamless pillowy rounded cartoon 3D shape with ANALYTIC shared normals (zero face seams or split outline cracks!)
            const geo = new THREE.BoxGeometry(w, h, d, 8, 8, 8);
            const pos = geo.attributes.position;
            const norm = geo.attributes.normal;
            const r = Math.min(w, h, d) * 0.34;
            const hx = Math.max(0.0005, w * 0.5 - r);
            const hy = Math.max(0.0005, h * 0.5 - r);
            const hz = Math.max(0.0005, d * 0.5 - r);
            const v = new THREE.Vector3();
            const c = new THREE.Vector3();
            const n = new THREE.Vector3();
            for (let i = 0; i < pos.count; i++) {
                v.fromBufferAttribute(pos, i);
                c.set(
                    Math.max(-hx, Math.min(hx, v.x)),
                    Math.max(-hy, Math.min(hy, v.y)),
                    Math.max(-hz, Math.min(hz, v.z))
                );
                n.copy(v).sub(c);
                if (n.lengthSq() > 1e-8) {
                    n.normalize();
                    v.copy(c).addScaledVector(n, r);
                    pos.setXYZ(i, v.x, v.y, v.z);
                    norm.setXYZ(i, n.x, n.y, n.z);
                }
            }
            pos.needsUpdate = true;
            norm.needsUpdate = true;
            return geo;
        }

        function getItemDoodleOutlineMat() {
            return getInkOutlineMat();
        }

        function getInkOutlineMat() {
            if (!_inkOutlineMat) {
                _inkOutlineMat = new THREE.ShaderMaterial({
                    side: THREE.BackSide,
                    uniforms: {
                        thickness: { value: 0.036 }
                    },
                    vertexShader: `
                        uniform float thickness;
                        void main() {
                            vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
                            vec3 mvNormal = normalize(normalMatrix * normal);
                            mvPos.xyz += mvNormal * thickness;
                            gl_Position = projectionMatrix * mvPos;
                        }
                    `,
                    fragmentShader: `
                        void main() { gl_FragColor = vec4(0.047, 0.055, 0.110, 1.0); }
                    `
                });
            }
            return _inkOutlineMat;
        }

        function updateDoodleWobbleTime() {
            // Smooth 60fps continuous hand-drawn ink motion (no choppy 8fps stuttering!)
            const smoothT = (Date.now() * 0.0022) % 628.318;
            if (_inkOutlineMat && _inkOutlineMat.uniforms && _inkOutlineMat.uniforms.uTime) {
                _inkOutlineMat.uniforms.uTime.value = smoothT;
            }
            if (_itemDoodleOutlineMat && _itemDoodleOutlineMat.uniforms && _itemDoodleOutlineMat.uniforms.uTime) {
                _itemDoodleOutlineMat.uniforms.uTime.value = smoothT;
            }
            if (_thickBoxOutlineMat && _thickBoxOutlineMat.uniforms && _thickBoxOutlineMat.uniforms.uTime) {
                _thickBoxOutlineMat.uniforms.uTime.value = smoothT;
            }
        }

        function getThickBoxOutlineMat() {
            return getInkOutlineMat();
        }

        function getInkEdgeMat() {
            if (!_inkEdgeMat) {
                _inkEdgeMat = new THREE.LineBasicMaterial({ color: 0x0c0e1c });
            }
            return _inkEdgeMat;
        }

        function addAnimeOutline(mesh, scale = 1.055) {
            const outline = new THREE.Mesh(mesh.geometry, getInkOutlineMat());
            mesh.add(outline);
            return mesh;
        }

        function addAnimeEdges(mesh) {
            // Real thick chunky black cartoon silhouette on ALL 3D boxes/walls/pillars (fixes WebGL 1px line limit!)
            const boldOutline = new THREE.Mesh(mesh.geometry, getThickBoxOutlineMat());
            const edges = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), getInkEdgeMat());
            mesh.add(boldOutline, edges);
            return mesh;
        }

        function clearGroup(group) {
            while (group.children.length > 0) {
                group.remove(group.children[0]);
            }
        }

        function makeLatheLimb(profilePts, mat, radialSegs = 32, outlineScale = 1.055) {
            const pts = profilePts.map(([r, y]) => new THREE.Vector2(r, y));
            const geo = new THREE.LatheGeometry(pts, radialSegs);
            geo.computeVertexNormals();
            const mesh = addAnimeOutline(new THREE.Mesh(geo, mat), outlineScale);
            mesh.castShadow = true;
            return mesh;
        }

        function createStickmanRig(skinHex = 0xffd02b, shadowHex = 0xd95800, shoeHex = 0xffb71c) {
            const root = new THREE.Group();
            // Exact Presentation-Era Anime Cel-Shaded Stickman with bold ink outlines
            const skinMat = makeToonMat(skinHex, shadowHex, 0.20);
            const shoeMat = makeToonMat(shoeHex, shadowHex, 0.18);

            const body = new THREE.Group();
            body.scale.set(1.35, 1.35, 1.35);
            root.add(body);

            // 1. Head sitting right on top of the thick center line
            const head = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.50, 28, 28), skinMat), 1.07);
            head.position.y = 3.56;
            head.castShadow = true;
            body.add(head);

            const hatMount = new THREE.Group();
            hatMount.position.set(0, 3.96, 0);
            hatMount.scale.set(0.75, 0.75, 0.75);
            body.add(hatMount);

            // 2. Shorter, thicker smooth 3D middle torso (with rounded top & bottom caps)
            const torsoLine = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.25, 1.12, 24), skinMat), 1.07);
            torsoLine.position.y = 2.48;
            torsoLine.castShadow = true;
            const torsoTopCap = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), skinMat), 1.07);
            torsoTopCap.position.y = 3.04;
            const torsoBotCap = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.255, 20, 16), skinMat), 1.07);
            torsoBotCap.position.y = 1.92;
            body.add(torsoLine, torsoTopCap, torsoBotCap);

            const shirtMount = new THREE.Group();
            shirtMount.position.set(0, 2.52, 0);
            body.add(shirtMount);

            const pantsHipMount = new THREE.Group();
            pantsHipMount.position.set(0, 1.94, 0);
            body.add(pantsHipMount);

            // 3. Straight articulated legs sprouting cleanly from the hips
            function buildLeg(sign) {
                const hip = new THREE.Group();
                hip.position.set(sign * 0.17, 1.92, 0);
                hip.rotation.z = 0;

                const thigh = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.14, 0.94, 18), skinMat), 1.08);
                thigh.position.y = -0.47;
                thigh.castShadow = true;
                hip.add(thigh);

                const thighMount = new THREE.Group();
                hip.add(thighMount);

                const knee = new THREE.Group();
                knee.position.y = -0.94;

                const kneeJoint = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 16), skinMat), 1.08);
                const shin = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.125, 0.90, 18), skinMat), 1.08);
                shin.position.y = -0.45;
                shin.castShadow = true;

                const foot = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 14), shoeMat), 1.08);
                foot.scale.set(1.0, 0.66, 1.80);
                foot.position.set(0, -0.92, -0.12);
                foot.castShadow = true;

                const shinMount = new THREE.Group();
                const footMount = new THREE.Group();
                footMount.position.set(0, -0.92, -0.10);
                knee.add(kneeJoint, shin, foot, shinMount, footMount);
                hip.add(knee);

                return { hip, knee, thighMount, shinMount, footMount };
            }

            const lLeg = buildLeg(-1);
            const rLeg = buildLeg(1);
            body.add(lLeg.hip, rLeg.hip);

            // 4. Medium thicker articulated arms sprouting out of the top of the thicker middle
            function buildArm(sign) {
                const shoulder = new THREE.Group();
                shoulder.position.set(sign * 0.16, 2.96, 0);
                shoulder.rotation.z = sign * 0.30;

                const shJoint = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 16), skinMat), 1.08);
                const upper = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.125, 0.62, 18), skinMat), 1.08);
                upper.position.y = -0.31;
                upper.castShadow = true;
                const upperMount = new THREE.Group();
                shoulder.add(shJoint, upper, upperMount);

                const elbow = new THREE.Group();
                elbow.position.y = -0.62;

                const elJoint = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 16), skinMat), 1.08);
                const forearm = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.115, 0.58, 18), skinMat), 1.08);
                forearm.position.y = -0.29;
                forearm.castShadow = true;

                const hand = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 16), skinMat), 1.08);
                hand.position.y = -0.60;
                hand.castShadow = true;

                elbow.add(elJoint, forearm, hand);
                shoulder.add(elbow);

                return { shoulder, elbow, upperMount };
            }

            const lArm = buildArm(-1);
            const rArm = buildArm(1);
            body.add(lArm.shoulder, rArm.shoulder);

            // Weapon mounted in right hand
            const weaponMount = new THREE.Group();
            weaponMount.position.set(0, -0.60, 0);
            weaponMount.rotation.x = -Math.PI / 2;
            rArm.elbow.add(weaponMount);

            return {
                root, body, skinMat, shoeMat,
                leftLeg: lLeg.hip, rightLeg: rLeg.hip,
                leftKnee: lLeg.knee, rightKnee: rLeg.knee,
                leftArm: lArm.shoulder, rightArm: rArm.shoulder,
                leftElbow: lArm.elbow, rightElbow: rArm.elbow,
                hatMount, weaponMount, shirtMount, pantsHipMount,
                leftLegMount: lLeg.thighMount, rightLegMount: rLeg.thighMount,
                leftShinMount: lLeg.shinMount, rightShinMount: rLeg.shinMount,
                leftFootMount: lLeg.footMount, rightFootMount: rLeg.footMount,
                leftArmMount: lArm.upperMount, rightArmMount: rArm.upperMount
            };
        }

        function applyLoadoutToRig(rig, equipped) {
            if (!rig || typeof THREE === 'undefined') return;

            clearGroup(rig.hatMount);
            clearGroup(rig.weaponMount);
            clearGroup(rig.shirtMount);
            clearGroup(rig.pantsHipMount);
            clearGroup(rig.leftLegMount);
            clearGroup(rig.rightLegMount);
            if (rig.leftShinMount) clearGroup(rig.leftShinMount);
            if (rig.rightShinMount) clearGroup(rig.rightShinMount);
            if (rig.leftFootMount) clearGroup(rig.leftFootMount);
            if (rig.rightFootMount) clearGroup(rig.rightFootMount);
            if (rig.leftArmMount) clearGroup(rig.leftArmMount);
            if (rig.rightArmMount) clearGroup(rig.rightArmMount);

            // Crisp black anime ink seam lines separating gear from the body
            const inkSeamMat = new THREE.MeshBasicMaterial({ color: 0x0b0d19 });
            function makeInkRing(radius, thickness = 0.022, y = 0) {
                const r = new THREE.Mesh(new THREE.TorusGeometry(radius, thickness, 12, 36), inkSeamMat);
                r.rotation.x = Math.PI / 2;
                r.position.y = y;
                return r;
            }

            // --- 12 UNIQUE ICONIC ANIME HATS ---
            const hat = equipped.hats ? ITEM_BY_ID[equipped.hats] : null;
            const customHatGlb = getCustomGLBConfig(hat);
            if (customHatGlb) {
                loadAnimeGLB(customHatGlb, rig.hatMount);
            } else if (hat) {
                const mainMat = makeToonMat(hat.color);
                const accMat = makeToonMat(hat.accent, hat.accent, 0.25);
                const gemMat = makeToonMat(0xffffff, 0xffffff, 0.65);

                if (hat.style === 'headband') {
                    // Shinobi Headband with metallic forehead plate & twin trailing ribbons
                    const band = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.26, 24, 1, true), mainMat), 1.05);
                    band.position.y = -0.30;
                    const plate = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.79, 0.79, 0.20, 16, 1, false, Math.PI * 0.80, Math.PI * 0.40), accMat), 1.04);
                    plate.position.y = -0.30;
                    const tailL = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.05), mainMat), 1.08);
                    tailL.position.set(-0.18, -0.58, 0.84); tailL.rotation.set(0.45, 0, -0.25);
                    const tailR = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.82, 0.05), mainMat), 1.08);
                    tailR.position.set(0.18, -0.62, 0.86); tailR.rotation.set(0.55, 0, 0.28);
                    rig.hatMount.add(band, makeInkRing(0.765, 0.022, -0.17), makeInkRing(0.765, 0.022, -0.43), plate, tailL, tailR);
                } else if (hat.style === 'strawhat') {
                    // Iconic Wide Straw Ronin Hat with Crimson Ribbon
                    const brim = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(1.48, 0.36, 28), mainMat), 1.04);
                    brim.position.y = -0.18;
                    const crown = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.76, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), mainMat), 1.05);
                    crown.position.y = -0.24;
                    const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.79, 0.18, 24), accMat);
                    ribbon.position.y = -0.14;
                    rig.hatMount.add(brim, crown, ribbon, makeInkRing(1.48, 0.025, -0.35), makeInkRing(0.79, 0.022, -0.22));
                } else if (hat.style === 'spikyhair') {
                    // Bold Spiky Shonen Anime Hair
                    const base = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.76, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), mainMat), 1.05);
                    base.position.y = -0.36;
                    rig.hatMount.add(base, makeInkRing(0.75, 0.024, -0.36));
                    const spikes = [
                        [0, 0.58, -0.12, -0.35, 0, 0, 0.26, 0.95],
                        [-0.45, 0.42, -0.15, -0.25, 0, 0.55, 0.23, 0.85],
                        [0.45, 0.42, -0.15, -0.25, 0, -0.55, 0.23, 0.85],
                        [-0.58, 0.14, 0.12, 0.2, 0, 0.95, 0.21, 0.80],
                        [0.58, 0.14, 0.12, 0.2, 0, -0.95, 0.21, 0.80],
                        [0, 0.44, 0.42, 0.65, 0, 0, 0.25, 0.92],
                        [-0.36, 0.26, 0.48, 0.75, 0, 0.45, 0.20, 0.78],
                        [0.36, 0.26, 0.48, 0.75, 0, -0.45, 0.20, 0.78]
                    ];
                    spikes.forEach(([x, y, z, rx, ry, rz, r, h]) => {
                        const sp = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mainMat), 1.07);
                        sp.position.set(x, y, z); sp.rotation.set(rx, ry, rz);
                        rig.hatMount.add(sp);
                    });
                } else if (hat.style === 'visor') {
                    // Sleek Glowing Cyber Anime Shades / Visor
                    const glass = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.80, 0.80, 0.30, 24, 1, false, Math.PI * 0.66, Math.PI * 0.68), accMat), 1.05);
                    glass.position.y = -0.42;
                    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.045, 8, 28), mainMat);
                    strap.rotation.x = Math.PI / 2; strap.position.y = -0.42;
                    rig.hatMount.add(glass, strap);
                } else if (hat.style === 'kitsune') {
                    // Iconic Japanese Kitsune Fox Mask worn tilted on the head!
                    const maskGroup = new THREE.Group();
                    const face = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.56, 18, 14), mainMat), 1.06);
                    face.scale.set(0.95, 1.08, 0.45);
                    const earL = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.48, 6), mainMat), 1.08);
                    earL.position.set(-0.34, 0.56, 0); earL.rotation.z = 0.28;
                    const earR = earL.clone(); earR.position.x = 0.34; earR.rotation.z = -0.28;
                    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.06, 0.08), accMat);
                    eyeL.position.set(-0.20, 0.06, -0.25); eyeL.rotation.z = -0.22;
                    const eyeR = eyeL.clone(); eyeR.position.x = 0.20; eyeR.rotation.z = 0.22;
                    const mark = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 4), accMat);
                    mark.position.set(0, 0.28, -0.25);
                    maskGroup.add(face, earL, earR, eyeL, eyeR, mark);
                    maskGroup.position.set(0.18, 0.10, -0.58);
                    maskGroup.rotation.set(-0.32, -0.22, -0.15);
                    rig.hatMount.add(maskGroup);
                } else if (hat.style === 'kabuto') {
                    // Samurai Kabuto Helmet with Golden Crescent Moon Crest & Neck Guard
                    const dome = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.82, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.58), mainMat), 1.05);
                    dome.position.y = -0.36;
                    const neckGuard = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.84, 1.02, 0.42, 20, 1, true, -Math.PI * 0.65, Math.PI * 1.30), mainMat), 1.04);
                    neckGuard.position.y = -0.52;
                    const crestL = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.85, 6), accMat), 1.08);
                    crestL.position.set(-0.32, 0.25, -0.72); crestL.rotation.z = 0.58;
                    const crestR = crestL.clone(); crestR.position.x = 0.32; crestR.rotation.z = -0.58;
                    const sunGem = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 12), accMat);
                    sunGem.position.set(0, -0.05, -0.78);
                    rig.hatMount.add(dome, neckGuard, crestL, crestR, sunGem, makeInkRing(0.82, 0.028, -0.36));
                } else if (hat.style === 'oni') {
                    // Twin Curved Demon Oni Horns
                    [-1, 1].forEach(sign => {
                        const base = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.16, 12), accMat), 1.08);
                        base.position.set(sign * 0.44, 0.04, -0.10); base.rotation.z = -sign * 0.45;
                        const curve = new THREE.CatmullRomCurve3([
                            new THREE.Vector3(sign * 0.44, 0.06, -0.10),
                            new THREE.Vector3(sign * 0.72, 0.45, -0.22),
                            new THREE.Vector3(sign * 0.52, 0.96, -0.34)
                        ]);
                        const horn = addAnimeOutline(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.13, 12, false), mainMat), 1.08);
                        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.32, 10), mainMat);
                        tip.position.set(sign * 0.48, 1.08, -0.37); tip.rotation.z = sign * 0.25;
                        rig.hatMount.add(base, horn, tip);
                    });
                } else if (hat.style === 'hood') {
                    // Shadowy Phantom Assassin Cowl Hood with Glowing Eyes
                    const cowl = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.84, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.72), mainMat), 1.05);
                    cowl.position.y = -0.40;
                    const point = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.85, 12), mainMat), 1.06);
                    point.position.set(0, -0.05, 0.72); point.rotation.x = 1.15;
                    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), accMat);
                    eyeL.position.set(-0.22, -0.38, -0.74);
                    const eyeR = eyeL.clone(); eyeR.position.x = 0.22;
                    rig.hatMount.add(cowl, point, eyeL, eyeR, makeInkRing(0.80, 0.028, -0.62));
                } else if (hat.style === 'crown') {
                    const innerCap = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), makeToonMat(0x5a1846));
                    innerCap.position.y = 0.05;
                    const band = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.60, 0.36, 18), mainMat), 1.05);
                    band.position.y = 0.18;
                    rig.hatMount.add(innerCap, band, makeInkRing(0.61, 0.03, 0.01));
                    for (let i = 0; i < 6; i++) {
                        const a = (i / 6) * Math.PI * 2;
                        const sp = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.50, 6), mainMat), 1.08);
                        sp.position.set(Math.cos(a) * 0.56, 0.58, Math.sin(a) * 0.56);
                        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.095), i % 2 === 0 ? accMat : gemMat);
                        gem.position.set(Math.cos(a) * 0.66, 0.18, Math.sin(a) * 0.66);
                        rig.hatMount.add(sp, gem);
                    }
                } else if (hat.style === 'wizard') {
                    const brim = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.22, 0.09, 24), mainMat), 1.04);
                    brim.position.y = 0.06;
                    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.67, 0.70, 0.20, 20), accMat);
                    band.position.y = 0.18;
                    const cone = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.60, 18), mainMat), 1.05);
                    cone.position.set(0, 0.94, 0.10); cone.rotation.x = 0.16;
                    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.15), gemMat);
                    star.position.set(0, 0.20, -0.70);
                    rig.hatMount.add(brim, band, cone, star, makeInkRing(0.70, 0.028, 0.10));
                } else if (hat.style === 'mecha') {
                    // Anime Mecha Pilot Helmet with Twin Antenna Fins & Cyan Visor
                    const dome = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.83, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.64), mainMat), 1.05);
                    dome.position.y = -0.40;
                    const visor = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.84, 0.30, 20, 1, false, Math.PI * 0.68, Math.PI * 0.64), makeToonMat(0x00f5d4, 0x00f5d4, 0.5)), 1.04);
                    visor.position.y = -0.34;
                    const finL = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.78, 6), accMat), 1.08);
                    finL.position.set(-0.74, 0.12, 0.10); finL.rotation.set(0.35, 0, 0.35);
                    const finR = finL.clone(); finR.position.x = 0.74; finR.rotation.z = -0.35;
                    rig.hatMount.add(dome, visor, finL, finR, makeInkRing(0.76, 0.03, -0.72), makeInkRing(0.83, 0.024, -0.20));
                } else if (hat.style === 'pirate') {
                    // Folded Pirate Tricorn Hat with Gold Trim & White Plume
                    const crown = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.75, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), mainMat), 1.05);
                    crown.position.y = -0.36;
                    const brim = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.15, 0.10, 3), mainMat), 1.05);
                    brim.position.y = -0.26; brim.rotation.y = Math.PI;
                    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.04, 8, 22), accMat);
                    trim.rotation.x = Math.PI / 2; trim.position.y = -0.30;
                    const plume = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), gemMat), 1.08);
                    plume.scale.set(0.5, 1.8, 0.7); plume.position.set(0.55, 0.28, 0.12); plume.rotation.z = -0.55;
                    rig.hatMount.add(crown, brim, trim, plume, makeInkRing(0.76, 0.026, -0.36));
                } else if (hat.style === 'viking') {
                    // Steel Viking Helmet with Sweeping Ivory Bull Horns
                    const dome = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.80, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), mainMat), 1.05);
                    dome.position.y = -0.38;
                    const band = new THREE.Mesh(new THREE.TorusGeometry(0.80, 0.06, 8, 24), makeToonMat(0x475569));
                    band.rotation.x = Math.PI / 2; band.position.y = -0.34;
                    rig.hatMount.add(dome, band, makeInkRing(0.81, 0.026, -0.40));
                    [-1, 1].forEach(sign => {
                        const curve = new THREE.CatmullRomCurve3([
                            new THREE.Vector3(sign * 0.72, -0.18, 0),
                            new THREE.Vector3(sign * 1.15, 0.08, -0.10),
                            new THREE.Vector3(sign * 0.96, 0.65, -0.18)
                        ]);
                        const horn = addAnimeOutline(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.13, 10, false), accMat), 1.08);
                        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.28, 10), accMat);
                        tip.position.set(sign * 0.92, 0.78, -0.20); tip.rotation.z = sign * 0.35;
                        rig.hatMount.add(horn, tip);
                    });
                } else if (hat.style === 'astronaut') {
                    // Glossy Translucent Astronaut Bubble Dome
                    const glassMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.2 });
                    const bubble = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.96, 24, 20), glassMat), 1.03);
                    bubble.position.y = -0.42;
                    const collar = addAnimeOutline(new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.12, 10, 24), mainMat), 1.06);
                    collar.rotation.x = Math.PI / 2; collar.position.y = -1.02;
                    rig.hatMount.add(bubble, collar);
                } else if (hat.style === 'chef') {
                    // Tall Fluffy White Chef Toque
                    const base = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.38, 20), mainMat), 1.05);
                    base.position.y = 0.02;
                    const puff1 = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 14), mainMat), 1.06);
                    puff1.position.set(0, 0.56, 0);
                    const puff2 = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), mainMat), 1.06);
                    puff2.position.set(-0.36, 0.44, 0.12);
                    const puff3 = puff2.clone(); puff3.position.set(0.36, 0.44, 0.12);
                    const puff4 = puff2.clone(); puff4.position.set(0, 0.46, -0.34);
                    rig.hatMount.add(base, puff1, puff2, puff3, puff4, makeInkRing(0.73, 0.026, -0.17));
                } else if (hat.style === 'cowboy') {
                    // Wide Western Cowboy Stetson
                    const brim = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.32, 0.09, 24), mainMat), 1.04);
                    brim.scale.set(0.92, 1, 1.15); brim.position.y = -0.22;
                    const crown = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.74, 0.68, 20), mainMat), 1.05);
                    crown.position.y = 0.12;
                    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.73, 0.75, 0.15, 20), accMat);
                    band.position.y = -0.14;
                    rig.hatMount.add(brim, crown, band, makeInkRing(0.75, 0.024, -0.21));
                } else if (hat.style === 'catphones') {
                    // Glowing Cat Ears Gaming Headphones
                    const band = addAnimeOutline(new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.08, 10, 24, Math.PI), mainMat), 1.08);
                    band.position.y = -0.36;
                    const cupL = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.18, 16), accMat), 1.08);
                    cupL.rotation.z = Math.PI / 2; cupL.position.set(-0.78, -0.40, 0);
                    const cupR = cupL.clone(); cupR.position.x = 0.78;
                    const earL = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.46, 4), accMat), 1.08);
                    earL.position.set(-0.46, 0.44, 0); earL.rotation.z = 0.35;
                    const earR = earL.clone(); earR.position.x = 0.46; earR.rotation.z = -0.35;
                    rig.hatMount.add(band, cupL, cupR, earL, earR);
                } else if (hat.style === 'pharaoh') {
                    // Egyptian Pharaoh Nemes Headdress
                    const dome = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.80, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), mainMat), 1.05);
                    dome.position.y = -0.36;
                    const flareL = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.15, 0.52), mainMat), 1.06);
                    flareL.position.set(-0.72, -0.58, 0.06); flareL.rotation.z = 0.24;
                    const flareR = flareL.clone(); flareR.position.x = 0.72; flareR.rotation.z = -0.24;
                    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.80, 0.06, 8, 22), accMat);
                    stripe.rotation.x = Math.PI / 2; stripe.position.y = -0.24;
                    const cobra = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 6), accMat), 1.08);
                    cobra.position.set(0, -0.02, -0.82); cobra.rotation.x = -0.25;
                    rig.hatMount.add(dome, flareL, flareR, stripe, cobra, makeInkRing(0.80, 0.025, -0.36));
                } else if (hat.style === 'knight') {
                    // Medieval Steel Great Helm with Flowing Red Feather Plume
                    const helm = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.78, 1.12, 20), mainMat), 1.05);
                    helm.position.y = -0.44;
                    const top = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.76, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), mainMat), 1.05);
                    top.position.y = 0.08;
                    const slitH = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.10, 0.10), inkSeamMat);
                    slitH.position.set(0, -0.36, -0.76);
                    const slitV = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.52, 0.10), inkSeamMat);
                    slitV.position.set(0, -0.54, -0.76);
                    const plume = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), accMat), 1.07);
                    plume.scale.set(0.45, 0.95, 1.9); plume.position.set(0, 0.62, 0.25); plume.rotation.x = -0.35;
                    rig.hatMount.add(helm, top, slitH, slitV, plume, makeInkRing(0.78, 0.028, -1.00));
                } else if (hat.style === 'spartan') {
                    // Bronze Spartan Helmet with Sweeping Crimson Mohawk Crest
                    const dome = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.82, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.65), mainMat), 1.05);
                    dome.position.y = -0.38;
                    const crest = addAnimeOutline(new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.16, 10, 22, Math.PI * 1.15), accMat), 1.06);
                    crest.rotation.y = Math.PI / 2; crest.rotation.z = -0.15; crest.position.set(0, 0.08, 0.08);
                    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.12), mainMat);
                    nose.position.set(0, -0.45, -0.78);
                    rig.hatMount.add(dome, crest, nose, makeInkRing(0.76, 0.026, -0.74));
                } else if (hat.style === 'tophat') {
                    const brim = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, 0.10, 22), mainMat), 1.05);
                    brim.position.y = 0.05;
                    const top = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.56, 1.08, 22), mainMat), 1.05);
                    top.position.y = 0.60;
                    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.58, 0.22, 22), accMat);
                    rib.position.y = 0.22;
                    rig.hatMount.add(brim, top, rib, makeInkRing(0.58, 0.026, 0.11));
                } else if (hat.style === 'propeller') {
                    const dome = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.76, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54), mainMat), 1.05);
                    dome.position.y = -0.38;
                    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.28, 8), accMat);
                    stem.position.y = 0.46;
                    const blade1 = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 0.16), accMat), 1.08);
                    blade1.position.y = 0.58;
                    const blade2 = blade1.clone(); blade2.rotation.y = Math.PI / 2;
                    rig.hatMount.add(dome, stem, blade1, blade2, makeInkRing(0.76, 0.026, -0.38));
                } else if (hat.style === 'gasmask') {
                    const mask = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.78, 20, 16), mainMat), 1.05);
                    mask.position.y = -0.44;
                    const lenseL = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 14), accMat), 1.08);
                    lenseL.rotation.x = Math.PI / 2; lenseL.position.set(-0.26, -0.34, -0.74);
                    const lenseR = lenseL.clone(); lenseR.position.x = 0.26;
                    const snout = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.36, 12), mainMat), 1.08);
                    snout.rotation.x = Math.PI / 2; snout.position.set(0, -0.64, -0.78);
                    const canL = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.28, 12), makeToonMat(0x1e293b)), 1.08);
                    canL.rotation.z = Math.PI / 2; canL.position.set(-0.42, -0.68, -0.62);
                    const canR = canL.clone(); canR.position.x = 0.42;
                    rig.hatMount.add(mask, lenseL, lenseR, snout, canL, canR);
                } else if (hat.style === 'bunnyears') {
                    [-1, 1].forEach(sign => {
                        const ear = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), mainMat), 1.07);
                        ear.scale.set(0.65, 2.7, 0.45);
                        ear.position.set(sign * 0.32, 0.72, 0);
                        ear.rotation.z = -sign * 0.16;
                        const inner = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), accMat);
                        inner.scale.set(0.55, 2.4, 0.30);
                        inner.position.set(sign * 0.32, 0.70, -0.07);
                        inner.rotation.z = -sign * 0.16;
                        rig.hatMount.add(ear, inner);
                    });
                } else if (hat.style === 'santa') {
                    const fur = addAnimeOutline(new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.16, 10, 24), accMat), 1.06);
                    fur.rotation.x = Math.PI / 2; fur.position.y = -0.30;
                    const cone = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.45, 18), mainMat), 1.05);
                    cone.position.set(0.18, 0.42, 0.14); cone.rotation.set(0.25, 0, -0.32);
                    const pom = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), accMat), 1.08);
                    pom.position.set(0.46, 1.05, 0.34);
                    rig.hatMount.add(fur, cone, pom);
                } else if (hat.style === 'jester') {
                    const base = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.76, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), mainMat), 1.05);
                    base.position.y = -0.38;
                    [[-0.65, 0.35, 0, 0.85], [0.65, 0.35, 0, -0.85], [0, 0.52, 0.45, 0]].forEach(([x, y, z, rz], idx) => {
                        const tail = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.95, 10), idx === 1 ? accMat : mainMat), 1.07);
                        tail.position.set(x, y, z); tail.rotation.z = rz; if (idx === 2) tail.rotation.x = 0.6;
                        const bell = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), accMat);
                        bell.position.set(x * 1.45, y + 0.38, z * 1.45);
                        rig.hatMount.add(tail, bell);
                    });
                    rig.hatMount.add(base, makeInkRing(0.76, 0.026, -0.38));
                } else if (hat.style === 'cone') {
                    // Bright Orange Reflective Traffic Cone!
                    const base = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.12, 1.35), mainMat), 1.05);
                    base.position.y = -0.10;
                    const body = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.55, 18), mainMat), 1.05);
                    body.position.y = 0.68;
                    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.38, 0.30, 18), accMat);
                    stripe.position.y = 0.72;
                    rig.hatMount.add(base, body, stripe);
                } else if (hat.style === 'vr') {
                    const goggle = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.46, 0.54), mainMat), 1.05);
                    goggle.position.set(0, -0.40, -0.62);
                    const screen = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.30, 0.08), accMat);
                    screen.position.set(0, -0.40, -0.88);
                    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.06, 8, 24), makeToonMat(0x1e293b));
                    strap.rotation.x = Math.PI / 2; strap.position.y = -0.40;
                    rig.hatMount.add(goggle, screen, strap);
                } else if (hat.style === 'mohawk') {
                    // Blazing Fire Punk Mohawk
                    for (let i = 0; i < 6; i++) {
                        const a = -0.75 + i * 0.34;
                        const flame = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.92 - Math.abs(i - 2.5) * 0.08, 6), i % 2 === 0 ? mainMat : accMat), 1.08);
                        flame.position.set(0, -0.32 + Math.cos(a) * 0.96, Math.sin(a) * 0.96);
                        flame.rotation.x = a;
                        rig.hatMount.add(flame);
                    }
                } else if (hat.style === 'halo') {
                    const ring = addAnimeOutline(new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.09, 12, 28), mainMat), 1.12);
                    ring.rotation.x = Math.PI / 2; ring.position.y = 0.56;
                    const inner = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.045, 8, 24), accMat);
                    inner.rotation.x = Math.PI / 2; inner.position.y = 0.56;
                    rig.hatMount.add(ring, inner);
                    for (let i = 0; i < 4; i++) {
                        const a = (i / 4) * Math.PI * 2;
                        const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.10), gemMat);
                        c.position.set(Math.cos(a) * 0.92, 0.62, Math.sin(a) * 0.92);
                        rig.hatMount.add(c);
                    }
                }

                // Modular 3D Hat Attachments (distinct 3D geometry on expanded items!)
                if (hat.mod === 'haloRing') {
                    const hr = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.055, 8, 24), accMat);
                    hr.rotation.x = Math.PI / 2; hr.position.y = 0.72; rig.hatMount.add(hr);
                } else if (hat.mod === 'hornPair') {
                    [-1, 1].forEach(s => {
                        const h = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.65, 6), accMat), 1.08);
                        h.position.set(s * 0.68, 0.25, 0); h.rotation.z = -s * 0.55; rig.hatMount.add(h);
                    });
                } else if (hat.mod === 'orbitCrystals') {
                    for (let i = 0; i < 4; i++) {
                        const a = (i / 4) * Math.PI * 2;
                        const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), accMat);
                        cr.position.set(Math.cos(a) * 1.02, 0.35, Math.sin(a) * 1.02); rig.hatMount.add(cr);
                    }
                } else if (hat.mod === 'plumeFeather') {
                    const pl = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), accMat), 1.07);
                    pl.scale.set(0.45, 1.8, 0.7); pl.position.set(0.48, 0.55, 0.22); pl.rotation.z = -0.45; rig.hatMount.add(pl);
                } else if (hat.mod === 'cyberAntenna') {
                    [-1, 1].forEach(s => {
                        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.78, 8), accMat);
                        ant.position.set(s * 0.64, 0.35, 0.12); ant.rotation.z = -s * 0.22; rig.hatMount.add(ant);
                    });
                } else if (hat.mod === 'starCrest') {
                    const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.20), gemMat);
                    st.position.set(0, 0.15, -0.84); rig.hatMount.add(st);
                } else if (hat.mod === 'flameTips') {
                    for (let i = 0; i < 3; i++) {
                        const fl = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.65, 6), accMat);
                        fl.position.set((i - 1) * 0.28, 0.65, 0.12); rig.hatMount.add(fl);
                    }
                } else if (hat.mod === 'crownSpikes') {
                    for (let i = 0; i < 6; i++) {
                        const a = (i / 6) * Math.PI * 2;
                        const sp = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.45, 5), accMat), 1.08);
                        sp.position.set(Math.cos(a) * 0.62, 0.52, Math.sin(a) * 0.62); rig.hatMount.add(sp);
                    }
                } else if (hat.mod === 'twinWings') {
                    [-1, 1].forEach(s => {
                        const w = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.85, 4), accMat), 1.08);
                        w.position.set(s * 0.88, 0.18, 0.15); w.rotation.z = -s * 1.1; rig.hatMount.add(w);
                    });
                } else if (hat.mod === 'thirdEye') {
                    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), gemMat);
                    eye.scale.set(1.2, 0.7, 0.6); eye.position.set(0, -0.05, -0.82);
                    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.04, 8, 18), accMat);
                    ring.position.set(0, -0.05, -0.80); rig.hatMount.add(eye, ring);
                } else if (hat.mod === 'lightningArc') {
                    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.05, 6, 18, Math.PI), accMat);
                    arc.position.y = 0.25; rig.hatMount.add(arc);
                } else if (hat.mod === 'orbitMoons') {
                    [-1, 1].forEach(s => {
                        const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), gemMat);
                        m.position.set(s * 1.08, 0.48, -0.1); rig.hatMount.add(m);
                    });
                } else if (hat.mod === 'mechEars') {
                    [-1, 1].forEach(s => {
                        const ear = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, 0.24), accMat), 1.08);
                        ear.position.set(s * 0.68, 0.42, 0); ear.rotation.z = -s * 0.22; rig.hatMount.add(ear);
                    });
                } else if (hat.mod === 'dragonCrest') {
                    for (let i = 0; i < 4; i++) {
                        const fin = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.52 - i * 0.06, 4), accMat), 1.08);
                        fin.position.set(0, 0.58 - i * 0.14, -0.25 + i * 0.34); fin.rotation.x = -0.35; rig.hatMount.add(fin);
                    }
                }
            }

            // --- 12 UNIQUE HAND-CRAFTED 3D WEAPONS ---
            const weapon = equipped.weapons ? ITEM_BY_ID[equipped.weapons] : CATALOG.weapons[0];
            if (weapon) {
                const wMat = makeToonMat(weapon.color, weapon.color, 0.32);
                const accMat = makeToonMat(weapon.accent, weapon.accent, 0.25);
                const darkMat = makeToonMat(0x1e2236);
                const metalMat = makeToonMat(0x94a3b8);

                if (weapon.style === 'katana') {
                    const g = new THREE.Group();
                    const pommel = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.055, 0.09, 10), accMat), 1.10);
                    pommel.position.y = -0.28;
                    const hilt = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.058, 0.54, 10), darkMat), 1.10);
                    for (let w = 0; w < 4; w++) {
                        const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.015, 6, 12), accMat);
                        wrap.rotation.x = Math.PI / 2; wrap.rotation.y = (w % 2 ? 0.35 : -0.35);
                        wrap.position.y = -0.18 + w * 0.11;
                        g.add(wrap);
                    }
                    const tsuba = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.045, 16), accMat), 1.08);
                    tsuba.position.y = 0.28;
                    const habaki = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.12, 0.16), metalMat);
                    habaki.position.y = 0.36;
                    const spine = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.036, 2.04, 0.06), darkMat), 1.08);
                    spine.position.set(0, 1.38, 0.04);
                    const blade = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.032, 2.04, 0.10), wMat), 1.08);
                    blade.position.set(0, 1.38, -0.02);
                    const tip = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.38, 4), wMat), 1.08);
                    tip.scale.set(0.45, 1, 1); tip.position.set(0, 2.58, -0.01); tip.rotation.y = Math.PI / 4;
                    g.add(pommel, hilt, tsuba, habaki, spine, blade, tip);
                    g.rotation.x = -Math.PI / 2 + 0.32;
                    rig.weaponMount.add(g);
                } else if (weapon.style === 'buster') {
                    // Massive Anime Titan Buster Sword
                    const g = new THREE.Group();
                    const pommel = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.08, 0.10, 10), accMat), 1.10);
                    pommel.position.y = -0.32;
                    const hilt = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.65, 10), darkMat), 1.10);
                    const guard = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.15, 0.24), darkMat), 1.06);
                    guard.position.y = 0.34;
                    const guardTrim = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.26), metalMat);
                    guardTrim.position.y = 0.38;
                    const spine = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.34, 0.20), darkMat), 1.05);
                    spine.position.set(0, 1.56, 0.16);
                    const blade = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.34, 0.36), wMat), 1.05);
                    blade.position.set(0, 1.56, -0.08);
                    const tip = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.56, 4), wMat), 1.06);
                    tip.scale.set(0.35, 1, 1); tip.position.y = 3.00; tip.rotation.y = Math.PI / 4;
                    [0.78, 1.14].forEach(sy => {
                        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.10, 0.025, 8, 14), metalMat);
                        ring.rotation.y = Math.PI / 2; ring.position.set(0, sy, -0.04);
                        const slot = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.13, 12), accMat);
                        slot.rotation.z = Math.PI / 2; slot.position.set(0, sy, -0.04);
                        g.add(ring, slot);
                    });
                    g.add(pommel, hilt, guard, guardTrim, spine, blade, tip);
                    g.rotation.x = -Math.PI / 2 + 0.32;
                    rig.weaponMount.add(g);
                } else if (weapon.style === 'scythe') {
                    // Crimson Reaper Death Scythe
                    const g = new THREE.Group();
                    const buttSpike = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.28, 8), metalMat), 1.08);
                    buttSpike.rotation.x = Math.PI; buttSpike.position.y = -0.62;
                    const shaft = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 2.95, 12), accMat), 1.10);
                    shaft.position.y = 0.95;
                    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.52, 10), darkMat);
                    grip.position.y = 0.0;
                    const neck = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.10, 0.30, 10), darkMat), 1.08);
                    neck.position.y = 2.42;
                    const coreGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), wMat);
                    coreGem.position.set(0, 2.42, -0.10);
                    const backSpur = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 6), metalMat), 1.08);
                    backSpur.rotation.x = Math.PI / 2; backSpur.position.set(0, 2.44, 0.26);
                    const bladeCurve = new THREE.CatmullRomCurve3([
                        new THREE.Vector3(0, 2.45, 0),
                        new THREE.Vector3(0, 2.64, -0.68),
                        new THREE.Vector3(0, 2.18, -1.40),
                        new THREE.Vector3(0, 1.44, -1.68)
                    ]);
                    const scytheBlade = addAnimeOutline(new THREE.Mesh(new THREE.TubeGeometry(bladeCurve, 20, 0.13, 8, false), wMat), 1.08);
                    scytheBlade.scale.set(0.32, 1.0, 1.0);
                    const spineCurve = new THREE.CatmullRomCurve3([
                        new THREE.Vector3(0, 2.52, 0.02),
                        new THREE.Vector3(0, 2.72, -0.68),
                        new THREE.Vector3(0, 2.24, -1.45)
                    ]);
                    const scytheSpine = new THREE.Mesh(new THREE.TubeGeometry(spineCurve, 16, 0.055, 6, false), darkMat);
                    scytheSpine.scale.set(0.6, 1.0, 1.0);
                    g.add(buttSpike, shaft, grip, neck, coreGem, backSpur, scytheBlade, scytheSpine);
                    g.rotation.x = -Math.PI / 2 + 0.30;
                    rig.weaponMount.add(g);
                } else if (weapon.style === 'excalibur') {
                    // Radiant Winged Golden Solar Excalibur
                    const g = new THREE.Group();
                    const pommel = addAnimeOutline(new THREE.Mesh(new THREE.OctahedronGeometry(0.11), accMat), 1.10);
                    pommel.position.y = -0.30;
                    const hilt = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.065, 0.54, 10), accMat), 1.10);
                    const guardBar = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.11, 0.18), accMat), 1.08);
                    guardBar.position.y = 0.30;
                    const wingL = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.62, 6), wMat), 1.08);
                    wingL.position.set(-0.32, 0.42, 0); wingL.rotation.z = 1.10;
                    const wingR = wingL.clone(); wingR.position.x = 0.32; wingR.rotation.z = -1.10;
                    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), accMat);
                    gem.position.set(0, 0.32, 0);
                    const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.10, 0.10), accMat);
                    fuller.position.y = 1.46;
                    const blade = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.25, 0.30), wMat), 1.06);
                    blade.position.y = 1.48;
                    const tip = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.50, 4), wMat), 1.08);
                    tip.scale.set(0.45, 1, 1); tip.position.y = 2.84; tip.rotation.y = Math.PI / 4;
                    g.add(pommel, hilt, guardBar, wingL, wingR, gem, fuller, blade, tip);
                    g.rotation.x = -Math.PI / 2 + 0.32;
                    rig.weaponMount.add(g);
                } else if (weapon.style === 'halberd') {
                    // Long Frost Halberd Polearm (gripped near the middle)
                    const g = new THREE.Group();
                    const shaft = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 4.3, 10), darkMat), 1.10);
                    shaft.position.y = 0.25;
                    const gripWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.55, 10), accMat);
                    gripWrap.position.y = 0.05;
                    const buttCap = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.30, 8), metalMat), 1.08);
                    buttCap.rotation.x = Math.PI; buttCap.position.y = -2.02;
                    const collar = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.22, 10), metalMat), 1.08);
                    collar.position.y = 2.20;
                    const spike = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.85, 6), accMat), 1.08);
                    spike.position.y = 2.78;
                    const axe = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 16, 1, false, -0.75, 1.5), wMat), 1.06);
                    axe.rotation.z = Math.PI / 2; axe.position.set(0, 2.15, -0.18);
                    const fluke = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 6), metalMat), 1.08);
                    fluke.rotation.x = Math.PI / 2; fluke.position.set(0, 2.18, 0.24);
                    g.add(shaft, gripWrap, buttCap, collar, spike, axe, fluke);
                    g.rotation.x = -Math.PI / 2 + 0.25;
                    rig.weaponMount.add(g);
                } else if (weapon.style === 'spear') {
                    // Full-Length Shadow Spear (gripped right near the middle!)
                    const shaft = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 4.4, 10), wMat), 1.10);
                    shaft.rotation.x = Math.PI / 2; shaft.position.z = -0.25;
                    const gripWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.56, 10), darkMat);
                    gripWrap.rotation.x = Math.PI / 2; gripWrap.position.z = 0.0;
                    const buttCap = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.28, 8), accMat), 1.08);
                    buttCap.rotation.x = Math.PI / 2; buttCap.position.z = 2.05;
                    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.08, 0.18, 10), accMat);
                    collar.rotation.x = Math.PI / 2; collar.position.z = -2.38;
                    const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.45, 10), accMat);
                    tassel.rotation.x = Math.PI / 2; tassel.position.z = -2.20;
                    const head = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.90, 6), metalMat), 1.08);
                    head.scale.set(0.65, 1, 1); head.rotation.x = -Math.PI / 2; head.position.z = -2.85;
                    const ridge = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.72, 4), accMat);
                    ridge.rotation.x = -Math.PI / 2; ridge.position.z = -2.80;
                    rig.weaponMount.add(shaft, gripWrap, buttCap, collar, tassel, head, ridge);
                } else if (weapon.style === 'trident') {
                    // Full-Length Golden Thunder Trident (gripped near the middle)
                    const shaft = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.1, 10), wMat), 1.10);
                    shaft.rotation.x = Math.PI / 2; shaft.position.z = -0.20;
                    const gripWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.52, 10), darkMat);
                    gripWrap.rotation.x = Math.PI / 2; gripWrap.position.z = 0.0;
                    const buttCap = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 8), accMat), 1.08);
                    buttCap.rotation.x = Math.PI / 2; buttCap.position.z = 1.96;
                    const crown = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.09, 0.22, 12), accMat), 1.08);
                    crown.rotation.x = Math.PI / 2; crown.position.z = -2.18;
                    const cross = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.11, 0.13), wMat), 1.08);
                    cross.position.z = -2.28;
                    [-0.36, 0, 0.36].forEach((px, idx) => {
                        const prong = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.085, idx === 1 ? 0.98 : 0.72, 6), idx === 1 ? accMat : wMat), 1.08);
                        prong.rotation.x = -Math.PI / 2;
                        prong.position.set(px, 0, idx === 1 ? -2.76 : -2.62);
                        rig.weaponMount.add(prong);
                    });
                    rig.weaponMount.add(shaft, gripWrap, buttCap, crown, cross);
                } else if (weapon.style === 'cannon') {
                    // Dragon Cannon Plasma Launcher
                    const grip = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.16), darkMat), 1.08);
                    grip.position.set(0, -0.18, 0.05); grip.rotation.x = 0.2;
                    const foreGrip = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.12), darkMat), 1.08);
                    foreGrip.position.set(0, -0.16, -0.78);
                    const tube = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.23, 1.98, 16), darkMat), 1.05);
                    tube.rotation.x = Math.PI / 2; tube.position.set(0, 0.16, -0.42);
                    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 1.25), metalMat);
                    topRail.position.set(0, 0.42, -0.45);
                    const sight = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.12, 0.24), accMat), 1.08);
                    sight.position.set(0, 0.50, -0.25);
                    const jaw = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.28, 0.44, 14), wMat), 1.06);
                    jaw.rotation.x = Math.PI / 2; jaw.position.set(0, 0.16, -1.48);
                    const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.10, 12), accMat);
                    bore.rotation.x = Math.PI / 2; bore.position.set(0, 0.16, -1.68);
                    const core1 = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 8, 18), accMat);
                    core1.position.set(0, 0.16, -0.88);
                    const core2 = core1.clone(); core2.position.z = -0.46;
                    rig.weaponMount.add(grip, foreGrip, tube, topRail, sight, jaw, bore, core1, core2);
                } else if (weapon.style === 'railgun') {
                    // Long Twin-Rail Sniper
                    const grip = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.14), darkMat), 1.08);
                    grip.position.set(0, -0.14, 0.04); grip.rotation.x = 0.26;
                    const mag = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.36, 0.18), accMat), 1.08);
                    mag.position.set(0, -0.14, -0.38); mag.rotation.x = -0.18;
                    const stock = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.65), darkMat), 1.06);
                    stock.position.set(0, 0.06, 0.42);
                    const receiver = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 1.15), darkMat), 1.06);
                    receiver.position.set(0, 0.12, -0.35);
                    const railTop = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 1.70), metalMat), 1.08);
                    railTop.position.set(0, 0.21, -1.48);
                    const railBot = railTop.clone(); railBot.position.y = 0.06;
                    const beamCore = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 1.62), wMat);
                    beamCore.position.set(0, 0.135, -1.44);
                    [-1.0, -1.45, -1.9].forEach(cz => {
                        const coil = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.10), accMat);
                        coil.position.set(0, 0.135, cz);
                        rig.weaponMount.add(coil);
                    });
                    const scope = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.64, 12), accMat), 1.08);
                    scope.rotation.x = Math.PI / 2; scope.position.set(0, 0.35, -0.32);
                    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 12), wMat);
                    lens.rotation.x = Math.PI / 2; lens.position.set(0, 0.35, -0.64);
                    rig.weaponMount.add(grip, mag, stock, receiver, railTop, railBot, beamCore, scope, lens);
                } else if (weapon.style === 'bowblaster') {
                    // Starlight Energy Crossbow / Bow-Blaster
                    const grip = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.32, 0.14), darkMat), 1.08);
                    grip.position.set(0, -0.14, 0.04); grip.rotation.x = 0.22;
                    const body = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 1.08), darkMat), 1.06);
                    body.position.set(0, 0.10, -0.35);
                    const bow = addAnimeOutline(new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.06, 8, 22, Math.PI * 0.9), wMat), 1.08);
                    bow.rotation.x = Math.PI / 2; bow.rotation.z = Math.PI * 0.05; bow.position.set(0, 0.10, -0.55);
                    [-0.66, 0.66].forEach(lx => {
                        const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.10), accMat);
                        tip.position.set(lx, 0.10, -0.44);
                        rig.weaponMount.add(tip);
                    });
                    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.72, 6), accMat);
                    arrow.rotation.x = -Math.PI / 2; arrow.position.set(0, 0.16, -0.92);
                    const sight = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 6, 12), accMat);
                    sight.position.set(0, 0.26, -0.22);
                    rig.weaponMount.add(grip, body, bow, arrow, sight);
                } else if (weapon.style === 'hammer') {
                    // Massive Twin-Headed Titan Warhammer
                    const g = new THREE.Group();
                    const pommel = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 6), accMat), 1.08);
                    pommel.rotation.x = Math.PI; pommel.position.y = -0.56;
                    const shaft = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.07, 2.8, 10), darkMat), 1.10);
                    shaft.position.y = 0.95;
                    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.60, 10), accMat);
                    grip.position.y = 0.05;
                    const head = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 1.08, 8), wMat), 1.06);
                    head.rotation.z = Math.PI / 2; head.position.y = 2.35;
                    [-0.56, 0.56].forEach(hx => {
                        const face = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.35, 0.12, 8), metalMat), 1.06);
                        face.rotation.z = Math.PI / 2; face.position.set(hx, 2.35, 0);
                        g.add(face);
                    });
                    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.22, 8), accMat);
                    band.rotation.z = Math.PI / 2; band.position.y = 2.35;
                    const topSpike = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.36, 6), accMat), 1.08);
                    topSpike.position.y = 2.82;
                    g.add(pommel, shaft, grip, head, band, topSpike); g.rotation.x = -Math.PI / 2 + 0.32;
                    rig.weaponMount.add(g);
                } else if (weapon.style === 'battleaxe') {
                    // Double-Bladed Viking Battle Axe
                    const g = new THREE.Group();
                    const shaft = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 2.75, 10), makeToonMat(0x78350f)), 1.10);
                    shaft.position.y = 0.95;
                    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.56, 10), darkMat);
                    grip.position.y = 0.02;
                    const collar = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.24), darkMat), 1.06);
                    collar.position.y = 2.22;
                    const blade1 = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.09, 16, 1, false, -0.78, 1.56), wMat), 1.06);
                    blade1.rotation.z = Math.PI / 2; blade1.position.set(0, 2.24, -0.10);
                    const blade2 = blade1.clone(); blade2.rotation.y = Math.PI; blade2.position.z = 0.10;
                    const cap = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.42, 6), accMat), 1.08);
                    cap.position.y = 2.58;
                    g.add(shaft, grip, collar, blade1, blade2, cap); g.rotation.x = -Math.PI / 2 + 0.32;
                    rig.weaponMount.add(g);
                } else if (weapon.style === 'bostaff') {
                    // Long Red & Gold Shaolin Bo Staff
                    const shaft = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 4.2, 12), wMat), 1.10);
                    shaft.rotation.x = Math.PI / 2; shaft.position.z = -0.6;
                    const gripWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.65, 12), makeToonMat(0x1e2236));
                    gripWrap.rotation.x = Math.PI / 2; gripWrap.position.z = -0.6;
                    [-2.6, 1.4].forEach(ez => {
                        const tip = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.34, 12), accMat), 1.08);
                        tip.rotation.x = Math.PI / 2; tip.position.z = ez;
                        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.022, 6, 14), accMat);
                        ring.position.z = ez + (ez < 0 ? -0.20 : 0.20);
                        rig.weaponMount.add(tip, ring);
                    });
                    rig.weaponMount.add(shaft, gripWrap);
                } else if (weapon.style === 'chainsaw') {
                    // Industrial Revving Chainsaw Blade
                    const g = new THREE.Group();
                    const motor = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.56, 0.46), wMat), 1.06);
                    motor.position.y = 0.25;
                    const loopHandle = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.038, 8, 14, Math.PI), darkMat);
                    loopHandle.position.set(0, 0.52, 0.02);
                    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.24, 8), metalMat);
                    exhaust.rotation.z = Math.PI / 2; exhaust.position.set(0.22, 0.32, 0.12);
                    const bar = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.98, 0.34), darkMat), 1.06);
                    bar.position.y = 1.46;
                    const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.04, 0.40), accMat);
                    teeth.position.y = 1.46;
                    for (let t = 0; t < 7; t++) {
                        const ty = 0.68 + t * 0.26;
                        const toothF = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.11, 4), metalMat);
                        toothF.rotation.x = -Math.PI / 2; toothF.position.set(0, ty, -0.22);
                        const toothB = toothF.clone(); toothB.rotation.x = Math.PI / 2; toothB.position.z = 0.22;
                        g.add(toothF, toothB);
                    }
                    g.add(motor, loopHandle, exhaust, bar, teeth); g.rotation.x = -Math.PI / 2 + 0.30;
                    rig.weaponMount.add(g);
                } else if (weapon.style === 'gloves') {
                    // Oversized Red Knockout Boxing Glove
                    const glove = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), wMat), 1.07);
                    glove.scale.set(0.95, 0.95, 1.25); glove.position.z = -0.18;
                    const thumb = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), wMat), 1.08);
                    thumb.scale.set(0.85, 0.85, 1.35); thumb.position.set(0.26, -0.05, -0.10);
                    const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.14), accMat);
                    knuckle.position.set(0, 0.12, -0.54);
                    const cuff = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.24, 0.26, 14), accMat), 1.08);
                    cuff.rotation.x = Math.PI / 2; cuff.position.z = 0.22;
                    rig.weaponMount.add(glove, thumb, knuckle, cuff);
                } else if (weapon.style === 'wizstaff') {
                    // Gnarled Arcane Wizard Staff with Floating Magic Crystal Orb
                    const shaft = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 3.6, 10), wMat), 1.10);
                    shaft.rotation.x = Math.PI / 2; shaft.position.z = -0.85;
                    const gripWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.52, 10), accMat);
                    gripWrap.rotation.x = Math.PI / 2; gripWrap.position.z = -0.05;
                    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.055, 8, 18), makeToonMat(0xfbbf24));
                    ring.position.z = -2.75;
                    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.025, 6, 20), accMat);
                    halo.rotation.y = Math.PI / 3; halo.position.z = -2.75;
                    const orb = addAnimeOutline(new THREE.Mesh(new THREE.OctahedronGeometry(0.25), accMat), 1.12);
                    orb.position.z = -2.75;
                    rig.weaponMount.add(shaft, gripWrap, ring, halo, orb);
                } else if (weapon.style === 'minigun') {
                    // Chunky 6-Barrel Rotary Minigun (right hand on rear grip, left hand on top carry handle!)
                    const rearGrip = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.32, 0.15), darkMat), 1.08);
                    rearGrip.position.set(0, -0.08, 0.02); rearGrip.rotation.x = 0.25;
                    const housing = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.88, 14), wMat), 1.06);
                    housing.rotation.x = Math.PI / 2; housing.position.set(0, 0.08, -0.45);
                    const carryHandle = addAnimeOutline(new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.042, 8, 14, Math.PI), darkMat), 1.08);
                    carryHandle.position.set(0, 0.36, -0.48);
                    const drum = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.42, 12), accMat), 1.06);
                    drum.rotation.z = Math.PI / 2; drum.position.set(0, -0.22, -0.52);
                    for (let b = 0; b < 6; b++) {
                        const a = (b / 6) * Math.PI * 2;
                        const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.62, 8), metalMat);
                        brl.rotation.x = Math.PI / 2;
                        brl.position.set(Math.cos(a) * 0.15, 0.08 + Math.sin(a) * 0.15, -1.58);
                        rig.weaponMount.add(brl);
                    }
                    [-1.35, -2.15].forEach(cz => {
                        const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.045, 8, 16), accMat);
                        clamp.position.set(0, 0.08, cz);
                        rig.weaponMount.add(clamp);
                    });
                    rig.weaponMount.add(rearGrip, housing, carryHandle, drum);
                } else if (weapon.style === 'shotgun') {
                    // Tactical Pump-Action Spread Shotgun
                    const stock = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.24, 0.64), makeToonMat(0x78350f)), 1.06);
                    stock.position.set(0, 0.02, 0.40);
                    const body = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.90), wMat), 1.06);
                    body.position.set(0, 0.12, -0.25);
                    const shells = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.10, 0.34), accMat);
                    shells.position.set(0, 0.13, -0.25);
                    const barrel = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 1.28, 10), metalMat), 1.08);
                    barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.18, -1.16);
                    const magTube = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.050, 1.15, 10), darkMat);
                    magTube.rotation.x = Math.PI / 2; magTube.position.set(0, 0.06, -1.10);
                    const pump = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.46, 10), accMat), 1.08);
                    pump.rotation.x = Math.PI / 2; pump.position.set(0, 0.06, -1.05);
                    const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.06), accMat);
                    frontSight.position.set(0, 0.26, -1.72);
                    rig.weaponMount.add(stock, body, shells, barrel, magTube, pump, frontSight);
                } else if (weapon.style === 'lightsaber') {
                    const g = new THREE.Group();
                    const pommel = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.10, 12), darkMat), 1.10);
                    pommel.position.y = -0.32;
                    const hilt = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.62, 12), accMat), 1.10);
                    const switchBox = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.14), darkMat);
                    switchBox.position.set(0, 0.06, -0.04);
                    const emitter = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.078, 0.16, 12), darkMat), 1.08);
                    emitter.position.y = 0.34;
                    const innerCore = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.34, 10), makeToonMat(0xffffff, 0xffffff, 0.95));
                    innerCore.position.y = 1.56;
                    const beam = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 2.36, 12), makeToonMat(weapon.color, weapon.color, 0.85)), 1.16);
                    beam.position.y = 1.56;
                    g.add(pommel, hilt, switchBox, emitter, innerCore, beam); g.rotation.x = -Math.PI / 2 + 0.32;
                    rig.weaponMount.add(g);
                } else if (weapon.style === 'mace') {
                    const g = new THREE.Group();
                    const shaft = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 2.2, 10), accMat), 1.10);
                    shaft.position.y = 0.78;
                    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.54, 10), darkMat);
                    grip.position.y = 0.02;
                    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.08, 0.18, 10), metalMat);
                    collar.position.y = 1.70;
                    const ball = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), wMat), 1.06);
                    ball.position.y = 2.04;
                    g.add(shaft, grip, collar, ball);
                    [[0, 0.44, 0], [0.44, 0, 0], [-0.44, 0, 0], [0, 0, 0.44], [0, 0, -0.44], [0.30, 0.30, 0], [-0.30, 0.30, 0], [0, 0.30, 0.30], [0, 0.30, -0.30]].forEach(([sx, sy, sz]) => {
                        const sp = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.30, 6), accMat), 1.08);
                        sp.position.set(sx, 2.04 + sy, sz);
                        if (sx !== 0 && sy === 0) sp.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
                        if (sz !== 0 && sy === 0) sp.rotation.x = sz > 0 ? Math.PI / 2 : -Math.PI / 2;
                        if (sy > 0 && sx !== 0) sp.rotation.z = sx > 0 ? -Math.PI / 4 : Math.PI / 4;
                        if (sy > 0 && sz !== 0) sp.rotation.x = sz > 0 ? Math.PI / 4 : -Math.PI / 4;
                        g.add(sp);
                    });
                    g.rotation.x = -Math.PI / 2 + 0.32;
                    rig.weaponMount.add(g);
                } else if (weapon.style === 'lollipop') {
                    const g = new THREE.Group();
                    const stick = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 2.2, 10), accMat), 1.10);
                    stick.position.y = 0.85;
                    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 6, 12), accMat);
                    bow.position.y = 1.72;
                    const candy = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.22, 22), wMat), 1.06);
                    candy.rotation.z = Math.PI / 2; candy.position.y = 2.36;
                    [0.40, 0.20].forEach(sr => {
                        const swirl = new THREE.Mesh(new THREE.TorusGeometry(sr, 0.055, 8, 20), accMat);
                        swirl.rotation.y = Math.PI / 2; swirl.position.set(0.115, 2.36, 0);
                        const swirl2 = swirl.clone(); swirl2.position.x = -0.115;
                        g.add(swirl, swirl2);
                    });
                    g.add(stick, bow, candy); g.rotation.x = -Math.PI / 2 + 0.32;
                    rig.weaponMount.add(g);
                } else if (weapon.style === 'crossbow') {
                    const grip = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.32, 0.14), darkMat), 1.08);
                    grip.position.set(0, -0.12, 0.05); grip.rotation.x = 0.22;
                    const stock = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 1.38), wMat), 1.06);
                    stock.position.set(0, 0.10, -0.35);
                    const prod = addAnimeOutline(new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.058, 8, 20, Math.PI * 0.85), accMat), 1.08);
                    prod.rotation.x = Math.PI / 2; prod.rotation.z = Math.PI * 0.075; prod.position.set(0, 0.12, -0.75);
                    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.42, 6), metalMat);
                    string.rotation.z = Math.PI / 2; string.position.set(0, 0.12, -0.45);
                    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.95, 8), metalMat);
                    bolt.rotation.x = Math.PI / 2; bolt.position.set(0, 0.18, -0.84);
                    const boltTip = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 4), accMat);
                    boltTip.rotation.x = -Math.PI / 2; boltTip.position.set(0, 0.18, -1.36);
                    rig.weaponMount.add(grip, stock, prod, string, bolt, boltTip);
                } else if (weapon.style === 'rpg') {
                    const grip = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.14), darkMat), 1.08);
                    grip.position.set(0, -0.14, 0.02);
                    const foreGrip = grip.clone(); foreGrip.position.set(0, -0.12, -0.58);
                    const tube = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.55, 14), wMat), 1.06);
                    tube.rotation.x = Math.PI / 2; tube.position.set(0, 0.18, -0.35);
                    [-0.95, 0.15].forEach(bz => {
                        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.22, 14), darkMat);
                        band.rotation.x = Math.PI / 2; band.position.set(0, 0.18, bz);
                        rig.weaponMount.add(band);
                    });
                    const sight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.12), accMat);
                    sight.position.set(0, 0.40, -1.15);
                    const warhead = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.74, 12), accMat), 1.07);
                    warhead.rotation.x = -Math.PI / 2; warhead.position.set(0, 0.18, -1.94);
                    const flare = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.27, 0.36, 12), darkMat), 1.06);
                    flare.rotation.x = Math.PI / 2; flare.position.set(0, 0.18, 1.05);
                    rig.weaponMount.add(grip, foreGrip, tube, sight, warhead, flare);
                } else if (weapon.style === 'flamethrower') {
                    const grip = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.14), darkMat), 1.08);
                    grip.position.set(0, -0.16, 0.05); grip.rotation.x = 0.2;
                    [-0.10, 0.10].forEach(tx => {
                        const tank = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.95, 12), wMat), 1.06);
                        tank.rotation.x = Math.PI / 2; tank.position.set(tx, -0.06, -0.38);
                        rig.weaponMount.add(tank);
                    });
                    const shroud = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.85, 12), darkMat), 1.06);
                    shroud.rotation.x = Math.PI / 2; shroud.position.set(0, 0.16, -0.58);
                    const nozzle = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 1.55, 12), metalMat), 1.08);
                    nozzle.rotation.x = Math.PI / 2; nozzle.position.set(0, 0.16, -0.88);
                    const pilot = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.40, 8), accMat);
                    pilot.rotation.x = -Math.PI / 2; pilot.position.set(0, 0.16, -1.82);
                    rig.weaponMount.add(grip, shroud, nozzle, pilot);
                } else if (weapon.style === 'twinblade') {
                    // Double-Ended Crimson Twinblade Glaive
                    const hilt = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.18, 10), accMat), 1.10);
                    hilt.rotation.x = Math.PI / 2;
                    [-0.55, 0.55].forEach(ez => {
                        const guard = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.14, 12), darkMat), 1.08);
                        guard.rotation.x = Math.PI / 2; guard.position.z = ez;
                        rig.weaponMount.add(guard);
                    });
                    const b1 = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.85, 10), makeToonMat(weapon.color, weapon.color, 0.85)), 1.12);
                    b1.rotation.x = Math.PI / 2; b1.position.z = -1.52;
                    const b2 = b1.clone(); b2.position.z = 1.52;
                    rig.weaponMount.add(hilt, b1, b2);
                } else if (weapon.style === 'boomerang') {
                    const grip = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.34, 10), darkMat), 1.08);
                    grip.position.set(0, -0.02, 0.02);
                    const wingL = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.07, 0.22), wMat), 1.06);
                    wingL.position.set(-0.28, 0.10, -0.45); wingL.rotation.y = 0.55;
                    const wingR = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.07, 0.22), wMat), 1.06);
                    wingR.position.set(0.28, 0.10, -0.45); wingR.rotation.y = -0.55;
                    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), accMat);
                    core.position.set(0, 0.12, -0.25);
                    rig.weaponMount.add(grip, wingL, wingR, core);
                } else if (weapon.style === 'wrench') {
                    const g = new THREE.Group();
                    const handle = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.2, 0.24), wMat), 1.06);
                    handle.position.y = 0.95;
                    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.1, 0.10), metalMat);
                    rib.position.y = 1.15;
                    const jaw = addAnimeOutline(new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.14, 8, 16, Math.PI * 1.45), wMat), 1.06);
                    jaw.rotation.y = Math.PI / 2; jaw.rotation.z = -0.3; jaw.position.y = 2.28;
                    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.65, 0.28), accMat);
                    grip.position.y = 0.22;
                    g.add(handle, rib, jaw, grip); g.rotation.x = -Math.PI / 2 + 0.32;
                    rig.weaponMount.add(g);
                } else if (weapon.style === 'guitar') {
                    // Radical V-Shaped Rockstar Electric Guitar!
                    const g = new THREE.Group();
                    const headstock = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.32, 0.24), wMat), 1.08);
                    headstock.position.y = -0.22;
                    const neck = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.55, 0.18), darkMat), 1.08);
                    neck.position.y = 0.65;
                    const wing1 = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.18, 0.42), wMat), 1.06);
                    wing1.position.set(0, 1.88, -0.28); wing1.rotation.x = 0.38;
                    const wing2 = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.18, 0.42), wMat), 1.06);
                    wing2.position.set(0, 1.88, 0.28); wing2.rotation.x = -0.38;
                    const pick = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.52, 0.34), accMat);
                    pick.position.set(0, 1.65, 0);
                    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.26), metalMat);
                    bridge.position.set(0, 1.92, 0);
                    g.add(headstock, neck, wing1, wing2, pick, bridge); g.rotation.x = -Math.PI / 2 + 0.32;
                    rig.weaponMount.add(g);
                } else if (weapon.style === 'smg') {
                    const grip = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.32, 0.14), darkMat), 1.08);
                    grip.position.set(0, -0.12, 0.02); grip.rotation.x = 0.22;
                    const stock = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.18, 0.34), metalMat), 1.06);
                    stock.position.set(0, 0.10, 0.26);
                    const body = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.88), darkMat), 1.06);
                    body.position.set(0, 0.12, -0.26);
                    const pulse = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.09, 0.58), wMat);
                    pulse.position.set(0, 0.14, -0.32);
                    const sight = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 0.18), accMat), 1.08);
                    sight.position.set(0, 0.28, -0.20);
                    const mag = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.48, 0.14), accMat), 1.08);
                    mag.position.set(0, -0.20, -0.38); mag.rotation.x = -0.25;
                    const barrel = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.52, 10), metalMat), 1.08);
                    barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.13, -0.90);
                    const muzzle = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.14, 10), accMat), 1.08);
                    muzzle.rotation.x = Math.PI / 2; muzzle.position.set(0, 0.13, -1.16);
                    rig.weaponMount.add(grip, stock, body, pulse, sight, mag, barrel, muzzle);
                } else {
                    // Plasma Pistol
                    const grip = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.16), darkMat), 1.08);
                    grip.position.set(0, -0.12, 0.02); grip.rotation.x = 0.28;
                    const magPlate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.18), accMat);
                    magPlate.position.set(0, -0.28, 0.06); magPlate.rotation.x = 0.28;
                    const slide = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.80), darkMat), 1.06);
                    slide.position.set(0, 0.12, -0.24);
                    const glowStrip = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.085, 0.64), wMat);
                    glowStrip.position.set(0, 0.17, -0.28);
                    const sight = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.08), accMat);
                    sight.position.set(0, 0.25, -0.56);
                    const underRail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.26), metalMat);
                    underRail.position.set(0, -0.02, -0.45);
                    const nozzle = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.28, 10), accMat), 1.08);
                    nozzle.rotation.x = Math.PI / 2; nozzle.position.set(0, 0.12, -0.74);
                    rig.weaponMount.add(grip, magPlate, slide, glowStrip, sight, underRail, nozzle);
                }

                // Modular 3D Weapon Attachments
                if (weapon.mod === 'energyCoils') {
                    [-0.45, -0.95].forEach(cz => {
                        const coil = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 16), accMat);
                        coil.position.set(0, 0.12, cz); rig.weaponMount.add(coil);
                    });
                } else if (weapon.mod === 'orbitRunes') {
                    [-0.3, 0.3].forEach(rx => {
                        const r = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), accMat);
                        r.position.set(rx, 0.28, -0.85); rig.weaponMount.add(r);
                    });
                } else if (weapon.mod === 'spikedGuard') {
                    [-1, 1].forEach(s => {
                        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 6), accMat);
                        sp.position.set(s * 0.26, 0.14, -0.35); sp.rotation.z = -s * Math.PI / 2; rig.weaponMount.add(sp);
                    });
                } else if (weapon.mod === 'flameAura' || weapon.mod === 'frostShards') {
                    for (let i = 0; i < 3; i++) {
                        const sh = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 5), accMat);
                        sh.position.set(0, 0.28, -0.45 - i * 0.42); sh.rotation.x = -0.4; rig.weaponMount.add(sh);
                    }
                } else if (weapon.mod === 'laserSight') {
                    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.2, 6), makeToonMat(0xff2a5f, 0xff2a5f, 0.9));
                    beam.rotation.x = Math.PI / 2; beam.position.set(0, 0.14, -1.8); rig.weaponMount.add(beam);
                } else if (weapon.mod === 'twinCore') {
                    [-0.18, 0.18].forEach(cx => {
                        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), accMat);
                        orb.position.set(cx, 0.20, -0.55); rig.weaponMount.add(orb);
                    });
                } else if (weapon.mod === 'dragonWings') {
                    [-1, 1].forEach(s => {
                        const wg = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.68, 4), accMat), 1.08);
                        wg.position.set(s * 0.34, 0.16, -0.45); wg.rotation.z = -s * 1.25; rig.weaponMount.add(wg);
                    });
                } else if (weapon.mod === 'chainWrap') {
                    [-0.25, -0.65, -1.05].forEach(cz => {
                        const lnk = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 6, 12), makeToonMat(0xfbbf24));
                        lnk.rotation.y = 0.5; lnk.position.set(0, 0.12, cz); rig.weaponMount.add(lnk);
                    });
                } else if (weapon.mod === 'prismCore') {
                    const pr = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), accMat);
                    pr.position.set(0, 0.34, -0.55); rig.weaponMount.add(pr);
                } else if (weapon.mod === 'floatingRings') {
                    [-0.5, -1.2].forEach((cz, idx) => {
                        const rg = new THREE.Mesh(new THREE.TorusGeometry(0.32 - idx * 0.06, 0.035, 8, 20), accMat);
                        rg.position.set(0, 0.14, cz); rig.weaponMount.add(rg);
                    });
                } else if (weapon.mod === 'voidOrbs') {
                    for (let i = 0; i < 3; i++) {
                        const vo = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 10), accMat);
                        vo.position.set(Math.sin(i * 2.1) * 0.28, 0.25 + (i % 2) * 0.15, -0.45 - i * 0.48); rig.weaponMount.add(vo);
                    }
                } else if (weapon.mod === 'plasmaFins') {
                    [-1, 1].forEach(s => {
                        const fn = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.95), accMat), 1.08);
                        fn.position.set(s * 0.22, 0.14, -0.75); rig.weaponMount.add(fn);
                    });
                } else if (weapon.mod === 'lightningCoil') {
                    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 6, 18), makeToonMat(0xfef08a, 0xfef08a, 0.8));
                    coil.rotation.x = Math.PI / 2; coil.position.set(0, 0.15, -0.85); rig.weaponMount.add(coil);
                }
            }

            // --- 12 UNIQUE HAND-CRAFTED 3D SHIRTS (WITH REAL MOVING SLEEVES!) ---
            const shirt = equipped.shirts ? ITEM_BY_ID[equipped.shirts] : null;
            if (shirt) {
                const sMat = makeToonMat(shirt.color);
                const aMat = makeToonMat(shirt.accent, shirt.accent, 0.22);

                function addSleeves(mat, len = 0.42, r = 0.165, cuffMat = null) {
                    if (!rig.leftArmMount || !rig.rightArmMount) return;
                    [rig.leftArmMount, rig.rightArmMount].forEach(m => {
                        const shoulderCap = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(r * 1.04, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mat), 1.07);
                        shoulderCap.position.y = 0.01;
                        const sl = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.92, len, 16), mat), 1.07);
                        sl.position.y = -len / 2;
                        m.add(shoulderCap, sl, makeInkRing(r * 0.93, 0.018, -len));
                        if (cuffMat) {
                            const cf = new THREE.Mesh(new THREE.TorusGeometry(r * 0.94, 0.032, 8, 16), cuffMat);
                            cf.rotation.x = Math.PI / 2; cf.position.y = -len + 0.03;
                            const stripe = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.006, r * 0.92 + 0.006, len * 0.88, 12, 1, true, -0.25, 0.50), cuffMat);
                            stripe.position.y = -len / 2;
                            m.add(cf, stripe);
                        }
                    });
                }

                function addConnectedCape(capeMat, trimMat) {
                    const capeGroup = new THREE.Group();
                    // Thick collar & shoulder mantle seamlessly fused to the shirt's upper back & shoulders
                    const collar = addAnimeOutline(new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.085, 10, 22), trimMat), 1.07);
                    collar.rotation.x = Math.PI / 2; collar.position.y = 0.46;
                    const mantle = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.26, 0.34), capeMat), 1.05);
                    mantle.position.set(0, 0.38, 0.14);
                    // Thick solid main cape body (two tapered overlapping slabs so it has real 3D thickness from every angle!)
                    const upperBody = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.92, 0.12), capeMat), 1.05);
                    upperBody.position.set(0, -0.02, 0.34);
                    upperBody.rotation.x = 0.16;
                    const lowerBody = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.02, 0.12), capeMat), 1.04);
                    lowerBody.position.set(0, -0.84, 0.50);
                    lowerBody.rotation.x = 0.20;
                    // Side drape folds for sculpted anime volume
                    [-1, 1].forEach(s => {
                        const fold = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.78, 0.13), capeMat), 1.05);
                        fold.position.set(s * 0.44, -0.42, 0.38);
                        fold.rotation.set(0.18, s * 0.35, -s * 0.10);
                        capeGroup.add(fold);
                    });
                    // Crisp accent hem trim along the bottom edge
                    const hem = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.12, 0.14), trimMat), 1.05);
                    hem.position.set(0, -1.32, 0.60);
                    hem.rotation.x = 0.20;
                    capeGroup.add(collar, mantle, upperBody, lowerBody, hem);
                    rig.shirtMount.add(capeGroup);
                }

                if (shirt.style === 'scarf') {
                    // Iconic Flowing Crimson Anime Hero Scarf (shows yellow torso underneath!)
                    const wrap = addAnimeOutline(new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.13, 12, 24), sMat), 1.06);
                    wrap.rotation.x = Math.PI / 2; wrap.position.y = 0.48;
                    const tailCurve = new THREE.CatmullRomCurve3([
                        new THREE.Vector3(0, 0.44, 0.30),
                        new THREE.Vector3(0.10, 0.15, 0.65),
                        new THREE.Vector3(-0.08, -0.25, 1.05),
                        new THREE.Vector3(0.06, -0.52, 1.48)
                    ]);
                    const tail = addAnimeOutline(new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 16, 0.11, 10, false), sMat), 1.08);
                    tail.scale.set(1.3, 0.55, 1.0);
                    const trim = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), aMat);
                    trim.position.set(0.06, -0.52, 1.48);
                    rig.shirtMount.add(wrap, tail, trim);
                } else if (shirt.style === 'wings') {
                    // Radiant Sculpted Feathered Anime Angel Wings!
                    const harness = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 8, 20), aMat);
                    harness.rotation.x = Math.PI / 2; harness.position.y = 0.25;
                    rig.shirtMount.add(harness);
                    [-1, 1].forEach(sign => {
                        const wg = new THREE.Group();
                        wg.position.set(sign * 0.24, 0.32, 0.28);
                        wg.rotation.y = sign * 0.32;
                        for (let f = 0; f < 5; f++) {
                            const fLen = 1.45 - f * 0.16;
                            const feather = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), f === 0 ? aMat : sMat), 1.07);
                            feather.scale.set(1.0, fLen * 2.4, 0.32);
                            feather.position.set(sign * (0.35 + f * 0.20), 0.35 - f * 0.24, 0.08 + f * 0.04);
                            feather.rotation.z = -sign * (0.45 + f * 0.22);
                            wg.add(feather);
                        }
                        rig.shirtMount.add(wg);
                    });
                } else if (shirt.style === 'jetpack') {
                    // Twin-Rocket Metallic Jetpack with Glowing Blue Thrusters
                    const harness = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.045, 8, 20), makeToonMat(0x1e293b));
                    harness.rotation.x = Math.PI / 2; harness.position.y = 0.20;
                    rig.shirtMount.add(harness);
                    [-0.18, 0.18].forEach(jx => {
                        const tank = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.92, 14), sMat), 1.07);
                        tank.position.set(jx, 0.10, 0.36);
                        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), makeToonMat(0xef4444));
                        cap.position.set(jx, 0.56, 0.36);
                        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 10), aMat);
                        flame.rotation.x = Math.PI; flame.position.set(jx, -0.52, 0.36);
                        rig.shirtMount.add(tank, cap, flame);
                    });
                } else if (shirt.style === 'spiderlegs') {
                    // 4 Articulated Glowing Mechanical Iron-Spider Legs on the Back!
                    const pack = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), sMat), 1.07);
                    pack.scale.set(1.1, 1.2, 0.65); pack.position.set(0, 0.18, 0.28);
                    rig.shirtMount.add(pack);
                    [[-1, 0.48, 1.15], [1, 0.48, 1.15], [-1, 0.08, 0.65], [1, 0.08, 0.65]].forEach(([sx, sy, upY]) => {
                        const curve = new THREE.CatmullRomCurve3([
                            new THREE.Vector3(sx * 0.18, sy, 0.30),
                            new THREE.Vector3(sx * 0.95, sy + upY, 0.42),
                            new THREE.Vector3(sx * 1.48, sy + upY - 0.55, 0.12)
                        ]);
                        const leg = addAnimeOutline(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.065, 8, false), sMat), 1.10);
                        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 6), aMat);
                        tip.position.set(sx * 1.56, sy + upY - 0.72, 0.06); tip.rotation.z = -sx * 0.65;
                        rig.shirtMount.add(leg, tip);
                    });
                } else if (shirt.style === 'batwings') {
                    // Jagged Dark-Crimson Demon Bat Wings
                    [-1, 1].forEach(sign => {
                        const wg = new THREE.Group();
                        wg.position.set(sign * 0.24, 0.28, 0.28);
                        wg.rotation.y = sign * 0.34;
                        for (let f = 0; f < 4; f++) {
                            const rib = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.45 - f * 0.18, 4), f === 0 ? aMat : sMat), 1.07);
                            rib.position.set(sign * (0.38 + f * 0.22), 0.38 - f * 0.25, 0.08);
                            rib.rotation.z = -sign * (0.55 + f * 0.28);
                            wg.add(rib);
                        }
                        rig.shirtMount.add(wg);
                    });
                } else {
                    // Base contoured torso garment + crisp thin black collar/hem ink lines
                    const chest = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.30, 0.96, 24), sMat), 1.06);
                    rig.shirtMount.add(chest, makeInkRing(0.32, 0.022, 0.48), makeInkRing(0.305, 0.024, -0.48));

                    if (shirt.style === 'piratecoat') {
                        addSleeves(sMat, 0.54, 0.175, aMat);
                        const skirt = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.49, 0.74, 20, 1, true, -Math.PI * 0.65, Math.PI * 1.3), sMat), 1.04);
                        skirt.position.y = -0.78;
                        const jabot = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 6), makeToonMat(0xfef3c7));
                        jabot.rotation.x = Math.PI; jabot.position.set(0, 0.28, -0.31);
                        const sash = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.045, 8, 22), aMat);
                        sash.rotation.set(0.75, 0, 0.55); sash.position.y = 0.08;
                        const epL = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), aMat), 1.08);
                        epL.scale.set(1.25, 0.52, 0.92); epL.position.set(-0.34, 0.44, 0);
                        const epR = epL.clone(); epR.position.x = 0.34;
                        rig.shirtMount.add(skirt, jabot, sash, epL, epR);
                    } else if (shirt.style === 'tuxedo') {
                        addSleeves(sMat, 0.54, 0.165, makeToonMat(0xffffff));
                        const vShirt = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.54, 4), makeToonMat(0xffffff));
                        vShirt.rotation.x = Math.PI; vShirt.position.set(0, 0.24, -0.26);
                        const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.46, 0.06), aMat);
                        lapelL.position.set(-0.10, 0.24, -0.31); lapelL.rotation.z = -0.28;
                        const lapelR = lapelL.clone(); lapelR.position.x = 0.10; lapelR.rotation.z = 0.28;
                        const bow = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.10, 0.08), aMat), 1.10);
                        bow.position.set(0, 0.40, -0.33);
                        [-0.08, -0.22].forEach(by => {
                            const btn = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), aMat);
                            btn.position.set(0, by, -0.32); rig.shirtMount.add(btn);
                        });
                        rig.shirtMount.add(vShirt, lapelL, lapelR, bow);
                    } else if (shirt.style === 'spacesuit') {
                        addSleeves(sMat, 0.54, 0.185, aMat);
                        const collarRing = addAnimeOutline(new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.055, 8, 22), aMat), 1.06);
                        collarRing.rotation.x = Math.PI / 2; collarRing.position.y = 0.46;
                        const pack = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.74, 0.32), sMat), 1.06);
                        pack.position.set(0, 0.12, 0.36);
                        const packTrim = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.34), aMat);
                        packTrim.position.set(0, 0.32, 0.36);
                        const panel = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.26, 0.10), aMat), 1.08);
                        panel.position.set(0, 0.14, -0.32);
                        rig.shirtMount.add(collarRing, pack, packTrim, panel);
                    } else if (shirt.style === 'knightplate') {
                        addSleeves(sMat, 0.42, 0.18, aMat);
                        const breastplate = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.31, 0.62, 16), sMat), 1.05);
                        breastplate.position.y = 0.14;
                        const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.62, 0.10), aMat);
                        crossV.position.set(0, 0.10, -0.32);
                        const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.10), aMat);
                        crossH.position.set(0, 0.20, -0.32);
                        const paL = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), aMat), 1.07);
                        paL.scale.set(1.1, 0.85, 1.0); paL.position.set(-0.37, 0.40, 0);
                        const paR = paL.clone(); paR.position.x = 0.37;
                        rig.shirtMount.add(breastplate, crossV, crossH, paL, paR);
                    } else if (shirt.style === 'varsity') {
                        addSleeves(aMat, 0.52, 0.172, sMat);
                        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.045, 8, 22), aMat);
                        collar.rotation.x = Math.PI / 2; collar.position.y = 0.46;
                        const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.05, 8, 22), aMat);
                        stripe.rotation.x = Math.PI / 2; stripe.position.y = -0.44;
                        const badge = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.06), aMat), 1.08);
                        badge.position.set(-0.12, 0.16, -0.32);
                        rig.shirtMount.add(collar, stripe, badge);
                    } else if (shirt.style === 'hawaiian') {
                        addSleeves(sMat, 0.32, 0.17);
                        [[-0.14, 0.20], [0.14, -0.10], [-0.10, -0.26], [0.12, 0.26]].forEach(([fx, fy]) => {
                            const fl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), aMat);
                            fl.scale.set(1, 1, 0.4); fl.position.set(fx, fy, -0.31);
                            rig.shirtMount.add(fl);
                        });
                    } else if (shirt.style === 'spartanarmor') {
                        addConnectedCape(aMat, sMat);
                        const pecL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), sMat);
                        pecL.scale.set(1.0, 0.85, 0.45); pecL.position.set(-0.13, 0.18, -0.29);
                        const pecR = pecL.clone(); pecR.position.x = 0.13;
                        const belt = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.055, 8, 22), aMat);
                        belt.rotation.x = Math.PI / 2; belt.position.y = -0.40;
                        rig.shirtMount.add(pecL, pecR, belt);
                    } else if (shirt.style === 'labcoat') {
                        addSleeves(sMat, 0.54, 0.172);
                        const skirt = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.78, 20, 1, true, -Math.PI * 0.65, Math.PI * 1.3), sMat), 1.04);
                        skirt.position.y = -0.80;
                        const tie = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.56, 0.08), aMat);
                        tie.position.set(0, 0.12, -0.32);
                        const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.06), aMat);
                        pocket.position.set(0.14, 0.16, -0.32);
                        rig.shirtMount.add(skirt, tie, pocket);
                    } else if (shirt.style === 'chefcoat') {
                        addSleeves(sMat, 0.46, 0.17);
                        const neck = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.07, 8, 20), aMat);
                        neck.rotation.x = Math.PI / 2; neck.position.y = 0.46;
                        [-0.08, 0.08].forEach(bx => [0.22, 0.02, -0.18].forEach(by => {
                            const btn = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), inkSeamMat);
                            btn.position.set(bx, by, -0.32); rig.shirtMount.add(btn);
                        }));
                        rig.shirtMount.add(neck);
                    } else if (shirt.style === 'toga') {
                        const sash = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.065, 8, 22), aMat);
                        sash.rotation.set(0.75, 0, 0.65); sash.position.y = 0.08;
                        rig.shirtMount.add(sash);
                    } else if (shirt.style === 'overalls') {
                        addSleeves(aMat, 0.34, 0.165);
                        const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 0.48), sMat);
                        strapL.position.set(-0.14, 0.28, 0);
                        const strapR = strapL.clone(); strapR.position.x = 0.14;
                        const bL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), makeToonMat(0xfbbf24));
                        bL.position.set(-0.14, 0.18, -0.32);
                        const bR = bL.clone(); bR.position.x = 0.14;
                        rig.shirtMount.add(strapL, strapR, bL, bR);
                    } else if (shirt.style === 'biker') {
                        addSleeves(sMat, 0.54, 0.17, aMat);
                        const zip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.90, 0.10), aMat);
                        zip.position.set(0.08, 0, -0.32); zip.rotation.z = -0.14;
                        const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.30, 0.08), aMat);
                        lapelL.position.set(-0.12, 0.32, -0.31); lapelL.rotation.z = -0.35;
                        const belt = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.042, 8, 22), aMat);
                        belt.rotation.x = Math.PI / 2; belt.position.y = -0.40;
                        rig.shirtMount.add(zip, lapelL, belt);
                    } else if (shirt.style === 'tanktop') {
                        const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.36, 0.08), aMat);
                        crossV.position.set(0, 0.08, -0.32);
                        const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 0.08), aMat);
                        crossH.position.set(0, 0.08, -0.32);
                        rig.shirtMount.add(crossV, crossH);
                    } else if (shirt.style === 'wizrobe') {
                        addSleeves(sMat, 0.54, 0.21, aMat);
                        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.06, 8, 22), aMat);
                        collar.rotation.x = Math.PI / 2; collar.position.y = 0.46;
                        const skirt = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.56, 0.92, 22, 1, true), sMat), 1.04);
                        skirt.position.y = -0.86;
                        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), aMat);
                        star.position.set(0, 0.14, -0.34);
                        const sash = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 22), aMat);
                        sash.rotation.x = Math.PI / 2; sash.position.y = -0.36;
                        rig.shirtMount.add(collar, skirt, star, sash);
                    } else if (shirt.style === 'jersey') {
                        addSleeves(sMat, 0.36, 0.185, aMat);
                        const padL = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), sMat), 1.06);
                        padL.scale.set(1.2, 0.72, 1.05); padL.position.set(-0.34, 0.42, 0);
                        const padR = padL.clone(); padR.position.x = 0.34;
                        const emblem = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.06), aMat);
                        emblem.position.set(0, 0.12, -0.31);
                        rig.shirtMount.add(padL, padR, emblem);
                    } else if (shirt.style === 'hoodie') {
                        addSleeves(sMat, 0.52, 0.168, aMat);
                        const hood = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 14), aMat), 1.07);
                        hood.scale.set(1.0, 0.72, 1.15); hood.position.set(0, 0.45, 0.24);
                        [-0.08, 0.08].forEach(dx => {
                            const string = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.32, 6), aMat);
                            string.position.set(dx, 0.30, -0.33);
                            rig.shirtMount.add(string);
                        });
                        const pocket = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.32, 0.24, 18, 1, false, Math.PI * 0.72, Math.PI * 0.56), aMat), 1.04);
                        pocket.position.y = -0.24;
                        rig.shirtMount.add(hood, pocket);
                    } else if (shirt.style === 'gi' || shirt.style === 'dragongi') {
                        addSleeves(sMat, 0.36, 0.18, aMat);
                        const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.74, 0.34), aMat);
                        lapelL.position.set(-0.08, 0.14, -0.18); lapelL.rotation.z = -0.25;
                        const lapelR = lapelL.clone(); lapelR.position.x = 0.08; lapelR.rotation.z = 0.25;
                        const sash = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.17, 22), aMat), 1.05);
                        sash.position.y = -0.36;
                        const knot = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), aMat), 1.08);
                        knot.position.set(0, -0.36, -0.34);
                        const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.05), aMat);
                        tailL.position.set(-0.07, -0.52, -0.34); tailL.rotation.z = -0.18;
                        const tailR = tailL.clone(); tailR.position.x = 0.07; tailR.rotation.z = 0.18;
                        rig.shirtMount.add(lapelL, lapelR, sash, knot, tailL, tailR);
                    } else if (shirt.style === 'cloak') {
                        // Iconic High-Collared Anime Cloud Cloak
                        addSleeves(sMat, 0.56, 0.185, aMat);
                        const highCollar = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.32, 0.36, 22, 1, true), sMat), 1.05);
                        highCollar.position.y = 0.60;
                        const skirt = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.54, 0.88, 22, 1, true), sMat), 1.04);
                        skirt.position.y = -0.82;
                        const zipper = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.38, 0.06), aMat);
                        zipper.position.set(0, -0.22, -0.35);
                        const cloud1 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), aMat);
                        cloud1.scale.set(1.4, 0.8, 0.4); cloud1.position.set(0.15, -0.10, -0.32);
                        const cloud2 = cloud1.clone(); cloud2.position.set(-0.16, -0.58, -0.39);
                        const cloudBack = cloud1.clone(); cloudBack.position.set(0, 0.05, 0.34);
                        rig.shirtMount.add(highCollar, skirt, zipper, cloud1, cloud2, cloudBack, makeInkRing(0.39, 0.022, 0.78));
                    } else if (shirt.style === 'samurai') {
                        // Layered Samurai Cuirass with Gold Pauldrons
                        addSleeves(sMat, 0.38, 0.185, aMat);
                        const band1 = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.042, 8, 22), aMat);
                        band1.rotation.x = Math.PI / 2; band1.position.y = 0.16;
                        const band2 = band1.clone(); band2.position.y = -0.06;
                        const band3 = band1.clone(); band3.position.y = -0.28;
                        const pauldronL = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), aMat), 1.07);
                        pauldronL.position.set(-0.37, 0.40, 0); pauldronL.rotation.z = 0.45;
                        const pauldronR = pauldronL.clone(); pauldronR.position.x = 0.37; pauldronR.rotation.z = -0.45;
                        rig.shirtMount.add(band1, band2, band3, pauldronL, pauldronR);
                    } else if (shirt.style === 'cyberjacket') {
                        addSleeves(sMat, 0.54, 0.172, aMat);
                        const neonCollar = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.32, 0.26, 20, 1, true), aMat), 1.05);
                        neonCollar.position.y = 0.56;
                        const zip = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.31, 0.96, 18, 1, false, Math.PI * 0.92, Math.PI * 0.16), aMat);
                        const ventPack = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 0.14), aMat), 1.06);
                        ventPack.position.set(0, 0.12, 0.32);
                        rig.shirtMount.add(neonCollar, zip, ventPack);
                    } else if (shirt.style === 'mechasuit') {
                        addSleeves(sMat, 0.48, 0.18, aMat);
                        const chestPlate = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.37, 20, 16), sMat), 1.05);
                        chestPlate.scale.set(1.04, 1.18, 0.96); chestPlate.position.y = 0.06;
                        const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.032, 8, 18), aMat);
                        coreRing.position.set(0, 0.12, -0.35);
                        const core = addAnimeOutline(new THREE.Mesh(new THREE.OctahedronGeometry(0.11), makeToonMat(0x00f5d4, 0x00f5d4, 0.8)), 1.12);
                        core.position.set(0, 0.12, -0.36);
                        const shL = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.32), aMat), 1.07);
                        shL.position.set(-0.40, 0.40, 0); shL.rotation.z = 0.22;
                        const shR = shL.clone(); shR.position.x = 0.40; shR.rotation.z = -0.22;
                        [-0.20, 0.20].forEach(fx => {
                            const fin = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.58, 0.28), aMat), 1.06);
                            fin.position.set(fx, 0.26, 0.36); fin.rotation.x = -0.25;
                            rig.shirtMount.add(fin);
                        });
                        rig.shirtMount.add(chestPlate, coreRing, core, shL, shR);
                    } else if (shirt.style === 'cape') {
                        addSleeves(sMat, 0.34, 0.165);
                        const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), aMat);
                        clasp.position.set(0, 0.44, -0.32);
                        rig.shirtMount.add(clasp);
                        addConnectedCape(sMat, aMat);
                    } else if (shirt.style === 'shinobi') {
                        addSleeves(sMat, 0.44, 0.162, aMat);
                        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.065, 8, 22), aMat);
                        collar.rotation.x = Math.PI / 2; collar.position.y = 0.46;
                        const strap1 = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.036, 8, 22), aMat);
                        strap1.rotation.set(0.75, 0, 0.55); strap1.position.y = 0.06;
                        const strap2 = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.036, 8, 22), aMat);
                        strap2.rotation.set(0.75, 0, -0.55); strap2.position.y = 0.06;
                        const pouch = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.12), aMat), 1.06);
                        pouch.position.set(0.18, -0.34, -0.28);
                        rig.shirtMount.add(collar, strap1, strap2, pouch);
                    } else {
                        // Tactical Vest
                        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 22), aMat);
                        collar.rotation.x = Math.PI / 2; collar.position.y = 0.46;
                        const band = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.335, 0.325, 0.24, 22), aMat), 1.04);
                        band.position.y = -0.18;
                        const pouchL = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), aMat), 1.08);
                        pouchL.scale.set(1.0, 1.2, 0.65); pouchL.position.set(-0.15, -0.18, -0.30);
                        const pouchR = pouchL.clone(); pouchR.position.x = 0.15;
                        rig.shirtMount.add(collar, band, pouchL, pouchR);
                    }
                }

                // Modular 3D Shirt Attachments (Sage God-Rings, Crossed Back Blades, Spiked Pauldrons, Mini Jets!)
                if (shirt.mod === 'sageRings') {
                    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.045, 8, 28), aMat);
                    ring.position.set(0, 0.35, 0.46); rig.shirtMount.add(ring);
                    for (let i = 0; i < 6; i++) {
                        const a = (i / 6) * Math.PI * 2;
                        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), aMat);
                        orb.position.set(Math.cos(a) * 0.75, 0.35 + Math.sin(a) * 0.75, 0.46); rig.shirtMount.add(orb);
                    }
                } else if (shirt.mod === 'backBlades') {
                    [-1, 1].forEach(s => {
                        const bl = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.85, 0.12), aMat), 1.08);
                        bl.position.set(s * 0.12, 0.25, 0.38); bl.rotation.z = s * 0.55; rig.shirtMount.add(bl);
                    });
                } else if (shirt.mod === 'shoulderSpikes') {
                    [-1, 1].forEach(s => {
                        const sp = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.52, 6), aMat), 1.08);
                        sp.position.set(s * 0.44, 0.52, 0); sp.rotation.z = -s * 0.75; rig.shirtMount.add(sp);
                    });
                } else if (shirt.mod === 'energyCape') {
                    addConnectedCape(aMat, sMat);
                } else if (shirt.mod === 'miniJets') {
                    [-0.18, 0.18].forEach(jx => {
                        const pod = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 0.55, 12), aMat), 1.08);
                        pod.position.set(jx, 0.18, 0.38); rig.shirtMount.add(pod);
                    });
                } else if (shirt.mod === 'chestCore') {
                    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.15), aMat);
                    core.position.set(0, 0.14, -0.35); rig.shirtMount.add(core);
                } else if (shirt.mod === 'auraScarf') {
                    const sc = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.08, 10, 22), aMat);
                    sc.rotation.x = Math.PI / 2; sc.position.y = 0.48; rig.shirtMount.add(sc);
                } else if (shirt.mod === 'haloWings') {
                    [-1, 1].forEach(s => {
                        const hw = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.35, 4), aMat), 1.07);
                        hw.position.set(s * 0.72, 0.35, 0.34); hw.rotation.z = -s * 0.95; rig.shirtMount.add(hw);
                    });
                } else if (shirt.mod === 'twinCannons') {
                    [-1, 1].forEach(s => {
                        const cn = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.88, 10), aMat), 1.08);
                        cn.rotation.x = Math.PI / 2; cn.position.set(s * 0.48, 0.56, 0.05); rig.shirtMount.add(cn);
                    });
                } else if (shirt.mod === 'tailWhip') {
                    const tl = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.25, 6), aMat), 1.08);
                    tl.rotation.x = 1.1; tl.position.set(0, -0.35, 0.72); rig.shirtMount.add(tl);
                } else if (shirt.mod === 'crystalPauldrons') {
                    [-1, 1].forEach(s => {
                        const cp = new THREE.Mesh(new THREE.OctahedronGeometry(0.24), aMat);
                        cp.position.set(s * 0.48, 0.46, 0); rig.shirtMount.add(cp);
                    });
                } else if (shirt.mod === 'floatingShields') {
                    [-1, 1].forEach(s => {
                        const sh = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.07, 6), aMat), 1.08);
                        sh.rotation.z = Math.PI / 2; sh.position.set(s * 0.88, 0.15, 0.12); rig.shirtMount.add(sh);
                    });
                } else if (shirt.mod === 'dragonSpines') {
                    for (let i = 0; i < 4; i++) {
                        const sp = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.44, 4), aMat), 1.08);
                        sp.rotation.x = Math.PI / 2; sp.position.set(0, 0.36 - i * 0.24, 0.42); rig.shirtMount.add(sp);
                    }
                } else if (shirt.mod === 'orbitSatellites') {
                    for (let i = 0; i < 3; i++) {
                        const a = (i / 3) * Math.PI * 2;
                        const sat = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), aMat);
                        sat.position.set(Math.cos(a) * 0.82, 0.45, Math.sin(a) * 0.82); rig.shirtMount.add(sat);
                    }
                }
            }

            // --- 12 UNIQUE HAND-CRAFTED 3D PANTS (WITH REAL BOOTS & SNEAKERS!) ---
            const pants = equipped.pants ? ITEM_BY_ID[equipped.pants] : null;
            if (pants) {
                const pMat = makeToonMat(pants.color);
                const aMat = makeToonMat(pants.accent, pants.accent, 0.22);

                function addBoots(bootMat, trimMat, hasJets = false) {
                    if (!rig.leftFootMount || !rig.rightFootMount) return;
                    [rig.leftFootMount, rig.rightFootMount].forEach(fm => {
                        const shoe = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 14), bootMat), 1.07);
                        shoe.scale.set(1.06, 0.74, 1.88);
                        const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), trimMat);
                        toeCap.scale.set(1.12, 0.65, 1.15); toeCap.position.set(0, -0.02, -0.22);
                        const collar = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.16, 14), trimMat), 1.07);
                        collar.position.set(0, 0.11, 0.06);
                        const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.195, 0.065, 14), trimMat);
                        sole.scale.set(1.05, 1.0, 1.78); sole.position.y = -0.095;
                        fm.add(shoe, toeCap, collar, sole);
                        if (hasJets) {
                            const pod = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.14, 10), trimMat), 1.08);
                            pod.rotation.x = Math.PI / 2; pod.position.set(0, -0.02, 0.24);
                            const jet = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 8), makeToonMat(0x00f5d4, 0x00f5d4, 0.85));
                            jet.rotation.x = Math.PI / 2; jet.position.set(0, -0.02, 0.36);
                            fm.add(pod, jet);
                        }
                    });
                }

                const belt = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.315, 0.305, 0.22, 22), aMat), 1.06);
                const buckle = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.08), makeToonMat(0xffd633)), 1.10);
                buckle.position.set(0, 0, -0.31);
                [-0.31, 0.31].forEach(hx => {
                    const hipPouch = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.16, 0.16), aMat), 1.06);
                    hipPouch.position.set(hx, -0.02, 0.02);
                    rig.pantsHipMount.add(hipPouch);
                });
                rig.pantsHipMount.add(belt, makeInkRing(0.315, 0.022, 0.11), makeInkRing(0.305, 0.022, -0.11), buckle);

                const isShorts = pants.style === 'shorts' || pants.style === 'trunks' || pants.style === 'kilt' || pants.style === 'spartanlegs' || pants.style === 'romanlegs';
                const isHakama = pants.style === 'hakama' || pants.style === 'piratepants' || pants.style === 'clownpants';
                const isBell = pants.style === 'bellbottoms';
                const thighR = isHakama ? 0.235 : (pants.style === 'samuraigreaves' || pants.style === 'mechaboots' || pants.style === 'goldgreaves' || pants.style === 'knightlegs' || pants.style === 'spacelegs' || pants.style === 'hazmatlegs') ? 0.205 : 0.188;
                const thighLen = isShorts ? 0.64 : 0.96;

                if (pants.style === 'kilt' || pants.style === 'spartanlegs') {
                    const skirt = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 0.68, 20), pMat), 1.05);
                    skirt.position.y = -0.34;
                    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.04, 8, 22), aMat);
                    trim.rotation.x = Math.PI / 2; trim.position.y = -0.66;
                    rig.pantsHipMount.add(skirt, trim);
                }

                [rig.leftLegMount, rig.rightLegMount].forEach((mount, idx) => {
                    const sign = idx === 0 ? -1 : 1;
                    const legSleeve = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(thighR, isHakama ? thighR * 1.12 : thighR * 0.94, thighLen, 18), pMat), 1.06);
                    legSleeve.position.y = isShorts ? -thighLen / 2 : -thighLen / 2 + 0.02;
                    mount.add(legSleeve);

                    if (isShorts) {
                        mount.add(makeInkRing(thighR * 0.93, 0.020, -thighLen));
                        if (pants.style === 'shorts') {
                            const pocket = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.10, 14, 12), aMat), 1.08);
                            pocket.scale.set(0.55, 1.3, 0.95); pocket.position.set(sign * (thighR + 0.01), -0.38, 0);
                            mount.add(pocket);
                        } else {
                            const band = new THREE.Mesh(new THREE.TorusGeometry(thighR * 0.94, 0.04, 8, 16), aMat);
                            band.rotation.x = Math.PI / 2; band.position.y = -thighLen + 0.06;
                            mount.add(band);
                        }
                    } else if (pants.style === 'track' || pants.style === 'tuxpants') {
                        const stripe = new THREE.Mesh(new THREE.CylinderGeometry(thighR + 0.008, thighR * 0.92 + 0.008, thighLen, 16, 1, true, sign > 0 ? Math.PI * 0.42 : -Math.PI * 0.58, Math.PI * 0.16), aMat);
                        stripe.position.y = -thighLen / 2;
                        mount.add(stripe);
                    } else if (pants.style === 'camo') {
                        const patch = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), aMat);
                        patch.scale.set(0.5, 1.3, 0.9); patch.position.set(sign * (thighR + 0.01), -0.45, 0);
                        mount.add(patch);
                    } else if (pants.style === 'wraps' && idx === 1) {
                        const strap = new THREE.Mesh(new THREE.TorusGeometry(thighR + 0.01, 0.032, 8, 16), aMat);
                        strap.rotation.x = Math.PI / 2; strap.position.y = -0.42;
                        mount.add(strap);
                    }
                });

                if (!isShorts && rig.leftShinMount && rig.rightShinMount) {
                    const shinR = isHakama ? 0.24 : Math.max(0.172, thighR * 0.91);
                    [rig.leftShinMount, rig.rightShinMount].forEach((mount, idx) => {
                        const sign = idx === 0 ? -1 : 1;
                        const shinBotR = isBell ? shinR * 1.55 : isHakama ? shinR * 1.12 : shinR * 0.90;
                        const kneeCover = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(shinR * 1.02, 14, 12), pants.style === 'piratepants' ? aMat : pMat), 1.06);
                        const shinSleeve = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(shinR, shinBotR, 0.90, 18), pants.style === 'piratepants' ? aMat : pMat), 1.06);
                        shinSleeve.position.y = -0.44;
                        mount.add(kneeCover, shinSleeve, makeInkRing(shinR + 0.005, 0.018, -0.02), makeInkRing(shinBotR + 0.005, 0.022, -0.89));

                        if (pants.style === 'wraps' || pants.style === 'spacelegs') {
                            [-0.22, -0.38, -0.54, -0.70].forEach(wy => {
                                const band = new THREE.Mesh(new THREE.TorusGeometry(shinR * 0.95, 0.032, 8, 16), aMat);
                                band.rotation.x = Math.PI / 2; band.position.y = wy;
                                mount.add(band);
                            });
                        } else if (pants.style === 'samuraigreaves' || pants.style === 'frostlegs' || pants.style === 'goldgreaves' || pants.style === 'cyberlegs' || pants.style === 'mechaboots' || pants.style === 'knightlegs') {
                            const guard = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(shinR + 0.036, shinR * 0.92 + 0.028, 0.50, 18), aMat), 1.06);
                            guard.position.y = -0.42;
                            const shinRidge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.08), pMat);
                            shinRidge.position.set(0, -0.42, -(shinR + 0.03));
                            const kneeCap = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(shinR * 0.82, 14, 12), aMat), 1.08);
                            kneeCap.scale.set(1.05, 1.15, 0.75); kneeCap.position.set(0, -0.04, -shinR * 0.68);
                            mount.add(guard, shinRidge, kneeCap);
                        } else if (pants.style === 'joggers' || pants.style === 'jeans' || pants.style === 'chaps') {
                            const cuff = new THREE.Mesh(new THREE.TorusGeometry(shinBotR * 1.02, 0.045, 10, 18), aMat);
                            cuff.rotation.x = Math.PI / 2; cuff.position.y = -0.85;
                            mount.add(cuff);
                        } else if (pants.style === 'track' || pants.style === 'tuxpants') {
                            const stripe = new THREE.Mesh(new THREE.CylinderGeometry(shinR + 0.008, shinBotR + 0.008, 0.90, 16, 1, true, sign > 0 ? Math.PI * 0.42 : -Math.PI * 0.58, Math.PI * 0.16), aMat);
                            stripe.position.y = -0.44;
                            mount.add(stripe);
                        }
                    });
                }

                // Styled Boots / Sneakers / Flippers / Hover Skates on Feet!
                if (pants.style === 'rocketsneakers' || pants.style === 'mechaboots' || pants.style === 'hoverskates') {
                    addBoots(pMat, aMat, true);
                } else if (pants.style === 'clownpants' || pants.style === 'wetsuit') {
                    if (rig.leftFootMount && rig.rightFootMount) {
                        [rig.leftFootMount, rig.rightFootMount].forEach(fm => {
                            const bigFoot = addAnimeOutline(new THREE.Mesh(new THREE.SphereGeometry(0.20, 14, 12), pants.style === 'clownpants' ? aMat : pMat), 1.07);
                            bigFoot.scale.set(1.25, 0.65, 2.55); bigFoot.position.z = -0.14;
                            fm.add(bigFoot);
                        });
                    }
                } else if (pants.style === 'joggers' || pants.style === 'track' || pants.style === 'shadowpants' || pants.style === 'jeans' || pants.style === 'chaps' || pants.style === 'piratepants' || pants.style === 'tuxpants' || pants.style === 'pajamas' || pants.style === 'bikerpants' || pants.style === 'bellbottoms' || pants.style === 'romanlegs' || pants.style === 'spartanlegs' || pants.style === 'kilt') {
                    addBoots(aMat, pMat, false);
                } else if (pants.style === 'samuraigreaves' || pants.style === 'goldgreaves' || pants.style === 'frostlegs' || pants.style === 'cyberlegs' || pants.style === 'knightlegs' || pants.style === 'spacelegs' || pants.style === 'camo' || pants.style === 'hazmatlegs') {
                    addBoots(pMat, aMat, false);
                }

                // Modular 3D Pants Attachments
                if (pants.mod === 'thrusterJets' && rig.leftFootMount && rig.rightFootMount) {
                    [rig.leftFootMount, rig.rightFootMount].forEach(fm => {
                        const jet = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 8), aMat);
                        jet.rotation.x = Math.PI / 2; jet.position.set(0, -0.02, 0.34); fm.add(jet);
                    });
                } else if (pants.mod === 'ankleHalos' && rig.leftShinMount && rig.rightShinMount) {
                    [rig.leftShinMount, rig.rightShinMount].forEach(sm => {
                        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 18), aMat);
                        halo.rotation.x = Math.PI / 2; halo.position.y = -0.68; sm.add(halo);
                    });
                } else if (pants.mod === 'kneeBlades' && rig.leftShinMount && rig.rightShinMount) {
                    [rig.leftShinMount, rig.rightShinMount].forEach(sm => {
                        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 4), aMat);
                        fin.rotation.x = -Math.PI / 2; fin.position.set(0, -0.05, -0.26); sm.add(fin);
                    });
                } else if (pants.mod === 'crystalShards' && rig.leftLegMount && rig.rightLegMount) {
                    [rig.leftLegMount, rig.rightLegMount].forEach((lm, idx) => {
                        const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), aMat);
                        cr.position.set((idx === 0 ? -1 : 1) * 0.25, -0.42, 0); lm.add(cr);
                    });
                } else if (pants.mod === 'chainBelt') {
                    const ch = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.04, 8, 22), makeToonMat(0xfbbf24));
                    ch.rotation.x = Math.PI / 2; ch.rotation.y = 0.22; rig.pantsHipMount.add(ch);
                } else if (pants.mod === 'sideHolsters' && rig.leftLegMount && rig.rightLegMount) {
                    [rig.leftLegMount, rig.rightLegMount].forEach((lm, idx) => {
                        const hol = addAnimeOutline(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.38, 0.22), aMat), 1.08);
                        hol.position.set((idx === 0 ? -1 : 1) * 0.24, -0.35, 0); lm.add(hol);
                    });
                } else if (pants.mod === 'neonRings' && rig.leftLegMount && rig.rightLegMount) {
                    [rig.leftLegMount, rig.rightLegMount].forEach(lm => {
                        const nr = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 18), aMat);
                        nr.rotation.x = Math.PI / 2; nr.position.y = -0.36; lm.add(nr);
                    });
                } else if (pants.mod === 'wingAnklets' && rig.leftFootMount && rig.rightFootMount) {
                    [rig.leftFootMount, rig.rightFootMount].forEach((fm, idx) => {
                        const aw = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.36, 4), aMat), 1.08);
                        aw.position.set((idx === 0 ? -1 : 1) * 0.22, 0.06, 0.14); aw.rotation.z = (idx === 0 ? 1 : -1) * 0.9; fm.add(aw);
                    });
                } else if (pants.mod === 'spikeGreaves' && rig.leftShinMount && rig.rightShinMount) {
                    [rig.leftShinMount, rig.rightShinMount].forEach((sm, idx) => {
                        const sg = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.30, 5), aMat), 1.08);
                        sg.position.set((idx === 0 ? -1 : 1) * 0.22, -0.38, 0); sg.rotation.z = (idx === 0 ? 1 : -1) * Math.PI / 2; sm.add(sg);
                    });
                } else if (pants.mod === 'hoverDiscs' && rig.leftFootMount && rig.rightFootMount) {
                    [rig.leftFootMount, rig.rightFootMount].forEach(fm => {
                        const hd = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.04, 8, 20), aMat);
                        hd.rotation.x = Math.PI / 2; hd.position.y = -0.14; fm.add(hd);
                    });
                } else if (pants.mod === 'runeCoils' && rig.leftShinMount && rig.rightShinMount) {
                    [rig.leftShinMount, rig.rightShinMount].forEach(sm => {
                        [-0.25, -0.55].forEach(ry => {
                            const rc = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.028, 8, 16), aMat);
                            rc.rotation.x = Math.PI / 2; rc.position.y = ry; sm.add(rc);
                        });
                    });
                } else if (pants.mod === 'mechPistons' && rig.leftShinMount && rig.rightShinMount) {
                    [rig.leftShinMount, rig.rightShinMount].forEach((sm, idx) => {
                        const ps = addAnimeOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.68, 8), aMat), 1.08);
                        ps.position.set((idx === 0 ? -1 : 1) * 0.22, -0.38, 0.08); sm.add(ps);
                    });
                } else if (pants.mod === 'iceSpikes' && rig.leftLegMount && rig.rightLegMount) {
                    [rig.leftLegMount, rig.rightLegMount].forEach((lm, idx) => {
                        const is = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.42, 4), aMat);
                        is.position.set((idx === 0 ? -1 : 1) * 0.26, -0.28, -0.05); is.rotation.z = (idx === 0 ? 1 : -1) * 0.7; lm.add(is);
                    });
                } else if (pants.mod === 'goldTassels') {
                    [-0.28, 0.28].forEach(tx => {
                        const ts = addAnimeOutline(new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.48, 6), makeToonMat(0xfbbf24)), 1.08);
                        ts.position.set(tx, -0.26, -0.14); rig.pantsHipMount.add(ts);
                    });
                }
            }

            // Apply Custom GLB overrides for Weapon, Shirt & Pants if registered in CUSTOM_GLB_MODELS
            const customWepGlb = getCustomGLBConfig(equipped.weapons ? ITEM_BY_ID[equipped.weapons] : null);
            if (customWepGlb) loadAnimeGLB(customWepGlb, rig.weaponMount);
            const customShirtGlb = getCustomGLBConfig(shirt);
            if (customShirtGlb) loadAnimeGLB(customShirtGlb, rig.shirtMount);
            const customPantsGlb = getCustomGLBConfig(pants);
            if (customPantsGlb) loadAnimeGLB(customPantsGlb, rig.pantsHipMount);

            // Apply Equippable Body Skin (Classic Gold, Shadow Ink, Chrome Cyborg, Magma, Neon Holo, Galaxy, Frost)
            if (rig.skinMat && rig.shoeMat) {
                const skinId = (equipped && equipped.bodySkin) || 'classic';
                const bSkin = BODY_SKINS.find(s => s.id === skinId) || BODY_SKINS[0];
                rig.skinMat.color.setHex(bSkin.color);
                rig.skinMat.emissive.setHex(bSkin.emissive);
                rig.skinMat.emissiveIntensity = bSkin.emInt;
                rig.skinMat.map = bSkin.pattern ? getPatternTexture(bSkin.pattern, bSkin.color, bSkin.accent) : null;
                rig.skinMat.transparent = bSkin.opacity < 1.0;
                rig.skinMat.opacity = bSkin.opacity;
                rig.skinMat.needsUpdate = true;
                rig.shoeMat.color.setHex(bSkin.shoe);
                rig.shoeMat.map = null;
                rig.shoeMat.emissive.setHex(bSkin.emissive);
                rig.shoeMat.emissiveIntensity = bSkin.emInt * 0.7;
                rig.shoeMat.needsUpdate = true;
                if (rig.spriteMat) {
                    rig.spriteMat.color.setHex(bSkin.color);
                    rig.spriteMat.opacity = bSkin.opacity;
                    rig.spriteMat.needsUpdate = true;
                }
            }
            if (rig.auraGroup && rig.body) {
                rig.body.remove(rig.auraGroup);
                rig.auraGroup = null;
            }
            rig.waveParts = [];

            // Legendary / Special Body Skin Orbiting Anime Aura
            const hasLegItem = (hat && hat.rarity === 'legendary') || (shirt && shirt.rarity === 'legendary') || (pants && pants.rarity === 'legendary');
            const skinIdAura = (equipped && equipped.bodySkin) || 'classic';
            const hasAuraSkin = skinIdAura === 'magma' || skinIdAura === 'galaxy' || skinIdAura === 'holo';
            if ((hasLegItem || hasAuraSkin) && rig.body) {
                const auraCol = (shirt && shirt.rarity === 'legendary' && shirt.accent) || (hat && hat.rarity === 'legendary' && hat.accent) || (skinIdAura === 'magma' ? '#ff6b2b' : skinIdAura === 'galaxy' ? '#a855f7' : '#00f5d4');
                const auraGrp = new THREE.Group();
                const halo = new THREE.Mesh(
                    new THREE.TorusGeometry(1.18, 0.045, 10, 32),
                    new THREE.MeshBasicMaterial({ color: auraCol, transparent: true, opacity: 0.75 })
                );
                halo.rotation.x = Math.PI / 2;
                halo.position.y = 0.22;
                auraGrp.add(halo);
                for (let o = 0; o < 6; o++) {
                    const ang = (o / 6) * Math.PI * 2;
                    const orb = new THREE.Mesh(
                        new THREE.OctahedronGeometry(0.11),
                        new THREE.MeshBasicMaterial({ color: o % 2 === 0 ? auraCol : '#ffffff', transparent: true, opacity: 0.88 })
                    );
                    const baseY = 0.8 + (o % 3) * 0.95;
                    orb.position.set(Math.cos(ang) * 1.15, baseY, Math.sin(ang) * 1.15);
                    orb.userData = { orbitOrb: true, baseY };
                    auraGrp.add(orb);
                }
                rig.body.add(auraGrp);
                rig.auraGroup = auraGrp;
            }
        }

