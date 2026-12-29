# 1228d × Virtual GPU · Town harvest 01
## Where the light lands

Run the rebuild below to generate Where-the-Light-Lands.html. Start at Square with the lamps on. Compare the railing over the lit window, then select Protect postbox and inspect the two street fixtures. Switch to Daylight. The same five objects stay in place throughout.

### What to keep

1. The world owns an object's function, attachment, footprint, identity and any feature the creator wants preserved. Keep physics and interaction independent of the chosen depiction.
2. Construction supplies believable options. In this sample the three offers are base, profile and full. A window has an opening and supports. A bench has a load path and a seat. A cast fitting has a turned body and flat tool faces.
3. The observer estimates what each option loses under the current light. Compare a lower-detail option against a full local rendering at the same moment, including effects away from the object such as shadows. A meaningful silhouette can receive a minimum tier before the comparison.
4. The renderer chooses within two hard ceilings. If a choice no longer matters, the spare budget can stay unused. Return decisions to the observer with stable object IDs. Reconsider on a change of camera, light, object or purpose.

### Use the kit

All assets and modules are local. The supplied JS works with Node 24 without npm packages.

    cd research/town-harvest
    node ../../world/render/surface-budget.test.mjs
    node check.mjs
    node example.mjs

The last command loads all 15 variants, tests placement and material indices, replays 12 decisions, then protects the postbox. For a new scene, read parts.json once. The following runs in an ES module alongside example.mjs.

```js
import { readFileSync } from 'node:fs'
import { offer, instance, materials } from './kit.mjs'
import { constructionBudget } from '../../world/render/construction-budget.mjs'
const library = JSON.parse(readFileSync(new URL('parts.json',import.meta.url)))
const parts = [
  {id:'pier/mail',part:'post',min:1,at:[3,2,0],yaw:0.4,loss:[23,2,0]},
  {id:'pier/seat',part:'bench',at:[0,2,0],yaw:0,loss:[17,9,0]}
]
const choice = constructionBudget(parts.map(p=>offer(library,p)),{pages:3,triangles:4000})
const meshes = parts.map((p,i)=>instance(library,p.part,choice.modes[i],p))
console.log(choice,meshes.map(m=>m.indices.length/3),materials)
```

The example losses illustrate the interface. Supply observations from the destination scene. Reusing these numbers or the hall's losses elsewhere would hard-code the answer. Each mesh has XYZ positions, triangle indices and one material slot per triangle. Local coordinates use metres, Z up, front facing −Y, yaw in radians. Supply the renderer's own material response and compute two-sided face normals. The parts include open shells and are for depiction only. The window attaches at the sill in front of existing glass. The door attaches at the threshold. Fixtures attach at pavement height. Labels and glass use material slots. The sample shader lives in hall.cpp.

The procedural source is parts.h. It provides construct(kind,tier) and place(mesh,anchor,yaw,width,depth,height). The simplified profile uses fewer radial samples and decorative elements. bake.cpp makes the data for JS. A new recipe should be evaluated at all three tiers and against another layout. The node planner accepts arbitrary part IDs. Feed its returned history Map into a later call with a nonnegative penalty in loss units if switching is costly. Default penalty is zero. An impossible combination of protected minima and caps raises a RangeError. The creator can choose what to relax. No minimum is silently revoked.

### Place in 1228d

The source tree follows Mojulo-1228d-Portable.zip. The supplied world/render/surface-budget.mjs and its test are unchanged reference files. To apply the addition to that version, copy only world/render/construction-budget.mjs and research/town-harvest under the destination source root. Run the checks above there. Check the existing surface-budget.mjs digest in provenance.txt before applying to another version. This is an isolated candidate. No branch, game loop or site was changed.

The existing solver schedules costs of zero, one and two pages. This adapter assigns those costs to three geometry tiers, leaving the solver's other users unchanged. It accepts the page solution when legal. Otherwise it searches the remaining triangle and page combinations, pruning dominated options. It is intended for small groups. The test compares the result to all 243 possible assignments for 768 combinations of views, caps, history penalty and minimum tier, including infeasible combinations.

### Evidence and limits

Town 01E measured one combined street and reallocated distant triangles. Its observed.json is included as an earlier comparison only. This second test relocates the window, door, postbox, bench and hydrant to a new hall with different light, yaw, spacing and proportions. The hall and lights are fixtures of the test. The original storefront, sky, decorative cornice, lettering design and distant clustering thresholds remain scene choices. The meshes preserve family resemblance and this transfer has only been tested on one new layout.

Each of six cameras under two lighting states received a five-page ceiling and a 6,604-triangle allowance for the five parts. The same hall geometry is outside both allowances. Uniform profile detail uses both allowances in full. Full detail uses 15,978 triangles and ten pages as a reference only. The labels below give the chosen tier per window, door, postbox, bench and hydrant in that order.

| View | Day | Lamps on |
| --- | --- | --- |
| Square | 11111 | 21001 |
| Postbox | 11111 | 11111 |
| Hydrant | 11111 | 11111 |
| Bench | 11120 | 22010 |
| Balcony | 22010 | 22010 |
| Letter slot | 12110 | 21100 |

The observer measures one full and ten single-part substitutions per camera and light, each 256 × 144 at four samples per pixel. The planner adds those individual losses. Real shadows and occlusions can interact, so the combined plan gets a separate 960 × 540 render at twelve samples per pixel. Results are mean squared channel differences from the full image in 8-bit RGB before WebP encoding. The resolution changes, while the cameras and lighting are shared. These are checks of this scene and metric. They do not measure human preference, photorealism, GPU speed or equal total compute. The twelve plans beat uniform in seven cases and match it in five. Three cameras change allocation with light. The extra postbox intervention is reported separately. It moves the square at night from 21001 to 21100 and uses 5,948 triangles. Protect both fixtures if their silhouettes matter more than the railings.

The most important next test is a different object family with a new lighting arrangement, a moving observer and a measured limit for the observation work itself. The sample computes expensive reference images offline. A live system would need to reuse observations, invalidate stale ones and measure the cost of doing so. The current build does not automatically identify shapes in arbitrary meshes.

### Reproduce

The JSON files record the measured inputs, budget decisions and full-frame results. Rebuild from research/town-harvest with `bash rebuild.sh` on Linux x86-64 with GCC with C++17 support, OpenMP, libembree4.so.4, Node 24, Python 3, NumPy and Pillow with WebP. The supplied type.raw is the label atlas. text.py regenerates it with DejaVu Serif Bold. Optional browser checks use `python3 review.py` with Playwright and Chromium. The viewer uses fixed offline renders. Results can vary slightly with compiler and platform.
