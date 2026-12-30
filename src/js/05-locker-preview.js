        // ============================================================
        // 5. LIVE 3D LOCKER PREVIEW
        // ============================================================
        let previewScene, previewCamera, previewRenderer, lockerRig;
        let previewDragging = false, previewLastX = 0, previewYaw = 0.4;

        function ensureLockerPreview(targetHostId = 'locker-preview-canvas', customEquipped = null) {
            if (typeof THREE === 'undefined') return;
            const host = document.getElementById(targetHostId);
            if (!host) return;

            if (!previewRenderer) {
                const w = host.clientWidth || 278;
                const h = host.clientHeight || 290;
                previewScene = new THREE.Scene();
                previewCamera = new THREE.PerspectiveCamera(44, w / h, 0.1, 100);
                previewCamera.position.set(0, 3.6, 9.6);
                previewCamera.lookAt(0, 2.7, 0);

                previewRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
                previewRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
                previewRenderer.setSize(w, h);
                host.innerHTML = '';
                host.appendChild(previewRenderer.domElement);

                previewScene.add(new THREE.AmbientLight(0xffffff, 0.8));
                const keyLight = new THREE.DirectionalLight(0xffffff, 1.0);
                keyLight.position.set(6, 10, 8);
                previewScene.add(keyLight);
                const rimLight = new THREE.DirectionalLight(0x00ffcc, 0.5);
                rimLight.position.set(-6, 4, -6);
                previewScene.add(rimLight);

                const pedestal = new THREE.Mesh(
                    new THREE.CylinderGeometry(1.6, 1.85, 0.25, 24),
                    new THREE.MeshStandardMaterial({ color: 0x1c1c30, metalness: 0.45, roughness: 0.35 })
                );
                pedestal.position.y = -0.25;
                previewScene.add(pedestal);

                const pedRing = new THREE.Mesh(
                    new THREE.TorusGeometry(1.65, 0.05, 10, 36),
                    new THREE.MeshStandardMaterial({ color: 0x00ffcc, emissive: 0x00ffcc, emissiveIntensity: 0.9 })
                );
                pedRing.rotation.x = Math.PI / 2;
                pedRing.position.y = -0.12;
                previewScene.add(pedRing);

                lockerRig = createStickmanRig();
                // Heroic ready stance in Locker preview so weapons & joints show off cleanly
                lockerRig.rightArm.rotation.x = 0.25;
                lockerRig.rightElbow.rotation.x = 1.25;
                lockerRig.leftArm.rotation.x = -0.10;
                lockerRig.leftElbow.rotation.x = 0.35;
                lockerRig.leftKnee.rotation.x = -0.08;
                lockerRig.rightKnee.rotation.x = -0.08;
                previewScene.add(lockerRig.root);

                previewRenderer.domElement.addEventListener('mousedown', e => {
                    previewDragging = true;
                    previewLastX = e.clientX;
                });
                window.addEventListener('mouseup', () => { previewDragging = false; });
                window.addEventListener('mousemove', e => {
                    if (!previewDragging) return;
                    previewYaw += (e.clientX - previewLastX) * 0.015;
                    previewLastX = e.clientX;
                });
                previewRenderer.domElement.addEventListener('touchstart', e => {
                    if (e.touches.length > 0) {
                        previewDragging = true;
                        previewLastX = e.touches[0].clientX;
                    }
                }, { passive: true });
                window.addEventListener('touchend', () => { previewDragging = false; });
                window.addEventListener('touchmove', e => {
                    if (!previewDragging || e.touches.length === 0) return;
                    previewYaw += (e.touches[0].clientX - previewLastX) * 0.018;
                    previewLastX = e.touches[0].clientX;
                }, { passive: true });

                animatePreview();
            } else {
                if (previewRenderer.domElement.parentNode !== host) {
                    host.innerHTML = '';
                    host.appendChild(previewRenderer.domElement);
                }
                const w = host.clientWidth || 246;
                const h = host.clientHeight || 230;
                previewCamera.aspect = w / h;
                previewCamera.updateProjectionMatrix();
                previewRenderer.setSize(w, h);
            }
            applyLoadoutToRig(lockerRig, customEquipped || playerState.equipped);
        }

        function animatePreview() {
            requestAnimationFrame(animatePreview);
            if (typeof updateDoodleWobbleTime === 'function') updateDoodleWobbleTime();
            const bpModalEl = document.getElementById('battlepass-modal');
            const bpOpen = bpModalEl && !bpModalEl.classList.contains('hidden');
            const sumModalEl = document.getElementById('match-summary-screen');
            const sumOpen = sumModalEl && !sumModalEl.classList.contains('hidden');
            if ((currentScreen !== 'locker-screen' && currentScreen !== 'store-screen' && !bpOpen && !sumOpen) || !previewRenderer || !lockerRig) return;
            if (!previewDragging) previewYaw += 0.012;
            const prevW = currentScreen === 'store-screen' && storePreviewItem && storePreviewItem.category === 'weapons'
                ? storePreviewItem
                : ITEM_BY_ID[playerState.equipped.weapons];
            const isMgPrev = prevW && prevW.style === 'minigun';
            lockerRig.leftArm.rotation.x += ((isMgPrev ? 1.38 : -0.10) - lockerRig.leftArm.rotation.x) * 0.22;
            lockerRig.leftArm.rotation.y += ((isMgPrev ? -0.58 : 0) - lockerRig.leftArm.rotation.y) * 0.22;
            lockerRig.leftArm.rotation.z += ((isMgPrev ? 0.18 : -0.30) - lockerRig.leftArm.rotation.z) * 0.22;
            lockerRig.leftElbow.rotation.x += ((isMgPrev ? 0.52 : 0.35) - lockerRig.leftElbow.rotation.x) * 0.22;
            lockerRig.root.rotation.y = previewYaw;
            updateRigCosmeticAnimations(lockerRig, performance.now() * 0.001);
            previewRenderer.render(previewScene, previewCamera);
        }

