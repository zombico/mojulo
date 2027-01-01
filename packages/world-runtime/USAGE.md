# Mojulo World Runtime

Create a world, ask what a resident can do and carry the result into a browser or another application. You choose the names, rules and goals. A saved route is advice. Only a separate action can spend a turn.

## Start in an empty project

Use Node.js 24 or later with `node:sqlite`. Copy the local archive here and run the following commands. The mountain pass and harbour run with Node alone. The default Prime world also needs Python 3.12 with sqlite3 and Node on PATH. Set `PYTHON` to select the interpreter.

```sh
npm install --offline ./mojulo-world-runtime-4.0.0-alpha.52.tgz
npx --no-install mojulo-world pass create pass
npx --no-install mojulo-world pass guide Sanctuary 0 > route.json
npx --no-install mojulo-world pass guide Sanctuary 20 route.json
```

The first `pass` names your save directory. The second selects Ember Pass. Iva needs five of her 24 turns to reach the sanctuary. The last command protects 20 turns, so it reports **hold**. Both checks leave Iva at turn zero.

To take the first step of the original route, use its original reserve. Then ask what changed.

```sh
npx --no-install mojulo-world pass guide-step Sanctuary route.json 0
npx --no-install mojulo-world pass guide Sanctuary 0 route.json
npx --no-install mojulo-world pass export Play.html
```

Iva learned the signal from Ren. Four steps remain. Open your trusted Play.html offline and use **Save playable HTML** to keep further progress. The original directory stays at turn one.

## Use the same save from code

Save this as `read.mjs` beside the pass directory and run `node read.mjs`.

```js
import {openWorld} from '@mojulo/world-runtime'

const world = openWorld('./pass')
const plan = await world.guide('Sanctuary', {reserve: 2})
console.log(world.current.tick, plan.status, plan.cost)
```

This prints `1 ready 4`. In an agent workflow, return the plan for review. On a separate request to act, call `await world.step('Sanctuary', plan.note, 2)`. If the save changes, request a new plan. Keep your own task names and decisions outside the note.

| Goal | Where to start |
| --- | --- |
| Build a different world | Import `harbourWorld` and `createWorld`. Edit the definition returned by `harbourWorld()` before calling `createWorld('./port', definition)`. |
| Change the rules later | Read `world.constitution`, edit that copy and use `world.edit(copy)`. The author revision changes without spending a turn. |
| Inspect, preview or act | `world.look()` refreshes the observation. `world.preview(actions)` projects time. `world.act(action)` commits one accepted turn. See [route planning](world/GUIDANCE.md). |
| Direct a scene | Choose a [character](world/CHARACTERS.md), record a [performance](world/PERFORMANCES.md) or capture a [resident view](world/MANIFESTATIONS.md). |
| Make and measure | Edit an [assembly](world/OBJECTS.md), export a drawing or print plate, or compare [instrument readings](world/INSTRUMENTS.md). |
| Share or resume | Choose a [game save](world/GAMES.md), a [browser player](world/browser/README.md) or a [web, desktop or private handoff](world/EXPORTS.md). |

## Keep progress and private data separate

Run `npx --no-install mojulo-world --help` for commands. In records, `tick` counts completed turns, `revision` tracks author edits and world `gas` counts remaining turns. A rendering budget affects detail independently of these values.

Use one writer per local save. Never open an untrusted directory as a save. Back up the entire idle directory including hidden files, or use `export --private` to a new private location. Keep a matching runtime with older saves, especially Bellwater, which checks its model identity. Older database versions 0 and 1 support play without rule edits. New saves use version 2.

Public checkpoints and playable pages can include names, observations and history. Review them before sharing. Keep private backups and host credentials off public sites. See LICENSE, NOTICE and the [geometry library licence](docs/4.0/world-engine/geometry/fixtures/base/LICENSE).

## Open a prepared room

With the Mojulo core package installed beside the runtime, a saved single-room gen-7 stage with explicit lights can use the resident camera. Open a world containing a supported pin and call `await world.render({format:'view'})`. A `mojulo.stage/1` frame carries the native stage, named surfaces, camera and a light work list. Pass the returned `record` back to the same turn and revision to replay its lens. Other room types keep their existing formats.

`exportHTML(directory)` prepares an offline WebGL 2 player for these rooms. To offer a second lamp position, export with `{stageMoves:[{region:'Quay',index:0,at:[5,4.6,2.4]}]}` as the second argument. Positions use the kit's coordinates. Each alternative adds another compressed stage. A runtime without core can still export the ordinary map. The player never recompiles a room. Make other edits in the authoring runtime and export again.

Use **Inspect pixel** then click the drawing for its color and the nearest named surface. **Move lamp** changes the saved recipe. **Save playable HTML** keeps the revision. Orbit, walk and fly are local inspection controls. They spend no turns and the file reopens at the stage entrance.

### Share surfaces between prepared lights

Use a matching core and runtime from this branch. The following example adds three choices to a room with a lamp at index zero.

```js
const html = exportHTML(directory, {
  stageMatter: true,
  stageMoves: [
    {region:'Quay', index:0, at:[5,4.6,2.4]},
    {region:'Quay', index:0, cast:'authored'},
    {region:'Quay', index:0, cast:'authored', color:'#428fff'}
  ]
})
```

