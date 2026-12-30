        // ============================================================
        // 3. ITEM THUMBNAILS, LOCKER & STORE RENDERING
        // ============================================================
        const iconCache = {};
        function shadeHexColor(hex, factor) {
            if (!hex || typeof hex !== 'string' || !hex.startsWith('#') || (hex.length !== 7 && hex.length !== 4)) return hex || '#ffffff';
            let h = hex.slice(1);
            if (h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
            const r = Math.min(255, Math.max(0, Math.round(parseInt(h.slice(0, 2), 16) * factor)));
            const g = Math.min(255, Math.max(0, Math.round(parseInt(h.slice(2, 4), 16) * factor)));
            const b = Math.min(255, Math.max(0, Math.round(parseInt(h.slice(4, 6), 16) * factor)));
            return `rgb(${r},${g},${b})`;
        }

        function generateItemIcon(item) {
            if (!item) return '';
            if (iconCache[item.id]) return iconCache[item.id];

            // 2x Hi-DPI 192x192 detailed studio item card!
            const canvas = document.createElement('canvas');
            canvas.width = 192;
            canvas.height = 192;
            const ctx = canvas.getContext('2d');
            ctx.scale(2, 2);

            // Rarity-themed dramatic studio spotlight backdrop
            const rThemes = {
                legendary: { bg0: '#3b1d5e', bg1: '#1a0d2e', glow: 'rgba(255, 208, 43, 0.42)', rim: '#ffd02b' },
                epic:      { bg0: '#2d1852', bg1: '#120a24', glow: 'rgba(192, 132, 252, 0.36)', rim: '#c084fc' },
                rare:      { bg0: '#102d4a', bg1: '#0a1628', glow: 'rgba(0, 245, 212, 0.30)', rim: '#38bdf8' },
                common:    { bg0: '#232a45', bg1: '#111526', glow: 'rgba(148, 163, 184, 0.22)', rim: '#64748b' }
            };
            const rt = rThemes[item.rarity] || rThemes.common;
            const bgGrad = ctx.createRadialGradient(48, 44, 6, 48, 48, 62);
            bgGrad.addColorStop(0, rt.bg0);
            bgGrad.addColorStop(1, rt.bg1);
            ctx.fillStyle = bgGrad;
            ctx.fillRect(0, 0, 96, 96);

            // Subtle anime speed-rays & spotlight glow behind item
            ctx.save();
            const spot = ctx.createRadialGradient(48, 46, 2, 48, 46, 40);
            spot.addColorStop(0, rt.glow);
            spot.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = spot;
            ctx.fillRect(0, 0, 96, 96);

            ctx.strokeStyle = 'rgba(255,255,255,0.06)';
            ctx.lineWidth = 4;
            for (let rx = -20; rx < 120; rx += 18) {
                ctx.beginPath();
                ctx.moveTo(rx, 0);
                ctx.lineTo(rx - 28, 96);
                ctx.stroke();
            }
            // Grounded studio contact shadow ellipse
            ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
            ctx.beginPath();
            ctx.ellipse(48, 82, 28, 6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            ctx.save();
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';
            const ink = '#0a0c18';

            function fillStroke(fillColor, lw = 2.8) {
                // Rich 3-stop cel-shaded directional metallic/cloth gradient + drop shadow + crisp ink outline!
                ctx.save();
                ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
                ctx.shadowBlur = 4;
                ctx.shadowOffsetX = 1.5;
                ctx.shadowOffsetY = 2.5;
                if (typeof fillColor === 'string' && fillColor.startsWith('#')) {
                    const g = ctx.createLinearGradient(-36, -36, 60, 72);
                    g.addColorStop(0.0, shadeHexColor(fillColor, 1.38));
                    g.addColorStop(0.48, fillColor);
                    g.addColorStop(1.0, shadeHexColor(fillColor, 0.58));
                    ctx.fillStyle = g;
                } else {
                    ctx.fillStyle = fillColor;
                }
                ctx.fill();
                ctx.restore();

                // Subtle specular top-left rim highlight inside shape
                ctx.save();
                ctx.clip();
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
                ctx.lineWidth = 2.2;
                ctx.stroke();
                ctx.restore();

                // Crisp dark anime outline
                ctx.strokeStyle = ink;
                ctx.lineWidth = lw;
                ctx.stroke();
            }

            if (item.category === 'hats') {
                if (item.style === 'headband') {
                    // Flowing notched dual tails
                    ctx.beginPath(); ctx.moveTo(72, 46); ctx.lineTo(89, 64); ctx.lineTo(82, 66); ctx.lineTo(84, 72); ctx.lineTo(66, 54); ctx.closePath(); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.moveTo(68, 50); ctx.lineTo(76, 74); ctx.lineTo(68, 70); ctx.lineTo(60, 52); ctx.closePath(); fillStroke(shadeHexColor(item.color, 0.8), 2.0);
                    // Main folded cloth band
                    ctx.beginPath(); ctx.roundRect(12, 36, 70, 20, 7); fillStroke(item.color);
                    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 1.4;
                    ctx.beginPath(); ctx.moveTo(16, 42); ctx.lineTo(78, 42); ctx.moveTo(16, 51); ctx.lineTo(78, 51); ctx.stroke();
                    // Riveted metal forehead plate + engraved slash emblem
                    ctx.beginPath(); ctx.roundRect(27, 38, 40, 16, 3); fillStroke(item.accent, 2.2);
                    [[31, 42], [31, 50], [63, 42], [63, 50]].forEach(([rx, ry]) => { ctx.beginPath(); ctx.arc(rx, ry, 1.5, 0, Math.PI * 2); fillStroke('#cbd5e1', 0.8); });
                    ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(39, 49); ctx.lineTo(47, 42); ctx.lineTo(55, 49); ctx.stroke();
                } else if (item.style === 'strawhat') {
                    // Wide woven conical brim
                    ctx.beginPath(); ctx.ellipse(48, 58, 40, 13, 0, 0, Math.PI * 2); fillStroke(item.color);
                    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.2;
                    ctx.beginPath(); ctx.ellipse(48, 58, 32, 9, 0, 0, Math.PI * 2); ctx.stroke();
                    ctx.beginPath(); ctx.ellipse(48, 58, 24, 6, 0, 0, Math.PI * 2); ctx.stroke();
                    // Crown dome + weave lines
                    ctx.beginPath(); ctx.moveTo(24, 54); ctx.quadraticCurveTo(48, 16, 72, 54); ctx.closePath(); fillStroke(item.color);
                    ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 1.1;
                    ctx.beginPath(); ctx.moveTo(31, 44); ctx.quadraticCurveTo(48, 40, 65, 44); ctx.moveTo(36, 36); ctx.quadraticCurveTo(48, 33, 60, 36); ctx.stroke();
                    // Stitched ribbon band & side knot
                    ctx.beginPath(); ctx.roundRect(25, 47, 46, 8, 2); fillStroke(item.accent, 2);
                    ctx.beginPath(); ctx.arc(68, 51, 4, 0, Math.PI * 2); fillStroke(item.accent, 1.8);
                } else if (item.style === 'spikyhair') {
                    // Back dark shadow spikes
                    ctx.beginPath();
                    ctx.moveTo(14, 66); ctx.lineTo(8, 36); ctx.lineTo(25, 42); ctx.lineTo(22, 16); ctx.lineTo(40, 32);
                    ctx.lineTo(48, 10); ctx.lineTo(58, 32); ctx.lineTo(76, 16); ctx.lineTo(71, 42); ctx.lineTo(88, 36); ctx.lineTo(82, 66); ctx.closePath();
                    fillStroke(shadeHexColor(item.color, 0.72), 2.6);
                    // Foreground vibrant layered anime hair locks
                    ctx.beginPath();
                    ctx.moveTo(18, 68); ctx.lineTo(15, 44); ctx.lineTo(30, 50); ctx.lineTo(29, 26); ctx.lineTo(43, 42);
                    ctx.lineTo(49, 18); ctx.lineTo(56, 42); ctx.lineTo(70, 26); ctx.lineTo(66, 50); ctx.lineTo(81, 44); ctx.lineTo(77, 68);
                    ctx.lineTo(62, 58); ctx.lineTo(48, 66); ctx.lineTo(34, 58); ctx.closePath();
                    fillStroke(item.color, 2.4);
                    // Inner hair strand highlights
                    ctx.strokeStyle = item.accent; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.moveTo(49, 24); ctx.lineTo(46, 44); ctx.moveTo(32, 32); ctx.lineTo(36, 48); ctx.moveTo(66, 32); ctx.lineTo(60, 48); ctx.stroke();
                } else if (item.style === 'visor') {
                    // Side ear-mounts
                    ctx.beginPath(); ctx.roundRect(10, 40, 10, 16, 3); fillStroke('#334155', 2);
                    ctx.beginPath(); ctx.roundRect(76, 40, 10, 16, 3); fillStroke('#334155', 2);
                    // Sculpted cyber visor housing
                    ctx.beginPath(); ctx.moveTo(16, 34); ctx.lineTo(80, 34); ctx.lineTo(84, 48); ctx.lineTo(74, 62); ctx.lineTo(54, 62); ctx.lineTo(48, 55); ctx.lineTo(42, 62); ctx.lineTo(22, 62); ctx.lineTo(12, 48); ctx.closePath(); fillStroke(item.color);
                    // Glowing HUD lens with diagonal reflection bars
                    ctx.beginPath(); ctx.moveTo(20, 39); ctx.lineTo(76, 39); ctx.lineTo(78, 48); ctx.lineTo(70, 56); ctx.lineTo(53, 56); ctx.lineTo(48, 51); ctx.lineTo(43, 56); ctx.lineTo(26, 56); ctx.lineTo(18, 48); ctx.closePath(); fillStroke(item.accent, 2);
                    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2.5;
                    ctx.beginPath(); ctx.moveTo(26, 53); ctx.lineTo(36, 41); ctx.moveTo(35, 53); ctx.lineTo(42, 44); ctx.stroke();
                } else if (item.style === 'kitsune') {
                    // Pointed fox ears + inner pink/accent triangles
                    ctx.beginPath(); ctx.moveTo(20, 36); ctx.lineTo(24, 12); ctx.lineTo(42, 28); ctx.closePath(); fillStroke(item.color);
                    ctx.beginPath(); ctx.moveTo(25, 32); ctx.lineTo(27, 19); ctx.lineTo(36, 28); ctx.closePath(); fillStroke(item.accent, 1.5);
                    ctx.beginPath(); ctx.moveTo(76, 36); ctx.lineTo(72, 12); ctx.lineTo(54, 28); ctx.closePath(); fillStroke(item.color);
                    ctx.beginPath(); ctx.moveTo(71, 32); ctx.lineTo(69, 19); ctx.lineTo(60, 28); ctx.closePath(); fillStroke(item.accent, 1.5);
                    // Sculpted tapered fox mask
                    ctx.beginPath(); ctx.moveTo(20, 44); ctx.quadraticCurveTo(22, 26, 48, 26); ctx.quadraticCurveTo(74, 26, 76, 44); ctx.quadraticCurveTo(72, 68, 48, 76); ctx.quadraticCurveTo(24, 68, 20, 44); ctx.closePath(); fillStroke(item.color);
                    // Mystic forehead crest + sharp slanted eyes + cheek whisker markings
                    ctx.beginPath(); ctx.moveTo(48, 31); ctx.lineTo(53, 39); ctx.lineTo(48, 44); ctx.lineTo(43, 39); ctx.closePath(); fillStroke(item.accent, 1.4);
                    ctx.beginPath(); ctx.moveTo(27, 46); ctx.lineTo(42, 50); ctx.lineTo(32, 54); ctx.closePath(); fillStroke('#0c0e1c', 1.5);
                    ctx.beginPath(); ctx.moveTo(69, 46); ctx.lineTo(54, 50); ctx.lineTo(64, 54); ctx.closePath(); fillStroke('#0c0e1c', 1.5);
                    ctx.strokeStyle = item.accent; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.moveTo(25, 58); ctx.lineTo(35, 61); ctx.moveTo(28, 63); ctx.lineTo(36, 65); ctx.moveTo(71, 58); ctx.lineTo(61, 61); ctx.moveTo(68, 63); ctx.lineTo(60, 65); ctx.stroke();
                    ctx.beginPath(); ctx.arc(48, 68, 2.5, 0, Math.PI * 2); fillStroke('#0c0e1c', 1);
                } else if (item.style === 'kabuto') {
                    // Layered shikoro neck guard plates
                    ctx.beginPath(); ctx.moveTo(14, 72); ctx.lineTo(22, 54); ctx.lineTo(74, 54); ctx.lineTo(82, 72); ctx.closePath(); fillStroke(shadeHexColor(item.color, 0.78), 2.4);
                    ctx.strokeStyle = item.accent; ctx.lineWidth = 1.6;
                    ctx.beginPath(); ctx.moveTo(18, 62); ctx.lineTo(78, 62); ctx.moveTo(16, 67); ctx.lineTo(80, 67); ctx.stroke();
                    // Ribbed samurai helmet dome
                    ctx.beginPath(); ctx.arc(48, 54, 25, Math.PI, 0); ctx.closePath(); fillStroke(item.color);
                    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.4;
                    ctx.beginPath(); ctx.moveTo(48, 29); ctx.lineTo(48, 54); ctx.moveTo(36, 33); ctx.lineTo(34, 54); ctx.moveTo(60, 33); ctx.lineTo(62, 54); ctx.stroke();
                    // Ornate curved kuwagata horns + central sun emblem
                    ctx.beginPath(); ctx.moveTo(46, 42); ctx.quadraticCurveTo(22, 32, 16, 12); ctx.quadraticCurveTo(32, 24, 42, 42); ctx.closePath(); fillStroke(item.accent, 2);
                    ctx.beginPath(); ctx.moveTo(50, 42); ctx.quadraticCurveTo(74, 32, 80, 12); ctx.quadraticCurveTo(64, 24, 54, 42); ctx.closePath(); fillStroke(item.accent, 2);
                    ctx.beginPath(); ctx.arc(48, 43, 6.5, 0, Math.PI * 2); fillStroke(item.accent, 2);
                    ctx.beginPath(); ctx.arc(48, 43, 3, 0, Math.PI * 2); fillStroke('#ffffff', 1);
                } else if (item.style === 'oni') {
                    // Fierce brow plate
                    ctx.beginPath(); ctx.roundRect(22, 54, 52, 16, 6); fillStroke(item.accent, 2.2);
                    // Ridged curved demon horns
                    ctx.beginPath(); ctx.moveTo(24, 62); ctx.quadraticCurveTo(8, 36, 26, 12); ctx.quadraticCurveTo(28, 36, 42, 56); ctx.closePath(); fillStroke(item.color);
                    ctx.beginPath(); ctx.moveTo(72, 62); ctx.quadraticCurveTo(88, 36, 70, 12); ctx.quadraticCurveTo(68, 36, 54, 56); ctx.closePath(); fillStroke(item.color);
                    // Horn bone ridges
                    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.6;
                    ctx.beginPath(); ctx.moveTo(19, 44); ctx.lineTo(30, 40); ctx.moveTo(19, 32); ctx.lineTo(28, 30); ctx.moveTo(77, 44); ctx.lineTo(66, 40); ctx.moveTo(77, 32); ctx.lineTo(68, 30); ctx.stroke();
                } else if (item.style === 'hood') {
                    // Outer draped cowl + shadow fold
                    ctx.beginPath(); ctx.moveTo(48, 12); ctx.quadraticCurveTo(82, 28, 78, 74); ctx.lineTo(18, 74); ctx.quadraticCurveTo(14, 28, 48, 12); ctx.closePath(); fillStroke(item.color);
                    // Deep dark face recess
                    ctx.beginPath(); ctx.moveTo(48, 24); ctx.quadraticCurveTo(68, 36, 64, 66); ctx.lineTo(32, 66); ctx.quadraticCurveTo(28, 36, 48, 24); ctx.closePath(); fillStroke('#090b16', 2);
                    // Glowing assassin eyes inside shadow
                    ctx.beginPath(); ctx.moveTo(35, 47); ctx.lineTo(44, 50); ctx.lineTo(37, 52); ctx.closePath(); fillStroke(item.accent, 1.2);
                    ctx.beginPath(); ctx.moveTo(61, 47); ctx.lineTo(52, 50); ctx.lineTo(59, 52); ctx.closePath(); fillStroke(item.accent, 1.2);
                    // Hood edge trim
                    ctx.strokeStyle = item.accent; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(22, 70); ctx.lineTo(74, 70); ctx.stroke();
                } else if (item.style === 'crown') {
                    // Inner velvet cap
                    ctx.beginPath(); ctx.arc(48, 52, 24, Math.PI, 0); ctx.closePath(); fillStroke('#7f1d1d', 2);
                    // Royal 5-point beveled crown
                    ctx.beginPath(); ctx.moveTo(16, 66); ctx.lineTo(14, 30); ctx.lineTo(30, 44); ctx.lineTo(38, 24); ctx.lineTo(48, 36); ctx.lineTo(58, 24); ctx.lineTo(66, 44); ctx.lineTo(82, 30); ctx.lineTo(80, 66); ctx.closePath(); fillStroke(item.color);
                    ctx.beginPath(); ctx.roundRect(16, 56, 64, 10, 2); fillStroke(item.accent, 2);
                    // Crown jewels on band & tips
                    [[32, 61], [48, 61], [64, 61]].forEach(([gx, gy]) => { ctx.beginPath(); ctx.arc(gx, gy, 3.2, 0, Math.PI * 2); fillStroke('#ff2a5f', 1.2); });
                    [[14, 29], [38, 23], [58, 23], [82, 29]].forEach(([gx, gy]) => { ctx.beginPath(); ctx.arc(gx, gy, 3, 0, Math.PI * 2); fillStroke('#ffffff', 1.2); });
                } else if (item.style === 'wizard') {
                    // Wide curved brim
                    ctx.beginPath(); ctx.ellipse(48, 66, 38, 10, 0, 0, Math.PI * 2); fillStroke(item.color);
                    // Bent-tip witch/wizard cone with crease
                    ctx.beginPath(); ctx.moveTo(24, 62); ctx.quadraticCurveTo(34, 30, 58, 12); ctx.quadraticCurveTo(54, 28, 72, 62); ctx.closePath(); fillStroke(item.color);
                    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(38, 36); ctx.lineTo(56, 40); ctx.stroke();
                    // Band + golden buckle
                    ctx.beginPath(); ctx.roundRect(26, 53, 44, 9, 2); fillStroke(item.accent, 2);
                    ctx.beginPath(); ctx.roundRect(42, 52, 12, 11, 2); fillStroke('#ffd02b', 1.8);
                    ctx.beginPath(); ctx.rect(45, 55, 6, 5); fillStroke('#1e2236', 1);
                } else if (item.style === 'mecha') {
                    // Angular Gundam helmet + chin guard
                    ctx.beginPath(); ctx.moveTo(24, 44); ctx.lineTo(30, 22); ctx.lineTo(66, 22); ctx.lineTo(72, 44); ctx.lineTo(68, 68); ctx.lineTo(54, 74); ctx.lineTo(42, 74); ctx.lineTo(28, 68); ctx.closePath(); fillStroke(item.color);
                    // Glowing sensor visor
                    ctx.beginPath(); ctx.moveTo(28, 44); ctx.lineTo(68, 44); ctx.lineTo(64, 55); ctx.lineTo(32, 55); ctx.closePath(); fillStroke('#00f5d4', 2);
                    // Faceplate vents
                    ctx.strokeStyle = ink; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(38, 62); ctx.lineTo(58, 62); ctx.moveTo(41, 67); ctx.lineTo(55, 67); ctx.stroke();
                    // V-fin antenna + forehead jewel
                    ctx.beginPath(); ctx.moveTo(48, 36); ctx.lineTo(12, 16); ctx.lineTo(18, 26); ctx.lineTo(48, 40); ctx.lineTo(78, 26); ctx.lineTo(84, 16); ctx.closePath(); fillStroke(item.accent, 2);
                    ctx.beginPath(); ctx.rect(44, 26, 8, 10); fillStroke('#ff2a5f', 1.5);
                } else if (item.style === 'pirate') {
                    // Feather plume behind hat
                    ctx.beginPath(); ctx.moveTo(64, 34); ctx.quadraticCurveTo(84, 14, 86, 36); ctx.quadraticCurveTo(76, 42, 64, 42); ctx.closePath(); fillStroke(item.accent, 2);
                    // Tricorn pirate hat with gold trim
                    ctx.beginPath(); ctx.moveTo(10, 58); ctx.quadraticCurveTo(48, 18, 86, 58); ctx.lineTo(74, 68); ctx.lineTo(22, 68); ctx.closePath(); fillStroke(item.color);
                    ctx.strokeStyle = item.accent; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(16, 56); ctx.quadraticCurveTo(48, 24, 80, 56); ctx.stroke();
                    // Skull & crossbones emblem
                    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(39, 58); ctx.lineTo(57, 46); ctx.moveTo(39, 46); ctx.lineTo(57, 58); ctx.stroke();
                    ctx.beginPath(); ctx.arc(48, 49, 6, 0, Math.PI * 2); fillStroke('#fff', 1.6);
                    ctx.fillStyle = ink; ctx.fillRect(45, 48, 2, 2); ctx.fillRect(49, 48, 2, 2);
                } else if (item.style === 'viking') {
                    // Banded curved horns
                    ctx.beginPath(); ctx.moveTo(26, 48); ctx.quadraticCurveTo(6, 36, 16, 14); ctx.quadraticCurveTo(22, 32, 30, 40); ctx.closePath(); fillStroke(item.accent, 2);
                    ctx.beginPath(); ctx.moveTo(70, 48); ctx.quadraticCurveTo(90, 36, 80, 14); ctx.quadraticCurveTo(74, 32, 66, 40); ctx.closePath(); fillStroke(item.accent, 2);
                    // Riveted iron dome + brow band + noseguard
                    ctx.beginPath(); ctx.arc(48, 56, 23, Math.PI, 0); ctx.closePath(); fillStroke(item.color);
                    ctx.beginPath(); ctx.rect(24, 52, 48, 7); fillStroke(shadeHexColor(item.color, 0.78), 2);
                    ctx.beginPath(); ctx.rect(45, 52, 6, 18); fillStroke(shadeHexColor(item.color, 0.85), 1.8);
                    [30, 39, 57, 66].forEach(rx => { ctx.beginPath(); ctx.arc(rx, 55.5, 1.5, 0, Math.PI * 2); fillStroke('#fff', 0.8); });
                } else if (item.style === 'astronaut') {
                    // Side comm pods
                    ctx.beginPath(); ctx.roundRect(14, 42, 8, 16, 3); fillStroke(item.accent, 1.8);
                    ctx.beginPath(); ctx.roundRect(74, 42, 8, 16, 3); fillStroke(item.accent, 1.8);
                    // Helmet shell + tinted bubble visor + metallic collar
                    ctx.beginPath(); ctx.arc(48, 47, 27, 0, Math.PI * 2); fillStroke(item.color);
                    ctx.beginPath(); ctx.ellipse(48, 48, 20, 17, 0, 0, Math.PI * 2); fillStroke('#38bdf8', 2.2);
                    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(46, 46, 13, Math.PI * 1.1, Math.PI * 1.55); ctx.stroke();
                    ctx.beginPath(); ctx.roundRect(24, 68, 48, 10, 4); fillStroke(item.accent, 2);
                } else if (item.style === 'chef') {
                    ctx.beginPath(); ctx.arc(32, 36, 15, 0, Math.PI * 2); ctx.arc(48, 26, 17, 0, Math.PI * 2); ctx.arc(64, 36, 15, 0, Math.PI * 2); fillStroke(item.color);
                    ctx.beginPath(); ctx.roundRect(25, 46, 46, 24, 3); fillStroke(item.color);
                    ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 1.6;
                    [34, 43, 53, 62].forEach(px => { ctx.beginPath(); ctx.moveTo(px, 46); ctx.lineTo(px, 60); ctx.stroke(); });
                    ctx.beginPath(); ctx.rect(25, 62, 46, 7); fillStroke(item.accent, 1.8);
                } else if (item.style === 'cowboy') {
                    ctx.beginPath(); ctx.moveTo(10, 56); ctx.quadraticCurveTo(48, 72, 86, 56); ctx.quadraticCurveTo(48, 62, 10, 56); ctx.closePath(); fillStroke(item.color);
                    ctx.beginPath(); ctx.moveTo(26, 56); ctx.lineTo(31, 26); ctx.quadraticCurveTo(48, 34, 65, 26); ctx.lineTo(70, 56); ctx.closePath(); fillStroke(item.color);
                    ctx.beginPath(); ctx.rect(27, 48, 42, 7); fillStroke(item.accent, 2);
                    ctx.beginPath(); ctx.arc(48, 51.5, 4, 0, Math.PI * 2); fillStroke('#ffd02b', 1.4);
                } else if (item.style === 'catphones') {
                    ctx.beginPath(); ctx.moveTo(24, 36); ctx.lineTo(26, 14); ctx.lineTo(42, 28); ctx.closePath(); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.moveTo(28, 32); ctx.lineTo(29, 20); ctx.lineTo(37, 28); ctx.closePath(); fillStroke(item.accent, 1.4);
                    ctx.beginPath(); ctx.moveTo(72, 36); ctx.lineTo(70, 14); ctx.lineTo(54, 28); ctx.closePath(); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.moveTo(68, 32); ctx.lineTo(67, 20); ctx.lineTo(59, 28); ctx.closePath(); fillStroke(item.accent, 1.4);
                    ctx.strokeStyle = ink; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(48, 54, 25, Math.PI, 0); ctx.stroke();
                    ctx.strokeStyle = item.color; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(48, 54, 25, Math.PI, 0); ctx.stroke();
                    ctx.beginPath(); ctx.roundRect(14, 46, 14, 24, 6); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(17, 50, 7, 16, 3); fillStroke(item.accent, 1.4);
                    ctx.beginPath(); ctx.roundRect(68, 46, 14, 24, 6); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(72, 50, 7, 16, 3); fillStroke(item.accent, 1.4);
                } else if (item.style === 'pharaoh') {
                    ctx.beginPath(); ctx.moveTo(22, 74); ctx.lineTo(14, 42); ctx.arc(48, 38, 26, Math.PI, 0); ctx.lineTo(82, 42); ctx.lineTo(74, 74); ctx.lineTo(60, 74); ctx.lineTo(60, 48); ctx.lineTo(36, 48); ctx.lineTo(36, 74); ctx.closePath(); fillStroke(item.color);
                    [34, 44, 54, 64].forEach(sy => { ctx.beginPath(); ctx.rect(20, sy, 56, 4); fillStroke(item.accent, 1.4); });
                    // Golden cobra uraeus crest
                    ctx.beginPath(); ctx.arc(48, 24, 5, 0, Math.PI * 2); fillStroke('#ffd02b', 1.8);
                    ctx.beginPath(); ctx.rect(46, 28, 4, 12); fillStroke('#ffd02b', 1.5);
                } else if (item.style === 'knight') {
                    ctx.beginPath(); ctx.ellipse(50, 20, 18, 7, -0.25, 0, Math.PI * 2); fillStroke(item.accent, 2);
                    ctx.beginPath(); ctx.roundRect(24, 26, 48, 48, 12); fillStroke(item.color);
                    ctx.beginPath(); ctx.roundRect(22, 40, 52, 22, 5); fillStroke(shadeHexColor(item.color, 0.85), 2.2);
                    ctx.fillStyle = ink; ctx.fillRect(30, 46, 36, 5); ctx.fillRect(46, 46, 4, 14);
                    [34, 40, 56, 62].forEach(vx => { ctx.fillRect(vx, 54, 2, 5); });
                } else if (item.style === 'spartan') {
                    // Sweeping horsehair crest with bristles
                    ctx.beginPath(); ctx.arc(48, 36, 28, Math.PI * 1.02, Math.PI * 1.98); ctx.lineTo(72, 42); ctx.lineTo(24, 42); ctx.closePath(); fillStroke(item.accent, 2.2);
                    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.4;
                    for (let a = 1.15; a < 1.9; a += 0.14) { ctx.beginPath(); ctx.moveTo(48 + Math.cos(a * Math.PI) * 18, 36 + Math.sin(a * Math.PI) * 18); ctx.lineTo(48 + Math.cos(a * Math.PI) * 28, 36 + Math.sin(a * Math.PI) * 28); ctx.stroke(); }
                    // Bronze helmet + cheek guards + T-slit
                    ctx.beginPath(); ctx.arc(48, 52, 23, Math.PI, 0); ctx.lineTo(71, 74); ctx.lineTo(54, 74); ctx.lineTo(54, 58); ctx.lineTo(42, 58); ctx.lineTo(42, 74); ctx.lineTo(25, 74); ctx.closePath(); fillStroke(item.color);
                    ctx.fillStyle = ink; ctx.fillRect(31, 49, 34, 5); ctx.fillRect(45, 49, 6, 20);
                } else if (item.style === 'tophat') {
                    ctx.beginPath(); ctx.moveTo(28, 16); ctx.lineTo(68, 16); ctx.lineTo(65, 60); ctx.lineTo(31, 60); ctx.closePath(); fillStroke(item.color);
                    ctx.beginPath(); ctx.rect(30, 48, 36, 10); fillStroke(item.accent, 2);
                    ctx.beginPath(); ctx.roundRect(43, 49, 10, 8, 1.5); fillStroke('#ffd02b', 1.5);
                    ctx.beginPath(); ctx.ellipse(48, 62, 36, 8, 0, 0, Math.PI * 2); fillStroke(item.color);
                } else if (item.style === 'propeller') {
                    ctx.beginPath(); ctx.arc(48, 58, 25, Math.PI, 0); ctx.closePath(); fillStroke(item.color);
                    ctx.beginPath(); ctx.moveTo(48, 33); ctx.lineTo(48, 58); ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke();
                    ctx.beginPath(); ctx.rect(45, 25, 6, 9); fillStroke('#94a3b8', 1.6);
                    ctx.beginPath(); ctx.ellipse(32, 24, 15, 4.5, -0.15, 0, Math.PI * 2); fillStroke(item.accent, 2);
                    ctx.beginPath(); ctx.ellipse(64, 24, 15, 4.5, 0.15, 0, Math.PI * 2); fillStroke(item.accent, 2);
                    ctx.beginPath(); ctx.arc(48, 24, 4, 0, Math.PI * 2); fillStroke('#ffd02b', 1.5);
                } else if (item.style === 'gasmask') {
                    ctx.beginPath(); ctx.arc(48, 46, 26, 0, Math.PI * 2); fillStroke(item.color);
                    ctx.beginPath(); ctx.arc(36, 42, 9, 0, Math.PI * 2); fillStroke(item.accent, 2.2);
                    ctx.beginPath(); ctx.arc(60, 42, 9, 0, Math.PI * 2); fillStroke(item.accent, 2.2);
                    ctx.beginPath(); ctx.roundRect(36, 54, 24, 18, 6); fillStroke('#1e293b', 2);
                    ctx.beginPath(); ctx.arc(28, 64, 7, 0, Math.PI * 2); fillStroke('#334155', 2);
                    ctx.beginPath(); ctx.arc(68, 64, 7, 0, Math.PI * 2); fillStroke('#334155', 2);
                    ctx.beginPath(); ctx.arc(48, 63, 5, 0, Math.PI * 2); fillStroke('#64748b', 1.5);
                } else if (item.style === 'bunnyears') {
                    ctx.beginPath(); ctx.ellipse(34, 44, 10, 30, -0.15, 0, Math.PI * 2); fillStroke(item.color);
                    ctx.beginPath(); ctx.ellipse(62, 44, 10, 30, 0.15, 0, Math.PI * 2); fillStroke(item.color);
                    ctx.beginPath(); ctx.ellipse(34, 45, 5, 20, -0.15, 0, Math.PI * 2); fillStroke(item.accent, 1.5);
                    ctx.beginPath(); ctx.ellipse(62, 45, 5, 20, 0.15, 0, Math.PI * 2); fillStroke(item.accent, 1.5);
                    ctx.beginPath(); ctx.roundRect(24, 68, 48, 8, 4); fillStroke(item.color, 2);
                } else if (item.style === 'santa') {
                    ctx.beginPath(); ctx.moveTo(20, 60); ctx.quadraticCurveTo(38, 18, 60, 18); ctx.lineTo(74, 60); ctx.closePath(); fillStroke(item.color);
                    ctx.beginPath(); ctx.roundRect(16, 54, 64, 15, 7); fillStroke(item.accent);
                    ctx.beginPath(); ctx.arc(66, 24, 10, 0, Math.PI * 2); fillStroke(item.accent, 2);
                } else if (item.style === 'jester') {
                    ctx.beginPath(); ctx.moveTo(22, 66); ctx.lineTo(12, 24); ctx.lineTo(40, 44); ctx.lineTo(48, 16); ctx.lineTo(56, 44); ctx.lineTo(84, 24); ctx.lineTo(74, 66); ctx.closePath(); fillStroke(item.color);
                    ctx.beginPath(); ctx.rect(22, 58, 52, 8); fillStroke(item.accent, 2);
                    [[12, 24], [48, 16], [84, 24]].forEach(([bx, by]) => { ctx.beginPath(); ctx.arc(bx, by, 6, 0, Math.PI * 2); fillStroke('#ffd02b', 1.8); });
                } else if (item.style === 'cone') {
                    ctx.beginPath(); ctx.moveTo(48, 14); ctx.lineTo(72, 68); ctx.lineTo(24, 68); ctx.closePath(); fillStroke(item.color);
                    ctx.beginPath(); ctx.moveTo(37, 38); ctx.lineTo(59, 38); ctx.lineTo(62, 46); ctx.lineTo(34, 46); ctx.closePath(); fillStroke(item.accent, 1.8);
                    ctx.beginPath(); ctx.moveTo(31, 53); ctx.lineTo(65, 53); ctx.lineTo(68, 60); ctx.lineTo(28, 60); ctx.closePath(); fillStroke(item.accent, 1.8);
                    ctx.beginPath(); ctx.roundRect(14, 66, 68, 10, 3); fillStroke(item.color);
                } else if (item.style === 'vr') {
                    ctx.beginPath(); ctx.roundRect(12, 30, 72, 34, 10); fillStroke(item.color);
                    ctx.beginPath(); ctx.roundRect(18, 36, 60, 22, 6); fillStroke('#0f172a', 2);
                    ctx.beginPath(); ctx.roundRect(22, 41, 22, 12, 3); fillStroke(item.accent, 1.6);
                    ctx.beginPath(); ctx.roundRect(52, 41, 22, 12, 3); fillStroke(item.accent, 1.6);
                } else if (item.style === 'mohawk') {
                    ctx.beginPath(); ctx.moveTo(20, 70); ctx.lineTo(22, 32); ctx.lineTo(37, 42); ctx.lineTo(48, 12); ctx.lineTo(59, 42); ctx.lineTo(74, 32); ctx.lineTo(76, 70); ctx.closePath(); fillStroke(item.color);
                    ctx.beginPath(); ctx.moveTo(34, 70); ctx.lineTo(48, 28); ctx.lineTo(62, 70); ctx.closePath(); fillStroke(item.accent, 2);
                } else {
                    ctx.strokeStyle = ink; ctx.lineWidth = 12; ctx.beginPath(); ctx.ellipse(48, 48, 30, 12, 0, 0, Math.PI * 2); ctx.stroke();
                    ctx.strokeStyle = item.color; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(48, 48, 30, 12, 0, 0, Math.PI * 2); ctx.stroke();
                    ctx.strokeStyle = item.accent; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(48, 48, 30, 12, 0, 0, Math.PI * 2); ctx.stroke();
                }
            } else if (item.category === 'weapons') {
                ctx.translate(48, 48); ctx.rotate(-0.48);
                if (item.style === 'katana' || item.style === 'excalibur') {
                    const w = item.style === 'excalibur' ? 10 : 6.5;
                    // Diamond-wrapped handle + pommel
                    ctx.beginPath(); ctx.roundRect(-38, -3.5, 18, 7, 2); fillStroke('#1e2236', 2);
                    ctx.strokeStyle = item.accent; ctx.lineWidth = 1.4;
                    for (let gx = -34; gx <= -24; gx += 4) { ctx.beginPath(); ctx.moveTo(gx, -3); ctx.lineTo(gx + 3, 3); ctx.stroke(); }
                    ctx.beginPath(); ctx.arc(-39, 0, 3.5, 0, Math.PI * 2); fillStroke(item.accent, 1.5);
                    // Ornate guard (tsuba)
                    ctx.beginPath(); ctx.roundRect(-21, -13, 6, 26, 2); fillStroke(item.accent, 2);
                    // Beveled blade + fuller groove
                    ctx.beginPath(); ctx.moveTo(-15, -w / 2); ctx.lineTo(30, -w / 2); ctx.lineTo(42, 0); ctx.lineTo(30, w / 2); ctx.lineTo(-15, w / 2); ctx.closePath(); fillStroke(item.color, 2.2);
                    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.4;
                    ctx.beginPath(); ctx.moveTo(-12, -1); ctx.lineTo(34, -1); ctx.stroke();
                } else if (item.style === 'buster') {
                    ctx.beginPath(); ctx.roundRect(-38, -4, 18, 8, 2); fillStroke('#1e2236', 2);
                    ctx.beginPath(); ctx.roundRect(-21, -15, 7, 30, 2); fillStroke('#334155', 2);
                    ctx.beginPath(); ctx.moveTo(-14, -12); ctx.lineTo(28, -12); ctx.lineTo(42, 0); ctx.lineTo(28, 12); ctx.lineTo(-14, 12); ctx.closePath(); fillStroke(item.color, 2.4);
                    // Heavy beveled edge stripe
                    ctx.beginPath(); ctx.moveTo(-13, 5); ctx.lineTo(32, 5); ctx.lineTo(40, 0); ctx.lineTo(28, 11); ctx.lineTo(-13, 11); ctx.closePath(); fillStroke(shadeHexColor(item.color, 1.3), 1.2);
                    // Twin materia sockets with metallic rims
                    ctx.beginPath(); ctx.arc(-5, -2, 4.2, 0, Math.PI * 2); fillStroke(item.accent, 1.6);
                    ctx.beginPath(); ctx.arc(8, -2, 4.2, 0, Math.PI * 2); fillStroke(item.accent, 1.6);
                } else if (item.style === 'scythe') {
                    ctx.beginPath(); ctx.roundRect(-38, -3, 66, 6, 2); fillStroke(item.accent, 2);
                    ctx.beginPath(); ctx.rect(-12, -4, 6, 8); fillStroke('#334155', 1.4);
                    ctx.beginPath(); ctx.rect(18, -4.5, 8, 9); fillStroke('#334155', 1.6);
                    // Dual-bevel curved reaper blade
                    ctx.beginPath(); ctx.moveTo(24, -6); ctx.quadraticCurveTo(40, 14, 10, 32); ctx.quadraticCurveTo(22, 12, 12, 2); ctx.closePath(); fillStroke(item.color, 2.4);
                    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.6;
                    ctx.beginPath(); ctx.moveTo(24, -1); ctx.quadraticCurveTo(32, 14, 15, 26); ctx.stroke();
                } else if (item.style === 'halberd') {
                    ctx.beginPath(); ctx.roundRect(-38, -3, 66, 6, 2); fillStroke('#1e2236', 2);
                    ctx.beginPath(); ctx.moveTo(26, -6); ctx.lineTo(43, 0); ctx.lineTo(26, 6); ctx.closePath(); fillStroke(item.accent, 2);
                    // Crescent axe head + rear beak spike
                    ctx.beginPath(); ctx.moveTo(14, 3); ctx.lineTo(26, 3); ctx.quadraticCurveTo(28, 22, 6, 22); ctx.quadraticCurveTo(14, 12, 14, 3); ctx.closePath(); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.moveTo(16, -3); ctx.lineTo(10, -14); ctx.lineTo(22, -3); ctx.closePath(); fillStroke(item.accent, 1.8);
                } else if (item.style === 'spear') {
                    ctx.beginPath(); ctx.roundRect(-38, -3, 56, 6, 2); fillStroke(item.color, 2);
                    ctx.beginPath(); ctx.moveTo(18, -8); ctx.lineTo(43, 0); ctx.lineTo(18, 8); ctx.lineTo(23, 0); ctx.closePath(); fillStroke('#e2e8f0', 2);
                    ctx.beginPath(); ctx.rect(13, -5, 6, 10); fillStroke(item.accent, 1.6);
                } else if (item.style === 'trident') {
                    ctx.beginPath(); ctx.roundRect(-38, -3, 48, 6, 2); fillStroke(item.color, 2);
                    ctx.beginPath(); ctx.roundRect(10, -17, 6, 34, 2); fillStroke(item.color, 2);
                    [-14, 0, 14].forEach(py => {
                        ctx.beginPath(); ctx.moveTo(16, py - 3.5); ctx.lineTo(py === 0 ? 41 : 35, py); ctx.lineTo(16, py + 3.5); ctx.closePath(); fillStroke(py === 0 ? item.accent : item.color, 1.8);
                    });
                } else if (item.style === 'cannon') {
                    ctx.beginPath(); ctx.roundRect(-30, -13, 52, 26, 5); fillStroke('#1e2236', 2.2);
                    ctx.beginPath(); ctx.roundRect(20, -16, 14, 32, 3); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.rect(-12, -14, 6, 28); fillStroke(item.accent, 1.8);
                    ctx.beginPath(); ctx.rect(6, -14, 6, 28); fillStroke(item.accent, 1.8);
                    ctx.beginPath(); ctx.roundRect(-16, 11, 10, 14, 2); fillStroke('#334155', 2);
                } else if (item.style === 'railgun') {
                    // Stock + heavy receiver + vents
                    ctx.beginPath(); ctx.roundRect(-38, -6, 18, 14, 2); fillStroke('#1e2236', 2);
                    ctx.beginPath(); ctx.roundRect(-22, -9, 32, 16, 3); fillStroke('#334155', 2.2);
                    // Twin parallel electromagnetic rails + glowing plasma coil channel
                    ctx.beginPath(); ctx.rect(10, -9, 30, 4.5); fillStroke('#cbd5e1', 1.8);
                    ctx.beginPath(); ctx.rect(10, 2.5, 30, 4.5); fillStroke('#cbd5e1', 1.8);
                    ctx.beginPath(); ctx.rect(10, -4.5, 28, 7); fillStroke(item.color, 1.4);
                    // Mounted tactical sniper scope on top
                    ctx.beginPath(); ctx.roundRect(-14, -18, 24, 7, 3); fillStroke(item.accent, 1.8);
                    ctx.beginPath(); ctx.rect(-8, -11, 3, 3); ctx.rect(2, -11, 3, 3); fillStroke('#94a3b8', 1);
                    ctx.beginPath(); ctx.roundRect(-14, 7, 8, 12, 2); fillStroke('#1e2236', 1.8);
                } else if (item.style === 'bowblaster') {
                    ctx.beginPath(); ctx.roundRect(-26, -4.5, 44, 9, 2); fillStroke('#1e2236', 2);
                    ctx.beginPath(); ctx.arc(8, 0, 23, -Math.PI * 0.45, Math.PI * 0.45);
                    ctx.strokeStyle = item.color; ctx.lineWidth = 5; ctx.stroke();
                    // Bowstring + glowing energy bolt
                    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.4;
                    ctx.beginPath(); ctx.moveTo(12, -22); ctx.lineTo(-14, 0); ctx.lineTo(12, 22); ctx.stroke();
                    ctx.beginPath(); ctx.moveTo(14, -5); ctx.lineTo(39, 0); ctx.lineTo(14, 5); ctx.closePath(); fillStroke(item.accent, 1.8);
                } else if (item.style === 'hammer') {
                    ctx.beginPath(); ctx.roundRect(-38, -3.5, 56, 7, 2); fillStroke('#334155', 2);
                    ctx.beginPath(); ctx.roundRect(12, -20, 25, 40, 4); fillStroke(item.color, 2.4);
                    ctx.beginPath(); ctx.rect(20, -20, 9, 40); fillStroke(item.accent, 1.8);
                    ctx.beginPath(); ctx.rect(10, -16, 4, 32); ctx.rect(35, -16, 4, 32); fillStroke('#cbd5e1', 1.4);
                } else if (item.style === 'battleaxe') {
                    ctx.beginPath(); ctx.roundRect(-38, -3, 66, 6, 2); fillStroke('#78350f', 2);
                    ctx.beginPath(); ctx.arc(20, -3, 18, Math.PI, 0); ctx.closePath(); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.arc(20, 3, 18, 0, Math.PI); ctx.closePath(); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.arc(20, 0, 5, 0, Math.PI * 2); fillStroke(item.accent, 1.6);
                } else if (item.style === 'bostaff') {
                    ctx.beginPath(); ctx.roundRect(-38, -4.5, 76, 9, 3); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.rect(-38, -4.5, 11, 9); fillStroke(item.accent, 1.8);
                    ctx.beginPath(); ctx.rect(27, -4.5, 11, 9); fillStroke(item.accent, 1.8);
                    ctx.beginPath(); ctx.rect(-6, -5, 12, 10); fillStroke('#1e2236', 1.6);
                } else if (item.style === 'chainsaw') {
                    ctx.beginPath(); ctx.roundRect(-32, -12, 26, 24, 5); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(-28, -17, 16, 6, 2); fillStroke('#334155', 1.6);
                    ctx.beginPath(); ctx.roundRect(-6, -8, 44, 16, 7); fillStroke('#334155', 2);
                    ctx.strokeStyle = item.accent; ctx.lineWidth = 2.6; ctx.setLineDash([4, 3]); ctx.strokeRect(-4, -9, 40, 18); ctx.setLineDash([]);
                } else if (item.style === 'gloves') {
                    ctx.beginPath(); ctx.roundRect(-28, -13, 18, 26, 4); fillStroke(item.accent, 2);
                    ctx.beginPath(); ctx.arc(8, 0, 22, 0, Math.PI * 2); fillStroke(item.color, 2.4);
                    ctx.beginPath(); ctx.arc(2, -16, 8, 0, Math.PI * 2); fillStroke(shadeHexColor(item.color, 0.9), 2);
                } else if (item.style === 'wizstaff') {
                    ctx.beginPath(); ctx.roundRect(-38, -3, 56, 6, 2); fillStroke(item.color, 2);
                    ctx.beginPath(); ctx.arc(26, 0, 12, 0, Math.PI * 2); fillStroke(item.accent, 2);
                    ctx.beginPath(); ctx.arc(23, -4, 4, 0, Math.PI * 2); fillStroke('#ffffff', 1);
                } else if (item.style === 'minigun') {
                    ctx.beginPath(); ctx.roundRect(-32, -13, 28, 26, 4); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(-24, -20, 18, 7, 2); fillStroke('#334155', 1.6);
                    [-8, -2.5, 2.5, 8].forEach(by => { ctx.beginPath(); ctx.rect(-4, by - 1.5, 40, 3); fillStroke('#cbd5e1', 1.2); });
                    ctx.beginPath(); ctx.rect(10, -10, 5, 20); ctx.rect(28, -10, 6, 20); fillStroke(item.accent, 1.8);
                } else if (item.style === 'shotgun') {
                    ctx.beginPath(); ctx.moveTo(-36, -3); ctx.lineTo(-18, -7); ctx.lineTo(-18, 6); ctx.lineTo(-36, 10); ctx.closePath(); fillStroke('#78350f', 2);
                    ctx.beginPath(); ctx.roundRect(-18, -8, 26, 13, 2); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.rect(8, -8, 30, 5.5); fillStroke('#cbd5e1', 1.8);
                    ctx.beginPath(); ctx.rect(8, -2, 24, 4.5); fillStroke('#64748b', 1.4);
                    ctx.beginPath(); ctx.roundRect(11, -1, 15, 7.5, 2); fillStroke(item.accent, 1.8);
                } else if (item.style === 'lightsaber') {
                    ctx.beginPath(); ctx.roundRect(-36, -4.5, 20, 9, 2); fillStroke('#94a3b8', 2);
                    ctx.beginPath(); ctx.rect(-32, -4.5, 4, 9); ctx.rect(-24, -4.5, 4, 9); fillStroke('#1e2236', 1.2);
                    ctx.beginPath(); ctx.roundRect(-16, -4, 56, 8, 4); fillStroke(item.color, 2);
                    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(36, 0); ctx.stroke();
                } else if (item.style === 'mace') {
                    ctx.beginPath(); ctx.roundRect(-36, -3, 48, 6, 2); fillStroke(item.accent, 2);
                    ctx.beginPath(); ctx.arc(20, 0, 14, 0, Math.PI * 2); fillStroke(item.color, 2.2);
                    for (let a = 0; a < 8; a++) {
                        const ang = (a / 8) * Math.PI * 2;
                        ctx.beginPath(); ctx.moveTo(20 + Math.cos(ang - 0.2) * 12, Math.sin(ang - 0.2) * 12);
                        ctx.lineTo(20 + Math.cos(ang) * 20, Math.sin(ang) * 20);
                        ctx.lineTo(20 + Math.cos(ang + 0.2) * 12, Math.sin(ang + 0.2) * 12);
                        ctx.closePath(); fillStroke(item.accent, 1.2);
                    }
                } else if (item.style === 'lollipop') {
                    ctx.beginPath(); ctx.roundRect(-36, -3, 48, 6, 2); fillStroke('#f8fafc', 1.8);
                    ctx.beginPath(); ctx.arc(20, 0, 17, 0, Math.PI * 2); fillStroke(item.color, 2.2);
                    ctx.strokeStyle = item.accent; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(20, 0, 11, 0, Math.PI * 1.5); ctx.stroke();
                    ctx.beginPath(); ctx.arc(20, 0, 5, 0, Math.PI * 2); fillStroke(item.accent, 1.4);
                } else if (item.style === 'crossbow') {
                    ctx.beginPath(); ctx.roundRect(-30, -4.5, 50, 9, 2); fillStroke(item.color, 2);
                    ctx.beginPath(); ctx.arc(8, 0, 23, -Math.PI * 0.45, Math.PI * 0.45); ctx.strokeStyle = item.accent; ctx.lineWidth = 4.5; ctx.stroke();
                    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(12, -22); ctx.lineTo(-14, 0); ctx.lineTo(12, 22); ctx.stroke();
                    ctx.beginPath(); ctx.moveTo(18, -4); ctx.lineTo(36, 0); ctx.lineTo(18, 4); ctx.closePath(); fillStroke('#e2e8f0', 1.5);
                } else if (item.style === 'rpg') {
                    ctx.beginPath(); ctx.moveTo(-38, -10); ctx.lineTo(-28, -6); ctx.lineTo(-28, 6); ctx.lineTo(-38, 10); ctx.closePath(); fillStroke('#334155', 2);
                    ctx.beginPath(); ctx.roundRect(-28, -7, 48, 14, 2); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.rect(-10, 7, 7, 11); fillStroke('#1e2236', 1.8);
                    ctx.beginPath(); ctx.moveTo(20, -11); ctx.lineTo(41, 0); ctx.lineTo(20, 11); ctx.closePath(); fillStroke(item.accent, 2);
                } else if (item.style === 'flamethrower') {
                    ctx.beginPath(); ctx.roundRect(-26, 2, 36, 15, 6); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(-20, -8, 48, 9, 2); fillStroke('#94a3b8', 2);
                    ctx.beginPath(); ctx.moveTo(28, -10); ctx.lineTo(43, -3.5); ctx.lineTo(28, 3); ctx.closePath(); fillStroke(item.accent, 1.8);
                } else if (item.style === 'twinblade') {
                    ctx.beginPath(); ctx.roundRect(-12, -4.5, 24, 9, 2); fillStroke(item.accent, 2);
                    ctx.beginPath(); ctx.moveTo(-12, -4); ctx.lineTo(-32, -4); ctx.lineTo(-40, 0); ctx.lineTo(-32, 4); ctx.lineTo(-12, 4); ctx.closePath(); fillStroke(item.color, 2);
                    ctx.beginPath(); ctx.moveTo(12, -4); ctx.lineTo(32, -4); ctx.lineTo(40, 0); ctx.lineTo(32, 4); ctx.lineTo(12, 4); ctx.closePath(); fillStroke(item.color, 2);
                } else if (item.style === 'boomerang') {
                    ctx.beginPath(); ctx.arc(0, 12, 26, Math.PI * 1.15, Math.PI * 1.85); ctx.strokeStyle = ink; ctx.lineWidth = 13; ctx.stroke();
                    ctx.beginPath(); ctx.arc(0, 12, 26, Math.PI * 1.15, Math.PI * 1.85); ctx.strokeStyle = item.color; ctx.lineWidth = 8; ctx.stroke();
                    ctx.beginPath(); ctx.arc(0, 12, 26, Math.PI * 1.35, Math.PI * 1.65); ctx.strokeStyle = item.accent; ctx.lineWidth = 4; ctx.stroke();
                } else if (item.style === 'wrench') {
                    ctx.beginPath(); ctx.roundRect(-36, -5, 52, 10, 2); fillStroke(item.color, 2);
                    ctx.beginPath(); ctx.arc(22, 0, 15, 0.5, Math.PI * 2 - 0.5); ctx.lineTo(19, 0); ctx.closePath(); fillStroke(item.color, 2.2);
                } else if (item.style === 'guitar') {
                    ctx.beginPath(); ctx.roundRect(-38, -3, 38, 6, 1.5); fillStroke('#1e2236', 2);
                    ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(36, -19); ctx.lineTo(24, 0); ctx.lineTo(36, 19); ctx.closePath(); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.arc(10, 0, 6, 0, Math.PI * 2); fillStroke(item.accent, 1.8);
                } else if (item.style === 'smg') {
                    ctx.beginPath(); ctx.roundRect(-26, -9, 40, 15, 3); fillStroke('#1e2236', 2.2);
                    ctx.beginPath(); ctx.roundRect(-20, -6, 26, 6, 2); fillStroke(item.color, 1.8);
                    ctx.beginPath(); ctx.rect(14, -6, 18, 6.5); fillStroke('#cbd5e1', 1.8);
                    ctx.beginPath(); ctx.roundRect(-12, -16, 14, 7, 2); fillStroke(item.accent, 1.6);
                    ctx.beginPath(); ctx.roundRect(-3, 6, 8, 18, 2); fillStroke(item.accent, 1.8);
                    ctx.beginPath(); ctx.roundRect(-22, 6, 8, 15, 2); fillStroke('#334155', 1.8);
                } else {
                    // Detailed Cyber Plasma Blaster
                    ctx.beginPath(); ctx.roundRect(-24, -10, 42, 15, 4); fillStroke('#1e2236', 2.2);
                    ctx.beginPath(); ctx.roundRect(-18, -8, 30, 6, 2); fillStroke(item.color, 1.8);
                    ctx.beginPath(); ctx.roundRect(18, -8, 12, 9, 2); fillStroke(item.accent, 2);
                    ctx.beginPath(); ctx.roundRect(-10, -16, 16, 6, 2); fillStroke('#64748b', 1.6);
                    ctx.beginPath(); ctx.roundRect(-20, 5, 10, 17, 3); fillStroke('#334155', 2);
                }
            } else if (item.category === 'shirts') {
                if (item.style === 'scarf') {
                    ctx.beginPath(); ctx.moveTo(52, 42); ctx.quadraticCurveTo(74, 58, 62, 80); ctx.lineTo(46, 76); ctx.quadraticCurveTo(54, 56, 40, 44); ctx.closePath(); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(20, 24, 56, 20, 9); fillStroke(item.color, 2.4);
                    ctx.strokeStyle = item.accent; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(26, 34); ctx.lineTo(70, 34); ctx.stroke();
                } else if (item.style === 'wings') {
                    ctx.beginPath(); ctx.moveTo(46, 52); ctx.quadraticCurveTo(14, 14, 10, 44); ctx.quadraticCurveTo(16, 68, 42, 64); ctx.closePath(); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.moveTo(50, 52); ctx.quadraticCurveTo(82, 14, 86, 44); ctx.quadraticCurveTo(80, 68, 54, 64); ctx.closePath(); fillStroke(item.color, 2.2);
                    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 1.6;
                    ctx.beginPath(); ctx.moveTo(40, 48); ctx.lineTo(16, 36); ctx.moveTo(40, 54); ctx.lineTo(18, 52); ctx.moveTo(56, 48); ctx.lineTo(80, 36); ctx.moveTo(56, 54); ctx.lineTo(78, 52); ctx.stroke();
                    ctx.beginPath(); ctx.arc(48, 52, 7.5, 0, Math.PI * 2); fillStroke(item.accent, 2);
                } else if (item.style === 'jetpack') {
                    ctx.beginPath(); ctx.roundRect(22, 20, 22, 46, 8); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(52, 20, 22, 46, 8); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.rect(42, 34, 12, 18); fillStroke('#334155', 1.8);
                    ctx.beginPath(); ctx.rect(24, 34, 18, 6); ctx.rect(54, 34, 18, 6); fillStroke(item.accent, 1.5);
                    ctx.beginPath(); ctx.moveTo(27, 66); ctx.lineTo(33, 82); ctx.lineTo(39, 66); ctx.closePath(); fillStroke('#ff6b2b', 1.8);
                    ctx.beginPath(); ctx.moveTo(57, 66); ctx.lineTo(63, 82); ctx.lineTo(69, 66); ctx.closePath(); fillStroke('#ff6b2b', 1.8);
                } else if (item.style === 'batwings') {
                    ctx.beginPath(); ctx.moveTo(46, 54); ctx.lineTo(10, 20); ctx.lineTo(16, 64); ctx.lineTo(30, 52); ctx.closePath(); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.moveTo(50, 54); ctx.lineTo(86, 20); ctx.lineTo(80, 64); ctx.lineTo(66, 52); ctx.closePath(); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.arc(48, 52, 6.5, 0, Math.PI * 2); fillStroke(item.accent, 2);
                } else if (item.style === 'tuxedo') {
                    ctx.beginPath(); ctx.roundRect(22, 22, 52, 54, 6); fillStroke(item.color, 2.4);
                    ctx.beginPath(); ctx.moveTo(35, 22); ctx.lineTo(48, 52); ctx.lineTo(61, 22); ctx.closePath(); fillStroke('#ffffff', 2);
                    ctx.beginPath(); ctx.moveTo(41, 26); ctx.lineTo(55, 34); ctx.lineTo(55, 26); ctx.lineTo(41, 34); ctx.closePath(); fillStroke(item.accent, 1.5);
                    ctx.beginPath(); ctx.arc(48, 58, 2, 0, Math.PI * 2); ctx.arc(48, 66, 2, 0, Math.PI * 2); fillStroke('#ffd02b', 1);
                } else if (item.style === 'samurai' || item.style === 'mechasuit') {
                    ctx.beginPath(); ctx.roundRect(24, 24, 48, 52, 6); fillStroke(item.color, 2.4);
                    ctx.beginPath(); ctx.roundRect(10, 22, 18, 20, 5); fillStroke(item.accent, 2.2);
                    ctx.beginPath(); ctx.roundRect(68, 22, 18, 20, 5); fillStroke(item.accent, 2.2);
                    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.6;
                    ctx.beginPath(); ctx.moveTo(26, 40); ctx.lineTo(70, 40); ctx.moveTo(26, 54); ctx.lineTo(70, 54); ctx.stroke();
                    ctx.beginPath(); ctx.arc(48, 46, 9, 0, Math.PI * 2); fillStroke(item.style === 'mechasuit' ? '#00f5d4' : item.accent, 2);
                } else if (item.style === 'cloak' || item.style === 'cape' || item.style === 'piratecoat' || item.style === 'labcoat' || item.style === 'wizrobe') {
                    ctx.beginPath(); ctx.moveTo(28, 18); ctx.lineTo(68, 18); ctx.lineTo(80, 78); ctx.lineTo(16, 78); ctx.closePath(); fillStroke(item.color, 2.4);
                    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 1.6;
                    ctx.beginPath(); ctx.moveTo(48, 24); ctx.lineTo(48, 76); ctx.moveTo(34, 30); ctx.lineTo(28, 74); ctx.moveTo(62, 30); ctx.lineTo(68, 74); ctx.stroke();
                    ctx.beginPath(); ctx.roundRect(28, 16, 40, 11, 3); fillStroke(item.accent, 2);
                    ctx.beginPath(); ctx.arc(48, 26, 4, 0, Math.PI * 2); fillStroke('#ffd02b', 1.4);
                } else if (item.style === 'hoodie') {
                    // Hooded collar + drawstrings + kangaroo pocket
                    ctx.beginPath(); ctx.roundRect(11, 28, 14, 30, 5); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(71, 28, 14, 30, 5); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(22, 24, 52, 52, 7); fillStroke(item.color, 2.4);
                    ctx.beginPath(); ctx.arc(48, 22, 15, Math.PI, 0); ctx.closePath(); fillStroke(item.accent, 2);
                    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(43, 25); ctx.lineTo(43, 41); ctx.moveTo(53, 25); ctx.lineTo(53, 41); ctx.stroke();
                    ctx.beginPath(); ctx.moveTo(31, 56); ctx.lineTo(65, 56); ctx.lineTo(68, 70); ctx.lineTo(28, 70); ctx.closePath(); fillStroke(shadeHexColor(item.color, 0.85), 1.8);
                } else if (item.style === 'gi' || item.style === 'dragongi') {
                    // Martial arts gi with crossed V-lapel, sash belt & emblem
                    ctx.beginPath(); ctx.roundRect(10, 26, 15, 22, 4); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(71, 26, 15, 22, 4); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(22, 22, 52, 54, 5); fillStroke(item.color, 2.4);
                    ctx.strokeStyle = item.accent; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(34, 22); ctx.lineTo(54, 54); ctx.moveTo(62, 22); ctx.lineTo(44, 48); ctx.stroke();
                    ctx.beginPath(); ctx.rect(22, 52, 52, 8); fillStroke(item.accent, 2);
                    ctx.beginPath(); ctx.moveTo(44, 60); ctx.lineTo(38, 74); ctx.moveTo(52, 60); ctx.lineTo(58, 74); ctx.strokeStyle = item.accent; ctx.lineWidth = 4; ctx.stroke();
                    if (item.style === 'dragongi') { ctx.beginPath(); ctx.arc(58, 38, 6, 0, Math.PI * 2); fillStroke('#ffd02b', 1.4); }
                } else if (item.style === 'vest') {
                    // Sleeveless tactical combat vest with ammo pouches & straps
                    ctx.beginPath(); ctx.moveTo(26, 20); ctx.lineTo(38, 20); ctx.lineTo(48, 32); ctx.lineTo(58, 20); ctx.lineTo(70, 20); ctx.lineTo(74, 74); ctx.lineTo(22, 74); ctx.closePath(); fillStroke(item.color, 2.4);
                    ctx.beginPath(); ctx.roundRect(26, 42, 16, 12, 2); ctx.roundRect(54, 42, 16, 12, 2); fillStroke(item.accent, 1.8);
                    ctx.beginPath(); ctx.roundRect(26, 58, 16, 11, 2); ctx.roundRect(54, 58, 16, 11, 2); fillStroke(shadeHexColor(item.color, 0.78), 1.6);
                    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(48, 32); ctx.lineTo(48, 74); ctx.stroke();
                } else if (item.style === 'cyberjacket' || item.style === 'biker') {
                    // High upturned collar + asymmetric diagonal zipper + glowing trim
                    ctx.beginPath(); ctx.roundRect(10, 26, 15, 34, 4); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(71, 26, 15, 34, 4); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(22, 24, 52, 52, 5); fillStroke(item.color, 2.4);
                    ctx.beginPath(); ctx.moveTo(28, 24); ctx.lineTo(24, 14); ctx.lineTo(44, 18); ctx.lineTo(52, 18); ctx.lineTo(72, 14); ctx.lineTo(68, 24); ctx.closePath(); fillStroke(item.accent, 2);
                    ctx.strokeStyle = item.accent; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(36, 24); ctx.lineTo(56, 74); ctx.stroke();
                    ctx.beginPath(); ctx.rect(12, 52, 11, 4); ctx.rect(73, 52, 11, 4); fillStroke(item.accent, 1.2);
                } else if (item.style === 'shinobi') {
                    // Ninja chestplate with criss-cross kunai straps
                    ctx.beginPath(); ctx.roundRect(12, 26, 13, 24, 4); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(71, 26, 13, 24, 4); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(22, 22, 52, 54, 5); fillStroke(item.color, 2.4);
                    ctx.strokeStyle = item.accent; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(26, 24); ctx.lineTo(70, 68); ctx.moveTo(70, 24); ctx.lineTo(26, 68); ctx.stroke();
                    ctx.beginPath(); ctx.rect(22, 58, 52, 7); fillStroke('#334155', 1.8);
                } else if (item.style === 'spacesuit') {
                    ctx.beginPath(); ctx.roundRect(10, 26, 15, 32, 6); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(71, 26, 15, 32, 6); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(22, 22, 52, 54, 8); fillStroke(item.color, 2.4);
                    ctx.beginPath(); ctx.roundRect(33, 34, 30, 20, 3); fillStroke('#334155', 2);
                    ctx.beginPath(); ctx.rect(37, 39, 8, 5); fillStroke('#ff2a5f', 1); ctx.beginPath(); ctx.rect(49, 39, 10, 5); fillStroke('#00f5d4', 1);
                    ctx.beginPath(); ctx.rect(22, 60, 52, 6); fillStroke(item.accent, 1.8);
                } else if (item.style === 'knightplate' || item.style === 'spartanarmor') {
                    ctx.beginPath(); ctx.roundRect(11, 22, 16, 18, 6); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(69, 22, 16, 18, 6); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.moveTo(24, 22); ctx.lineTo(72, 22); ctx.lineTo(68, 72); ctx.lineTo(48, 78); ctx.lineTo(28, 72); ctx.closePath(); fillStroke(item.color, 2.4);
                    ctx.beginPath(); ctx.rect(45, 28, 6, 40); ctx.rect(32, 40, 32, 6); fillStroke(item.accent, 1.8);
                } else if (item.style === 'varsity') {
                    ctx.beginPath(); ctx.roundRect(10, 26, 15, 32, 4); fillStroke(item.accent, 2.2);
                    ctx.beginPath(); ctx.roundRect(71, 26, 15, 32, 4); fillStroke(item.accent, 2.2);
                    ctx.beginPath(); ctx.roundRect(22, 22, 52, 54, 5); fillStroke(item.color, 2.4);
                    ctx.strokeStyle = item.accent; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(48, 24); ctx.lineTo(48, 74); ctx.stroke();
                    ctx.beginPath(); ctx.roundRect(54, 34, 13, 15, 2); fillStroke(item.accent, 1.5);
                } else if (item.style === 'hawaiian') {
                    ctx.beginPath(); ctx.roundRect(11, 26, 14, 22, 4); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(71, 26, 14, 22, 4); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(22, 22, 52, 54, 6); fillStroke(item.color, 2.4);
                    [[34, 38], [60, 44], [38, 60], [60, 64]].forEach(([fx, fy]) => { ctx.beginPath(); ctx.arc(fx, fy, 5.5, 0, Math.PI * 2); fillStroke(item.accent, 1.5); });
                } else if (item.style === 'chefcoat') {
                    ctx.beginPath(); ctx.roundRect(12, 26, 13, 24, 4); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(71, 26, 13, 24, 4); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(22, 22, 52, 54, 5); fillStroke(item.color, 2.4);
                    ctx.beginPath(); ctx.moveTo(36, 22); ctx.lineTo(48, 34); ctx.lineTo(60, 22); ctx.closePath(); fillStroke(item.accent, 1.8);
                    [[40, 42], [56, 42], [40, 54], [56, 54], [40, 66], [56, 66]].forEach(([bx, by]) => { ctx.beginPath(); ctx.arc(bx, by, 2.2, 0, Math.PI * 2); fillStroke('#1e2236', 1); });
                } else if (item.style === 'toga') {
                    ctx.beginPath(); ctx.roundRect(24, 22, 48, 56, 5); fillStroke(item.color, 2.4);
                    ctx.beginPath(); ctx.moveTo(24, 22); ctx.lineTo(42, 22); ctx.lineTo(72, 66); ctx.lineTo(72, 78); ctx.lineTo(54, 78); ctx.lineTo(24, 34); ctx.closePath(); fillStroke(item.accent, 2);
                } else if (item.style === 'overalls') {
                    ctx.beginPath(); ctx.roundRect(22, 24, 52, 52, 6); fillStroke(item.accent, 2.2);
                    ctx.beginPath(); ctx.rect(28, 38, 40, 38); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.rect(30, 24, 9, 18); ctx.rect(57, 24, 9, 18); fillStroke(item.color, 2);
                    ctx.beginPath(); ctx.arc(34.5, 40, 2.5, 0, Math.PI * 2); ctx.arc(61.5, 40, 2.5, 0, Math.PI * 2); fillStroke('#ffd02b', 1.2);
                } else if (item.style === 'tanktop') {
                    ctx.beginPath(); ctx.moveTo(26, 20); ctx.lineTo(36, 20); ctx.quadraticCurveTo(48, 36, 60, 20); ctx.lineTo(70, 20); ctx.lineTo(72, 74); ctx.lineTo(24, 74); ctx.closePath(); fillStroke(item.color, 2.4);
                    ctx.beginPath(); ctx.rect(45, 38, 6, 22); ctx.rect(37, 46, 22, 6); fillStroke(item.accent, 1.5);
                } else if (item.style === 'jersey') {
                    ctx.beginPath(); ctx.roundRect(10, 26, 15, 22, 4); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(71, 26, 15, 22, 4); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(22, 22, 52, 54, 5); fillStroke(item.color, 2.4);
                    ctx.beginPath(); ctx.rect(10, 34, 15, 5); ctx.rect(71, 34, 15, 5); fillStroke(item.accent, 1.4);
                    ctx.fillStyle = item.accent; ctx.font = '900 22px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('01', 48, 56); ctx.textAlign = 'left';
                } else if (item.style === 'spiderlegs') {
                    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
                        ctx.beginPath(); ctx.moveTo(48 + sx * 10, 48 + sy * 4); ctx.lineTo(48 + sx * 28, 48 + sy * 24); ctx.lineTo(48 + sx * 38, 48 + sy * 10);
                        ctx.strokeStyle = ink; ctx.lineWidth = 7; ctx.stroke();
                        ctx.strokeStyle = item.accent; ctx.lineWidth = 3.5; ctx.stroke();
                    });
                    ctx.beginPath(); ctx.arc(48, 48, 14, 0, Math.PI * 2); fillStroke(item.color, 2.4);
                    ctx.beginPath(); ctx.arc(48, 48, 6, 0, Math.PI * 2); fillStroke(item.accent, 1.6);
                } else {
                    ctx.beginPath(); ctx.roundRect(11, 24, 15, 28, 4); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(70, 24, 15, 28, 4); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(22, 22, 52, 54, 7); fillStroke(item.color, 2.4);
                    ctx.beginPath(); ctx.arc(48, 22, 11, 0, Math.PI); fillStroke('#111526', 1.8);
                    ctx.beginPath(); ctx.rect(22, 58, 52, 9); fillStroke(item.accent, 2);
                }
            } else if (item.category === 'pants') {
                const st = item.style;
                if (st === 'kilt') {
                    // Pleated tartan kilt + sporran pouch
                    ctx.beginPath(); ctx.moveTo(26, 20); ctx.lineTo(70, 20); ctx.lineTo(78, 62); ctx.lineTo(18, 62); ctx.closePath(); fillStroke(item.color, 2.4);
                    ctx.strokeStyle = item.accent; ctx.lineWidth = 2;
                    [34, 48, 62].forEach(x => { ctx.beginPath(); ctx.moveTo(x, 22); ctx.lineTo(x + (x - 48) * 0.2, 60); ctx.stroke(); });
                    ctx.beginPath(); ctx.moveTo(22, 42); ctx.lineTo(74, 42); ctx.moveTo(20, 52); ctx.lineTo(76, 52); ctx.stroke();
                    ctx.beginPath(); ctx.roundRect(41, 32, 14, 16, 4); fillStroke('#1e2236', 1.8);
                    ctx.beginPath(); ctx.rect(25, 18, 46, 7); fillStroke(item.accent, 1.8);
                } else if (st === 'hakama') {
                    // Wide flared pleated samurai hakama + sash
                    ctx.beginPath(); ctx.moveTo(24, 18); ctx.lineTo(72, 18); ctx.lineTo(80, 76); ctx.lineTo(52, 76); ctx.lineTo(48, 46); ctx.lineTo(44, 76); ctx.lineTo(16, 76); ctx.closePath(); fillStroke(item.color, 2.4);
                    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.6;
                    ctx.beginPath(); ctx.moveTo(34, 24); ctx.lineTo(28, 74); ctx.moveTo(62, 24); ctx.lineTo(68, 74); ctx.stroke();
                    ctx.beginPath(); ctx.rect(23, 18, 50, 9); fillStroke(item.accent, 2);
                } else if (st === 'bellbottoms') {
                    // Retro 70s dramatically flared bell-bottoms
                    ctx.beginPath(); ctx.moveTo(24, 18); ctx.lineTo(72, 18); ctx.lineTo(68, 46); ctx.lineTo(82, 78); ctx.lineTo(52, 78); ctx.lineTo(48, 44); ctx.lineTo(44, 78); ctx.lineTo(14, 78); ctx.lineTo(28, 46); ctx.closePath(); fillStroke(item.color, 2.4);
                    ctx.beginPath(); ctx.rect(24, 18, 48, 7); fillStroke(item.accent, 2);
                    ctx.strokeStyle = item.accent; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(17, 72); ctx.lineTo(42, 72); ctx.moveTo(54, 72); ctx.lineTo(79, 72); ctx.stroke();
                } else if (st === 'clownpants') {
                    // Puffy polka-dot balloon trousers + oversized clown shoes
                    ctx.beginPath(); ctx.ellipse(34, 46, 17, 24, 0, 0, Math.PI * 2); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.ellipse(62, 46, 17, 24, 0, 0, Math.PI * 2); fillStroke(item.color, 2.2);
                    [[29, 38], [39, 52], [57, 36], [67, 50], [32, 56], [61, 58]].forEach(([px, py]) => { ctx.beginPath(); ctx.arc(px, py, 3.5, 0, Math.PI * 2); fillStroke(item.accent, 1.2); });
                    ctx.beginPath(); ctx.ellipse(30, 74, 14, 7, 0, 0, Math.PI * 2); fillStroke(item.accent, 2);
                    ctx.beginPath(); ctx.ellipse(66, 74, 14, 7, 0, 0, Math.PI * 2); fillStroke(item.accent, 2);
                } else if (st === 'spartanlegs' || st === 'romanlegs') {
                    // Battle pteruges leather skirt + strapped sandals / bronze greaves
                    ctx.beginPath(); ctx.rect(24, 18, 48, 12); fillStroke(item.accent, 2);
                    [26, 36, 46, 56, 66].forEach(sx => { ctx.beginPath(); ctx.roundRect(sx - 3, 28, 8, 22, 2); fillStroke(item.color, 1.8); });
                    if (st === 'spartanlegs') {
                        ctx.beginPath(); ctx.roundRect(25, 52, 16, 24, 3); ctx.roundRect(55, 52, 16, 24, 3); fillStroke(item.accent, 2);
                    } else {
                        ctx.strokeStyle = item.accent; ctx.lineWidth = 2.6;
                        [56, 64, 72].forEach(sy => { ctx.beginPath(); ctx.moveTo(26, sy); ctx.lineTo(40, sy); ctx.moveTo(56, sy); ctx.lineTo(70, sy); ctx.stroke(); });
                    }
                } else if (st === 'shorts' || st === 'trunks') {
                    ctx.beginPath(); ctx.roundRect(23, 20, 50, 18, 4); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(23, 34, 21, 28, 3); ctx.roundRect(52, 34, 21, 28, 3); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.rect(23, 20, 50, 7); fillStroke(item.accent, 2);
                    if (st === 'shorts') {
                        ctx.beginPath(); ctx.roundRect(22, 42, 12, 12, 2); ctx.roundRect(62, 42, 12, 12, 2); fillStroke(shadeHexColor(item.color, 0.8), 1.6);
                    } else {
                        ctx.strokeStyle = item.accent; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(25, 52); ctx.lineTo(42, 52); ctx.moveTo(54, 52); ctx.lineTo(71, 52); ctx.stroke();
                    }
                } else if (st === 'wetsuit') {
                    ctx.beginPath(); ctx.roundRect(24, 18, 48, 16, 4); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(25, 32, 17, 34, 3); ctx.roundRect(54, 32, 17, 34, 3); fillStroke(item.color, 2.2);
                    ctx.strokeStyle = item.accent; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(30, 22); ctx.lineTo(30, 64); ctx.moveTo(66, 22); ctx.lineTo(66, 64); ctx.stroke();
                    // Wide diving flippers!
                    ctx.beginPath(); ctx.moveTo(26, 65); ctx.lineTo(40, 65); ctx.lineTo(44, 82); ctx.lineTo(14, 80); ctx.closePath(); fillStroke(item.accent, 2);
                    ctx.beginPath(); ctx.moveTo(56, 65); ctx.lineTo(70, 65); ctx.lineTo(82, 80); ctx.lineTo(52, 82); ctx.closePath(); fillStroke(item.accent, 2);
                } else if (st === 'hoverskates') {
                    ctx.beginPath(); ctx.roundRect(24, 18, 48, 16, 4); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(25, 32, 17, 34, 3); ctx.roundRect(54, 32, 17, 34, 3); fillStroke(item.color, 2.2);
                    // Glowing hover-skate blades
                    ctx.beginPath(); ctx.roundRect(18, 66, 26, 10, 4); ctx.roundRect(52, 66, 26, 10, 4); fillStroke('#334155', 2);
                    ctx.beginPath(); ctx.roundRect(16, 75, 30, 5, 2.5); ctx.roundRect(50, 75, 30, 5, 2.5); fillStroke(item.accent, 1.8);
                } else if (st === 'chaps') {
                    ctx.beginPath(); ctx.roundRect(24, 18, 48, 16, 4); fillStroke(item.accent, 2.2);
                    ctx.beginPath(); ctx.roundRect(25, 32, 18, 44, 3); ctx.roundRect(53, 32, 18, 44, 3); fillStroke(item.accent, 2.2);
                    // Leather chaps overlay + silver conchos
                    ctx.beginPath(); ctx.roundRect(23, 34, 15, 42, 3); ctx.roundRect(58, 34, 15, 42, 3); fillStroke(item.color, 2);
                    [42, 52, 62].forEach(cy => { ctx.beginPath(); ctx.arc(26, cy, 2, 0, Math.PI * 2); ctx.arc(70, cy, 2, 0, Math.PI * 2); fillStroke('#e2e8f0', 0.9); });
                } else if (st === 'camo') {
                    ctx.beginPath(); ctx.roundRect(24, 18, 48, 16, 4); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(25, 32, 18, 46, 3); ctx.roundRect(53, 32, 18, 46, 3); fillStroke(item.color, 2.2);
                    [[29, 40, 8, 6], [58, 38, 9, 7], [32, 58, 9, 6], [56, 56, 8, 8], [38, 24, 10, 6]].forEach(([cx, cy, cw, ch]) => { ctx.beginPath(); ctx.roundRect(cx, cy, cw, ch, 2); fillStroke(item.accent, 1.2); });
                } else if (st === 'pajamas') {
                    ctx.beginPath(); ctx.roundRect(24, 18, 48, 16, 4); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(25, 32, 18, 46, 3); ctx.roundRect(53, 32, 18, 46, 3); fillStroke(item.color, 2.2);
                    ctx.strokeStyle = item.accent; ctx.lineWidth = 2.4;
                    [30, 38, 58, 66].forEach(sx => { ctx.beginPath(); ctx.moveTo(sx, 22); ctx.lineTo(sx, 76); ctx.stroke(); });
                } else if (st === 'hazmatlegs') {
                    ctx.beginPath(); ctx.roundRect(24, 18, 48, 16, 4); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(25, 32, 18, 36, 3); ctx.roundRect(53, 32, 18, 36, 3); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.rect(25, 48, 18, 6); ctx.rect(53, 48, 18, 6); fillStroke('#111827', 1.4);
                    ctx.beginPath(); ctx.roundRect(22, 66, 22, 13, 4); ctx.roundRect(52, 66, 22, 13, 4); fillStroke('#111827', 2);
                } else if (st === 'piratepants') {
                    ctx.beginPath(); ctx.roundRect(23, 18, 50, 16, 4); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.ellipse(34, 42, 12, 14, 0, 0, Math.PI * 2); ctx.ellipse(62, 42, 12, 14, 0, 0, Math.PI * 2); fillStroke(item.color, 2);
                    // Tall cuffed leather pirate boots
                    ctx.beginPath(); ctx.roundRect(24, 50, 18, 28, 3); ctx.roundRect(54, 50, 18, 28, 3); fillStroke(item.accent, 2.2);
                    ctx.beginPath(); ctx.rect(22, 50, 22, 7); ctx.rect(52, 50, 22, 7); fillStroke('#ffd02b', 1.6);
                } else if (st === 'knightlegs' || st === 'spacelegs') {
                    ctx.beginPath(); ctx.roundRect(24, 18, 48, 16, 4); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(25, 32, 18, 44, 4); ctx.roundRect(53, 32, 18, 44, 4); fillStroke(item.color, 2.2);
                    // Articulated knee cops + heavy boots
                    ctx.beginPath(); ctx.arc(34, 50, 7, 0, Math.PI * 2); ctx.arc(62, 50, 7, 0, Math.PI * 2); fillStroke(item.accent, 1.8);
                    ctx.beginPath(); ctx.roundRect(22, 67, 22, 12, 4); ctx.roundRect(52, 67, 22, 12, 4); fillStroke(shadeHexColor(item.color, 0.8), 2);
                } else if (st === 'bikerpants') {
                    ctx.beginPath(); ctx.roundRect(24, 18, 48, 16, 4); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(25, 32, 18, 46, 3); ctx.roundRect(53, 32, 18, 46, 3); fillStroke(item.color, 2.2);
                    // Ribbed moto knee pads + silver studs
                    ctx.beginPath(); ctx.roundRect(26, 46, 16, 12, 3); ctx.roundRect(54, 46, 16, 12, 3); fillStroke('#334155', 1.8);
                    ctx.strokeStyle = item.accent; ctx.lineWidth = 1.6;
                    [49, 53, 56].forEach(ky => { ctx.beginPath(); ctx.moveTo(28, ky); ctx.lineTo(40, ky); ctx.moveTo(56, ky); ctx.lineTo(68, ky); ctx.stroke(); });
                } else {
                    ctx.beginPath(); ctx.roundRect(23, 18, 50, 18, 4); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(24, 33, 18, 44, 3); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.roundRect(54, 33, 18, 44, 3); fillStroke(item.color, 2.2);
                    ctx.beginPath(); ctx.rect(23, 18, 50, 7.5); fillStroke(item.accent, 2);
                    ctx.beginPath(); ctx.roundRect(43, 17, 10, 9.5, 2); fillStroke('#ffd02b', 1.6);
                    if (st === 'wraps') {
                        [44, 54, 64].forEach(y => {
                            ctx.beginPath(); ctx.rect(24, y, 18, 4); fillStroke(item.accent, 1.4);
                            ctx.beginPath(); ctx.rect(54, y, 18, 4); fillStroke(item.accent, 1.4);
                        });
                    } else if (st === 'rocketsneakers' || st === 'mechaboots') {
                        ctx.beginPath(); ctx.roundRect(21, 67, 23, 12, 4); fillStroke(item.accent, 2);
                        ctx.beginPath(); ctx.roundRect(52, 67, 23, 12, 4); fillStroke(item.accent, 2);
                    } else if (st === 'samuraigreaves' || st === 'frostlegs' || st === 'goldgreaves' || st === 'cyberlegs') {
                        ctx.beginPath(); ctx.roundRect(24, 50, 18, 15, 3); fillStroke(item.accent, 2);
                        ctx.beginPath(); ctx.roundRect(54, 50, 18, 15, 3); fillStroke(item.accent, 2);
                    } else if (st === 'track' || st === 'tuxpants') {
                        ctx.fillStyle = item.accent;
                        ctx.fillRect(26, 34, 4, 42);
                        ctx.fillRect(66, 34, 4, 42);
                    } else if (st === 'joggers') {
                        ctx.beginPath(); ctx.rect(25, 70, 16, 6); ctx.rect(55, 70, 16, 6); fillStroke(item.accent, 1.6);
                    } else if (st === 'jeans') {
                        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.4; ctx.setLineDash([2, 2]);
                        ctx.beginPath(); ctx.moveTo(27, 28); ctx.lineTo(36, 34); ctx.moveTo(69, 28); ctx.lineTo(60, 34); ctx.stroke(); ctx.setLineDash([]);
                    }
                }
            }
            ctx.restore();

            // Draw the item's UNIQUE 3D Mod attachment right onto the icon so modded variants look genuinely distinct!
            if (item.mod) {
                ctx.save();
                ctx.lineJoin = 'round';
                ctx.lineCap = 'round';
                const mc = item.accent || '#00f5d4';
                const m = item.mod;
                if (m === 'haloRing' || m === 'auraHalo' || m === 'floatingRings' || m === 'ankleHalos' || m === 'neonRings') {
                    ctx.strokeStyle = '#0a0c18'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(48, m === 'ankleHalos' ? 78 : 16, 24, 5.5, 0, 0, Math.PI * 2); ctx.stroke();
                    ctx.strokeStyle = mc; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.ellipse(48, m === 'ankleHalos' ? 78 : 16, 24, 5.5, 0, 0, Math.PI * 2); ctx.stroke();
                } else if (m === 'hornPair' || m === 'goldHorns' || m === 'dragonCrest') {
                    ctx.fillStyle = '#ffd02b'; ctx.strokeStyle = '#0a0c18'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.moveTo(24, 30); ctx.quadraticCurveTo(10, 14, 22, 6); ctx.quadraticCurveTo(22, 18, 32, 26); ctx.closePath(); ctx.fill(); ctx.stroke();
                    ctx.beginPath(); ctx.moveTo(72, 30); ctx.quadraticCurveTo(86, 14, 74, 6); ctx.quadraticCurveTo(74, 18, 64, 26); ctx.closePath(); ctx.fill(); ctx.stroke();
                } else if (m === 'twinWings' || m === 'dragonWings' || m === 'haloWings' || m === 'wingAnklets') {
                    const wy = m === 'wingAnklets' ? 72 : 34;
                    ctx.fillStyle = mc; ctx.strokeStyle = '#0a0c18'; ctx.lineWidth = 1.8;
                    ctx.beginPath(); ctx.moveTo(22, wy); ctx.lineTo(5, wy - 14); ctx.lineTo(10, wy + 4); ctx.closePath(); ctx.fill(); ctx.stroke();
                    ctx.beginPath(); ctx.moveTo(74, wy); ctx.lineTo(91, wy - 14); ctx.lineTo(86, wy + 4); ctx.closePath(); ctx.fill(); ctx.stroke();
                } else if (m === 'flameTips' || m === 'flameAura' || m === 'flameCrown') {
                    ctx.fillStyle = '#ff6b2b'; ctx.strokeStyle = '#0a0c18'; ctx.lineWidth = 1.6;
                    [[24, 22], [48, 12], [72, 22]].forEach(([fx, fy]) => {
                        ctx.beginPath(); ctx.moveTo(fx - 6, fy + 8); ctx.quadraticCurveTo(fx, fy - 10, fx + 6, fy + 8); ctx.closePath(); ctx.fill(); ctx.stroke();
                    });
                } else if (m === 'frostShards' || m === 'iceSpikes' || m === 'orbitCrystals' || m === 'crystalShards' || m === 'crystalPauldrons') {
                    ctx.fillStyle = '#7dd3fc'; ctx.strokeStyle = '#0a0c18'; ctx.lineWidth = 1.6;
                    [[16, 26], [80, 26], [16, 68], [80, 68]].forEach(([cx, cy]) => {
                        ctx.beginPath(); ctx.moveTo(cx, cy - 8); ctx.lineTo(cx + 5, cy); ctx.lineTo(cx, cy + 8); ctx.lineTo(cx - 5, cy); ctx.closePath(); ctx.fill(); ctx.stroke();
                    });
                } else if (m === 'lightningArc' || m === 'lightningCoil' || m === 'energyCoils') {
                    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.4;
                    ctx.beginPath(); ctx.moveTo(14, 34); ctx.lineTo(24, 26); ctx.lineTo(19, 40); ctx.lineTo(30, 32); ctx.stroke();
                    ctx.beginPath(); ctx.moveTo(82, 34); ctx.lineTo(72, 26); ctx.lineTo(77, 40); ctx.lineTo(66, 32); ctx.stroke();
                } else if (m === 'laserSight') {
                    ctx.strokeStyle = '#ff2a5f'; ctx.lineWidth = 2.2; ctx.setLineDash([5, 3]);
                    ctx.beginPath(); ctx.moveTo(56, 36); ctx.lineTo(90, 18); ctx.stroke(); ctx.setLineDash([]);
                    ctx.fillStyle = '#ff2a5f'; ctx.beginPath(); ctx.arc(90, 18, 3.5, 0, Math.PI * 2); ctx.fill();
                } else if (m === 'backBlades' || m === 'kneeBlades' || m === 'spikedGuard' || m === 'shoulderSpikes' || m === 'spikeGreaves' || m === 'crownSpikes') {
                    ctx.fillStyle = '#e2e8f0'; ctx.strokeStyle = '#0a0c18'; ctx.lineWidth = 1.8;
                    ctx.beginPath(); ctx.moveTo(14, 28); ctx.lineTo(6, 12); ctx.lineTo(24, 22); ctx.closePath(); ctx.fill(); ctx.stroke();
                    ctx.beginPath(); ctx.moveTo(82, 28); ctx.lineTo(90, 12); ctx.lineTo(72, 22); ctx.closePath(); ctx.fill(); ctx.stroke();
                } else if (m === 'twinCannons' || m === 'miniJets' || m === 'thrusterJets' || m === 'mechPistons') {
                    ctx.fillStyle = '#64748b'; ctx.strokeStyle = '#0a0c18'; ctx.lineWidth = 1.8;
                    ctx.beginPath(); ctx.roundRect(6, 22, 10, 18, 2); ctx.roundRect(80, 22, 10, 18, 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#00f5d4'; ctx.fillRect(8, 24, 6, 4); ctx.fillRect(82, 24, 6, 4);
                } else if (m === 'sageRings' || m === 'orbitMoons' || m === 'voidOrbs' || m === 'orbitSatellites' || m === 'orbitRunes') {
                    ctx.fillStyle = mc; ctx.strokeStyle = '#0a0c18'; ctx.lineWidth = 1.6;
                    [[16, 22], [80, 22], [12, 52], [84, 52]].forEach(([ox, oy]) => {
                        ctx.beginPath(); ctx.arc(ox, oy, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    });
                } else if (m === 'chainWrap' || m === 'chainBelt' || m === 'goldTassels') {
                    ctx.strokeStyle = '#ffd02b'; ctx.lineWidth = 2.6; ctx.setLineDash([4, 3]);
                    ctx.beginPath(); ctx.moveTo(22, 36); ctx.quadraticCurveTo(48, 52, 74, 36); ctx.stroke(); ctx.setLineDash([]);
                } else if (m === 'sideHolsters' || m === 'floatingShields' || m === 'hoverDiscs') {
                    ctx.fillStyle = mc; ctx.strokeStyle = '#0a0c18'; ctx.lineWidth = 1.8;
                    ctx.beginPath(); ctx.roundRect(8, 44, 10, 18, 3); ctx.roundRect(78, 44, 10, 18, 3); ctx.fill(); ctx.stroke();
                } else if (m === 'thirdEye' || m === 'chestCore' || m === 'twinCore' || m === 'prismCore') {
                    ctx.fillStyle = '#00f5d4'; ctx.strokeStyle = '#0a0c18'; ctx.lineWidth = 1.6;
                    ctx.beginPath(); ctx.moveTo(48, 36); ctx.lineTo(56, 44); ctx.lineTo(48, 52); ctx.lineTo(40, 44); ctx.closePath(); ctx.fill(); ctx.stroke();
                } else if (m === 'cyberAntenna' || m === 'mechEars' || m === 'plumeFeather' || m === 'starCrest' || m === 'plasmaFins') {
                    ctx.strokeStyle = mc; ctx.lineWidth = 2.6;
                    ctx.beginPath(); ctx.moveTo(24, 28); ctx.lineTo(16, 8); ctx.moveTo(72, 28); ctx.lineTo(80, 8); ctx.stroke();
                    ctx.fillStyle = '#ffd02b'; ctx.beginPath(); ctx.arc(16, 8, 3, 0, Math.PI * 2); ctx.arc(80, 8, 3, 0, Math.PI * 2); ctx.fill();
                }
                ctx.restore();
            }

            // Crisp rarity inner border frame (no fake sparkle stars!)
            ctx.save();
            ctx.strokeStyle = rt.rim;
            ctx.lineWidth = 2;
            ctx.strokeRect(1, 1, 94, 94);
            ctx.restore();

            ctx.fillStyle = 'rgba(255,255,255,0.78)';
            ctx.font = '900 9px sans-serif';
            ctx.fillText('#' + item.index, 6, 13);

            if (item.mod) {
                // Crisp anime 4-point sparkle indicating 3D modular attachment
                ctx.save();
                ctx.translate(82, 15);
                ctx.fillStyle = item.accent || '#ffea55';
                ctx.strokeStyle = '#0b0d19';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(0, -8); ctx.lineTo(2.5, -2.5); ctx.lineTo(8, 0);
                ctx.lineTo(2.5, 2.5); ctx.lineTo(0, 8); ctx.lineTo(-2.5, 2.5);
                ctx.lineTo(-8, 0); ctx.lineTo(-2.5, -2.5); ctx.closePath();
                ctx.fill(); ctx.stroke();
                ctx.restore();
            }

            const url = canvas.toDataURL();
            iconCache[item.id] = url;
            return url;
        }

        function updateLoadoutSummary() {
            const hat = ITEM_BY_ID[playerState.equipped.hats];
            const weapon = ITEM_BY_ID[playerState.equipped.weapons];
            const shirt = ITEM_BY_ID[playerState.equipped.shirts];
            const pants = ITEM_BY_ID[playerState.equipped.pants];

            document.getElementById('loadout-hat').textContent = hat ? hat.name : 'None';
            document.getElementById('loadout-weapon').textContent = weapon ? weapon.name : 'Plasma Blaster';
            document.getElementById('loadout-shirt').textContent = shirt ? shirt.name : 'None';
            document.getElementById('loadout-pants').textContent = pants ? pants.name : 'None';
            document.getElementById('hud-weapon').textContent = weapon ? weapon.name : 'Plasma Blaster';
            if (typeof updateWeaponHotbarUI === 'function') updateWeaponHotbarUI();
        }

        let lockerEquipWeaponSlot = 1;
        const btnLockerSlot1 = document.getElementById('btn-locker-slot-1');
        const btnLockerSlot2 = document.getElementById('btn-locker-slot-2');
        if (btnLockerSlot1) btnLockerSlot1.addEventListener('click', () => { lockerEquipWeaponSlot = 1; renderLocker(); });
        if (btnLockerSlot2) btnLockerSlot2.addEventListener('click', () => { lockerEquipWeaponSlot = 2; renderLocker(); });

        function equipItem(category, itemId) {
            if (category === 'weapons' && lockerEquipWeaponSlot === 2) {
                if (itemId === playerState.equipped.weapons) {
                    showToast('Already equipped in Slot 1!');
                    return;
                }
                playerState.equipped.secondaryWeapon = itemId;
                saveState();
                updateLoadoutSummary();
                renderLocker();
                if (currentScreen === 'store-screen') renderStore();
                const item2 = itemId ? ITEM_BY_ID[itemId] : null;
                showToast(item2 ? `Equipped ${item2.name} in Slot 2!` : 'Updated Slot 2');
                return;
            }
            if (category === 'weapons' && itemId && itemId === playerState.equipped.secondaryWeapon) {
                playerState.equipped.secondaryWeapon = playerState.equipped.weapons;
            }
            playerState.equipped[category] = itemId;
            saveState();
            updateLoadoutSummary();
            if (currentScreen === 'locker-screen') {
                const lp = document.getElementById('locker-preview-pane');
                if (lp) lp.classList.remove('hidden');
                ensureLockerPreview('locker-preview-canvas', playerState.equipped);
            }
            if (lockerRig) applyLoadoutToRig(lockerRig, playerState.equipped);
            if (gameRig) applyLoadoutToRig(gameRig, playerState.equipped);
            renderLocker();
            if (currentScreen === 'store-screen') renderStore();

            const item = itemId ? ITEM_BY_ID[itemId] : null;
            const msg = item ? `Equipped ${item.name}` : `Unequipped ${category.slice(0, -1)}`;
            showToast(msg);
            logStatus(msg);
        }

        function buyItem(item) {
            if (!item || !item.category) return;
            if (!Array.isArray(playerState.owned[item.category])) playerState.owned[item.category] = [];
            if (playerState.owned[item.category].includes(item.id)) {
                equipItem(item.category, item.id);
                return;
            }
            if (playerState.coins < item.price) {
                const need = item.price - playerState.coins;
                showToast(`Need ${need.toLocaleString()} more SR Credits for ${item.name}`, true);
                logStatus(`Not enough SR Credits for ${item.name}`);
                return;
            }
            playerState.coins -= item.price;
            playerState.owned[item.category].push(item.id);
            playerState.equipped[item.category] = item.id;
            saveState(true);
            updateCoinDisplays();
            updateLoadoutSummary();
            if (lockerRig) applyLoadoutToRig(lockerRig, playerState.equipped);
            if (gameRig) applyLoadoutToRig(gameRig, playerState.equipped);
            if (typeof playHitSfx === 'function') playHitSfx(true);
            renderStore();
            renderLocker();
            showToast(`Purchased & equipped ${item.name}!`);
            logStatus(`Purchased ${item.name} for ${item.price} SR Credits`);
        }

        let lockerSearchQuery = '';
        let lockerRarityFilter = 'all';
        let lockerLimit = 80;

        const lockerSearchEl = document.getElementById('locker-search');
        if (lockerSearchEl) {
            lockerSearchEl.addEventListener('input', e => {
                lockerSearchQuery = e.target.value.trim().toLowerCase();
                lockerLimit = 80;
                renderLocker();
            });
        }
        document.querySelectorAll('#locker-rarity-filters .filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('#locker-rarity-filters .filter-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                lockerRarityFilter = btn.getAttribute('data-rarity') || 'all';
                lockerLimit = 80;
                renderLocker();
            });
        });

        function toggleFavorite(item) {
            if (!item) return;
            if (!Array.isArray(playerState.favorites)) playerState.favorites = [];
            const idx = playerState.favorites.indexOf(item.id);
            if (idx >= 0) {
                playerState.favorites.splice(idx, 1);
                showToast(`Removed ${item.name} from favorites`);
            } else {
                playerState.favorites.push(item.id);
                showToast(`★ Favorited ${item.name}!`);
            }
            saveState();
            renderLocker();
        }

        function renderLocker() {
            if (typeof syncClaimedBattlePassItems === 'function') syncClaimedBattlePassItems(false);
            if (!Array.isArray(playerState.favorites)) playerState.favorites = [];
            const favSet = new Set(playerState.favorites);

            CATEGORIES.forEach(cat => {
                const tabBtn = document.getElementById(`tab-locker-${cat}`);
                const ownedIds = playerState.owned[cat];
                const label = cat.charAt(0).toUpperCase() + cat.slice(1);
                tabBtn.textContent = `${label} (${ownedIds.length})`;
            });

            // Update Body Skins tab count (only Classic Gold is starter; other skins must be bought or unlocked via Battle Pass!)
            const skinsTabBtn = document.getElementById('tab-locker-skins');
            const unlockedSkins = (typeof BODY_SKINS !== 'undefined')
                ? BODY_SKINS.filter(sk => typeof isBodySkinUnlocked === 'function' ? isBodySkinUnlocked(sk) : sk.id === 'classic')
                : [];
            if (skinsTabBtn) skinsTabBtn.textContent = `Body Skins (${unlockedSkins.length})`;

            // Lazy-render ONLY the active Locker tab so 800 unlocked items load instantaneously!
            const activeTab = document.querySelector('#locker-tabs .tab-btn.active');
            const activeCat = activeTab ? activeTab.getAttribute('data-target').replace('locker-', '') : 'hats';

            if (activeCat === 'skins') {
                const sGrid = document.getElementById('locker-skins-grid');
                const curSkin = (playerState.equipped && playerState.equipped.bodySkin) || 'classic';
                const filteredSkins = unlockedSkins
                    .filter(sk => !lockerSearchQuery || (sk.name + ' ' + (sk.pattern || '')).toLowerCase().includes(lockerSearchQuery))
                    .sort((a, b) => (b.bpOnly ? 1 : 0) - (a.bpOnly ? 1 : 0));
                const countInfo = document.getElementById('locker-count-info');
                if (countInfo) countInfo.textContent = `Showing ${filteredSkins.length} unlocked Body Skins`;
                if (sGrid) {
                    sGrid.innerHTML = '';
                    filteredSkins.forEach(sk => {
                        const isEq = curSkin === sk.id;
                        const hexCol = '#' + sk.color.toString(16).padStart(6, '0');
                        const hexEm = '#' + sk.emissive.toString(16).padStart(6, '0');
                        const card = document.createElement('div');
                        card.className = 'item-card' + (isEq ? ' equipped' : '');
                        card.innerHTML = `
                            <div class="rarity-tag ${sk.bpOnly ? 'rarity-legendary' : 'rarity-epic'}">${sk.bpOnly ? 'BP Exclusive' : 'Body Skin'}</div>
                            <div class="item-img-box" style="display:flex; align-items:center; justify-content:center;">
                                <div style="width:54px; height:54px; border-radius:50%; background:radial-gradient(circle at 32% 30%, ${sk.accent || '#fff'}, ${hexCol} 58%, ${hexEm} 100%); border:2.5px solid ${sk.accent || '#fff'}; box-shadow:0 0 14px ${hexEm};"></div>
                            </div>
                            ${sk.bpOnly ? '<div style="font-size:0.62rem; font-weight:900; color:#ffd02b; background:rgba(255,208,43,0.16); border:1px solid #ffd02b; border-radius:999px; padding:1px 6px; display:inline-block; margin-bottom:2px;">★ TIER ' + sk.bpTier + ' EXCLUSIVE</div>' : ''}
                            <div class="item-name" title="${sk.name}">${sk.name}</div>
                            <div class="item-price" style="color:${isEq ? '#ffcc00' : '#00ffcc'}">${isEq ? '&#9733; Equipped' : 'Equip'}</div>
                        `;
                        card.addEventListener('click', () => {
                            playerState.equipped.bodySkin = sk.id;
                            saveState();
                            const lp = document.getElementById('locker-preview-pane');
                            if (lp) lp.classList.remove('hidden');
                            ensureLockerPreview('locker-preview-canvas', playerState.equipped);
                            if (gameRig) applyLoadoutToRig(gameRig, playerState.equipped);
                            if (lockerRig) applyLoadoutToRig(lockerRig, playerState.equipped);
                            if (typeof renderBodySkinPicker === 'function') renderBodySkinPicker();
                            renderLocker();
                        });
                        sGrid.appendChild(card);
                    });
                }
                return;
            }

            const grid = document.getElementById(`locker-${activeCat}-grid`);
            const ownedIds = playerState.owned[activeCat];
            const filteredItems = ownedIds
                .map(id => ITEM_BY_ID[id])
                .filter(item => {
                    if (!item) return false;
                    if (lockerRarityFilter !== 'all' && item.rarity !== lockerRarityFilter) return false;
                    if (lockerSearchQuery) {
                        const hay = (item.name + ' ' + (item.mod || '') + ' ' + item.style).toLowerCase();
                        if (!hay.includes(lockerSearchQuery)) return false;
                    }
                    return true;
                })
                // Sort favorited & Battle Pass Exclusive items to the very top so they are immediately visible!
                .sort((a, b) => {
                    const favDiff = (favSet.has(b.id) ? 1 : 0) - (favSet.has(a.id) ? 1 : 0);
                    if (favDiff !== 0) return favDiff;
                    return (b.bpExclusive ? 1 : 0) - (a.bpExclusive ? 1 : 0);
                });

            const countInfo = document.getElementById('locker-count-info');
            if (countInfo) {
                countInfo.textContent = `Showing ${filteredItems.length} of ${ownedIds.length} • Right-click to ★`;
            }

            if (activeCat === 'weapons') {
                const slot1Id = (typeof getSlotWeaponId === 'function') ? getSlotWeaponId(1) : playerState.equipped.weapons;
                const slot2Id = (typeof getSlotWeaponId === 'function') ? getSlotWeaponId(2) : (typeof getSecondaryWeaponId === 'function' ? getSecondaryWeaponId() : null);
                const s1El = document.getElementById('locker-slot1-name');
                const s2El = document.getElementById('locker-slot2-name');
                if (s1El) s1El.textContent = (ITEM_BY_ID[slot1Id] || {}).name || 'None';
                if (s2El) s2El.textContent = (ITEM_BY_ID[slot2Id] || {}).name || 'None';
                if (btnLockerSlot1) btnLockerSlot1.classList.toggle('active-slot-1', lockerEquipWeaponSlot === 1);
                if (btnLockerSlot2) btnLockerSlot2.classList.toggle('active-slot-2', lockerEquipWeaponSlot === 2);
            }

            grid.innerHTML = '';

            const frag = document.createDocumentFragment();
            if (activeCat !== 'weapons' && !lockerSearchQuery && lockerRarityFilter === 'all') {
                const noneCard = document.createElement('div');
                const isNoneEquipped = !playerState.equipped[activeCat];
                noneCard.className = 'item-card' + (isNoneEquipped ? ' equipped' : '');
                noneCard.innerHTML = `
                    <div class="rarity-tag rarity-common">Default</div>
                    <div class="item-img-box" style="color:#666; font-size:1.5rem; font-weight:900;">&empty;</div>
                    <div class="item-name">None</div>
                    <div class="item-price" style="color:${isNoneEquipped ? '#ffcc00' : '#888'}">${isNoneEquipped ? 'Equipped' : 'Click to Unequip'}</div>
                `;
                noneCard.addEventListener('click', () => equipItem(activeCat, null));
                frag.appendChild(noneCard);
            }

            if (filteredItems.length === 0) {
                const emptyMsg = document.createElement('div');
                emptyMsg.style.cssText = 'grid-column: 1 / -1; text-align: center; padding: 36px; color: #888; font-size: 1rem;';
                emptyMsg.textContent = 'No matching items in your locker.';
                frag.appendChild(emptyMsg);
            } else {
                const visibleItems = filteredItems.slice(0, lockerLimit);
                const slot1WeaponId = activeCat === 'weapons' ? ((typeof getSlotWeaponId === 'function') ? getSlotWeaponId(1) : playerState.equipped.weapons) : null;
                const slot2WeaponId = activeCat === 'weapons' ? ((typeof getSlotWeaponId === 'function') ? getSlotWeaponId(2) : playerState.equipped.secondaryWeapon) : null;
                visibleItems.forEach(item => {
                    const isSlot1 = activeCat === 'weapons' ? (slot1WeaponId === item.id) : (playerState.equipped[activeCat] === item.id);
                    const isSlot2 = activeCat === 'weapons' && slot2WeaponId === item.id;
                    const isEquipped = isSlot1 || isSlot2;
                    const isFav = favSet.has(item.id);
                    const card = document.createElement('div');
                    card.className = 'item-card' + (isEquipped ? ' equipped' : '') + (isFav ? ' favorited' : '');
                    const mInfo = activeCat === 'weapons' && typeof getWeaponMasteryInfo === 'function' ? getWeaponMasteryInfo(item.id) : null;
                    const masteryLine = mInfo ? `<div style="font-size:0.65rem; font-weight:900; color:${mInfo.color}; margin-top:2px;">${mInfo.tier ? '✦ ' + mInfo.tier + ' MASTERY' : 'Mastery: ' + mInfo.kos + '/5 KOs'}</div>` : '';
                    const bpTag = item.bpExclusive ? `<div style="font-size:0.62rem; font-weight:900; color:#ffd02b; background:rgba(255,208,43,0.16); border:1px solid #ffd02b; border-radius:999px; padding:1px 6px; display:inline-block; margin-bottom:2px;">★ BP EXCLUSIVE</div>` : '';
                    const eqLabel = activeCat === 'weapons'
                        ? (isSlot1 ? '&#9733; Slot 1' : isSlot2 ? '&#9733; Slot 2' : `Equip Slot ${lockerEquipWeaponSlot}`)
                        : (isEquipped ? '&#9733; Equipped' : 'Equip');
                    const eqCol = isSlot1 ? '#ffcc00' : isSlot2 ? '#00f5d4' : '#00ffcc';
                    card.innerHTML = `
                        ${isFav ? '<div class="fav-badge" title="Favorited (Right-click to unfavorite)">&#9733;</div>' : ''}
                        <div class="rarity-tag rarity-${item.rarity}">${item.rarity}</div>
                        <div class="item-img-box"><img src="${generateItemIcon(item)}" alt="${item.name}"></div>
                        ${bpTag}
                        <div class="item-name" title="${item.name}">${item.name}</div>
                        ${masteryLine}
                        <div class="item-price" style="color:${eqCol}">${eqLabel}</div>
                    `;
                    card.addEventListener('click', () => equipItem(activeCat, item.id));
                    card.addEventListener('contextmenu', e => {
                        e.preventDefault();
                        toggleFavorite(item);
                    });
                    frag.appendChild(card);
                });
                if (filteredItems.length > lockerLimit) {
                    const moreBtn = document.createElement('button');
                    moreBtn.type = 'button';
                    moreBtn.className = 'touch-toggle-btn';
                    moreBtn.style.cssText = 'grid-column: 1 / -1; margin-top: 6px;';
                    moreBtn.textContent = `Load More (${filteredItems.length - lockerLimit} more items)`;
                    moreBtn.addEventListener('click', () => {
                        lockerLimit += 80;
                        renderLocker();
                    });
                    frag.appendChild(moreBtn);
                }
            }
            grid.appendChild(frag);
            updateLoadoutSummary();
        }

        let storeSearchQuery = '';
        let storeRarityFilter = 'all';
        let storeLimit = 80;

        const storeSearchEl = document.getElementById('store-search');
        if (storeSearchEl) {
            storeSearchEl.addEventListener('input', e => {
                storeSearchQuery = e.target.value.trim().toLowerCase();
                storeLimit = 80;
                renderStore();
            });
        }
        document.querySelectorAll('#store-rarity-filters .filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('#store-rarity-filters .filter-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                storeRarityFilter = btn.getAttribute('data-rarity') || 'all';
                storeLimit = 80;
                renderStore();
            });
        });

        let storePreviewItem = null;

        function updateStorePreviewPanel() {
            const nameEl = document.getElementById('store-preview-name');
            const metaEl = document.getElementById('store-preview-meta');
            const buyBtn = document.getElementById('btn-store-buy');
            if (!storePreviewItem) {
                if (nameEl) nameEl.textContent = 'Select an item to preview';
                if (metaEl) metaEl.textContent = 'Click any item on the left to try it on your stickman!';
                if (buyBtn) buyBtn.classList.add('hidden');
                return;
            }
            const item = storePreviewItem;
            const isOwned = playerState.owned[item.category].includes(item.id);
            const isEquipped = playerState.equipped[item.category] === item.id;
            const canAfford = playerState.coins >= item.price;

            if (nameEl) nameEl.textContent = item.name;
            if (metaEl) metaEl.textContent = `${item.rarity.toUpperCase()} • ${item.category.slice(0, -1).toUpperCase()}${item.mod ? ' • ' + item.mod : ''}`;
            if (buyBtn) {
                buyBtn.classList.remove('hidden');
                if (isEquipped) {
                    buyBtn.textContent = '★ Equipped';
                    buyBtn.disabled = true;
                    buyBtn.style.borderLeftColor = '#ffcc00';
                    buyBtn.style.opacity = '0.85';
                } else if (isOwned) {
                    buyBtn.textContent = 'Equip Item';
                    buyBtn.disabled = false;
                    buyBtn.style.borderLeftColor = '#00e676';
                    buyBtn.style.opacity = '1';
                } else if (canAfford) {
                    buyBtn.innerHTML = `Buy (${srCreditIcon(15)} ${item.price.toLocaleString()})`;
                    buyBtn.disabled = false;
                    buyBtn.style.borderLeftColor = '#00f5d4';
                    buyBtn.style.opacity = '1';
                } else {
                    buyBtn.innerHTML = `Need ${srCreditIcon(15)} ${item.price.toLocaleString()} SR Credits`;
                    buyBtn.disabled = false;
                    buyBtn.style.borderLeftColor = '#ff2a5f';
                    buyBtn.style.opacity = '0.8';
                }
            }
        }

        function selectStorePreviewItem(item) {
            storePreviewItem = item;
            const sp = document.getElementById('store-preview-pane');
            if (sp) sp.classList.remove('hidden');
            const previewEq = Object.assign({}, playerState.equipped, { [item.category]: item.id });
            ensureLockerPreview('store-preview-canvas', previewEq);
            if (lockerRig) {
                applyLoadoutToRig(lockerRig, previewEq);
            }
            updateStorePreviewPanel();
            renderStore();
        }

        const btnCloseLockerPrev = document.getElementById('btn-close-locker-preview');
        if (btnCloseLockerPrev) {
            btnCloseLockerPrev.addEventListener('click', () => {
                const lp = document.getElementById('locker-preview-pane');
                if (lp) lp.classList.add('hidden');
            });
        }
        const btnCloseStorePrev = document.getElementById('btn-close-store-preview');
        if (btnCloseStorePrev) {
            btnCloseStorePrev.addEventListener('click', () => {
                const sp = document.getElementById('store-preview-pane');
                if (sp) sp.classList.add('hidden');
                storePreviewItem = null;
                renderStore();
            });
        }

        const btnStoreBuy = document.getElementById('btn-store-buy');
        if (btnStoreBuy) {
            btnStoreBuy.addEventListener('click', () => {
                if (!storePreviewItem) return;
                buyItem(storePreviewItem);
                updateStorePreviewPanel();
            });
        }

        function getFeaturedShopItems() {
            const daySeed = (parseInt(new Date().toISOString().slice(0, 10).replace(/-/g, ''), 10) || 20261228) + 37;
            const pickFrom = (cat, count, offset) => {
                const pool = CATALOG[cat].filter(x => !x.starter && (x.rarity === 'legendary' || x.rarity === 'epic'));
                if (pool.length === 0) return [];
                const res = [];
                for (let i = 0; i < count; i++) {
                    const idx = (daySeed * 7 + offset * 13 + i * 29) % pool.length;
                    const item = pool[idx];
                    if (item && !res.includes(item)) res.push(item);
                }
                return res;
            };
            return [
                ...pickFrom('weapons', 2, 1),
                ...pickFrom('hats', 2, 2),
                ...pickFrom('shirts', 1, 3),
                ...pickFrom('pants', 1, 4)
            ];
        }

        function renderStore() {
            // Always update tab counts (cheap array filter, no DOM/canvas work)
            CATEGORIES.forEach(cat => {
                const tabBtn = document.getElementById(`tab-store-${cat}`);
                const storeItems = CATALOG[cat].filter(x => !x.starter);
                const unownedCount = storeItems.filter(x => !playerState.owned[cat].includes(x.id)).length;
                const label = cat.charAt(0).toUpperCase() + cat.slice(1);
                tabBtn.textContent = `${label} Store (${unownedCount})`;
            });

            // Lazy-render ONLY the active Store tab
            const activeTab = document.querySelector('#store-tabs .tab-btn.active');
            const activeCat = activeTab ? activeTab.getAttribute('data-target').replace('store-', '') : 'featured';
            const isFeatured = activeCat === 'featured';
            const grid = document.getElementById(isFeatured ? 'store-featured-grid' : `store-${activeCat}-grid`);
            const allStoreItems = isFeatured ? getFeaturedShopItems() : CATALOG[activeCat].filter(x => !x.starter);
            const filteredItems = allStoreItems.filter(item => {
                if (storeRarityFilter !== 'all' && item.rarity !== storeRarityFilter) return false;
                if (storeSearchQuery) {
                    const hay = (item.name + ' ' + (item.mod || '') + ' ' + item.style).toLowerCase();
                    if (!hay.includes(storeSearchQuery)) return false;
                }
                return true;
            });

            const countInfo = document.getElementById('store-count-info');
            if (countInfo) {
                countInfo.textContent = isFeatured ? `Showing ${filteredItems.length} Featured Picks` : `Showing ${filteredItems.length} of ${allStoreItems.length}`;
            }

            grid.innerHTML = '';
            if (filteredItems.length === 0) {
                const emptyMsg = document.createElement('div');
                emptyMsg.style.cssText = 'grid-column: 1 / -1; text-align: center; padding: 36px; color: #888; font-size: 1rem;';
                emptyMsg.textContent = 'No matching items found.';
                grid.appendChild(emptyMsg);
                return;
            }

            const frag = document.createDocumentFragment();
            const visibleStoreItems = filteredItems.slice(0, storeLimit);
            visibleStoreItems.forEach(item => {
                const itemCat = item.category || activeCat;
                const isOwned = playerState.owned[itemCat].includes(item.id);
                const isEquipped = playerState.equipped[itemCat] === item.id;
                const canAfford = playerState.coins >= item.price;

                const isSelectedPreview = storePreviewItem && storePreviewItem.id === item.id;
                const card = document.createElement('div');
                card.className = 'item-card' +
                    (isSelectedPreview ? ' equipped' : isEquipped ? ' equipped' : isOwned ? ' owned-store' : (!canAfford ? ' locked-afford' : ''));

                let statusHtml = `${srCreditIcon(14)}<span>${item.price.toLocaleString()}</span>`;
                let statusColor = canAfford ? '#00ffcc' : '#ff6b81';
                if (isEquipped) {
                    statusHtml = '&#9733; Equipped';
                    statusColor = '#ffcc00';
                } else if (isOwned) {
                    statusHtml = 'Owned &bull; Equip';
                    statusColor = '#00e676';
                }

                card.innerHTML = `
                    <div class="rarity-tag rarity-${item.rarity}">${item.rarity}</div>
                    <div class="item-img-box"><img src="${generateItemIcon(item)}" alt="${item.name}"></div>
                    <div class="item-name" title="${item.name}">${item.name}</div>
                    <div class="item-price" style="color:${statusColor}">${statusHtml}</div>
                `;
                card.addEventListener('click', () => selectStorePreviewItem(item));
                frag.appendChild(card);
            });
            if (filteredItems.length > storeLimit) {
                const moreBtn = document.createElement('button');
                moreBtn.type = 'button';
                moreBtn.className = 'touch-toggle-btn';
                moreBtn.style.cssText = 'grid-column: 1 / -1; margin-top: 6px;';
                moreBtn.textContent = `Load More (${filteredItems.length - storeLimit} more items)`;
                moreBtn.addEventListener('click', () => {
                    storeLimit += 80;
                    renderStore();
                });
                frag.appendChild(moreBtn);
            }
            grid.appendChild(frag);
        }

