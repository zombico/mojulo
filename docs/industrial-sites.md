# Industrial sites

Use `industrialSites` on `emitThreeWorld` for visual scenery. Place the feet at surveyed ground height in world metres. The service drone's origin is its body centre when flying alone. For cargo workers the origin is the ground between the stands. Leave clearance for its payload and for the tower's deployed radiator span. The models use Z up, +Y forward and yaw in radians. Avoid the player route, since these props have no collision or targeting.

```js
const industrialSites = [
  { kind: 'mule', pos: [5, 8, 0], yaw: 2.7, cargo: true },
  { kind: 'lamplighter', pos: [-6, 16, 0], phase: 1, cargo: true },
  { kind: 'candle', pos: [32, 103, 0], open: 1 },
  { kind: 'limpet', pos: [-42, 28, 0], yaw: 3.14, paint: 0xe3982b },
];
const page = emitThreeWorld({ ...scene, industrialSites });
```

The clock samples each pose directly, including during capture and frozen-frame previews. Offset phase in seconds to stagger a crew. Paint is a 24-bit integer. Keep the shared cell blue so the same part reads across different jobs. The Candle opens from 0 (banked) to 1 (deployed). The camp is shown deployed.

For a live scene import `industrialWorker` from `control/lib/graph/workbots/industrial.js`. Pass Three and the individual row, place its root, call `sample(seconds, open)` and call `dispose()` on removal. The combined site adapter takes milliseconds to match the renderer clock.

Review the machine at player height. Keep the horizon clear of the reticle and avoid aligning a worker with a beacon. Give the Mule clear space for the load to tilt. Use the Lamplighter's silhouette against empty sky. The survey example adds a short flight path independently of the core rig.

## Handling cargo

Set `cargo: true` on a Mule or Lamplighter to include a pair of fixed saddles and one transferable load. Leave about six metres of empty ground either side. Each eight-second transfer reverses on the next pass so the same object returns without popping. The Mule loads its forks under a pallet, compresses the lift and swivels. The Lamplighter docks on the cell's side bands, lifts, traverses and brakes. Sample `root.userData.transfer` after each update for grip, lift, travel and state. This visual loop does not alter mission inventory or use dynamic collision simulation.

## Surface wear

Add `weathering: { condition: 'worked', age: 0.72, maintenance: 0.62, seed: 107, environment: 'main-belt', art: true }` to an industrialSites row. Omit weathering to skip the shader and edge attributes entirely. Age and maintenance range from zero to one. Age increases paint loss and dust, maintenance reduces dirt, and an integer seed offsets the pattern. Use 'mars' for red dust. 'factory' turns off wear and 'veteran' also replaces paint on one side of the boom or pod. Set age near 0.96 for heavy service. These are authored conditions and do not advance with the clock.

Pass a grayscale PNG, JPEG or WebP base64 data URI as industrialMask to emitThreeWorld for art-enabled rows. White increases chipping. With no image the finish remains procedural. For live use import industrialFinish from workbots/finish.js. Call `const setFinish = industrialFinish(THREE, unit.root, texture)` once per new worker after lighting hooks, then `setFinish({condition:'worked', art:true})`. Share one optional texture with mirrored repeat wrapping, await loading for stills and dispose it after the last user. Only use these attributes on the worker factory's non-indexed geometry. Paint coordinates stay local to each joint. Ore and illuminated details keep their original materials.

## Belt deposits and service paint

Use `weathering: {condition:'worked', age:.86, maintenance:.40, grime:.74, markings:true, art:true}` for the K7-C14 service yard. Grime (0 to 1, default 0) controls deposited fines separately from enamel loss. A factory finish suppresses deposits. Markings (boolean, default false) place ochre stripes above the windows and caution marks on the bay jambs under the wear layer. The two options are independent. The habitat darkens around pressure collars and sills, packs around straps, and radiator wings at the hinges. Preserve the blue pack identity, warm windows, and clear status lamps at a distance. For stable close-up inspection, place the loading ramp on a level area.

## Lamp radiance

Set radiance on each industrialSites row. A multiplier of 1 (default) retains the original lamps. With the existing scene finish bloom enabled, use 4.25 for the Limpet, 4 for a Candle and 5 for the workers. The supported range is 1 to 16. Live rigs support setRadiance(value). Only the lamp batch bypasses tone mapping when boosted. The steel, ore and enamel keep their lighting and the lamp geometry follows its pivot. Without a floating point bloom target, bright values clip at display white. Physical screen HDR is separate. Add short-range lights where nearby surfaces should catch actual illumination. The Survey example adds two on the Limpet.

## Vehicle rigs

With bloom enabled, controllable form rigs whose model is vehicle use vehicleLamp for the glow, sensor and drive slots. The helper requires a nonblack emissive colour and positive intensity. Use the returned setter to switch between boosted and authored intensities. A lens or painted surface alone is never a lamp. Added optical caps and idle rings on the K7-C14 crew are game-specific and follow the existing joint transforms.

## Pulse boost

A main thruster with kind flame and role main uses the pulse shader on a bloom-enabled page. The effect samples the existing smoothed thrust and scene time in seconds. One mesh per bell combines an aperture with an axial ribbon. Heat decays after release and resets on backward seeks. The wake still reads the original holder and radius. Non-bloom pages and verniers use the prior flame shader. The Warlords export additionally accepts ?classicBoost for direct comparisons.

## Vector drive

