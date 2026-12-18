# Vexar house lighting

For a new bake use `const light = houseLight()` from polygonizer/vexar.js or pass a resolved `geocubeCastLight(cube)` into houseLight. Pass the same light to latheToFaces and emitThreeWorld. For a World page with no explicit light, set `houseLighting: true` to align the implicit shadow and key. Existing baked faces keep their colours. Explicit shadow directions, low sun protection and indoor rules still apply.

The CPU shadeSurface path takes unit-range linear albedo, a Z-up normal and optional visibility, occlusion, authoredShade, view and material. The visibility solver stays outside Vexar. The Three adapter converts the direction to Y up and drives the standard material BRDF. It shares incident light with the bake. Specular and finish are renderer specific. The lab uses one directional key plus event emitters. Sand source illumination is only partly removable. Base colour shows the corrected pigment.

## Compose from a GeoCube

Use `houseWorld('island-noon', { hour: 17 })` from scene/house-world.js to resolve a world before drawing. The input can also be a GeoCube variant or a resolved cube. The result carries linear material bases, the house light, sky and fog, cast rim, night factor and an optional illustration treatment. The reference-hour solve establishes the bases. Changing the hour moves the key and changes the incident light, horizon and air while retaining the same paint. The lab samples 24 hours per world. The resolver accepts fractional hours and GeoCube hour names.

A World bake with `houseLighting: true` inherits the manifest's cube and hour, including city paint, grid maps and the hero's cube as a fallback. To place an asset in a particular world, use `resolveWorldScene(sketch, { houseLighting: { geocube: 'gothic-night', hour: 22 } })`. This passes the solved lighting to assemblers that read the house light. Material roles and the visual treatment remain the renderer's responsibility.

In the lab, switch worlds with Materials set to Follow world. Pin Island to compare the same stone, trim, oak, glaze and cloth in every world. Original restores their earlier colours. The Sand actor, plaster and brass retain their own pigments. The room grid updates when the palette or pose changes. The floor bounce is a one-bounce estimate. The sky drives reflections and the cast rim. Air toggles the haze and cloud treatment. The distant ridges are procedural scenery for the lab. The WebGL2 fallback uses a flat horizon and standard materials.

## Reproduce the offline lab

Use a separate checkout of 1217-sand-harness at 8867ae57. Follow its scripts/praetor-sand README to build Svothrir.html from first.json. Set SAND_CONTROL to its control directory and SVOTHRIR to the resulting absolute HTML path. The builder reads the assembly data and samples three five-second clips at 24 Hz, retaining one grain per occupied 11 mm cell per mount. The Rendrant field adapts the GLSL in cd8e416c with joint relief and roughness.

From this checkout's control directory with Node 24 and esbuild on PATH run

```sh
esbuild scripts/vexar/app.js --bundle --minify --outfile=/tmp/vexar-app.js
node --experimental-loader ./scripts/mcp-stdio-loader.mjs scripts/vexar/build.mjs "$SAND_CONTROL" "$SVOTHRIR" /tmp/vexar-app.js /tmp/Vexar.html
```

Open the HTML in a WebGPU browser. The badge reports the selected backend. Append #webgl to exercise the animated fallback. Compare the knight's shadow on the plaster figure at low elevation with the visibility pass. Orbit the key with the camera fixed. Base colour should stay fixed while direct diffuse and specular move. The camera and shadow passes share a storage buffer of joint transforms. Grain positions and normals stay in their local joint frame until the vertex shader. The lab expects rigid mounts, including the separately articulated chain. Curved fabric rigs need a different adapter.

Choose Gravefall at 1.70 s and 2.45 s for the overhead and ground poses. Iron Crescent at 2.48 s shows the lateral sweep. Both backends use the same clip data. The WebGPU finish is a compact approximation with a directional key and hemisphere fill, the fallback uses Three standard materials. The lab does not change the standalone Sand viewer or the GeoCube world exporter.

## Inheritance and the Field comparison

Use `resolveWorldScene(sketch, { houseLighting: true })` to opt a World bake into house lighting. For an object inheriting an existing room pass `{ houseLighting: { form: host.form, at: [x,y,z] } }` in world Z-up coordinates. The form must already be solved when the object is baked. Previously baked colours cannot recover missing albedo.

