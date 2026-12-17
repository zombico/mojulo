### WebGPU material export

From control/scripts/webgpu-geocube, run the following with the control dependencies installed.

```sh
node --test material.test.mjs room-light.test.mjs
node warehouse.mjs /tmp/bay-source bay-utility
node warehouse.mjs /tmp/military-source bay-military
node bake-pack.mjs /tmp/bay-source/mojulo utility /tmp/bay-web --room-light
node bake-pack.mjs /tmp/military-source/mojulo military /tmp/bay-web --room-light
node standalone.mjs /tmp/bay-web utility,military /tmp/Bays-Lighting.html
```

Open Bays-Lighting.html locally in a WebGPU browser or serve /tmp/bay-web on localhost and open geocube.html. Drag to look around. WASD moves the camera and Q and E change height. Use the shading button to reload the starting view with the same lights. The query materials=0 selects the earlier shader. The query hud=0 hides controls and counters. Bundle only a clean, generated pack directory. The single-file writer includes its JSON, binary and image assets.

The baker adds an optional surface record to glTF materials. Version 1 keeps metalness and roughness multipliers, the separate occlusion and metallic-roughness references, occlusion strength, normal scale and emissive strength. The viewer shares uploads by image and colour space. Older packs use the original shading. Both modes now draw up to 128 lamps and report the count. The new mode uses distance attenuation, surface orientation and a roughness-dependent highlight. Software adapters use smaller render targets by default.

Both kits have 21 draws in the main pass. The utility room carries 39 images and 43 lamps. The military room carries 42 images and 46 lamps. The glTF handoff reads brushed steel for steel-strut and steel-column and mill steel for hull-plate and hull-plate-dark if no explicit face finish exists. The original colour tiles remain in place.

Floor reflections toggle in place. When the stage floor lies on a single horizontal plane, the viewer renders opaque objects from a reflected camera at half width and height. The floor uses its normal, roughness and viewing angle to sample that image. The pass skips outdoor fields, transparent objects and the floor itself. Use reflect=0 to start with the pass disabled. Stats shows diagnostic counters. The stage export omits the lab's added props. Emissive texture sampling, skinned figures and a public CLI target remain outside this pass.

For a field regression, substitute island-noon for bay-utility and use a separate output directory. Run node compare-packs.mjs with the old and new packs/<name> directories for the identical input GLB. It compares all existing scene fields and asset bytes and checks new map references.

### Static room lighting

With --room-light the baker voxelizes opaque stage triangles using their instance transforms. It builds a five-level volume of coverage and diffuse colour from local lamps, ambient light and average tile colour. This requires sharp at bake time. Existing packs and fields skip the effect. Each bay uses a 160 × 336 × 112 grid with 9 cm cells and about 26 MiB of GPU texture storage including mip levels. Larger rooms use larger cells. Rebuild after changing geometry, materials or lamps.

Contact shadows trace up to about a metre toward the strongest local lamp at each surface point. Ambient occlusion estimates blocked directions using five cones. Indirect light uses the colour gathered along those cones for approximate single-bounce diffuse lighting. Both the main and reflected views use the same volume. Thin details can disappear into the grid, and light can leak through thin walls. The volume excludes moving figures and transparent objects.

Before temporarily disables all three effects and Restore lighting returns to the previous selection. The contact=0, ao=0 and bounce=0 query parameters disable individual effects at startup. To see the catwalk detail, append ?pack=military&at=2.6,9,1.45&look=5.9,15.8,3.45&yfov=1.08 to the viewer URL.

### Stone and velvet

Run these from control/scripts/webgpu-geocube with control dependencies installed.

```sh
node --test material.test.mjs room-light.test.mjs surfaces.test.mjs
node warehouse.mjs /tmp/crypt gothic-stone
node warehouse.mjs /tmp/catacomb catacomb
node lounge.mjs /tmp/lounge
node bake-pack.mjs /tmp/crypt/mojulo gothic-stone /tmp/rooms --room-light
node bake-pack.mjs /tmp/catacomb/mojulo catacomb /tmp/rooms --room-light
node bake-pack.mjs /tmp/lounge neodeco /tmp/rooms --room-light
node standalone.mjs /tmp/rooms gothic-stone,catacomb,neodeco /tmp/Stone-and-Velvet.html
```

Choose a room and then a camera. Stone relief or Weave & nap changes the material response without moving the camera. Before and Restore lighting compare the three lighting effects separately. The detail=0 query turns off the additional surface shading. The tone=0 query restores the earlier highlight curve.

Both dungeon starters use the stage handoff. Running-bond masonry and flagstones regenerate relief from their original seeds, keeping the existing colour image. The handoff only adds the new maps when the regenerated tile matches the source. Normal maps change the light response at joints and cracks. No silhouette displacement is applied. Other bonds and exposed rock retain their original finish. The viewer draws procedural flame cards where a torch bracket and a point light coincide. The lighting grid remains static.

The NeoDeco fixture uses the Soft House comparison layout and the NeoDeco style card. It builds the cushions, pillows, piping, accessories and fringed throw as form instances in a glTF handoff, with explicit cameras and a lighting arrangement for this study. Coordinates are converted from feet to metres. The layout keeps the original base furniture footprints. The generated furniture and accessory poses are specific to this example. General interior generation and cloth simulation are unchanged.

The material record carries velvet or woven identity for these instances. Close viewing reveals the nap, weave and grazing highlights. The procedural fibres are anchored in world space for static furniture. The smaller room uses 3.5 cm lighting cells and the dungeon cell size follows its bounds. The window view is simplified. The original lab's interactive seat compression is outside this export.
