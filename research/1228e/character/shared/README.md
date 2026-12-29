# 1228c × CLOSE 02 · The Shared Body

Prepared for the E03A character intake described in the E01 census at `9be01384471969ccb0e8f73e28f62ce3b177f76d`. The patch adds research modules only. The installed creator, published tools, game saves and production character defaults are unchanged.

## Using the shared functions

The example heads are separate fixture data in the source ZIP. Use a trusted head table from that ZIP. The arrays of people in the viewer and the anatomical source have different orders. Use an explicit association. Character identity must not depend on a display name or array slot.

```js
import { readFileSync } from 'node:fs'
import { resident } from './cast.mjs'
import { decodeHead } from './head.mjs'
import { bindBody } from './body.mjs'

const data = JSON.parse(readFileSync('heads.json', 'utf8'))[2]
const wearer = resident(1) // Iri uses anatomical source 2
const rig = bindBody(wearer, await decodeHead(data), data.marks)
const frame = rig.pose({ clip: 'pair15', t: 2.55, fast: true })
const uniform = frame.fit({ fit: 1 })
const borrowed = frame.fit({ fit: 2 })
const seat = frame.surface(0, 112)
```

* `resident` supplies three fixtures. A compatible record may vary the body build, eight Xeno inputs, stride, practice record and acting independently. The anatomical bases and clothing path sets are still finite. Rebind on a change of anatomical base or head.
* `pose` derives joint motion, expression channels, anatomy, a continuous skull and torso join and a material-address sampler. The solver uses millimetres with +Z up and +Y forward. The separate shell uses +Y up and 110 mm per model unit. Convert through shellTube04.
* Each rig reuses its mesh buffers per resolution. Consume or copy frame data before the next pose. Old fit and surface calls reject stale frames. A renderer must still apply the head transform and its own facial and hair depiction. The joined upload buffer contains a head in local coordinates. It is not a flattened export mesh.
* `fit` creates a fresh garment from the current surface without advancing the clock. The TP–07 demonstration replays the saved 36 trips and final handoff. Trying the harness on another person does not transfer ownership or add trips. The separate shell mount uses the same tube source.
* Xeno morphology is computed once. The illustrated face omits four categories of surface detail while retaining the underlying anatomy. The body adjustment for Brann uses 05D.2 only in lookout and two steps. Reach and brace use the shared action rig with its simplified hands. They do not establish that the 05D.2 arm correction works under a strike.

## E03A integration

The repository variant imports existing waist, foot roll, step, spine, shape, jaw and head join functions from research/1228d1/groundfall. The new code keeps the adapted hip and leg surface, practice-aware shoulder, two-step support, Xeno, 05D.2 corrections and clothing paths. It uses the CLOSE 01 modules in the sibling origin folder. The offline source kit contains standalone copies so it runs without a repository checkout.

Run from the repository root with Node 24 and a path to the supplied fixture file.

```sh
node research/1228e/character/check.mjs
node research/1228e/character/shared/check.mjs /path/to/heads.json
```

The next step is to bind these records to existing character references and revisions. Keep mutable history with the world and appearance with a separately revisable look. Require an edit, reload and continuation with the original identity and equipment serial before adopting this in the installed creator. The viewer is an inspection tool and does not save changes.

## Provenance

Modified from Mojulo 1228c and 1228d1 research. The head fixtures use the 05D.2 embedded topology. The wardrobe and material sampler come from Character 01 and 05 with Brann's later changes. The fitted tube comes from Character 04. The presentation uses the existing 05B skin renderer and 05D.2 illustrated renderer. Original notices are retained in the source archive. The repository license applies.