The resolver in scene/house-context.js accepts outputs directly from these existing systems, in precedence order.

| Input | Owner | Interpretation |
| --- | --- | --- |
| unshaded | export | raw pigment |
| light | explicit light or hardSurfaceShot().light | preserve authored light |
| shot | film/setup-light.js | use subject-relative key and fill energy |
| form | page-light.js and form/room-light.js | use the solved sun, or evaluate lamp falloff at the subject in a sunless room |
| cast | era/cast-light.js | a hero's GeoCube colour and register |
| portrait | color-theorist/hero-light.js | key, sky, ground and exposure |
| omitted | Vexar | studio |

The single-direction bake approximates a sunless room with the strongest reaching lamp and keeps the full list in the resolved record. A portrait and a shot must be supplied explicitly. Existing rigs retain their own rim and other renderer-specific response. The World path does not enable the lab's GPU field. The existing effect-light.js already handles live event illumination independently.

The WebGPU comparison shares geometry, a pose buffer, camera, key and shadow map. At 50% the original is on the left. At 100% the entire frame uses the field. Four extra diagnostics show occlusion, indirect colour, environment reflection and near-key visibility. Colour and reflection previews amplify linear values threefold. WebGL2 retains the previous lab without the comparison.

The room volume uses 128 × 64 × 96 cells at 6.5 cm, with five levels. The live grid retains coverage and approximate diffuse colour, sharing the sheet reduction rule with the GeoCube packer. It caches fixed triangles and re-inserts Sand for changed poses. Orbiting only the light reuses the grid. The five-cone gather, short blocker trace, sandstone and fibre functions adapt scripts/webgpu-geocube/geocube.html to Y-up. Indirect light uses aggregate sky and key energy. Reflection samples a blurred cone and sky dome. These are approximations. Fine contacts can be lost and thin walls can leak. The diagnostic colours are useful for inspecting this. Direct illumination still uses the moving key and the full geometry shadow map. The CPU grid rebuild and upload on pose changes need hardware profiling before adoption in a live game.

## Event lighting

Choose a cue to pause at its highlight. Scrub or play from zero to see the lead-in. Toggle **Light the room** to isolate the illumination and exposure change while keeping the source visible. The last WebGPU diagnostic isolates the added light on receiving surfaces. Both halves of the comparison share event illumination.

The builder samples the solved chain at 60 Hz and keeps the strongest downward floor contact per clip. Gravefall and Iron Crescent have contacts. Sentinel has none. Rupa uses speed, slip and an assumed six-kilogram steel head to drive the sparks. The flash sits 14 cm above the floor to approximate the glowing spray. The other four cues are authored examples. Torch sway, orb motion, door travel and a double lightning stroke with exposure recovery all sample the clip clock directly.

In scene/event-light.js, eventLights(events, clock, sky) accepts seconds, positions in metres and optional RGB triples for the sky. Samples retain the source event for visual effects. The strongest eight lights use the existing effect-light.js budget and daylight rule. The renderer supplies the coordinate frame. The lab uses Y up. See scripts/vexar/events.js for example inputs.

The WebGPU path traces toward local lights through the room and Sand grid. Small effect props do not enter the grid. The sliding door represents a bright opening with a moving point source in the left bay. Lightning uses a local source and a timed adjustment to the base lighting. WebGL2 uses one shadowed point light. These experiments are opt-in and leave existing World games unchanged.

## Depiction

The WebGPU lab opens on Island at 17:00 with Afterglow selected. Ensemble draws the Sand knight with animation shading, sculpts the props and paints the masonry, oak and distant scenery. World bypasses depiction. Compare with the Raw / Drawn slider or choose a treatment for each subject in Compose by subject. Lighting diagnostic channels bypass the treatment. The WebGL2 fallback stays on World.

The material, visibility, surface frame and event response enter the drawing before display encoding. Animation groups the key and event light, varies the glint by roughness and metal content, and reduces the silhouette ink on the light side. Pigment varies value and chroma along an anisotropic noise field. The lab anchors that field to the unposed grain centres on rigid Sand mounts, world positions on fixed geometry, and viewing directions in the vista. Sculpt uses broad hemispheric colour masses with a soft turning edge and suppresses fine material texture. Emissive sources retain their own paint.

