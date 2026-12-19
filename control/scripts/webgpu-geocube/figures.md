# Mojulo WebGPU figure catalogue

18 December 2026 · Integration base `1216-consolidated` at `a9ddc50` · Local work on `1218-webgpu-skinned-figures`

## Decision

Use the resolved body to select a renderer. A humanoid, a dragon and a vehicle can arrive as the same mesh and joint data. A Jigsaw knight can share the humanoid’s pose, scale and equipment decisions while retaining its own grain data, articulated mounts and garment constraints.

Keep two development streams moving together. Solstice Pass runs a live shield clip and a Jigsaw Gravefall strike on the same ground, camera, lighting, shadow map and clock. The two actors use separate deformation paths.

## Inventory by origin

“Packed” means a representative was resolved through the real level handoff into a standalone WebGPU pack with no skipped meshes. The check covers identity and opening pose selection. It does not certify visual parity, material fidelity or playback. “Candidate” names an existing source that needs its own acceptance case. Paths below start at `control/lib/graph/` unless specified.

| Family | Sources and examples | Route and current evidence | Critical check |
|---|---|---|---|
| People | `hero`, `heroRef`, inline `layered`. Realistic, anime, western, stylized, low-poly and game bodies | Packed low-poly hero in idle. Other registers are candidates | Eyes, hair cards, skin normals, clothes, corrective folds and toon outlines at close range |
| Mascots, kin and invented creatures | Mascot and creature plans through layered bodies. A persona references a performer | Candidate rig when bones and parts exist | Preserve custom proportions, lids, jaw, ears and tail. Verify pilot and walker eligibility separately |
| Protoforms and legacy characters | `figure`, `figureRef`, `proto`, outfits, `asset: megaboy` | Packed protoform and Mega Boy with rig delivery. Frame arrays require a separate conversion | Keep the authored stance and omit the static group named by `embodies` |
| External characters | `modelRef`, retargeted or autorigged humanoid, GLB and VRM sources | Candidate through `scene/rig-import.js` and `worlds/controllable/model-figure.js` | Unit scale, handedness, bind rest and retained weights. Direct engine T-pose GLBs have a different hierarchy |
| Living fauna | Layered species, quadrupeds, birds, bats, reptiles, fish, aquatic and extinct forms. See `fauna/families/`, `fauna/rig.js` | Candidate through `packFaunaRig`. A static animal sketch goes through a different route | Gait phase, wing and fin hinges, digit chains, axial motion. Treat a fur coat as an additional draw |
| Mounted and composite bodies | Horse and rider, ridden cycle, taur, multi-neck hydra, fused or paired performers | Candidate. Keep the paired actors separate when their clips and controls are separate | Hooves, seat, stirrups, hands, neck roots, dismount and phase synchronization |
| Bosses and transformations | `beastBoss`, `dragon` primary and risen, `bell`, `transformer` | Packed one beast boss and primary dragon in idle. Other forms are candidates | Select the active form. Verify pivots, attack cues, swap and recovery |
| Crowds and ambient cast | `crowd: true`, `crowd: real`, walkers, pedestrians, cyclists, spectators and low-density beast assets | Packed a reduced skinned crowd member after fixing indexed float positions and byte weights. Static people and animals stay static | Separate reusable geometry from each actor’s placement, clip phase, near/far choice and stride |
| Robots and suits | `unitRef`, `mecha`, `frame`, `assault`, `workbot`, `unit`. Includes drones, tanks, turrets and walkers | Packed siege walker, workbot and gnat. Others are candidates | Keep armor rigid and preserve wheel, turret, weapon, hardpoint and joint pivots |
| Vehicles as actors | `vehicleRef`, `racer`, `supercar`, `loft`, `craft`, `cycle`, `construction` | Packed a racer. Other shelf and assembler rigs are candidates | Tire contact, roll, landing gear, suspension, materials and independently moving tools |
| Static and precomputed forms | `meshRef`, `polygomerRef`, static animal, workbench minifig, simple mesh bodies, glyphs, legacy `figure-frames` | Static faces use the scene mesh path when lowered. Explicitly resolve missing instances or choose a frame for frame stacks | Avoid invisible bodies. A platform or `none` can be intentionally invisible. A missing visible body needs a diagnostic |
| Jigsaw Sand | Warden, Svothrir, Volgoth, Solstice Guard, fitted assemblies and hybrid plates | Solstice builds without sheet input and plays with rigid mounts in GeoCube. Standalone player retains garment simulation | Preserve mount IDs, mm units, layer visibility, fingers, equipment, garment roots, wind and contact |
| Other surface and performance layers | Skin detail, face paint, atlas cards, fur and other splats, VFX, voice, persona, 2D acting layers | Attach to the appropriate subject or compositor. A surface field alone does not supply a skeleton | Confirm an explicit host, timing and visibility. 2D plates stay with the compositor |

