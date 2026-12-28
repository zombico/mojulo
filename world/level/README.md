# Level tools · 4.0 research

Start with **a change a player can make and a consequence they can notice**. Keep those rules in the game. Give the creator a separate way to revise the experience for future players.

The [coastal example](../../research/harvest-01/studio.mjs) connects a recipe and five local files. [The Survey](../../research/1228b/studio.mjs) supplies an existing campaign, custom geometry, multiple cameras and its own simulation. Both use the same entry points. These opt-in modules run from a Node 24 source checkout. The public 3.3 CLI and native Studio archives are unchanged.

## Give an existing page a project history

Supply a synchronous function that returns the page as an HTML string and a rule validator. Add this to your game's entry module with paths relative to that module.

```js
import {revisionProject,projectCLI} from '../../world/level/project.mjs'
import {pathToFileURL} from 'node:url'

// recipeFor(patch = {}, base = defaults) returns a complete, ordered JSON object.
// build(recipe) returns your standalone HTML string.
export const project = revisionProject({
  format:'example.my-world/1', page:'My-World.html', recipeFor, build
})
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url)projectCLI(project)
```

```sh
node studio.mjs new ../first
node studio.mjs inspect ../first
node studio.mjs revise ../first 1 '{"speed":4}'
node studio.mjs restore ../first 2 1
```

Replace `speed` with a meaningful rule from your world. A revision writes level.json, receipt.json and the page together under a new revision number. Restore copies archived HTML even if the current compiler differs. The validator must still accept the archived recipe and reproduce its key order. Use a new format ID for an incompatible change. Digests detect accidental damage. Use trusted files and source directories.

## Opt into an offline Three.js build

[portableLevel](portable.mjs) takes `{layout,recipe,assets,scripts}` and returns HTML. The layout supplies an English HTML root, a `#loading` element, any controls and a single `<!--LEVEL-->` slot after the interface. The packer includes Three.js, license text and [Visit](../../packages/visit/kit/visit.js). The scripts run in one module in order and see `T`, `DATA` and `recipe`. Values in assets must be JSON serializable. The keys `module` and `core` belong to Three.js. Give functions their dependencies explicitly. A JS closure cannot travel inside its source text. Use trusted source strings, never player input as code.

Register one Visit adapter with the world's own ID, version, pause, capture and restore operations. A save records what must survive the next action. Rebuild lights, draw choices and camera from that state. For a small example see [passage](../../research/harvest-01/tide.mjs) and the [helm](../../research/harvest-01/helm.js).

## Share only the measurements you need

- [heightField](../height-field.mjs) accepts vertex samples, dimensions and placement. `height(x,z)` clamps to the outside row or column. `contains(x,z)` excludes the far edges so adjacent regions can meet. `tile(i,j,cols,rows,stride)` produces positions, two index arrays and a surface error estimate.
- [staticSun](../render/static-sun.mjs) borrows opaque fixed geometry. Configure two orthographic windows, then set a unit vector to the sun, call `update()` and include `library` and `uniforms` in the receiving shader. Use `sunVisibility(position,normal)` to attenuate direct light. Keep the colour and local light response in the materials. See [daylight.js](../../research/1228b/src/daylight.js).
- [surfaceBudget](../render/surface-budget.mjs) chooses the detail levels for optional draws. Keep the physical samples and mandatory contact surfaces out of that competition.

A useful test is to repeat a decision after switching cameras or changing the light. The outcome should agree if those controls are purely visual. Change one physical rule and identify an action whose outcome now differs. Finally, remove the old game and try building the new one. [Harvest 01](../../research/harvest-01/README.md) records the first such transfer.

## Reuse a measurement without taking the cockpit

[Motion and framing](motion.mjs) exports four independent functions. Import only what the world needs. For a portable page, pass each needed function before its caller in the packer's scripts. Each belongs to the browser module with no hidden state.

| Function | What remains local |
| --- | --- |
| `planarRate(x,z,rate,limit)` scales a two-axis vector and caps its magnitude at the absolute rate. The default limit is one. | How controls produce axes, momentum, contact, arrival and the time step |
| `twoLinks(start,tip,axis,a,b,side)` places a hinge in Three.js vector space. It returns a joint, direction, clamped end and reachability. | Leg or crane lengths, bend axis, how a foot bears weight, what to do if the point is unreachable |
| `composeView(cam,from,to,options)` applies a roll in radians with an aspect ratio and either a vertical field of view in degrees or an orthographic width. | Whose view, camera safety, editorial cuts, accessibility and interface |
| `resourceMargin(available,required,options)` reads a threshold. The default includes equality. Optional strict, rate and quantum controls give a recovery estimate. | What the resource permits, the generator or tide model, how and when to show the result |

For a strict threshold the unrounded time is the lower bound. Set a positive time quantum to obtain a displayed recovery time strictly beyond equality. A blocked result with no recovery rate returns an infinite wait. Keep such readings out of JSON saves. Save the underlying quantities and recompute on restore.

Run `node world/level/motion.test.mjs` for the boundary cases.
