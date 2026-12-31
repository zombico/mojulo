# 1231 × 03 · One World, One Manifestation

**Pixel hypothesis.** Bind the Lantern Chamber from the original commission to the resident's location. A repeat look should preserve the stage. Turning should change only the view. Moving a lamp should change a wall pixel while preserving the wall it came from. Saving should carry the new light through a cold reopen.

**3D outcome.** The same Quay that previously reopened as a map can now show the authored chamber. The resident can turn, inspect a surface, move the lamp and save the edited world. The [fixture](chamber.json) fixes the original palette, kit and light. The second position is an authored control, moving x from 3 to 5. The room still uses the kit's neutral cast. Its visual quality against the original creative brief remains unscored.

## What changed in the machine

1. The [Node adapter](../../../world/stage-node.mjs) verifies the saved recipe and asks the [original compiler](../../../world/stage-compiler.mjs) to emit its ordinary offline stage. A fresh export stores compressed stages separately from the checkpoint. No generated script is read from save data. A runtime without the optional core retains the existing map export.
2. [Node and the offline player share a projection](../../../world/render/stage.mjs). Earth selects the resident context. Sky validates the lens. A compiled light graph connects that pin and camera to the image. Each session remembers its last binding. An unchanged observation has no jobs. Turning reuses the existing browser scene. A different pin invalidates the whole stage. The job list expresses dependencies, never GPU timings.
3. The [display](../../../world/browser/stage-view.mjs) checks the prepared page hash and runs it in a sandbox. A pixel observation returns the framebuffer color and a ray through its centre. The first visible named hit gives a group, triangle and point. Transparent layers, texture cutouts and postprocessing can contribute other colors. This observation alone cannot apportion their shares.
4. Moving the lamp goes through a normal constitution edit. Only prepared alternatives are available offline. Unprepared edits need a new authoring export. A changed pin always replaces the browser stage in this experiment. The previous view record is rejected. The exported file carries progress and alternatives. Free navigation is local to the stage. It neither advances the world nor saves a walking pose.

## Measurements

The packed runtime issued the following work in [one Linux run](resident.json). All views were at turn 0 with 24 turns available. No AI service ran in the player.

| Request | Projection or preparation | Elapsed |
| --- | --- | ---: |
| First look | Compile the room with core | 13.61 s |
| Same view | Validate and reuse | 1.90 ms |
| Turn 30° | Camera and image | 1.05 ms |
| Return | Camera and image | 0.62 ms |
| Lamp revision | Compile the changed room | 14.21 s |
| Cold reopen in Node | Compile from the saved recipe | 11.81 s |

These are public Node view calls. They exclude browser presentation. Preparing both choices for HTML took 34.42 s and the result was 9,132,710 bytes. The browser still runs its normal draw loop while the room is resident. A warm projection is no evidence of higher frame rate. This WebGL 2 path preserves the original stage renderer. The Bellwater WebGPU and greybox paths remain separate consumers of the shared light machinery.

At a fixed 500 ms the [offline comparison](browser.json) tested every pixel of an 840 × 585 capture. The initial and moved views matched their respective full controls over all 491,400 pixels. A repeat, return from a 30° turn and cold reopen of the moved file each matched the expected image. Turning changed 488,616 pixels. Moving the lamp changed 481,790, including 337,860 with a channel difference above 12.

Wall pixel (148, 200) landed on face 271 at approximately (1.015, 7.750, 2.812) both times. Its RGB changed from (143, 152, 149) to (75, 83, 82). We selected a wall after inspecting the scene. The earlier test on the pale foreground object had very little contrast. The full-image comparisons include both.

The browser receipt records milliseconds from click to the player being ready, then from the same click through capture of the settled image. The latter includes the browser harness, software rendering, the texture-ready preset check for a replacement stage, and a PNG screenshot. These measurements have different work from the Node calls. Use them as costs of this test only.

| Action | Through ready | Through settled capture |
| --- | ---: | ---: |
| Repeat | 58 ms | 852 ms |
| Turn | 481 ms | 2,512 ms |
| Return | 125 ms | 1,862 ms |
| Replace stage after lamp edit | 2,060 ms | 8,038 ms |

The measured run used two independent reference captures before the player test. The browser download matched the exact saved bytes. The harness waits for the inspection request to reach the stage before clicking. This matters when two automated actions run faster than cross-frame message delivery.

## The useful surprise

The [buffer comparison](surfaces.json) found changes in the packed positions of the ceiling, trim, motif and a prop. Following the actual indices through every triangle gave **zero differences in local corner positions or UV coordinates**. The fixture centre moved. Seventeen of 19 groups changed their baked lighting. The candle group was identical. Comparing raw vertex buffers would misclassify some lighting work as a change of form.

**04 test.** Keep the exact triangle and UV correspondence in a stable surface address. Recompute the light on those surfaces, moving the fixture separately. Compare to both full renders and fall back if the correspondence breaks. Test authored color separately from neutral defaults. Measure decoding, memory, upload and drawing before choosing a cheaper path.

## Scope and replay

This is a first resident adapter for single-room gen-7 stages with explicit lights. It leaves the multi-room case, Studio viewport, stage PNG export, arbitrary offline rebaking, and material unification open. It neither restores the C17 hand invariant nor reruns the six-call creative trial. See [the original plan](../../../docs/4.0/1231.md).

Use Node 24, a prepared checkout with core dependencies, the paired Mojulo 3.3.0 installation from [02](../02/REPLAY.md), Python with Playwright and Pillow, and Chromium with SwiftShader. Keep output in an isolated scratch directory. Set `MOJULO_CHROMIUM` to the browser executable. Unpack the runtime produced by `node packages/world-runtime/pack.mjs "$OUT"` into `$PAIR/node_modules/@mojulo/world-runtime` with the package prefix stripped. Use an empty directory for that runtime. The core must resolve beside it.

```sh
export MOJULO_HOME="$OUT/home" MOJULO_UI_NO_FETCH=1 MOJULO_SEMANTIC_INDEX_DISABLED=1
mkdir -p "$MOJULO_HOME"
node research/1231/03/reference.mjs "$OUT"
node research/1231/03/resident.mjs "$PAIR/node_modules/@mojulo/world-runtime" "$OUT"
python3 research/1231/03/surfaces.py "$OUT"
python3 research/1231/03/browser.py "$OUT"
```

The controls use the regular core emitter. The initial HTML must reproduce the F07C SHA-256. Both resident pages must reproduce the independent pages apart from the document title. The browser harness freezes the shader clock, forces the same 840 × 585 backing buffer and requests a fresh spawn draw after texture loading. It checks an actual turn and return without resetting those views. The fresh file opens after browser storage is cleared. Timings vary with hardware and load.


A separate live offline check entered Walk and held W. The view changed with the shader clock running. The light, Studio viewport, browser runtime, package preservation and offline installation tests passed. The final preservation check counted 243 package files and 114 player modules. A runtime-only export also passed with the core absent. The control import graph selected no additional tests. This checkpoint does not repeat the full 02 census or measure a Mac.