Each choice starts from the saved recipe. An omitted cast keeps the kit's lighting rules. An authored cast asks the room solver for the written hue at the solved luminance. An older core without authored cast support will reject this request. The original lamp counts towards the eight choices per region.

With sharing enabled, export checks the native outputs for a single region. Compatible choices reuse a single scene. Incompatible sets keep their independent stages. Unsupported edits require a new export. In the player, **Next light** or the **Lighting** menu changes the recipe. A shared switch preserves the camera. **Inspect pixel** shows the nearest named surface and its quarter-unit grid cell in the region. A cell can contain several surfaces.

### Play a prepared character take

The optional `stageMotion` field of the second argument to `exportHTML` accepts a trusted compiled take for a single stage with one lamp. A family of light choices must support surface sharing. The take has a region, camera, stride (1–12) and one to four actors with distinct inhabitant IDs, one compiled C17 body view each, and 24 × stride + 1 samples each. A sample carries the root position in metres, yaw in radians, local joints in millimetres and left and right foot anchors in metres. The initial sample belongs to turn zero.

Use a world with a temporal constitution to enable **Wait one turn** and **Play 4 turns**. These spend real world turns. The saved playable HTML carries the prepared take and the current world turn. A bare world checkpoint requires the same take at re-export. Camera changes and switching lights spend no motion turns. The player can replay this take offline. Creating a new trajectory requires the separate authoring controller.

### Share a camera draw with a prepared take

Pass `goldenDefaults: true` to `exportHTML` alongside `stageMotion` and any `stageMoves`. The exporter tries the existing surface checks for light variants and recognizes one reviewed gen-7 camera loop. The first pose draws immediately. When the camera is about to draw, it can include the next pose. If it does not draw in time, the pose keeps its own scheduled draw. The turn readout reports actual sharing. The saved stage's `defaults` records why sharing was selected or declined.

Use `goldenDefaults: {minShared: 2, shareLights: true}` to require at least two potential shared draws per turn. The default threshold is one. Explicit `stageMatter` wins over `shareLights`. A take spanning several light choices still requires compatible shared matter. Omitting Golden Defaults or setting it to false keeps the original scheduling. Other renderers are unchanged.

### Choose the live lamp rule at export

For a single supported gen-7 Gothic night room or one compatible set of shared relights, the same `goldenDefaults: true` option also consults the room review. If the reviewed surface shader is present and all room lamps fit, camera motion can keep the live set. The first selection and every relight still rank lamps. Their positions still follow the camera. Any competition for slots, unsupported form code or inconsistent count preserves the original lamp path. The review never removes an object on the strength of one sightline.

| Setting inside Golden Defaults | Lamp behaviour |
| --- | --- |
| `lamps: 'auto'` (default) | Keep the stable set when eligible and size the relief shader loop to the number of lamps. |
| `lamps: 'schedule'` | Keep the stable set when eligible and leave the shader width alone. |
| `lamps: 'retain'` | Keep the original lamp ranking and shader width. Other scheduling rules can still operate. |

The stage's `lighting` record describes the choice when evaluated. The rule lives in the generated HTML. Omitting Golden Defaults leaves it off. Repacking a single compressed room has an authoring cost. Shared relights already unpack and repack during assembly. See [the comparison](../../research/1231/15/README.md).

### Revise and publish in one authoring session

Keep the same Node process open for repeated stage views and exports. A prepared gen-7 room with an explicit integer palette seed can reuse its compiled page by full recipe digest. A changed light or surface generates a different digest. Up to four new seeded variants can share a compiler process. All lighting and motion checks run again. Current game state and the player's save identity are always generated afresh.

The process retains up to eight compressed pages within a 24 MiB page budget plus metadata and up to two static player templates. These limits apply to retained content, not to the compiler's working memory. A fresh process starts cold. Restart the authoring process after changing core or player code. No executable cache is loaded from a world save. Separate CLI invocations do not share memory.

```js
import {exportHTMLFile} from '@mojulo/world-runtime'

exportHTMLFile('./pass', './first.html')
```

Like `mojulo-world ./pass export ./first.html`, this creates a new file and refuses an existing name. It accepts the same optional third argument as the options in `exportHTML`. The filesystem must support hard links. A stop during writing can leave a private `.mojulo-player-*` directory beside the destination. Retry an absent output using the same name. Keep a completed player to reopen it directly offline without rebuilding the world.

### Check a room before preparing a view

Run `mojulo-world SAVE recipe REGION ROW.json` or use `prime_world` with operation `previewRecipe`. The runtime adds a disposable `review` beside the recipe pin. Look at the findings before binding. A review never edits a prop, saves the advice or changes a turn. An unsupported room or a missing core returns `status: "unknown"`. The usual export checks remain in effect.

For supported Gothic night rooms the default view uses the spawn camera at 840 × 585. An API caller can pass `previewRecipe(definition, region, row, {camera})` with `{pos, target, vfov, width, height}` for another shot. The report compares conservative furniture bounds with both the outside and the inside of each wall, checks one sampled sightline per prop, distinguishes explicit finishes from unknown ones, tests direct lamp range and predicts live lamp slots. Lamp numbers start at zero. The roof, trim, occupants, shadows and indirect light can change what reaches the eye. A clear sample does not certify the whole object. A room outside the resident catalogue may still work in the studio.