The inventory follows the source branches in `worlds/world-scene.js`, `worlds/controllable/body-types.js`, `figures/figure-world.js`, `scene/handoff.js` and `scene/scene-gltf.js`. New species, costumes, playable professions, styles and poses enter under their resolved family. Fabricator mechanisms need an explicit visual linkage or rig export before they can be counted as level actors.

## What to consolidate

1. **Resolve once.** Keep character creation, fauna, vehicle, imported model and boss builders. Inspect their output for bones, parts, clips and weights. Preserve rigid segments with one influence. Keep the frame-stack fallback explicit.
2. **Separate asset from instance.** Use one immutable rest asset per appearance and one pose clock, placement and visibility state per live actor. A named rig can serve repeated walkers. Do not draw all stored grades, sheathed weapons or alternate forms together. The current GLB wrapper is claimed by one entity, so repeated actors need an explicit placement test.
3. **Share direction and timing.** Carry actor identity, intended height, local forward and up, foot anchor, clip name, seconds, loop policy, contact cues, sockets and material intent. Preserve original samplers. Convert Jigsaw’s right/up/front millimetres into world coordinates at the boundary. Check winding, left and right hands and normal orientation with an asymmetric prop.
4. **Share scene passes.** Submit both representations to the same camera, depth, lighting, shadows and reflections. Keep the triangle skin shader and the grain renderer distinct. Solstice Pass shares the camera, depth, lighting and sun shadows. Reflection parity remains to be checked.
5. **Share adornment decisions.** Let the action and equipment book choose the tool and hand. Let the armor laws choose focal scale, minimum detail and hierarchy. The carrier owns its fit. A mesh plate can use seams, relief, decals or vertices. A Sand plate uses fitted grains. Only the armor scale and focal laws are shared in the new implementation. Automatic translation of the full game equipment book remains future work.

## Jigsaw production path

Keep the established order. Define the frame and named parent-first mounts. Fit the harness. Choose a procedural block, approved block or registered views per part. Fit and cache geometry. Apply local motifs and lights, then the global finish. Bind anatomy and equipment. Bake wardrobe constraints. Sample the performance. Review the assembled silhouette, exploded view, material tags and attack.

Solstice Guard uses the existing Praetor harness and procedural mail, hands, boots, cloth and baton. New swept profiles provide the visor, cuirass, shoulders, upper arms, forearms, belt and greaves. The sun carries the main accent, with supporting chevrons and bands. The finish pass works on a copy, keeps normals and pivots intact and protects existing emission. These motifs change pigment and material tags on the front. The swept profile provides the actual relief.

The no-image build requested zero sheets. A second run used the repository’s existing shoulder artwork. Only the shared shoulder block changed among 86 stored parts. Both shoulder mounts picked it up. The rig and performance tracks remained identical. A regression test compares mount transforms in Gravefall at 2.34 seconds and verifies that rebinding avoids a second finish pass.

## Solstice Pass

Open the exported HTML in a WebGPU browser. Use the cue menu to freeze the wind-up, contact at 2.26 s or recovery. Switch between Duel, Guard and Hero while paused to check alignment. The contact is directed by timing and placement. Combat simulation and damage are outside this test.

The mesh path samples the flat joints emitted by the level handoff, interpolates rotation along the shortest arc and updates vertex positions and normals through a compute pass. It holds morph weights at the opening pose. Rigs without a supported track stay at their opening pose. The Sand path samples the original mount hierarchy and draws shared blocks at each mount. The demo uses a 14 mm sampling cell for the guard. Omit `cell` for full density. Keep continuously bound cloth in the standalone player until its deformation is ported.

The encounter script accepts an optional final directory for reusing terrain and hero handoff files while tuning the cast. Use a fresh directory after changing the hero or landscape. The standard run builds a temporary handoff and cleans it up.

## Reproduce from the control directory

```sh
node scripts/webgpu-geocube/check-figures.mjs
mkdir -p /tmp/solstice
node scripts/praetor-sand/first.mjs /tmp/solstice scripts/praetor-sand/solstice.json
node scripts/sand-build.mjs sheet /tmp/solstice/first.json
node scripts/sand-build.mjs /tmp/solstice/first.json /tmp/solstice/guard.html --packed
node scripts/webgpu-geocube/encounter.mjs /tmp/solstice/guard.html.actor.json /tmp/solstice/pass.html
node --test scripts/praetor-sand/*.test.mjs scripts/sand-fit/sheets.test.mjs
```

For one illustrated shoulder, set `regalia.sheetParts` to `["bell"]` in a copy of the recipe and place `scripts/praetor-sand/armor.png` alongside the generated `first.json`. Rebuild using that recipe. Keep the sheet layout stable. The CLI reads the selected slot and leaves the rest procedural. A newly illustrated sheet is optional.

