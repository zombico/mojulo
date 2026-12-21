# Study 01 · The tidal mill

**Question.** Can a fresh author reconstruct a world from relationships, then leave enough information for someone else to change its behaviour without breaking an accepted composition?

Open [Mandala.html](Mandala.html) locally in a desktop WebGPU browser. The page contains a renderer, a simulator and an inert copy of [the editing guide](GUIDE.md). It needs no account, installation or external assets. WASD moves, drag turns, H hides the controls and P pauses. Open Field notes to change conditions or visit the mill, shelter and tracks. Use Save HTML to take the current world with you.

## What survives the handoff

The [526-word brief](brief.md) combines an art direction, relationships and a small examination interface. An author in a fresh context wrote the page from scratch. The author could run local tools and inspect renders. The author received no old world code, previous coast pictures, or withheld edit requests. The original implementations stayed with the examiner.

We reviewed drafts and requested a paused start for testing, an export preserving pause, visual refinements and corrections. A sideways stride had offsets along the direction of travel. A rock at the edge of the pavilion made a valid-looking scene reject its own save. Both failures informed the final checks. We embedded the author's guide as Markdown in the page. This is an iterated reconstruction.

A second fresh context received only the guide and the current JSON snapshot, then [six requests](requests.json) one at a time. The examiner ran each response and returned the new snapshot before the next instruction. The editor had no original implementation, render, author conversation or test code. The first five turns were set before the editor started. The sixth was added when the editor interpreted “for two seconds” as an instruction to stop the rain. We kept that choice and explicitly requested continuing rain. The agents shared a machine and model family. Isolation was by instruction and separate working directories.

[The edit log](edits.json) groups transactions by request. Each inner array goes to the page's apply method. A string denotes undo. To repeat one transaction in the UI, import that inner array as JSON. The runtime checks proposed operations before accepting a revision. Undo is session history. A saved project preserves the current world and can receive new edits. The full conversation and earlier undo history live outside that save.

## Evidence

See [the field inventory](fields.md), [measurements](evidence.json) and [original-model comparison](reference.mjs). The 48 m square grid contains 9,216 cells. The verifier checks every depth, exposure value and directed discharge at each comparison point. It also compares the strength, remaining lifetime and transfer flag of contacts against the original soil implementation. Absolute tolerance is 1e−8.

| Request or intervention | Observable consequence |
| --- | --- |
| Coastal rain for 2 s | The roof masks 30 m². Rain over the remaining 1,122 m² adds 6.732 m³. The inland exposure clock stays at zero. |
| Halve shore softness | Coastal sand changes from 0.84 to 0.42. Stone stays rigid. The original impression survives. A separate test at exactly the same point isolates the effect of pressure from local clay variation. |
| Clear for 6 s | Exposed moisture falls from 0.95 to 0.70. The marks age. Surface water continues to redistribute. |
| Move onto the path and change inland soil | The entire request fails. The accepted state and undo target survive. |
| Undo, relocate and wait 1 s | Undo returns to 2 s just after the shower. At 3 s the old floor is still dry. The posts block the new approach and release the old one. |
| Resume coastal rain for 1 s and leave it on | At 4 s the old floor reads 0.48 and the newly sheltered patch retains about 0.8667. Both earlier impressions remain. |

### An interaction absent from the edit requests

Start from dry weather. Pour 160 litres just outside the eaves. After 0.45 s, 3.62 cm of water sits under the roof one metre away. Local atmospheric exposure is still zero. Probe a boot there and walk sideways for 0.9 s. Four fading transfers cross onto the stone. With no pour, the identical walk leaves no marks. The verifier sets the initial pose, tests the first contact at a surveyed point, then uses the normal movement path.

This tests several relationships at once. A roof can shelter a person from rain without keeping their feet dry. A material with zero softness can receive a wet mark. A regional limit on rain does not constrain where liquid flows.

## Visual review

I inspected software WebGPU frames of the approach, mill, pool, roof and path alongside earlier Ford, Seasons and Skerry views. The mill holds up in my judgment for foliage layering, shadows and weathered detail at walking height. The water lacks the broader dynamic rapids of the older river work. The wheel turns decoratively, with no torque or power relationship to the flow. Distant scenery is scenic backdrop. No human visual acceptance or physical GPU benchmark was performed.

## Reproduce

From the repository root at the Study 01 changes over `9c69fd33112e4a30d18187478d89948d4f16a654`, with Python Playwright, Chromium and Node available, run

```sh
CHROMIUM=/path/to/chromium python3 docs/cosmos-composition/mandala/verify.py --shots
```

The [verifier](verify.py) opens a paused page, runs the recorded transactions, checks an independent reload and exact replay, uses the file importer, exports an HTML project and opens the result offline. It writes captures and saves under `mandala-check/`. Use `--prepare` to generate a tick-zero JSON handoff. Verification uses Chromium's software WebGPU adapter. These checks establish neither hardware frame rate nor visual equality across machines.

This is a local world study. The measurements do not establish parity for every Rupa field or prove that another model family will follow the same brief. The next stronger test would let a new author change the drainage geometry while preserving the accepted state, including water already in transit.