Use `depiction({ all: 'pigment', cast: 'animation', props: 'sculpt' })` from scene/depiction.js. Each role can instead carry four numbers in the order animation, pigment, sculpt and ink. The first three share a unit budget with any remainder going to the continuous render. Ink is independent. The packed roles are cast, props, room and vista. The lab passes the role index alongside the vertex normal. The vista uses its own directional treatment. With depiction active, alpha carries line strength to the depth pass. The raw comparison side bypasses both passes.

This is a study of rigid mounted surfaces. The projected marks approximate brushwork. They do not simulate fluid pigment, track deforming cloth or guarantee flicker-free lines at subpixel sizes. The current scene has no face-specific shadow design.

## Afterglow

Use the Afterglow button or set the depiction recipe to `'anime'`. Try the same hour with Animation to compare. Under Compose by subject, assigning `'anime'` to the cast applies the character response. Assigning it to props, room or vista gives them progressively softer colour and contrast. The Background slider controls the colour compression independently of the cast. At zero, the supporting layers retain their full colour and the soft drawing pass still runs. The Raw / Drawn slider compares against the underlying world.

The base pass uses two shadow families, a warm transition and a directional steel highlight. The material thresholds start from the metal and leather rules in materials/toon-materials.js. The current Sand fixture distinguishes metal and nonmetal. Its original pigment guides bronze versus steel. The event response enters before tone compression. The drawing pass uses the projected key for a directional silhouette accent, depth for interior lines and bright nearby pixels for a small optical glow. Cast rim disables the silhouette accent. The shader uses the high alpha codes 255, 253, 251, 249 and 247 for cast, props, room, vista and emissive sources in the intermediate opaque buffer. The result needs WebGPU.

The room is a lighting study with an armoured subject. Skin, hair and facial features need their own material tags and tests. Neighbour sampling cannot recover hidden geometry and can shimmer on narrow details.

## Earlier artistic registers

Open Lighting diagnostics and use Filter comparison to inspect Earlier cel or Earlier ink wash. The upper slider reveals the register from the right. The lower slider still compares the two lighting solvers. Choose Final render to resume styling after inspecting any diagnostic. WebGL2 retains the continuous view.

Use `houseRegister(cube)` from scene/house-register.js to inherit a GeoCube register or supply a second argument such as `{ from: 'cel', steps: 4 }`. Resolution uses the existing register validator, key and palette inks. Each world supplies its own inks. It shows three choices. The Wii vertex contrast treatment is outside this pass.

For an opaque WebGPU view, create one `createRegisterPass(device, format)` from scene/house-register-wgsl.js per camera. Use the texture view from `target(depth, camera, register, cut)` as the colour attachment, then call `resolve(encoder, canvasView)` before submitting the frame. The camera supplies near and far. Use standard perspective depth with texture binding and one sample per pixel. The optional cut runs from zero (style everywhere) to one (raw everywhere). Release resources with `destroy()` when disposing the view.

The input stores display RGB and the square root of linear pigment luminance in alpha. Reserve zero for emissive pixels. The continuous reference and diagnostic views bypass this pass. Cel estimates light relative to pigment and smooths nearby samples at similar depths before applying soft bands. Ink wash selects a low-variance neighbourhood and adds screen-space paper grain. Both use depth differences for edges. These approximate the World inks without the World role masks. Thin links and overlapping Sand can pick up extra lines, and the grain stays on the screen as the camera moves.

## Afterglow portrait study

Build from control with the existing Afterglow room export and esbuild on PATH.

```sh
node --experimental-loader ./scripts/mcp-stdio-loader.mjs scripts/vexar/actor.mjs /tmp/mira.json
esbuild scripts/vexar/app.js --bundle --minify --outfile=/tmp/mira.js
node scripts/vexar/portrait.mjs ../Afterglow.html /tmp/mira.json /tmp/mira.js /tmp/Mira.html
```

