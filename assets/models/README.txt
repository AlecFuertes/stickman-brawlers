STICKMAN RIVALS — CUSTOM 3D MODELS (.glb / .gltf)
=================================================

How to replace any hat, weapon, shirt, or pants with a real 3D Blender model:

1. Export your model from Blender as a .glb file (File -> Export -> glTF 2.0 (.glb))
   and drop it into this models/ folder (for example: models/katana.glb).

2. Open index.html, search for CUSTOM_GLB_MODELS, and add one line:
   'weapons-6': { url: 'models/katana.glb', scale: 1.0, pos: [0, 0, 0], rot: [0, 0, 0] }

3. Refresh http://localhost:8000/ — the game will automatically load your .glb,
   apply the 4-band anime cel-shading toon material, and wrap it in a crisp
   black ink anime outline!