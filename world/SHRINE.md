# Phase 24D · Benevolent Shrine harbour

Base [Phase 24C](https://github.com/zombico/mojulo/commit/c6b7ffec47fc7bad8e2ef2d030312cf91434d32e). In Prime World choose **Harbour · Benevolent Shrine**, give the world a fresh name and create it. Iva starts on the quay facing the tower. No sketch service or graphics device is needed to create the physical place.

## Try the crossing

1. Learn signals from Ren, walk to Tower and return to Quay.
2. Open **Inspect and edit constitution** in Studio or **Constitution** in the standalone player. Set Cargo to **Unloading on the pier** and apply. Check the old crossing, the current obstruction and the learned skill.
3. Move north once, reach for the movable prop and slide it east. Walk to Tower again.
4. Save playable HTML, play offline and import the new save under a fresh name.

## Use from a checkout

```sh
node world/cli.mjs ./haven create shrine
node world/cli.mjs ./haven export ./Haven.html
```

```js
import {shrineWorld, createWorld} from './world/index.mjs'
const intent = shrineWorld()
intent.shrine.water = 'channel'
intent.shrine.material = 'stone'
const world = createWorld('./channel', intent)
console.log(world.current.context.space.paths)
```

The standard template supplies Iva, Ren, Bea, their regions, links, teaching and entry requirements. Its only additional input is the following declaration.

```json
{"kind":"harbour-v1","at":"Quay","to":"Tower","water":"inlet","material":"cedar","cargo":"moored"}
```

Both endpoints must be linked places. Water selects an inlet or channel. Cedar and stone have different unsupported spans. Cargo can be moored, unloading or clear. The existing 24A decision evaluator derives a plan from these conditions, occupancy at each end (up to five per shore) and the destination entry law. Occupancy controls deck capacity and waterfront sheds. An entry restriction changes station height. A staffed or regulated destination gets a beacon. The constructor recursively divides the crossing until each span satisfies the chosen material. It reserves a centre lane and clearance for a sideways slide.

## Authority and limits

- `constitute` validates the declaration. Node and browser creation and edits materialize it before the first turn. `manifestHarbour` returns a deterministic greybox row for inspection. The operator, CLI, agents and offline player share this constructor.
- The save retains both intent and a versioned, digest-checked physical snapshot. Restoration checks their agreement. Collision, reach, prior movement, Earth, Sky and native rendering use the same blocks. The camera never decides where a floor exists.
- Changing the generated block list changes its digest. Handling records remain in history and apply only to the corresponding geometry. Applying a manual block draft or binding a library revision at the generated region transfers ownership to that snapshot.
- This first constructor handles one harbour rooted in one region, with a gate to a linked place. The far station is visible from the quay. The destination remains its own region. Construction rules and components are authored in code. Free-form terrain, general-purpose structure discovery, weather simulation and gas-driven detail refinement remain open.
- Preserve v1 output for old saves. Introduce a new kind for incompatible layout rules.

## Verification

Run `node world/shrine.test.mjs` for headless creation, standalone regeneration and return, occupancy and material variants, interaction and snapshot integrity. Run `node world/viewport.test.mjs` for the Studio route and UI with a DOM adapter. Run `node world/browser/test.mjs` for browser and Node parity. The hardware WebGPU check remains as described in the [renderer notes](render/README.md).