Mira holds a single pose from the layered modern-anime heroine. The packed mesh includes a costume-specific tuck adjustment. Portrait coordinates assume a forward-facing head with two visible iris meshes in the posed geometry. The camera can orbit afterwards. Play cue animates the event lighting. Use WebGPU for Afterglow and switch worlds at fixed framing to check colour separation. The WebGL2 fallback only shows continuous lighting.

## Cels

The same portrait builder now opens in Cels. Use the output filename Cels.html. Choose Afterglow for the earlier game treatment. Lock Projection to Orthographic cast to compare the two at identical framing. Follow treatment flattens the cast in Cels and keeps perspective for the set. Orthographic scene also flattens the room. Layered projection can shift contact points when a limb reaches away from the focus plane.

Use depiction('cels') or assign it to individual roles. The historical name imperfect-cel normalizes to cels. The retired renderer is absent from this tree. The height falloff in CSS3D informed the ground darkening here. The existing cel filter remains a diagnostic comparison. Cels uses the upper four bits of the role mask, with Afterglow in the lower four. The surface pass reserves alpha bytes 239 through 246 for the lower face, painted scenery, cloth, hair, skin and facial details. Keep new ordinary ink below those codes when mixing roles.

The fringe and cheek shapes are authored for Mira's frontal portrait coordinates. They approximate the hairstyle and can diverge from actual hair shadows at oblique angles. This is a still-frame study with lighting cues. It does not implement temporal ink stabilization or change the 2D Studio.

### Portrait identity

Perspective stays fixed by default when switching between Afterglow and Cels. Choose Follow treatment and the Graphic jaw to reproduce the previous Cels composition. The default Faithful jaw reduces shadow and ink. Soft adds a rounded shadow. These controls operate on the Cels face below the mouth and leave the mesh and camera unchanged.

Pass a jaw object as the fourth argument to packDepiction or set register.jaw in the lab. Shadow controls opacity, angle moves the shadow from a rounded falloff to a shallow V, and ink changes the strength of the contour. Use lower-case keys with values from zero to one. The Cels cast plane carries these three values and the drawing pass reads the third as jawInk. Other roles keep their existing blend weights.

### Cels portrait controls

Select a region, choose Faithful, Soft or Graphic and tune its sliders. Presets only affect the selected region. Reset all restores the five Faithful regions while keeping the shot, projection, world and event. Switching the cast to Afterglow hides the controls and retains the choices for returning to Cels.

- Eyes adjust the iris shadow, lower arc glow and secondary glint.
- Nose width, length and ink shape the small drawn mark.
- Cheekbones control the shaded plane, the height of the cheek and the blush.
- Hair controls the contrast between lit and shaded locks, highlight band width and shine.
- Jaw retains its shadow, angle and ink controls.

Pass partial per-region values in register.portrait, for example { eyes: { glint: 0.6 }, hair: { shine: 0.3 } }. All weights range from zero to one. The settings module exports portraitPresets and portraitSettings. The treatment uniform adds four aligned vectors after the existing 80 bytes. The jaw still uses the cast plane. These controls are specific to Cels and the semantic portrait mesh. They leave the face geometry, eye placement, hairstyle and pose intact.

## Automatic World previews

The ordinary live World resolver tries automaticHouse after assembly. It handles a limited set of already-shaded surfaces in interior, store, vehicle-instance, layered and daytime GeoTown previews. It preserves the original face positions and adds bounded directional fill in linear RGB. Existing World channels supply the one-time static shadow map and contact occlusion. A scene with baked AO skips the extra contact pass. Interior ceilings receive light but do not block the overhead studio light. This is an illustration convention, not a window transport solve.

Explicit lighting, flat exports, handoff, tiered games, dedicated form renders and existing shadow/occlusion settings stay on their own paths. The comparison uses houseLighting set to false on the reference read only. The new read uses live set to true without lighting parameters. This does not migrate all game, offline or print outputs.

The WebGPU backend lives in scene/house-renderer.js. Its caller supplies Three, camera, geometry, pose and render targets. The lab owns the vista shader, origin of its rig, wear and error UI. The standalone renderer accepts a studio frame from houseFrame(). The character and room are still in the small Y-up metric frame. Only direct child meshes with a single material, positions and normals are packed. The shadow volume and room-grid sizes still target small scenes. Use composeDepiction to retain an encyclopedia description's era/look alongside the world register and per-role treatments.

