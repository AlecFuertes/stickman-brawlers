        function logStatus(msg) {
            console.log(msg);
        }

        let toastTimer = null;
        function showToast(msg, isError = false) {
            const toast = document.getElementById('toast');
            toast.textContent = msg;
            toast.classList.toggle('error', isError);
            toast.classList.add('show');
            clearTimeout(toastTimer);
            toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
        }

        // ============================================================
        // 1. 120 ZERO-RECOLOR UNIQUE 3D ITEMS (30 PER CATEGORY!)
        // ============================================================
        const SAVE_KEY = 'stickman_brawlers_save_v6';
        const CATEGORIES = ['hats', 'weapons', 'shirts', 'pants'];

        const UNIQUE_ITEMS = {
            hats: [
                { id: 'hats-1', name: 'Shinobi Headband', style: 'headband', color: '#1e3a8a', accent: '#cbd5e1', rarity: 'common', price: 0, starter: true },
                { id: 'hats-2', name: 'Straw Ronin Hat', style: 'strawhat', color: '#eab308', accent: '#dc2626', rarity: 'common', price: 0, starter: true },
                { id: 'hats-3', name: 'Spiky Shonen Hair', style: 'spikyhair', color: '#facc15', accent: '#f97316', rarity: 'rare', price: 0, starter: true },
                { id: 'hats-4', name: 'Cyber Visor', style: 'visor', color: '#0f172a', accent: '#00f5d4', rarity: 'common', price: 0, starter: true },
                { id: 'hats-5', name: 'Kitsune Mask', style: 'kitsune', color: '#f8fafc', accent: '#ef4444', rarity: 'epic', price: 350, starter: false },
                { id: 'hats-6', name: 'Samurai Kabuto', style: 'kabuto', color: '#1e1b2e', accent: '#fbbf24', rarity: 'epic', price: 450, starter: false },
                { id: 'hats-7', name: 'Demon Oni Horns', style: 'oni', color: '#dc2626', accent: '#1e1b2e', rarity: 'rare', price: 275, starter: false },
                { id: 'hats-8', name: 'Phantom Hood', style: 'hood', color: '#1e1b4b', accent: '#a855f7', rarity: 'rare', price: 300, starter: false },
                { id: 'hats-9', name: 'Royal Crown', style: 'crown', color: '#fbbf24', accent: '#ef4444', rarity: 'legendary', price: 650, starter: false },
                { id: 'hats-10', name: 'Arcane Wizard Hat', style: 'wizard', color: '#312e81', accent: '#facc15', rarity: 'epic', price: 400, starter: false },
                { id: 'hats-11', name: 'Mecha Pilot Helmet', style: 'mecha', color: '#f1f5f9', accent: '#ef4444', rarity: 'epic', price: 500, starter: false },
                { id: 'hats-12', name: 'Seraph Halo', style: 'halo', color: '#fef08a', accent: '#38bdf8', rarity: 'legendary', price: 750, starter: false },
                { id: 'hats-13', name: 'Pirate Tricorn', style: 'pirate', color: '#1e1b2e', accent: '#fbbf24', rarity: 'rare', price: 325, starter: false },
                { id: 'hats-14', name: 'Viking Horned Helm', style: 'viking', color: '#94a3b8', accent: '#fef3c7', rarity: 'epic', price: 425, starter: false },
                { id: 'hats-15', name: 'Astronaut Bubble Helm', style: 'astronaut', color: '#e2e8f0', accent: '#38bdf8', rarity: 'epic', price: 475, starter: false },
                { id: 'hats-16', name: 'Chef Toque', style: 'chef', color: '#ffffff', accent: '#ef4444', rarity: 'common', price: 200, starter: false },
                { id: 'hats-17', name: 'Cowboy Stetson', style: 'cowboy', color: '#92400e', accent: '#fbbf24', rarity: 'rare', price: 275, starter: false },
                { id: 'hats-18', name: 'Cat Ears Headphones', style: 'catphones', color: '#1e293b', accent: '#f472b6', rarity: 'epic', price: 450, starter: false },
                { id: 'hats-19', name: 'Pharaoh Nemes', style: 'pharaoh', color: '#fbbf24', accent: '#1d4ed8', rarity: 'legendary', price: 700, starter: false },
                { id: 'hats-20', name: 'Knight Plume Helm', style: 'knight', color: '#cbd5e1', accent: '#dc2626', rarity: 'epic', price: 525, starter: false },
                { id: 'hats-21', name: 'Spartan Crest Helm', style: 'spartan', color: '#d97706', accent: '#dc2626', rarity: 'epic', price: 500, starter: false },
                { id: 'hats-22', name: 'Victorian Top Hat', style: 'tophat', color: '#111827', accent: '#fbbf24', rarity: 'rare', price: 325, starter: false },
                { id: 'hats-23', name: 'Propeller Cap', style: 'propeller', color: '#3b82f6', accent: '#facc15', rarity: 'common', price: 200, starter: false },
                { id: 'hats-24', name: 'Tactical Gas Mask', style: 'gasmask', color: '#334155', accent: '#22c55e', rarity: 'epic', price: 450, starter: false },
                { id: 'hats-25', name: 'Anime Bunny Ears', style: 'bunnyears', color: '#ffffff', accent: '#f472b6', rarity: 'rare', price: 300, starter: false },
                { id: 'hats-26', name: 'Festive Santa Hat', style: 'santa', color: '#dc2626', accent: '#ffffff', rarity: 'rare', price: 275, starter: false },
                { id: 'hats-27', name: 'Royal Jester Hat', style: 'jester', color: '#7e22ce', accent: '#fbbf24', rarity: 'epic', price: 425, starter: false },
                { id: 'hats-28', name: 'Traffic Cone', style: 'cone', color: '#f97316', accent: '#ffffff', rarity: 'common', price: 150, starter: false },
                { id: 'hats-29', name: 'Cyber VR Headset', style: 'vr', color: '#f1f5f9', accent: '#00f5d4', rarity: 'epic', price: 475, starter: false },
                { id: 'hats-30', name: 'Fire Punk Mohawk', style: 'mohawk', color: '#f97316', accent: '#fde047', rarity: 'legendary', price: 650, starter: false }
            ],
            weapons: [
                { id: 'weapons-1', name: 'Ronin Katana', style: 'katana', color: '#e2e8f0', accent: '#fbbf24', rarity: 'common', price: 0, starter: true },
                { id: 'weapons-2', name: 'Plasma Pistol', style: 'pistol', color: '#00f5d4', accent: '#38bdf8', rarity: 'common', price: 0, starter: true },
                { id: 'weapons-3', name: 'Shadow Spear', style: 'spear', color: '#334155', accent: '#ff2a5f', rarity: 'common', price: 0, starter: true },
                { id: 'weapons-4', name: 'Pulse SMG', style: 'smg', color: '#38bdf8', accent: '#facc15', rarity: 'common', price: 0, starter: true },
                { id: 'weapons-5', name: 'Titan Buster Sword', style: 'buster', color: '#94a3b8', accent: '#00f5d4', rarity: 'epic', price: 450, starter: false },
                { id: 'weapons-6', name: 'Reaper Scythe', style: 'scythe', color: '#ff2a5f', accent: '#1e1b2e', rarity: 'legendary', price: 700, starter: false },
                { id: 'weapons-7', name: 'Railgun Sniper', style: 'railgun', color: '#38bdf8', accent: '#00f5d4', rarity: 'epic', price: 525, starter: false },
                { id: 'weapons-8', name: 'Dragon Cannon', style: 'cannon', color: '#f97316', accent: '#facc15', rarity: 'legendary', price: 750, starter: false },
                { id: 'weapons-9', name: 'Thunder Trident', style: 'trident', color: '#fbbf24', accent: '#38bdf8', rarity: 'epic', price: 475, starter: false },
                { id: 'weapons-10', name: 'Frost Halberd', style: 'halberd', color: '#7dd3fc', accent: '#e0f2fe', rarity: 'rare', price: 375, starter: false },
                { id: 'weapons-11', name: 'Starlight Bow-Blaster', style: 'bowblaster', color: '#c084fc', accent: '#f472b6', rarity: 'rare', price: 400, starter: false },
                { id: 'weapons-12', name: 'Solar Excalibur', style: 'excalibur', color: '#fde047', accent: '#10b981', rarity: 'legendary', price: 900, starter: false },
                { id: 'weapons-13', name: 'Titan Warhammer', style: 'hammer', color: '#94a3b8', accent: '#f59e0b', rarity: 'epic', price: 475, starter: false },
                { id: 'weapons-14', name: 'Viking Battle Axe', style: 'battleaxe', color: '#cbd5e1', accent: '#dc2626', rarity: 'rare', price: 350, starter: false },
                { id: 'weapons-15', name: 'Rotary Minigun', style: 'minigun', color: '#475569', accent: '#facc15', rarity: 'legendary', price: 800, starter: false },
                { id: 'weapons-16', name: 'Spread Shotgun', style: 'shotgun', color: '#334155', accent: '#f97316', rarity: 'rare', price: 350, starter: false },
                { id: 'weapons-17', name: 'Shaolin Bo Staff', style: 'bostaff', color: '#b91c1c', accent: '#fbbf24', rarity: 'common', price: 225, starter: false },
                { id: 'weapons-18', name: 'Arcane Wizard Staff', style: 'wizstaff', color: '#78350f', accent: '#a855f7', rarity: 'epic', price: 475, starter: false },
                { id: 'weapons-19', name: 'Chainsaw Blade', style: 'chainsaw', color: '#eab308', accent: '#ef4444', rarity: 'epic', price: 575, starter: false },
                { id: 'weapons-20', name: 'Knockout Boxing Glove', style: 'gloves', color: '#dc2626', accent: '#ffffff', rarity: 'rare', price: 275, starter: false },
                { id: 'weapons-21', name: 'Energy Lightsaber', style: 'lightsaber', color: '#22c55e', accent: '#cbd5e1', rarity: 'legendary', price: 750, starter: false },
                { id: 'weapons-22', name: 'Spiked Morningstar', style: 'mace', color: '#64748b', accent: '#1e293b', rarity: 'rare', price: 350, starter: false },
                { id: 'weapons-23', name: 'Giant Lollipop', style: 'lollipop', color: '#f472b6', accent: '#ffffff', rarity: 'rare', price: 300, starter: false },
                { id: 'weapons-24', name: 'Medieval Crossbow', style: 'crossbow', color: '#78350f', accent: '#94a3b8', rarity: 'rare', price: 375, starter: false },
                { id: 'weapons-25', name: 'RPG Rocket Launcher', style: 'rpg', color: '#3f6212', accent: '#ef4444', rarity: 'legendary', price: 850, starter: false },
                { id: 'weapons-26', name: 'Inferno Flamethrower', style: 'flamethrower', color: '#ea580c', accent: '#facc15', rarity: 'epic', price: 625, starter: false },
                { id: 'weapons-27', name: 'Crimson Twinblade', style: 'twinblade', color: '#ef4444', accent: '#111827', rarity: 'legendary', price: 800, starter: false },
                { id: 'weapons-28', name: 'Cyber Boomerang', style: 'boomerang', color: '#00f5d4', accent: '#fbbf24', rarity: 'rare', price: 325, starter: false },
                { id: 'weapons-29', name: 'Giant Mechanic Wrench', style: 'wrench', color: '#94a3b8', accent: '#ef4444', rarity: 'common', price: 225, starter: false },
                { id: 'weapons-30', name: 'Rockstar Electric Guitar', style: 'guitar', color: '#dc2626', accent: '#ffffff', rarity: 'epic', price: 550, starter: false }
            ],
            shirts: [
                { id: 'shirts-1', name: 'Street Hoodie', style: 'hoodie', color: '#1e293b', accent: '#ff2a5f', rarity: 'common', price: 0, starter: true },
                { id: 'shirts-2', name: 'Dojo Gi', style: 'gi', color: '#f8fafc', accent: '#0f172a', rarity: 'common', price: 0, starter: true },
                { id: 'shirts-3', name: 'Crimson Scarf', style: 'scarf', color: '#dc2626', accent: '#fbbf24', rarity: 'rare', price: 0, starter: true },
                { id: 'shirts-4', name: 'Tactical Vest', style: 'vest', color: '#334155', accent: '#00f5d4', rarity: 'common', price: 0, starter: true },
                { id: 'shirts-5', name: 'Cloud Cloak', style: 'cloak', color: '#111827', accent: '#ef4444', rarity: 'epic', price: 450, starter: false },
                { id: 'shirts-6', name: 'Samurai Cuirass', style: 'samurai', color: '#991b1b', accent: '#fbbf24', rarity: 'epic', price: 500, starter: false },
                { id: 'shirts-7', name: 'Cyber Punk Jacket', style: 'cyberjacket', color: '#0f172a', accent: '#00f5d4', rarity: 'epic', price: 475, starter: false },
                { id: 'shirts-8', name: 'Hero Cape', style: 'cape', color: '#f8fafc', accent: '#fbbf24', rarity: 'rare', price: 325, starter: false },
                { id: 'shirts-9', name: 'Mecha Exosuit', style: 'mechasuit', color: '#f1f5f9', accent: '#2563eb', rarity: 'epic', price: 550, starter: false },
                { id: 'shirts-10', name: 'Shadow Shinobi Garb', style: 'shinobi', color: '#1e1b4b', accent: '#94a3b8', rarity: 'rare', price: 350, starter: false },
                { id: 'shirts-11', name: 'Dragon Gi', style: 'dragongi', color: '#ea580c', accent: '#1d4ed8', rarity: 'epic', price: 425, starter: false },
                { id: 'shirts-12', name: 'Angel Wings', style: 'wings', color: '#ffffff', accent: '#fde047', rarity: 'legendary', price: 850, starter: false },
                { id: 'shirts-13', name: 'Twin-Rocket Jetpack', style: 'jetpack', color: '#94a3b8', accent: '#00f5d4', rarity: 'legendary', price: 750, starter: false },
                { id: 'shirts-14', name: 'Pirate Captain Coat', style: 'piratecoat', color: '#991b1b', accent: '#fbbf24', rarity: 'epic', price: 450, starter: false },
                { id: 'shirts-15', name: 'Tuxedo Suit', style: 'tuxedo', color: '#111827', accent: '#ef4444', rarity: 'rare', price: 375, starter: false },
                { id: 'shirts-16', name: 'Astronaut Space Suit', style: 'spacesuit', color: '#f8fafc', accent: '#2563eb', rarity: 'epic', price: 500, starter: false },
                { id: 'shirts-17', name: 'Knight Steel Plate', style: 'knightplate', color: '#cbd5e1', accent: '#fbbf24', rarity: 'epic', price: 475, starter: false },
                { id: 'shirts-18', name: 'Varsity Jacket', style: 'varsity', color: '#dc2626', accent: '#f8fafc', rarity: 'rare', price: 300, starter: false },
                { id: 'shirts-19', name: 'Hawaiian Shirt', style: 'hawaiian', color: '#06b6d4', accent: '#fde047', rarity: 'common', price: 225, starter: false },
                { id: 'shirts-20', name: 'Demon Bat Wings', style: 'batwings', color: '#1e1b2e', accent: '#ff2a5f', rarity: 'legendary', price: 875, starter: false },
                { id: 'shirts-21', name: 'Spartan Chestplate', style: 'spartanarmor', color: '#d97706', accent: '#dc2626', rarity: 'epic', price: 500, starter: false },
                { id: 'shirts-22', name: 'Scientist Lab Coat', style: 'labcoat', color: '#f8fafc', accent: '#38bdf8', rarity: 'rare', price: 325, starter: false },
                { id: 'shirts-23', name: 'Master Chef Coat', style: 'chefcoat', color: '#ffffff', accent: '#ef4444', rarity: 'common', price: 225, starter: false },
                { id: 'shirts-24', name: 'Roman Emperor Toga', style: 'toga', color: '#f8fafc', accent: '#7e22ce', rarity: 'rare', price: 350, starter: false },
                { id: 'shirts-25', name: 'Denim Overalls', style: 'overalls', color: '#2563eb', accent: '#dc2626', rarity: 'common', price: 250, starter: false },
                { id: 'shirts-26', name: 'Biker Leather Jacket', style: 'biker', color: '#111827', accent: '#cbd5e1', rarity: 'rare', price: 375, starter: false },
                { id: 'shirts-27', name: 'Lifeguard Tank Top', style: 'tanktop', color: '#ef4444', accent: '#ffffff', rarity: 'common', price: 175, starter: false },
                { id: 'shirts-28', name: 'Arcane Wizard Robe', style: 'wizrobe', color: '#312e81', accent: '#facc15', rarity: 'epic', price: 475, starter: false },
                { id: 'shirts-29', name: 'Pro Football Jersey', style: 'jersey', color: '#15803d', accent: '#facc15', rarity: 'rare', price: 350, starter: false },
                { id: 'shirts-30', name: 'Mechanical Spider Legs', style: 'spiderlegs', color: '#1e293b', accent: '#00f5d4', rarity: 'legendary', price: 950, starter: false }
            ],
            pants: [
                { id: 'pants-1', name: 'Street Joggers', style: 'joggers', color: '#334155', accent: '#f8fafc', rarity: 'common', price: 0, starter: true },
                { id: 'pants-2', name: 'Track Pants', style: 'track', color: '#1d4ed8', accent: '#38bdf8', rarity: 'common', price: 0, starter: true },
                { id: 'pants-3', name: 'Dojo Hakama', style: 'hakama', color: '#0f172a', accent: '#f8fafc', rarity: 'rare', price: 0, starter: true },
                { id: 'pants-4', name: 'Cargo Shorts', style: 'shorts', color: '#4d7c0f', accent: '#eab308', rarity: 'common', price: 0, starter: true },
                { id: 'pants-5', name: 'Shinobi Leg Wraps', style: 'wraps', color: '#1e293b', accent: '#f8fafc', rarity: 'rare', price: 275, starter: false },
                { id: 'pants-6', name: 'Samurai Greaves', style: 'samuraigreaves', color: '#991b1b', accent: '#fbbf24', rarity: 'epic', price: 425, starter: false },
                { id: 'pants-7', name: 'Cyber Striders', style: 'cyberlegs', color: '#0f172a', accent: '#00f5d4', rarity: 'epic', price: 450, starter: false },
                { id: 'pants-8', name: 'Mecha Thruster Boots', style: 'mechaboots', color: '#f1f5f9', accent: '#ef4444', rarity: 'epic', price: 500, starter: false },
                { id: 'pants-9', name: 'Shadow Slacks', style: 'shadowpants', color: '#111827', accent: '#dc2626', rarity: 'rare', price: 300, starter: false },
                { id: 'pants-10', name: 'Rocket Sneakers', style: 'rocketsneakers', color: '#dc2626', accent: '#facc15', rarity: 'epic', price: 475, starter: false },
                { id: 'pants-11', name: 'Frost Plate Legs', style: 'frostlegs', color: '#0284c7', accent: '#bae6fd', rarity: 'rare', price: 375, starter: false },
                { id: 'pants-12', name: 'Golden Champion Greaves', style: 'goldgreaves', color: '#fbbf24', accent: '#7e22ce', rarity: 'legendary', price: 750, starter: false },
                { id: 'pants-13', name: 'Classic Blue Jeans', style: 'jeans', color: '#2563eb', accent: '#92400e', rarity: 'common', price: 200, starter: false },
                { id: 'pants-14', name: 'Camo Cargo Pants', style: 'camo', color: '#3f6212', accent: '#a16207', rarity: 'rare', price: 300, starter: false },
                { id: 'pants-15', name: 'Pirate Breeches', style: 'piratepants', color: '#f8fafc', accent: '#7c2d12', rarity: 'rare', price: 325, starter: false },
                { id: 'pants-16', name: 'Knight Sabatons', style: 'knightlegs', color: '#cbd5e1', accent: '#64748b', rarity: 'epic', price: 450, starter: false },
                { id: 'pants-17', name: 'Beach Swim Trunks', style: 'trunks', color: '#06b6d4', accent: '#f97316', rarity: 'common', price: 175, starter: false },
                { id: 'pants-18', name: 'Cowboy Leather Chaps', style: 'chaps', color: '#78350f', accent: '#2563eb', rarity: 'rare', price: 350, starter: false },
                { id: 'pants-19', name: 'Astronaut Lunar Legs', style: 'spacelegs', color: '#f8fafc', accent: '#94a3b8', rarity: 'epic', price: 475, starter: false },
                { id: 'pants-20', name: 'Tuxedo Trousers', style: 'tuxpants', color: '#111827', accent: '#e2e8f0', rarity: 'rare', price: 325, starter: false },
                { id: 'pants-21', name: 'Spartan Skirt & Greaves', style: 'spartanlegs', color: '#92400e', accent: '#d97706', rarity: 'epic', price: 450, starter: false },
                { id: 'pants-22', name: 'Highland Kilt', style: 'kilt', color: '#b91c1c', accent: '#fbbf24', rarity: 'rare', price: 325, starter: false },
                { id: 'pants-23', name: '70s Bell-Bottoms', style: 'bellbottoms', color: '#7e22ce', accent: '#f472b6', rarity: 'rare', price: 300, starter: false },
                { id: 'pants-24', name: 'Circus Clown Pants', style: 'clownpants', color: '#facc15', accent: '#ef4444', rarity: 'rare', price: 325, starter: false },
                { id: 'pants-25', name: 'Cozy Pajama Pants', style: 'pajamas', color: '#7dd3fc', accent: '#ffffff', rarity: 'common', price: 200, starter: false },
                { id: 'pants-26', name: 'Hazmat Suit Legs', style: 'hazmatlegs', color: '#eab308', accent: '#111827', rarity: 'epic', price: 425, starter: false },
                { id: 'pants-27', name: 'Gladiator Sandals', style: 'romanlegs', color: '#f8fafc', accent: '#d97706', rarity: 'rare', price: 275, starter: false },
                { id: 'pants-28', name: 'Diver Wetsuit & Flippers', style: 'wetsuit', color: '#0f172a', accent: '#00f5d4', rarity: 'epic', price: 450, starter: false },
                { id: 'pants-29', name: 'Studded Biker Pants', style: 'bikerpants', color: '#111827', accent: '#cbd5e1', rarity: 'rare', price: 350, starter: false },
                { id: 'pants-30', name: 'Cyber Hover Skates', style: 'hoverskates', color: '#1e293b', accent: '#00f5d4', rarity: 'legendary', price: 800, starter: false }
            ]
        };

        const CATALOG = {};
        const ITEM_BY_ID = {};

        const ANIME_THEMES = [
            { prefix: 'Astral', color: '#38bdf8', accent: '#e879f9', rarity: 'epic', mod: 0 },
            { prefix: 'Inferno', color: '#ea580c', accent: '#fde047', rarity: 'epic', mod: 1 },
            { prefix: 'Blood Moon', color: '#991b1b', accent: '#ff2a5f', rarity: 'legendary', mod: 2 },
            { prefix: 'Frostbite', color: '#0284c7', accent: '#e0f2fe', rarity: 'rare', mod: 3 },
            { prefix: 'Voidwalker', color: '#3b0764', accent: '#c084fc', rarity: 'legendary', mod: 4 },
            { prefix: 'Sakura', color: '#f472b6', accent: '#fdf2f8', rarity: 'rare', mod: 5 },
            { prefix: 'Neon Tokyo', color: '#0f172a', accent: '#00f5d4', rarity: 'epic', mod: 6 },
            { prefix: 'Solar God', color: '#fbbf24', accent: '#ef4444', rarity: 'legendary', mod: 0 },
            { prefix: 'Jade Dragon', color: '#059669', accent: '#fde047', rarity: 'epic', mod: 1 },
            { prefix: 'Obsidian', color: '#111827', accent: '#38bdf8', rarity: 'rare', mod: 2 },
            { prefix: 'Valkyrie', color: '#f8fafc', accent: '#fbbf24', rarity: 'legendary', mod: 3 },
            { prefix: 'Venom', color: '#15803d', accent: '#a3e635', rarity: 'rare', mod: 4 },
            { prefix: 'Stormbreaker', color: '#1d4ed8', accent: '#fef08a', rarity: 'epic', mod: 5 },
            { prefix: 'Crimson Fang', color: '#dc2626', accent: '#1e1b2e', rarity: 'rare', mod: 6 },
            { prefix: 'Mecha Zero', color: '#1e293b', accent: '#ff2a5f', rarity: 'legendary', mod: 0 },
            { prefix: 'Golden Lotus', color: '#f59e0b', accent: '#fef3c7', rarity: 'epic', mod: 1 },
            { prefix: 'Phantom', color: '#312e81', accent: '#a5b4fc', rarity: 'rare', mod: 2 },
            { prefix: 'Eclipse', color: '#18181b', accent: '#f97316', rarity: 'legendary', mod: 3 },
            { prefix: 'Cyber Ronin', color: '#0e7490', accent: '#f43f5e', rarity: 'epic', mod: 4 },
            { prefix: 'Hyperion', color: '#7c3aed', accent: '#00f5d4', rarity: 'legendary', mod: 5 }
        ];

        const CATEGORY_MODS = {
            hats: [
                'haloRing', 'hornPair', 'orbitCrystals', 'plumeFeather', 'cyberAntenna', 'starCrest', 'flameTips',
                'crownSpikes', 'twinWings', 'thirdEye', 'lightningArc', 'orbitMoons', 'mechEars', 'dragonCrest'
            ],
            weapons: [
                'energyCoils', 'orbitRunes', 'spikedGuard', 'flameAura', 'frostShards', 'laserSight', 'twinCore',
                'dragonWings', 'chainWrap', 'prismCore', 'floatingRings', 'voidOrbs', 'plasmaFins', 'lightningCoil'
            ],
            shirts: [
                'sageRings', 'backBlades', 'shoulderSpikes', 'energyCape', 'miniJets', 'chestCore', 'auraScarf',
                'haloWings', 'twinCannons', 'tailWhip', 'crystalPauldrons', 'floatingShields', 'dragonSpines', 'orbitSatellites'
            ],
            pants: [
                'kneeBlades', 'ankleHalos', 'thrusterJets', 'crystalShards', 'sideHolsters', 'chainBelt', 'neonRings',
                'wingAnklets', 'spikeGreaves', 'hoverDiscs', 'runeCoils', 'mechPistons', 'iceSpikes', 'goldTassels'
            ]
        };

        const MOD_LABELS = {
            haloRing: 'Halo', hornPair: 'Horned', orbitCrystals: 'Crystal', plumeFeather: 'Plumed',
            cyberAntenna: 'Cyber', starCrest: 'Starlit', flameTips: 'Blazing', crownSpikes: 'Crowned',
            twinWings: 'Winged', thirdEye: 'Mystic', lightningArc: 'Thunder', orbitMoons: 'Lunar',
            mechEars: 'Mecha', dragonCrest: 'Dragon',
            energyCoils: 'Coiled', orbitRunes: 'Runic', spikedGuard: 'Spiked', flameAura: 'Inferno',
            frostShards: 'Glacier', laserSight: 'Tactical', twinCore: 'Twin-Core', dragonWings: 'Draconic',
            chainWrap: 'Chained', prismCore: 'Prismatic', floatingRings: 'Astral-Ring', voidOrbs: 'Void-Orb',
            plasmaFins: 'Plasma-Fin', lightningCoil: 'Volt',
            sageRings: 'Sage', backBlades: 'Bladed', shoulderSpikes: 'Spiked', energyCape: 'Caped',
            miniJets: 'Jet', chestCore: 'Reactor', auraScarf: 'Aura', haloWings: 'Seraph',
            twinCannons: 'Cannon', tailWhip: 'Tailed', crystalPauldrons: 'Crystal', floatingShields: 'Aegis',
            dragonSpines: 'Wyrm', orbitSatellites: 'Orbital',
            kneeBlades: 'Blade-Knee', ankleHalos: 'Halo-Step', thrusterJets: 'Thruster', crystalShards: 'Shard',
            sideHolsters: 'Holster', chainBelt: 'Chain', neonRings: 'Neon-Ring', wingAnklets: 'Swift-Wing',
            spikeGreaves: 'Spiked', hoverDiscs: 'Hover', runeCoils: 'Runic', mechPistons: 'Hydraulic',
            iceSpikes: 'Frost-Spike', goldTassels: 'Royal'
        };

        const TIER_SUFFIXES = ['', 'Prime', 'Awakened', 'Mythic', 'Omega', 'Celestial'];

        function buildCatalog() {
            CATEGORIES.forEach(cat => {
                const baseList = UNIQUE_ITEMS[cat];
                const mods = CATEGORY_MODS[cat];
                CATALOG[cat] = [];

                // 1-30: The 30 hand-crafted base unique 3D models
                baseList.forEach((item, idx) => {
                    const full = { ...item, category: cat, index: idx + 1, mod: null, tier: 0 };
                    CATALOG[cat].push(full);
                    ITEM_BY_ID[full.id] = full;
                });

                // 31-1000: 970 modular 3D-modified items (1,000 per category = 4,000 items total, including 33+ Dojo Hakama variants!)
                for (let n = 31; n <= 1000; n++) {
                    const k = n - 31; // 0..969
                    const base = baseList[k % baseList.length];
                    const cycle = Math.floor(k / baseList.length); // 0..32
                    const modName = mods[cycle % mods.length];
                    const tier = Math.floor(cycle / mods.length); // 0, 1, 2
                    const theme = ANIME_THEMES[(k * 7 + cycle * 5 + tier * 11) % ANIME_THEMES.length];
                    const modLabel = MOD_LABELS[modName] || modName;
                    const tierWord = tier > 0 ? TIER_SUFFIXES[(tier + (k % 3)) % (TIER_SUFFIXES.length - 1) + 1] + ' ' : '';
                    const rarity = n > 600 ? 'legendary' : (n > 280 ? 'epic' : (n > 140 ? 'rare' : theme.rarity));
                    const priceMap = { common: 225, rare: 350, epic: 550, legendary: 900 };
                    const price = priceMap[rarity] + ((n % 7) * 50) + tier * 200;
                    const id = `${cat}-${n}`;
                    const isClassicMechaRonin = (cat === 'hats' && n === 32);
                    const finalTheme = isClassicMechaRonin ? ANIME_THEMES[14] : theme;
                    const full = {
                        id,
                        category: cat,
                        index: n,
                        name: isClassicMechaRonin ? 'Mecha Zero Ronin Hat' : `${tierWord}${finalTheme.prefix} ${modLabel} ${base.name}`,
                        style: base.style,
                        color: finalTheme.color,
                        accent: finalTheme.accent,
                        rarity: isClassicMechaRonin ? 'legendary' : rarity,
                        price,
                        starter: false,
                        mod: modName,
                        tier
                    };
                    CATALOG[cat].push(full);
                    ITEM_BY_ID[id] = full;
                }
            });
        }
        buildCatalog();

        const USERNAME_KEY = 'stickman_rivals_username';

        function createDefaultState() {
            let savedName = '';
            try { savedName = (localStorage.getItem(USERNAME_KEY) || '').trim(); } catch {}
            return {
                username: savedName,
                coins: 500,
                owned: {
                    hats: CATALOG.hats.filter(x => x.starter).map(x => x.id),
                    weapons: CATALOG.weapons.filter(x => x.starter).map(x => x.id),
                    shirts: CATALOG.shirts.filter(x => x.starter).map(x => x.id),
                    pants: CATALOG.pants.filter(x => x.starter).map(x => x.id)
                },
                equipped: {
                    hats: 'hats-1',
                    weapons: 'weapons-1',
                    shirts: 'shirts-3',
                    pants: 'pants-1'
                },
                favorites: []
            };
        }

        const DEV_OWNER_NORMALIZED = 'randow(dev1)';
        const ACCOUNTS_KEY = 'stickman_rivals_accounts_v1';
        const CLOUD_ACC_PREFIX = 'stickman-rivals/cloud-accounts-v1/';
        let cloudSyncTimer = null;

        function isDevOwnerName(name) {
            return String(name || '').trim().toLowerCase().replace(/\s+/g, '') === DEV_OWNER_NORMALIZED;
        }

        function expandOwned(ownedRaw, defOwned, username) {
            if (ownedRaw === 'ALL' || isDevOwnerName(username)) {
                return {
                    hats: CATALOG.hats.map(x => x.id),
                    weapons: CATALOG.weapons.map(x => x.id),
                    shirts: CATALOG.shirts.map(x => x.id),
                    pants: CATALOG.pants.map(x => x.id)
                };
            }
            return {
                hats: Array.isArray(ownedRaw?.hats) ? ownedRaw.hats : defOwned.hats,
                weapons: Array.isArray(ownedRaw?.weapons) ? ownedRaw.weapons : defOwned.weapons,
                shirts: Array.isArray(ownedRaw?.shirts) ? ownedRaw.shirts : defOwned.shirts,
                pants: Array.isArray(ownedRaw?.pants) ? ownedRaw.pants : defOwned.pants,
                bodySkins: Array.isArray(ownedRaw?.bodySkins) ? ownedRaw.bodySkins : ['classic']
            };
        }

        function compactOwnedForStorage(owned, username) {
            if (isDevOwnerName(username)) return 'ALL';
            return owned;
        }

        function loadState() {
            try {
                const raw = localStorage.getItem(SAVE_KEY);
                const def = createDefaultState();
                if (!raw) return def;
                const parsed = JSON.parse(raw);
                const savedName = (typeof parsed.username === 'string' && parsed.username.trim())
                    ? parsed.username.trim()
                    : def.username;
                return {
                    username: savedName,
                    coins: typeof parsed.coins === 'number' ? parsed.coins : def.coins,
                    owned: expandOwned(parsed.owned, def.owned, savedName),
                    equipped: {
                        hats: parsed.equipped?.hats !== undefined ? parsed.equipped.hats : def.equipped.hats,
                        weapons: parsed.equipped?.weapons || def.equipped.weapons,
                        secondaryWeapon: parsed.equipped?.secondaryWeapon || undefined,
                        shirts: parsed.equipped?.shirts !== undefined ? parsed.equipped.shirts : def.equipped.shirts,
                        pants: parsed.equipped?.pants !== undefined ? parsed.equipped.pants : def.equipped.pants,
                        bodySkin: parsed.equipped?.bodySkin || 'classic'
                    },
                    favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
                    friends: Array.isArray(parsed.friends) ? parsed.friends : [],
                    friendRequests: Array.isArray(parsed.friendRequests) ? parsed.friendRequests : [],
                    profile: (parsed.profile && typeof parsed.profile === 'object') ? parsed.profile : undefined,
                    progression: (parsed.progression && typeof parsed.progression === 'object') ? parsed.progression : undefined
                };
            } catch {
                return createDefaultState();
            }
        }

        let playerState = loadState();
        function applyDevUnlockIfOwner() {
            if (isDevOwnerName(playerState.username)) {
                let changed = false;
                CATEGORIES.forEach(cat => {
                    const existing = new Set(playerState.owned[cat] || []);
                    CATALOG[cat].forEach(x => {
                        if (!existing.has(x.id)) {
                            playerState.owned[cat].push(x.id);
                            existing.add(x.id);
                            changed = true;
                        }
                    });
                });
                if (playerState.coins < 999999) {
                    playerState.coins = 999999;
                    changed = true;
                }
                if (typeof syncClaimedBattlePassItems === 'function') syncClaimedBattlePassItems(false);
                if (changed) saveState();
            }
        }

        function hashPassword(pw) {
            let h = 5381;
            const s = 'sr_salt_' + String(pw || '');
            for (let i = 0; i < s.length; i++) {
                h = ((h << 5) + h) ^ s.charCodeAt(i);
            }
            return (h >>> 0).toString(16);
        }

        function loadAccounts() {
            try {
                const raw = localStorage.getItem(ACCOUNTS_KEY);
                return raw ? JSON.parse(raw) : {};
            } catch {
                return {};
            }
        }

        function saveAccounts(accts) {
            try {
                localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accts));
            } catch {}
        }

        function cloudAccountTopic(name) {
            return CLOUD_ACC_PREFIX + encodeURIComponent(String(name || '').trim().toLowerCase());
        }

        const CLOUD_BROKERS = [
            'wss://broker.emqx.io:8084/mqtt',
            'wss://broker.hivemq.com:8884/mqtt'
        ];

        function mergeProgressionData(pA, pB) {
            if (!pA) return pB;
            if (!pB) return pA;
            const quests = { ...(pA.quests || {}) };
            const claimed = { ...(pA.claimed || {}) };
            if (pA.questDate && pB.questDate && pA.questDate === pB.questDate) {
                Object.keys(pB.quests || {}).forEach(k => {
                    quests[k] = Math.max(quests[k] || 0, (pB.quests && pB.quests[k]) || 0);
                });
                Object.keys(pB.claimed || {}).forEach(k => {
                    claimed[k] = !!(claimed[k] || (pB.claimed && pB.claimed[k]));
                });
            } else if ((pB.questDate || '') > (pA.questDate || '')) {
                Object.assign(quests, pB.quests || {});
                Object.assign(claimed, pB.claimed || {});
            }
            const bpClaimed = { ...(pA.bpClaimed || {}), ...(pB.bpClaimed || {}) };
            return {
                ...pA,
                ...pB,
                questDate: (pB.questDate || '') >= (pA.questDate || '') ? (pB.questDate || pA.questDate) : pA.questDate,
                quests,
                claimed,
                bpClaimed,
                bpOwned: !!(pA.bpOwned || pB.bpOwned),
                bpTier: Math.max(pA.bpTier || 1, pB.bpTier || 1),
                level: Math.max(pA.level || 1, pB.level || 1),
                xp: Math.max(pA.xp || 0, pB.xp || 0),
                gamesPlayed: Math.max(pA.gamesPlayed || 0, pB.gamesPlayed || 0)
            };
        }

        function mergeOwnedCompact(oA, oB, username) {
            if (isDevOwnerName(username) || oA === 'ALL' || oB === 'ALL') return 'ALL';
            const def = createDefaultState().owned;
            const a = expandOwned(oA, def, username);
            const b = expandOwned(oB, def, username);
            const out = {};
            CATEGORIES.forEach(cat => {
                out[cat] = Array.from(new Set([...(a[cat] || []), ...(b[cat] || [])]));
            });
            return out;
        }

        function isLocalDevServer() {
            return location.hostname === 'localhost' || location.hostname === '127.0.0.1';
        }

        function localServerPublishAccount(acct) {
            if (!isLocalDevServer() || !acct || !acct.username) return Promise.resolve(false);
            return fetch('/api/account', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(acct)
            }).then(r => r.ok).catch(() => false);
        }

        function localServerFetchAccount(name) {
            if (!isLocalDevServer() || !name) return Promise.resolve(null);
            return fetch('/api/account?name=' + encodeURIComponent(String(name).trim().toLowerCase()), { cache: 'no-store' })
                .then(r => r.ok ? r.json() : null)
                .then(d => (d && d.username && d.passwordHash) ? d : null)
                .catch(() => null);
        }

        function cloudPublishAccount(acct) {
            if (!acct || !acct.username) return;
            const subEl = document.getElementById('cloud-sync-status-sub');
            localServerPublishAccount(acct).then(ok => {
                if (ok && subEl) subEl.textContent = `Saved locally & synced at ${new Date().toLocaleTimeString()} ✓`;
            });
            if (typeof mqtt === 'undefined') return;
            let payloadObj = acct;
            let payload = JSON.stringify(payloadObj);
            if (payload.length > 24000 && acct.profile && acct.profile.avatarImage) {
                payloadObj = { ...acct, profile: { ...acct.profile, avatarImage: '' } };
                payload = JSON.stringify(payloadObj);
            }
            const topic = cloudAccountTopic(acct.username);
            let anySuccess = false;
            let finished = 0;
            CLOUD_BROKERS.forEach(url => {
                try {
                    const cid = 'sr_save_' + Math.random().toString(36).slice(2, 9);
                    const c = mqtt.connect(url, {
                        clientId: cid, clean: true, connectTimeout: 6500, reconnectPeriod: 0
                    });
                    const done = setTimeout(() => {
                        finished++;
                        if (!anySuccess && finished >= CLOUD_BROKERS.length && subEl) {
                            subEl.textContent = 'Cloud broker timed out — use Copy Save Code to transfer devices';
                        }
                        try { c.end(true); } catch {}
                    }, 7500);
                    c.on('connect', () => {
                        c.publish(topic, payload, { qos: 1, retain: true }, (err) => {
                            clearTimeout(done);
                            finished++;
                            if (!err) {
                                anySuccess = true;
                                if (subEl) subEl.textContent = `Cloud synced at ${new Date().toLocaleTimeString()} ✓`;
                            }
                            try { c.end(true); } catch {}
                        });
                    });
                    c.on('error', () => {
                        clearTimeout(done);
                        finished++;
                        if (!anySuccess && finished >= CLOUD_BROKERS.length && subEl) {
                            subEl.textContent = 'Cloud broker error — use Copy Save Code to transfer devices';
                        }
                        try { c.end(true); } catch {}
                    });
                } catch {}
            });
        }

        async function cloudFetchAccount(name, timeoutMs = 4500) {
            const localSrvAcct = await localServerFetchAccount(name);
            const mqttAcct = await new Promise(resolve => {
                if (typeof mqtt === 'undefined' || !name) { resolve(null); return; }
                let settled = false;
                let bestAcct = null;
                let repliedCount = 0;
                let graceTimer = null;
                const clients = [];
                const finish = () => {
                    if (settled) return;
                    settled = true;
                    clearTimeout(timer);
                    clearTimeout(graceTimer);
                    clients.forEach(cl => { try { cl.end(true); } catch {} });
                    resolve(bestAcct);
                };
                const timer = setTimeout(finish, localSrvAcct ? 1200 : timeoutMs);
                const topic = cloudAccountTopic(name);
                CLOUD_BROKERS.forEach(url => {
                    try {
                        const cl = mqtt.connect(url, {
                            clientId: 'sr_auth_' + Math.random().toString(36).slice(2, 9),
                            clean: true, connectTimeout: 4200, reconnectPeriod: 0
                        });
                        clients.push(cl);
                        cl.on('connect', () => cl.subscribe(topic, { qos: 1 }));
                        cl.on('message', (t, payload) => {
                            if (t === topic) {
                                try {
                                    const parsed = JSON.parse(payload.toString());
                                    if (parsed && parsed.username && parsed.passwordHash) {
                                        if (!bestAcct || (parsed.updatedAt || 0) > (bestAcct.updatedAt || 0)) {
                                            bestAcct = parsed;
                                        }
                                        repliedCount++;
                                        if (repliedCount >= CLOUD_BROKERS.length) {
                                            finish();
                                        } else if (!graceTimer) {
                                            graceTimer = setTimeout(finish, 900);
                                        }
                                    }
                                } catch {}
                            }
                        });
                        cl.on('error', () => {});
                    } catch {}
                });
            });
            if (localSrvAcct && mqttAcct) {
                return (localSrvAcct.updatedAt || 0) >= (mqttAcct.updatedAt || 0) ? localSrvAcct : mqttAcct;
            }
            return localSrvAcct || mqttAcct || null;
        }

        function scheduleCloudSync(acct) {
            clearTimeout(cloudSyncTimer);
            cloudSyncTimer = setTimeout(() => cloudPublishAccount(acct), 300);
        }

        function saveState(immediateCloud = false) {
            try {
                if (typeof progState !== 'undefined' && progState) {
                    playerState.progression = progState;
                }
                const compactState = {
                    username: playerState.username,
                    coins: playerState.coins,
                    owned: compactOwnedForStorage(playerState.owned, playerState.username),
                    equipped: playerState.equipped,
                    favorites: playerState.favorites || [],
                    friends: playerState.friends || [],
                    friendRequests: playerState.friendRequests || [],
                    profile: playerState.profile || getDefaultProfile(),
                    progression: playerState.progression || (typeof progState !== 'undefined' ? progState : undefined)
                };
                localStorage.setItem(SAVE_KEY, JSON.stringify(compactState));
                if (playerState.username) {
                    localStorage.setItem(USERNAME_KEY, playerState.username);
                    const accts = loadAccounts();
                    const key = playerState.username.trim().toLowerCase();
                    if (accts[key]) {
                        accts[key].username = playerState.username;
                        accts[key].coins = playerState.coins;
                        accts[key].owned = compactOwnedForStorage(playerState.owned, playerState.username);
                        accts[key].equipped = playerState.equipped;
                        accts[key].favorites = playerState.favorites || [];
                        accts[key].friends = playerState.friends || [];
                        accts[key].friendRequests = playerState.friendRequests || [];
                        accts[key].profile = playerState.profile || getDefaultProfile();
                        accts[key].progression = playerState.progression || (typeof progState !== 'undefined' ? progState : undefined);
                        accts[key].updatedAt = Date.now();
                        saveAccounts(accts);
                        if (immediateCloud) cloudPublishAccount(accts[key]);
                        else scheduleCloudSync(accts[key]);
                    }
                }
            } catch (e) {
                console.warn('Could not save state:', e);
            }
        }
        applyDevUnlockIfOwner();

        function getDefaultProfile() {
            return {
                emblem: '🥷',
                avatarImage: '',
                color: '#a855f7',
                bio: 'Ready to brawl!',
                showOnline: true,
                allowFriendReqs: true,
                allowCoopInvites: true
            };
        }
        function getBioBackupKey() {
            const u = (playerState && playerState.username ? playerState.username : 'fighter').trim().toLowerCase();
            return 'sr_bio_v1_' + u;
        }
        function ensureProfile() {
            if (!playerState.profile || typeof playerState.profile !== 'object') {
                playerState.profile = getDefaultProfile();
            } else {
                const def = getDefaultProfile();
                for (const k in def) {
                    if (playerState.profile[k] === undefined) playerState.profile[k] = def[k];
                }
            }
            try {
                const backedBio = localStorage.getItem(getBioBackupKey());
                if (backedBio !== null) {
                    playerState.profile.bio = backedBio;
                }
            } catch {}
            return playerState.profile;
        }
        function syncProfileBadge() {
            const p = ensureProfile();
            const em = document.getElementById('main-profile-emblem');
            if (em) {
                if (p.avatarImage) {
                    em.innerHTML = `<img src="${p.avatarImage}" alt="Avatar" style="width:22px; height:22px; border-radius:50%; object-fit:cover; vertical-align:middle; border:1.5px solid ${p.color};">`;
                } else {
                    em.textContent = p.emblem;
                }
            }
        }
        const PROFILE_EMBLEMS = ['🥷', '⚔️', '🔥', '⚡', '👑', '💀', '🐉', '🎯'];
        const PROFILE_COLORS = ['#00f5d4', '#ff2a5f', '#ffd02b', '#a855f7', '#34d399', '#fb923c', '#f472b6', '#3b82f6'];

        function renderProfileScreen() {
            const p = ensureProfile();
            syncProfileBadge();
            const avatar = document.getElementById('profile-avatar-circle');
            const banner = document.getElementById('profile-hero-banner');
            const statusDot = document.getElementById('profile-status-dot');
            const onlineTag = document.getElementById('profile-online-tag');
            const bBio = document.getElementById('profile-banner-bio');
            const uInp = document.getElementById('profile-username-input');
            const bioInp = document.getElementById('profile-bio-input');
            const stItems = document.getElementById('profile-stat-items');
            const stFriends = document.getElementById('profile-stat-friends');
            const stGames = document.getElementById('profile-stat-games');
            const stBp = document.getElementById('profile-stat-bp');

            if (avatar) {
                if (p.avatarImage) {
                    avatar.innerHTML = `<img src="${p.avatarImage}" alt="Avatar" style="width:100%; height:100%; border-radius:50%; object-fit:cover;">`;
                } else {
                    avatar.textContent = p.emblem;
                }
                avatar.style.background = p.color;
                avatar.style.boxShadow = `0 0 22px ${p.color}88, 4px 4px 0 #0c0e1c`;
            }
            if (banner) {
                banner.style.borderLeftColor = p.color;
                banner.style.background = `linear-gradient(135deg, rgba(22, 28, 58, 0.96) 0%, rgba(15, 20, 42, 0.92) 60%, ${p.color}26 100%)`;
            }
            if (statusDot) statusDot.style.background = p.showOnline ? '#4ade80' : '#64748b';
            if (onlineTag) {
                onlineTag.textContent = p.showOnline ? 'Online' : 'Offline';
                onlineTag.style.color = p.showOnline ? '#4ade80' : '#94a3b8';
                onlineTag.style.borderColor = p.showOnline ? '#4ade80' : '#64748b';
                onlineTag.style.background = p.showOnline ? 'rgba(74,222,128,0.16)' : 'rgba(100,116,139,0.18)';
            }
            const clearJpegBtn = document.getElementById('btn-profile-clear-jpeg');
            if (clearJpegBtn) clearJpegBtn.classList.toggle('hidden', !p.avatarImage);
            if (bBio) bBio.textContent = p.bio !== undefined ? p.bio : 'Ready to brawl!';
            if (uInp) uInp.value = playerState.username || 'Fighter';
            if (bioInp) bioInp.value = p.bio !== undefined ? p.bio : '';

            const curLv = (typeof progState !== 'undefined' && progState.level) ? progState.level : 1;
            const gamesPlayed = (typeof progState !== 'undefined' && progState.gamesPlayed) ? progState.gamesPlayed : 0;
            if (typeof getRankInfo === 'function') {
                const rInfo = getRankInfo(curLv);
                const rEmb = document.getElementById('profile-rank-emblem');
                const rLbl = document.getElementById('profile-rank-label');
                const rCard = document.getElementById('profile-rank-card');
                const rBar = document.getElementById('profile-rank-progress-bar');
                const rTxt = document.getElementById('profile-rank-progress-text');
                if (rEmb) rEmb.innerHTML = getRankEmblemSVG(rInfo.tier, 46);
                if (rLbl) { rLbl.textContent = rInfo.label; rLbl.style.color = rInfo.color; }
                if (rCard) rCard.style.borderLeftColor = rInfo.color;
                const intoLevel = gamesPlayed % 5;
                if (rBar) rBar.style.width = `${Math.round((intoLevel / 5) * 100)}%`;
                if (rTxt) rTxt.textContent = `${intoLevel} / 5 matches to next level`;
            }
            if (stGames) stGames.textContent = gamesPlayed.toLocaleString();
            if (stBp && typeof getBattlePassTier === 'function') stBp.textContent = `Tier ${getBattlePassTier()} / 100`;
            if (stItems && playerState.owned) {
                const count = ['hats', 'weapons', 'shirts', 'pants'].reduce((acc, k) => acc + (Array.isArray(playerState.owned[k]) ? playerState.owned[k].length : 0), 0);
                stItems.textContent = count.toLocaleString();
            }
            if (stFriends && typeof loadSocialData === 'function') {
                stFriends.textContent = loadSocialData().friends.length;
            }

            const loadoutGrid = document.getElementById('profile-loadout-grid');
            if (loadoutGrid && playerState.equipped && typeof ITEM_BY_ID !== 'undefined') {
                const slot1Id = (typeof getSlotWeaponId === 'function') ? getSlotWeaponId(1) : playerState.equipped.weapons;
                const slot2Id = (typeof getSlotWeaponId === 'function') ? getSlotWeaponId(2) : (typeof getSecondaryWeaponId === 'function' ? getSecondaryWeaponId() : playerState.equipped.secondaryWeapon);
                const slotDefs = [
                    { id: playerState.equipped.hats,   label: 'Hat',      col: '#ffd02b' },
                    { id: slot1Id,                     label: 'Weapon 1', col: '#ff2a5f' },
                    { id: slot2Id,                     label: 'Weapon 2', col: '#38bdf8' },
                    { id: playerState.equipped.shirts, label: 'Shirt',    col: '#00f5d4' },
                    { id: playerState.equipped.pants,  label: 'Pants',    col: '#a855f7' }
                ];
                loadoutGrid.innerHTML = slotDefs.map(s => {
                    const item = s.id ? ITEM_BY_ID[s.id] : null;
                    const iconSrc = (item && typeof generateItemIcon === 'function') ? generateItemIcon(item) : '';
                    const rarityCol = item ? (item.rarity === 'legendary' ? '#ffd02b' : item.rarity === 'epic' ? '#c084fc' : item.rarity === 'rare' ? '#38bdf8' : '#94a3b8') : s.col;
                    return `<div class="profile-loadout-slot" style="--slot-col:${rarityCol};">
                        ${iconSrc ? `<img src="${iconSrc}" alt="${item.name}">` : '<div style="width:46px; height:46px; display:flex; align-items:center; justify-content:center; color:#64748b; font-weight:900;">—</div>'}
                        <div style="min-width:0; flex:1;">
                            <div style="font-size:0.64rem; font-weight:900; text-transform:uppercase; letter-spacing:0.8px; color:#94a3b8;">${s.label}</div>
                            <div style="font-size:0.84rem; font-weight:900; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${item ? item.name : 'None'}</div>
                            ${item ? `<div style="font-size:0.64rem; font-weight:800; text-transform:uppercase; color:${rarityCol};">${item.rarity || 'common'}</div>` : ''}
                        </div>
                    </div>`;
                }).join('');
                const curSkinId = playerState.equipped.bodySkin || 'classic';
                const skinObj = (typeof BODY_SKINS !== 'undefined') ? (BODY_SKINS.find(sk => sk.id === curSkinId) || BODY_SKINS[0]) : null;
                if (skinObj) {
                    const hexCol = '#' + skinObj.color.toString(16).padStart(6, '0');
                    const hexEm = '#' + skinObj.emissive.toString(16).padStart(6, '0');
                    const skinTagCol = skinObj.bpOnly ? '#ffd02b' : '#c084fc';
                    loadoutGrid.innerHTML += `<div class="profile-loadout-slot" style="--slot-col:${skinTagCol};">
                        <div style="width:42px; height:42px; border-radius:50%; flex-shrink:0; background:radial-gradient(circle at 32% 30%, ${skinObj.accent || '#fff'}, ${hexCol} 58%, ${hexEm} 100%); border:2.5px solid ${skinObj.accent || '#fff'}; box-shadow:0 0 12px ${hexEm};"></div>
                        <div style="min-width:0; flex:1;">
                            <div style="font-size:0.64rem; font-weight:900; text-transform:uppercase; letter-spacing:0.8px; color:#94a3b8;">Body Skin</div>
                            <div style="font-size:0.84rem; font-weight:900; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${skinObj.name}</div>
                            <div style="font-size:0.64rem; font-weight:800; text-transform:uppercase; color:${skinTagCol};">${skinObj.bpOnly ? 'BP Exclusive' : 'Body Skin'}</div>
                        </div>
                    </div>`;
                }
            }

            const emBox = document.getElementById('profile-emblem-picker');
            if (emBox) {
                emBox.innerHTML = '';
                PROFILE_EMBLEMS.forEach(em => {
                    const b = document.createElement('button');
                    b.type = 'button';
                    b.className = 'touch-toggle-btn';
                    b.style.cssText = `font-size:1.25rem; padding:6px 11px; ${(!p.avatarImage && p.emblem === em) ? `border-color:${p.color}; background:rgba(255,255,255,0.16);` : ''}`;
                    b.textContent = em;
                    b.onclick = () => { p.avatarImage = ''; p.emblem = em; saveState(true); renderProfileScreen(); };
                    emBox.appendChild(b);
                });
            }

            const colBox = document.getElementById('profile-color-picker');
            if (colBox) {
                colBox.innerHTML = '';
                PROFILE_COLORS.forEach(col => {
                    const b = document.createElement('button');
                    b.type = 'button';
                    b.style.cssText = `width:32px; height:32px; border-radius:50%; background:${col}; border:${p.color === col ? '3px solid #ffea55' : '2.5px solid #0c0e1c'}; box-shadow: 3px 3px 0 #0c0e1c; cursor:pointer;`;
                    b.onclick = () => { p.color = col; saveState(true); renderProfileScreen(); };
                    colBox.appendChild(b);
                });
            }

            const visB = document.getElementById('btn-profile-online-vis');
            if (visB) { visB.textContent = p.showOnline ? 'Show Online' : 'Appear Offline'; visB.classList.toggle('active-on', !!p.showOnline); }
            const reqB = document.getElementById('btn-profile-allow-reqs');
            if (reqB) { reqB.textContent = p.allowFriendReqs ? 'On' : 'Off'; reqB.classList.toggle('active-on', !!p.allowFriendReqs); }
            const invB = document.getElementById('btn-profile-allow-invites');
            if (invB) { invB.textContent = p.allowCoopInvites ? 'On' : 'Off'; invB.classList.toggle('active-on', !!p.allowCoopInvites); }
        }

        const btnProfEditLocker = document.getElementById('btn-profile-edit-locker');
        if (btnProfEditLocker) {
            btnProfEditLocker.addEventListener('click', () => openScreen('locker-screen', 'Locker'));
        }
        const btnProfileViewAllRanks = document.getElementById('btn-profile-view-all-ranks');
        if (btnProfileViewAllRanks) {
            btnProfileViewAllRanks.addEventListener('click', () => {
                if (typeof renderRanksModal === 'function') renderRanksModal();
                const rm = document.getElementById('ranks-modal');
                if (rm) rm.classList.remove('hidden');
            });
        }
        const profileRankCard = document.getElementById('profile-rank-card');
        if (profileRankCard) {
            profileRankCard.addEventListener('click', () => {
                if (typeof renderRanksModal === 'function') renderRanksModal();
                const rm = document.getElementById('ranks-modal');
                if (rm) rm.classList.remove('hidden');
            });
        }
        function saveProfileBioFromInput(showFeedback = true) {
            const inp = document.getElementById('profile-bio-input');
            if (!inp) return;
            const p = ensureProfile();
            const nextBio = inp.value.trim();
            p.bio = nextBio;
            try {
                localStorage.setItem(getBioBackupKey(), nextBio);
            } catch {}
            saveState(true);
            const bBio = document.getElementById('profile-banner-bio');
            if (bBio) bBio.textContent = nextBio;
            if (showFeedback) showToast(nextBio ? 'Bio saved!' : 'Bio cleared!');
        }
        const btnProfSaveName = document.getElementById('btn-profile-save-name');
        if (btnProfSaveName) {
            btnProfSaveName.addEventListener('click', () => {
                const inp = document.getElementById('profile-username-input');
                const val = (inp ? inp.value : '').trim();
                if (!val) { showToast('Enter a valid name!', true); return; }
                playerState.username = val;
                saveState(true);
                updateUsernameDisplays();
                renderProfileScreen();
                if (typeof connectSocialClient === 'function') connectSocialClient();
                showToast(`Name updated to ${val}!`);
            });
        }
        const profNameInp = document.getElementById('profile-username-input');
        if (profNameInp) {
            profNameInp.addEventListener('keydown', e => {
                if (e.key === 'Enter' && btnProfSaveName) { e.preventDefault(); btnProfSaveName.click(); }
            });
        }
        const btnProfSaveBio = document.getElementById('btn-profile-save-bio');
        if (btnProfSaveBio) {
            btnProfSaveBio.addEventListener('click', () => saveProfileBioFromInput(true));
        }
        const profBioInp = document.getElementById('profile-bio-input');
        if (profBioInp) {
            profBioInp.addEventListener('input', () => {
                const p = ensureProfile();
                const val = profBioInp.value.trim();
                p.bio = val;
                const bBio = document.getElementById('profile-banner-bio');
                if (bBio) bBio.textContent = val;
                try {
                    localStorage.setItem(getBioBackupKey(), val);
                } catch {}
            });
            profBioInp.addEventListener('keydown', e => {
                if (e.key === 'Enter') { e.preventDefault(); saveProfileBioFromInput(true); }
            });
            profBioInp.addEventListener('change', () => saveProfileBioFromInput(false));
            profBioInp.addEventListener('blur', () => saveProfileBioFromInput(false));
        }
        const btnProfVis = document.getElementById('btn-profile-online-vis');
        if (btnProfVis) {
            btnProfVis.addEventListener('click', () => {
                const p = ensureProfile();
                p.showOnline = !p.showOnline;
                saveState(true);
                renderProfileScreen();
            });
        }
        const btnProfReqs = document.getElementById('btn-profile-allow-reqs');
        if (btnProfReqs) {
            btnProfReqs.addEventListener('click', () => {
                const p = ensureProfile();
                p.allowFriendReqs = !p.allowFriendReqs;
                saveState(true);
                renderProfileScreen();
            });
        }
        const btnProfInvs = document.getElementById('btn-profile-allow-invites');
        if (btnProfInvs) {
            btnProfInvs.addEventListener('click', () => {
                const p = ensureProfile();
                p.allowCoopInvites = !p.allowCoopInvites;
                saveState(true);
                renderProfileScreen();
            });
        }
        const profileAvatarFile = document.getElementById('profile-avatar-file');
        const profileAvatarCircleEl = document.getElementById('profile-avatar-circle');
        const btnProfClearJpeg = document.getElementById('btn-profile-clear-jpeg');
        if (profileAvatarCircleEl && profileAvatarFile) {
            profileAvatarCircleEl.style.cursor = 'pointer';
            profileAvatarCircleEl.title = 'Click to upload or change picture';
            profileAvatarCircleEl.addEventListener('click', () => profileAvatarFile.click());
        }
        if (profileAvatarFile) {
            profileAvatarFile.addEventListener('change', () => {
                const file = profileAvatarFile.files && profileAvatarFile.files[0];
                if (!file) return;
                if (file.type && !file.type.startsWith('image/')) {
                    showToast('Please select an image file!', true);
                    profileAvatarFile.value = '';
                    return;
                }
                const reader = new FileReader();
                reader.onload = ev => {
                    const img = new Image();
                    img.onload = () => {
                        const c = document.createElement('canvas');
                        c.width = 128;
                        c.height = 128;
                        const ctx = c.getContext('2d');
                        const side = Math.min(img.width, img.height);
                        const sx = (img.width - side) / 2;
                        const sy = (img.height - side) / 2;
                        ctx.drawImage(img, sx, sy, side, side, 0, 0, 128, 128);
                        const p = ensureProfile();
                        p.avatarImage = c.toDataURL('image/jpeg', 0.82);
                        saveState(true);
                        renderProfileScreen();
                        showToast('Profile picture updated!');
                    };
                    img.onerror = () => showToast('Could not read that image file.', true);
                    img.src = ev.target.result;
                };
                reader.readAsDataURL(file);
                profileAvatarFile.value = '';
            });
        }
        if (btnProfClearJpeg) {
            btnProfClearJpeg.addEventListener('click', () => {
                const p = ensureProfile();
                p.avatarImage = '';
                saveState(true);
                renderProfileScreen();
                showToast('Restored emoji emblem!');
            });
        }

        function updateUsernameDisplays() {
            const display = playerState.username || 'Fighter';
            document.querySelectorAll('.player-username').forEach(el => {
                el.textContent = display;
            });
            const settingsInput = document.getElementById('settings-username-input');
            if (settingsInput) settingsInput.value = playerState.username || '';
            syncProfileBadge();
        }

        function srCreditIcon(size = 16) {
            const w = Math.round(size * 1.25);
            return `<svg class="sr-credit-icon" width="${w}" height="${size}" aria-hidden="true"><use href="#sr-credit-sym"/></svg>`;
        }

        function updateCoinDisplays() {
            const formatted = playerState.coins.toLocaleString();
            document.querySelectorAll('.coin-amount').forEach(el => {
                if (el.closest('.coin-pill')) {
                    el.textContent = formatted;
                } else {
                    el.innerHTML = `${srCreditIcon(16)}<span>${formatted}</span>`;
                }
            });
        }

        function addCoins(amount, reason) {
            playerState.coins += amount;
            saveState();
            updateCoinDisplays();
            if (reason) showToast(`+${amount.toLocaleString()} SR Credits - ${reason}`);
        }

