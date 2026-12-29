# One World, Many Manifestations

A saved view lets someone inspect a particular moment with their own device budget. It includes the camera, local sun tint, contact and movement restrictions and a fingerprint of the resolved scene. Keep the world at the same turn and author revision. A view contains player information, so review it before sharing.

## Carry a view from the player

1. In Ember Pass, look toward the offering chest. Choose **Save playable HTML** to carry the world and its progress.
2. Turn the camera or change **Sun tint**. Choose **Save view** for the JSON and **Save PNG** for a picture from the active display.
3. Open the matching world. Under **Surface budget and frame changes**, choose 16 taps and set the detail budget to zero. Choose **Open view** and select the saved JSON. The camera and tint return with your local budget intact.
4. Choose unlimited detail. The surface grain can change. The offering chest, shadows, position, turn and requirements to reach the sanctuary stay in place.
5. Learn the signal from Ren. Opening the previous view now fails, even if the picture still looks identical. To revisit that moment, open the original checkpoint in a fresh save.

A local tint changes the resident lighting calculation. The sun direction and world clock remain fixed. These controls appear in resident views of supported greybox worlds. Maps and overviews keep their original rendering path.

## Capture a matching world from the CLI

Use Node 24 with the installed World Runtime. Each destination must be new.

```sh
mojulo-world pass create pass
mojulo-world pass export Pass.html
mojulo-world pass view Bridge.json
mojulo-world pass render Base.png Bridge.json 0 16
mojulo-world pass render Partial.png Bridge.json 256 16
mojulo-world pass render Full.png Bridge.json full 16
```

For a view saved in the browser, use `mojulo-world copy import Pass.html` with the matching playable file. Then run `mojulo-world copy render Return.png Bridge.json`. Use `-` in place of Bridge.json to select the default resident camera. To choose another lens, pass a second JSON file to `view` with any of `focus`, `angle`, `pitch` and `sun`. Angles are in degrees. The tint uses six-digit RGB, such as `"#83aaff"`.

The PNG command performs one CPU pass from an empty cache. The first bake can take several seconds. The optional budget is a nonnegative integer or `full`. Each token admits one missing 12.5 cm surface patch. The last argument selects 0, 4, 16 or 64 additional taps. Zero taps selects the original surface response. The JSON result reports the view and how much detail was deferred. With unlimited detail the scheduler is bypassed and `spent` is null. The browser can reuse work it has already performed. A zero budget there can hold existing detail.

## Library

```js
import {openWorld} from '@mojulo/world-runtime'
import {writeFileSync} from 'node:fs'

const world = openWorld('pass')
const {record} = await world.render({format:'view', angle:12, pitch:-8})
const {png,budget} = await world.render({format:'png', record, gas:256, taps:16})
writeFileSync('Captured.png', png, {flag:'wx'})
console.log(record.player, budget)
```

Both paths resolve the lens against the current resident and compute the frame locally. The fingerprint covers the projected packet, including shadow geometry. For comparison only, the runtime rounds packet numbers to eight decimal places to tolerate tiny differences in browser math. It checks the recipe, resolved lens, player details, turn and author revision separately. Device timings, cached work and scheduling stay local. The fingerprint checks scene agreement. It cannot authenticate a sender, restore history or guarantee identical pixels across devices.

## Verify in a checkout

Run `node world/render/view.test.mjs`, `node world/browser/test.mjs` and `node packages/world-runtime/cli.test.mjs`. The checks cover three budgets, relighting, the installed command, matching views across runtimes and rejection after play or an edit. The original lighting and motion studies retain their separate evidence. Survey and Kurotani keep their own renderers.