## Recommended acceptance order

| Mesh work | Parallel Jigsaw work | Shared acceptance |
|---|---|---|
| Animate one hero, including corrective and face channels | Expose the packed actor and sampler to the scene player | Start, scrub and pause both at the same time |
| Instance a crowd and switch detail by camera distance | Instance repeated plates without duplicating grain buffers | Independent actors, stable feet, one visible grade and consistent shadows |
| Verify a mount, dragon, imported hero and articulated machine | Test a fitted second build, two-handed equipment and moving cloth | Contact and framing survive motion, alternate outfits and camera cuts |

Keep the opening-pose snapshot available for static exhibits. Track export bytes, GPU memory, draw calls and frame time separately for each representation before setting budgets. No frame-rate claim follows from a successful pack.

## Casting Room

From control, build the three-actor test with the same fitted harness used in Solstice Pass.

```sh
mkdir -p /tmp/reed
node scripts/praetor-sand/first.mjs /tmp/reed scripts/praetor-sand/reed.json
node scripts/sand-build.mjs sheet /tmp/reed/first.json
node scripts/sand-build.mjs /tmp/reed/first.json /tmp/reed/reed.html --packed
node --max-old-space-size=6000 scripts/webgpu-geocube/casting.mjs /tmp/reed/reed.html.actor.json /tmp/reed/casting.html
```

The sheet command should return an empty list. Reed Keeper retains the Guard's 97 mounts. The woven hat and stepped shoulder guards are swept sections. Jade lacquer, bands, cloth and the extended staff are generated in joint-local coordinates. The actor keeps the full blocks. The casting room samples them on an 8 mm grid.

Use Cast for overall scale, then World, Anime or Reed for an individual. Portrait switches framing. Pause and drag the side slider to turn the cast in place under the same key light. Rotate spins independently of playback. Reset restores the camera and angle. The bottom slider controls time. Use Ready for the neutral pose and Greeting for the raised arm.

| Actor | What the stage exercises | Remaining checks |
|---|---|---|
| World | Realistic play-grade body, flight outfit, idle, atlas, derivative-based normal mapping and packed occlusion, roughness and metallic channels | Cinematic density, eyes, expressions and corrective weights |
| Anime | Modern anime pose-grade body, painted face, wave and authored normals | Native cel and outline lighting, animated face drawings |
| Reed | Original Salute sampler, rigid mounts, new profiles, repeated gold trim, hat and staff | Flexible cape, grain detail at close range, staff clearance during attacks |

The common studio light is for inspection. A native style comparison needs a second render with the source character's own lighting. Hardware frame rates and memory budgets need measurement on the target devices.

In Chromium's software WebGPU render the flight jacket and hair survived the handoff, but the eyes and eyelids still showed rough edges in portrait view. The modern anime figure uses the fitted heroine cut and its own surface normals. Inspect the collar and shoulder seam in a raised-arm pose. Reed's weave and horizontal bands read from the front and side, with individual grains visible at portrait distance.

### Modern anime import

The comparison uses the head and body work consolidated in a9ddc50. The original
casting study passed a raw style into the saved-record reader. It omitted the
current construction version, and a bob override replaced the fitted heroine
hair guides. A fresh casting-room actor now follows stampAuthoredMotion before
heroFigure. This preserves existing stored characters.

Run `node scripts/webgpu-geocube/verify-modern.mjs` from control. Check for
hero laws 26, version 2 fringe and rear hair, body contour 4, segmented neck,
rotor elbows and pelvic roll. The compiled actor includes shoulder folds,
scapulae and forearm roll bones. Its native normals replace the earlier
smoothing workaround. The 188 face targets belong to the source actor. The
WebGPU player still holds the opening morph weights.

## Fitted Sand study

The fitted actor is a third import case. Source modules and the registered
plates come from `astra/1216-sand` at `5d5cb17`. The casting room still
contains the original World baseline. This study has its own stage and
six-second take. Rebuild from control with the standard project dependencies.

```sh
node --max-old-space-size=4200 scripts/webgpu-geocube/fitted.mjs /tmp/Fitted-Sand.html
node scripts/webgpu-geocube/verify-fitted.mjs /tmp/Fitted-Sand.html
```

The demo uses the built-in Erik plate with its registered seed and age.
It keeps the flight outfit and switches to the current adult realistic body
defaults. The fitted face replaces the old face mesh. The collar bridge
belongs to the neck bone. Body skin uses chart coordinates, grain, marks and
roughness. The face has an independent grain map, groom and eye controls.
Switch off Baked grains or reduce Skin transfer to isolate those passes.