### Reproduce the stills

Run from control. Supply an empty working folder in OUT, esbuild on PATH, Python Playwright and a WebGPU-capable Chromium. Set CHROMIUM for a custom browser. Run the town and portrait exports in separate processes to bound peak memory.

```sh
mkdir -p "$OUT"
for group in "apartment shop vehicle wolf" "town" "anime figure"; do
  node --experimental-loader ./scripts/mcp-stdio-loader.mjs scripts/vexar/collect.mjs "$OUT" $group
  node --experimental-loader ./scripts/mcp-stdio-loader.mjs scripts/vexar/stills.mjs "$OUT" $group
done
esbuild scripts/vexar/sand-defaults.js --bundle --minify --outfile="$OUT/sand.js"
node scripts/vexar/sand-defaults.mjs "$OUT"
python scripts/vexar/capture.py "$OUT"
node scripts/vexar/gallery.mjs "$OUT" "$OUT/House-Light.html"
```

Both sides use the same shot. The stills omit interactive pose selectors and walkers. The two WebGPU plates compare the direct renderer and the field renderer under a shared studio default, not a previous World product default. They use resampled wolf surfaces, not an image-fitted Sand reconstruction. The mixed room uses the Rendrant-derived plank approximation. The viewer embeds the PNGs and requires no GPU.

### World recipes from MCP and the CLI

The same tool registry serves both surfaces. Run these commands from an installed checkout. Keep the first result's ref for edits.

```sh
mojulo call get_catalyst --id vexar --stage start
mojulo call create_sketch --json '{"title":"Coast","manifest":{"kind":"geocube","words":"coastal town at sunset in modern anime style","seed":4,"geotown":{"evoke":"metro","grid":[1,1],"margin":12}}}'
mojulo call update_sketch --ref "$REF" --patch '[{"op":"set","path":"/vexar/separation","value":0.7}]'
mojulo call compose_world --json '{"base":"transport-hub","seed":7,"overrides":{"mode":"subway","vexar":{"depiction":{"all":"afterglow","cast":"cels"},"portrait":{"eyes":"graphic","jaw":"soft"}}}}'
```

Leave vexar absent for normal defaults. A drawing recipe leaves automatic lighting eligibility unchanged. The ordinary World path approximates the treatment on baked face colours and repeated templates. Explicit depictionRole tags win, then group and kind heuristics. Unshaded, handoff and paint reads skip this step. Use the WebGPU house renderer for facial marks, material response and screen-space ink.

Pass manifest.vexar or payload.vexar in the options of createHouseRenderer and omit the draw register to use its defaults. An explicit register wins. For a cube-specific register use vexarRegister(world.register, manifest.vexar) with houseFrame({world}). To rehearse a saved direction on Mira, append a World manifest JSON path or a compose_world JSON result to the portrait.mjs command. The viewer loads named treatments and portrait settings onto the fixture and keeps the fixture camera and room. It does not import the world's geometry.

### Cold-start checks

Give each agent a fresh database and just one brief. Use the CLI through its normal discovery path. On memory-constrained hosts serialize the builds. Retrieve each saved ref with SketchRepository.getByRef so the stored head geometry is unpacked. Resolve the live World and compare against the same stored recipe with houseLighting disabled and the depiction removed. Lock the camera and animation time.

| Brief | Observed route | Check |
|---|---|---|
| Build me a cozy little bookstore I can look around in. | mint_building, store, bookstore | The live pass illuminates the shelves. Inspect the opening cutaway and entry separately. |
| Make a 3D anime courier with short dark hair and a bright red jacket. I want to be able to turn her around. | create_character, hero, modern-anime, traveler | The minted tiered body keeps automatic lighting. Traveler uses Outer for jacket colour. Check head and feet in the camera frame. |
| Make a small seaside town at sunset in modern anime style. | create_sketch, GeoCube words, geotown | Check golden hour and Afterglow. Inspect the opening pedestrian view as well as the aerial preset for visible coastline. |
