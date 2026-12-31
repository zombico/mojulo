# Virtual PCB × Manifestation 01 · The Inheritance of Light

**Pixel hypothesis.** A change in the world can establish what remains valid before the renderer sees a pixel. A camera turn preserves local form and static lighting under the current resident rules. Changing who knows signals can change the light without changing a single vertex.

**3D outcome.** In the native Bellwater export, learn signals from Ren. The two dark fixtures in the middle of the crossing light up. Save playable HTML and open it again. The skill persists and the light follows it. In the separate inspection file, press N to shift, extinguish, move, relight and return the fixtures. Verify turn compares the current work with a fresh build.

## What is shared

| Stage | Executable decision | Preserved boundary |
| --- | --- | --- |
| World Tree | A validated optional presentation.crossing records a place, span, shift and skill. The existing store, author revisions, turn and checkpoint own the facts. | No new authority, gas charge, SQL table or model call in play. |
| INDRA and BIFROST | world/light.mjs indexes sources and propagates changes. World gates use one hop. View and crossing dependencies use the full reachable set. Reverse traversal returns possible causes. | Invalidation can contain cycles. The renderer still orders actual execution. |
| Shrine | The existing harbour and mountain pass builders keep their part keys. Bellwater's domain solver builds a crossing and patches a stable fixture pair. | The two representations keep their coordinate systems, geometry, materials and shaders. |
| Virtual VRAM | The resident producer keeps one detached packet. The consumer compares its last applied frame. The crossing keeps a field, lamp array, mesh and bounded scatter page. | Changing the camera still redraws the view. Bellwater draws both cameras and the finish pass. A shape edit redraws the sun shadow. |
| Magic Pixel | inspectPixel replays the CPU depth winner at one coordinate. It returns the part, face, local chart, point, shadow casters, packed vertex offset and reference RGB. crossing().witness resolves an actual spatial sample to CCA flags and candidate lamp slots. | These are distinct queries. They do not trace every reflected, filtered or blended GPU contribution to a final physical display subpixel. |
| Golden defaults | Qualified exactness requires matching pixels, repeated reference, matching underlying records and a measured saving for the same binding. clipCandidate and materialLight expose narrow candidates for the transfer harness. | The package does not enable a device-specific shader merely because another scene passed. Approximate rules stay experimental. |
| Export | bakeLight produces versioned, data-only region rules. On load the player checks against the current binding and replaces a mismatched graph. Saving after edits bakes again. | The graph is a small policy cache. The offline player still includes the shared runtime and renderer code. |

The original PCB scalar evaluator, surface shading, shadow clipping, Ember reconstruction, observation, merit allocation, CPU rasterizer and native WebGPU remain in use. Reuse of the built resident packet is gated by resolved recipe data, helper, sunlight, region, digest and scope. A slide can change the resolved recipe while its authored digest stays put. Changes to screen or local material resources still go through consumer validation. New view-dependent geometry must declare its camera dependency before sharing this path.

The crossing is opt-in for an unbound place. It supplements the older Bellwater review simulation. The crossing has three supported spans in metres (8, 11.875 and 16), three rail positions (-1, 0 and 1) and an optional skill. A null skill means lit from the start. Changes outside those inputs fall back to a rebuild in the adapter or fail validation at author time. The mutable working set and scratch writes belong to one instance. Consume a patch before the next turn. A full solve replaces topology. A failed comparison in the study discards stale state. Normal play omits the readback audit.

## Replay

Use Node 24 at the repository root. The tests and builders require no model service. The comparison script needs the base commit in local Git history.

```sh
node world/light.test.mjs
node --test --test-concurrency=2 world/{shrine,propagation,pass,viewport}.test.mjs world/render/{retention,illumination,view}.test.mjs world/render/test.mjs
node research/pcb-manifestation-01/build.mjs /tmp/mojulo-light
node research/pcb-manifestation-01/compare.mjs /tmp/mojulo-light/projection.json
node packages/world-runtime/pack.mjs /tmp/mojulo-light
ROOT=$PWD
cd /tmp/mojulo-light
node bench.cjs
node "$ROOT/research/pcb-manifestation-01/verify.cjs"
node "$ROOT/research/pcb-manifestation-01/transfer.cjs" /path/to/offline-studies
```

The last two commands use developer-only Playwright and software WebGPU. CHROME_DIR can name a Chromium directory with its SwiftShader libraries. The transfer command takes the unchanged local files The-Inheritance-of-Discernment.html and The-Measure-of-Equivalence.html. It adapts shader selection and material decisions at build time. Asset payloads stay outside this repository. It exercises transfers, not native world imports. Kurotani uses the village adaptation and Ember uses the depth study as well as the separate live native test.

## Measured on this branch

Linux, Node 24.24.0, local CPU, Chromium software WebGPU. Times describe specific stages on this host. The results do not establish energy, Mac GPU time or end-to-end frame rate.

| Work | Reference | Integrated | Check |
| --- | ---: | ---: | --- |
| Harbour camera, median CPU | 15.37 ms | 9.07 ms | 24 equal packets and damage reports |
| Ember Pass camera, median CPU | 66.46 ms | 33.74 ms | 24 equal packets and damage reports |
| Bellwater edit, median CPU | 9.75 ms | 3.40 ms | 60 matching updates, 59 faster |
| Bellwater scene uploads per edit, median | 5,352,352 bytes | 321,072 bytes | Same light field, lamp and vertex records |

Camera comparison alternates order, drops six warmups and uses the previous 4.0 frame producer at d5fcd758 with shared dependencies. Both sides receive the same angles. Bellwater alternates order after 12 warmups against moving the same fixture and reprinting the light field. Routing is included at about 0.033 ms median. These timings exclude device uploads and drawing. Copying the detached packet still costs time. The crossing needs a 512 KiB scratch array and a 512 KiB GPU staging buffer.

Seven 320 × 180 crossing comparisons matched final RGBA, CPU arrays and GPU readbacks. Corrupting one hidden cell left the image unchanged and correctly failed the buffer checks. The fresh replacement passed. Twelve additional 320 × 180 comparisons matched on Sunwell, Kurotani, Grass in the Wind, Ember Pass, Signal Point and Harbour 25D. Forcing invalid exceptions changed 341, 971 and 8,648 pixels respectively in the Sunwell, Kurotani and Ember controls. Grass got no specialized clip. Two GLBs exercised the opaque-only candidate while masked draws retained their rule.

## Next gate

Keep this as a research branch. Verify total frame cost on physical adapters before enabling hardware-specific shortcuts. A performance profile needs the actual shader, driver, observation and binding. Keep the shared path on missing evidence, any discrepancy or a slower candidate. The next integration target is a native imported scene carrying its own material bindings through a revision, export and reopen. Preserve original study assets as independent controls.
