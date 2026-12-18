### Transfer armor and motion between biped builds

From control, run the following against the Praetor study.

```sh
mkdir -p /tmp/guard
cp scripts/praetor-sand/armor.png /tmp/guard/
node scripts/praetor-sand/first.mjs /tmp/guard scripts/praetor-sand/broad.json
node scripts/sand-build.mjs /tmp/guard/first.json /tmp/guard/guard.html
node --test scripts/praetor-sand/*.test.mjs scripts/sand-fit/sheets.test.mjs
```

Omit the final JSON argument to first.mjs to reproduce Svothrir. Both builds reuse the original sheet. The baton is the rigid haft without the weight or links.

- In lib/graph/jigsaw-sand/harness.js, fitHarness(referencePlan, measurements) returns a cloned plan plus a map of local scales for packed parts. Use parent-first mounts with the Praetor biped roles and symmetric limb lengths. Measurements are millimetres except depth, a multiplier. Hip and shoulder X values are half spans. A drop descriptor on hanging cloth gives the top seam Y in block space and the length available for adjusting the hem.
- In surface-mold.js, sweepMold emits mail or steel from ordered horizontal sections. Use fitBlock on the original packed bytes once per fitted part. Image plates use the adjusted plan sizes. The current fitter assumes the same joint layout and moderate changes in proportions. Inspect extreme poses for reach and overlaps.
- In performance.js, createPerformance(plan).sample('Gravefall', 2.34) returns a map keyed by mount ID with pivot, position and row-major rotation in actor space. Sample time is seconds. Keep one sampler per actor. The viewer embeds this sampler. The flail still uses study-specific collision proxies. Gameplay hit windows and damage remain separate.

Volgoth uses the kit option in first.mjs. Place Volgoth-Print.png, Volgoth-Sheet.png and Volgoth-Profile.png from the construction bundle in the output directory and substitute scripts/praetor-sand/volgoth.json for broad.json. The print supplies five pairs of front and rear views plus a shoulder and one leather tab. The previous sheet supplies the vambrace and spear point. Only the headdress uses profile evidence. The shaft, mail, fingers and boots use procedural blocks. Both hands hold equipment, so this kit exposes only the two authored poses and hides manual finger curl.

The fringe recipe repeats one material across twenty hinged mounts. Each length has one cached mold. The local waist pivot is fixed while the tab turns outward around sampled thigh sections, capped at forty degrees. This is an approximation for posing. Close-up intersections remain possible. The lights option adds small emissive ovals in normalized front coordinates after fitting.

### Rigid equipment post-pass

Run scripts/praetor-sand/bind.mjs with the Volgoth first.json path, then build the adjacent drill.json with scripts/sand-build.mjs. Equipment metadata is optional. The study keeps both input and fitted mounts in one file, sharing all grain data. The control switches the active sampler at the current time. The five-second motion is an equipment test, separate from gameplay.

Paired sibling upper arms now share the Vajra collarbone rule. Elevation is measured from torso down, including forward reach. The pauldron rides the same moving socket with partial swing and no axial twist. Sand rigs without paired shoulders retain their previous transforms. This pass does not add scapular landmarks, stitched mail or armor collision.

### First Vajra upper-body binding

Set bindUpper to true in a two-arm drill plan to bake a 30 Hz upper-body track using figure-vajra's articulate function. The fit uses existing role sockets and samples the rear mail to place both shoulder blades. Authored clips use the native track in place of the Sand shoulder calculation. The toggle compares against the prior clavicle pass. Both paths fit the same equipment independently. The extra green triangles in the rig overlay are the fitted blades.

This first pass expects the Volgoth harness conventions and five-second clips. Sand retains leg IK, grip and finger controls, and rigid armor. No soft tissue, armor sliding or cloth simulation is added.

- Added opt-in bindLower to bake pelvic articulation and two-bone leg tracks with staggered foot plants. The viewer preserves upper bindings when comparing legs.
- Added opt-in mugenFringe for paired leather tiers over a planted biped, with baked gravity, thigh clearance and neighbour separation.
- Sand Mugen uses cloth-law materialParams, up to three panels per strap, a timed air cue, and a steel shell option. Added a silk tag and retained terminal grain records.
- Added opt-in continuous fringe bending with contact-aware spans, smooth normals and matching shadow transforms in WebGPU and software.
- Applied continuous drape to broad wool and linen sheets on Svothrir, with a separate forged crescent buckle attached to the belt.
- Added optional crosswind on rear drapes, with damped shoulder lag, twist and a pressure wave across the pleats. Comparison preserves the forward bend.
- Exposed bindAssembly and renderAssembly, plus an optional --packed actor export. Equipment contact proxies now use rig roles with per-carrier overrides.
- Added a shared garments list supporting one paired fringe ring alongside multiple draped sheets. Existing garment options remain supported.