Frame rules report driveBurn in world axes. Rate is the configured propulsion demand per second, including overlapping boost and ascent. A quick boost amortizes its one-time debit over qbTime for telemetry. Assault ignition adds a short flash and an extra filament layer. The charge remaining stays on the HUD.

The visual controller transforms the opposite of the drive command into each mount's local space. The rear bells steer within a 32 degree half-angle in yaw and pitch for lift. Resolve the remaining lateral command into two small ports at the opposing shoulder and thigh. Pure strafe shuts off rear emission. Straight reverse uses both side pairs. Ordinary fuel stays blue for quick boosts and lift. The explicit assault flag selects violet. When available, brake telemetry directs the counter-thrust down the drift vector. The shoulder sockets use standard frame rest coordinates with optional rig portSpan [left,right] widths. These are visual steering cues. No forces are fed back into movement.

## Acceleration camera

Set `gForce: true` on a controllable Three world with `finish.bloom` enabled. The lens measures world velocity changes in simulation time, then projects the result through the current camera. Launch and braking stretch the edges in opposite directions. Coasting lets the effect decay. Camera orbit alone produces no load. The centre stays sharp and the HUD is composited separately.

Set `window.__mojFrame.force` from 0 to 1.4 to adjust strength (default 1). Reduced motion overrides this control. The Warlords export also accepts `?gForce=0.5` or `?gForce=0` on game.html.

Thin peripheral glints track the projected acceleration in simulation time. They share the blur strength and reduced-motion control and require no additional render pass.

### Articulated main bells

The 32 degree sector allocates demand between banks. Each main bell independently limits its mechanical travel to 14 degrees about its authored rest axis. Its fixed collar stays on the pack. A spherical pivot carries the flared shell, with the emission plane at the moving lip. Release eases the bell back to neutral. The unlit assembly remains visible during side-only thrust. The small side outlets retain their compact profile.

### Frame wear

Vanguard and Spartacus use the industrial finish on their rigid armour with vehicle bloom enabled. The shader shares the optional industrialMask texture with the site and falls back to procedural noise. A factory frame skips this layer. Used frames get the field finish and battered frames get veteran wear.

Call frameFinish with Three, the rig root, figure, bone meshes, industrialFinish, an optional mirrored mask texture and a command-frame flag. Bind once after adding armour. The returned setter accepts factory, worked or veteran. Indexed panels expand to triangles once to carry edge distances. Lower legs collect fines, working limbs show scratches and the pack accumulates soot. Masked markings, luminous inserts and the moving nozzle hardware stay clear.

### Survey outcrop study

Use `prospectSeam(THREE,{ground,seed:714,richness:.9})` from `control/lib/graph/local-meru/prospect-seam.js`. Add the returned root to a Z-up scene. The callback returns ground height in local metres. Sample the centre and the surrounding scatter area with a margin of 75 metres. Place this test formation on gently sloping terrain. The layout includes a split landmark, a cliff and loose rubble batched into one mesh.

For a local ground preview, call `surface(material,true)` once on a dedicated Three standard material with matching local coordinates. For picking, pass a Three ray intersection to `probe(hit)`. It handles root transforms and separates loose fragments from the wall. Use `sample(x,y,z)` on local bedrock points. The returned metallicContent is a relative gameplay signal from 0 to 1. Surface glints add visual variation. No mineral assay, buried reserve or mission completion is inferred. Remove the root and release its geometry and material with `dispose()`. The caller owns its ground material.

This standalone study has no navigation or collision integration. Before placing it in a mission, test route clearance, footing, visibility and camera obstruction using the scene's actual map.

Pass `cliffs: SURVEY_CLIFFS` to `prospectSeam` for the eight-part fault. For smaller scenes supply a subset or an array of profiles. Each profile gives local centre x and y, width, depth and height in metres (minimum 4 each), plus lean and rake between −1 and 1. Lean shifts Y and rake shifts X per metre of rise. Allow extra clearance for fractured edges and loose rock. The overhangs are separate geometry above the GeoCube height field. Calling `showCliffs(false)` hides that portion of the mesh from rendering and picking while retaining the base seam. Omit the profiles to skip their build cost.

### Loose surface detail

Use `regolith(T,{ground,x,y,size,seed,keep})` from `control/lib/graph/local-meru/regolith.js` over a square Z-up survey patch. The centre defaults to the origin. Size is the side length in metres, from 4 to 160. A modest patch around the playable area keeps instance counts down. Add the returned root to the same local frame as the ground. Apply `surface` once to a dedicated terrain material for contact shading and fine grit. The caller owns the terrain material. Call `dispose()` when retiring the patch.

The optional `keep(x,y,layer)` returns a clearance weight. Zero permits ordinary placement and one excludes centres. Pad exclusion zones by the stone radius to protect the edges of machinery. Use stronger clearance for Plates and Stones than Gravel on the approach. Keep the existing ground query for movement and picking. These meshes are decorative and have no collision or displacement response.

For shallow cracks, pass `fissures: true` to regolith. An array of `{x,y,angle,length,width}` traces adds directed cracks to the seeded field. Start points are local metres, angle is in radians from +X, length is travel along the trace up to the tile size and width is nominal half-width in metres up to 0.3. The extra single-channel texture is generated once per tile. Call `showFissures(false)` to hide shading for comparison. Omit fissures to avoid its texture cost entirely. No height, collision, stone placement or ore signal is derived from this mask.