The portrait material still needs WebGL 2. Each frame the head shader draws
colour and packed depth into separate targets. The WebGPU stage uses both in
a depth-writing pass before drawing the four-influence body. The player
interpolates adjacent bone palettes and sends them to the vertex shader.
The GL and GPU passes share orbit angle, orthographic framing and time. The
head layer depends on the current camera. A GeoCube import still needs a
perspective projection and separate shadow and reflection views.

Use the view selector and drag to turn. The timeline stops at six seconds.
Use `?reference` to force the WebGL 2 path. The header reports the active
renderer. These controls play the selected silent performance. Dynamic
garment simulation and muscle correctives are outside this study.

## Joined Erik study

Use this path to inspect the skin on the realistic mesh. Keep the older
Fitted Sand player for facial acting comparisons. The two studies use seed
553 and the same outfit and body take. The joined recipe also sets face age
54 explicitly to match the plate. This changes the sampled boundary from
407 to 408 points and the upper neck from 439 to 440 triangles.

Run from control with the same dependencies as the fitted study.

```sh
node --max-old-space-size=4400 scripts/webgpu-geocube/joined.mjs /tmp/joined.json
node scripts/webgpu-geocube/show-joined.mjs /tmp/joined.json /tmp/Erik-Skin.html
node scripts/webgpu-geocube/verify-joined.mjs /tmp/Erik-Skin.html
```

The exporter forwards the complete compiled triangle list, bind weights and
authored normals. It checks the original throat loop before corner splits for
UVs and normals. All split copies retain the source vertex's weights.
heroSkinPaint uses heroDermis with the Sand body option, existing covered-skin
mask, neckTone and matchThroat. The shader maps the plate onto the rest
position using the fitted eye, nose, lip and chin landmarks. It suppresses
photographic eyes and fades the projection near the sides of the head.
The head and throat sample the baked cylindrical grain field. Original skin
zeros the portrait transfer and grain while keeping the body's painted marks.

This standalone WebGPU study plays a body pose track. It holds facial
expressions at rest and uses a single light, a roughness and occlusion map,
and the hero's vertex normals. The high-resolution relief pass, native face
targets, additional scene passes and GeoCube integration remain separate.

### CLI and MCP

Use the same two tools in either interface. The source checkout runs them
from control. The JSON fixture contains the complete create_character input.

```sh
node scripts/mcp-stdio.mjs call create_character --json @scripts/webgpu-geocube/Erik.json
node scripts/mcp-stdio.mjs call export_model --json '{"ref":"REPLACE_WITH_RETURNED_REF","format":"webgpu"}'
```

The first call stores spec.sandSurface with the hero. The second resolves
that record through webgpuPage. Look for stats.renderer equal to joined-sand
and open the returned path in a WebGPU browser. The saved outfit and
face.scalp control clothing and hair. Use plate ama, erik, ren, leela, nora
or rafi, optional grain and quality preview or portrait. A hero without
sandSurface continues through the existing export path. This inspection
viewer has a body idle and a resting face. The Jigsaw harness remains an
independent route.

Run `node scripts/webgpu-geocube/check-joined.mjs` to exercise both transports
sequentially against a disposable database. It compares the hashes of
separate output files. Allow several minutes for a cold build.

### Fitted Sand hair in the joined viewer

Use Leela.json with create_character, then export_model on the saved ref
with format webgpu. The face.scalp style selects the groom. Long, bob,
short, crop, afro and twa use the fitted portrait generator in sand-hair.js.
Short and crop share the same portrait mode. Other styles keep the catalogue
cap or lock path to preserve shapes such as ties and braids.

The joined page packs the portrait scalp radii, the two-channel fibre tile
and the hero's existing hair weights. Flag 4 identifies the replaceable
hair triangles. At startup hybrid-groom.js adjusts the radial sample to the
hero's skin, grows the portrait masses and fine hairs and binds the lower
sections to nearby guide weights. Tags 6 through 9 select roots, strands,
crown and lock surfaces. The shader samples fibre tone and tip coverage
from the same tile as the portrait. Use the Hair camera to inspect the part.

The long cut splits at the ears and follows a rest-pose depth profile over
the garment. The current portrait mode has a fixed wave pattern. Other
lengths, extreme poses and raised arms may intersect the coat or hair.
There is no wind simulation or independent collision solver.

Run the following from control. The first check uses a coarse female scalp
and synthetic weights across the catalogue. The other two inspect the baked
Leela mesh, neck seam and actual strand weights.

```sh
node scripts/webgpu-geocube/check-grooms.mjs
node scripts/webgpu-geocube/verify-joined.mjs /tmp/Leela-Sand.html 342
node scripts/webgpu-geocube/verify-groom.mjs /tmp/Leela-Sand.html
```
