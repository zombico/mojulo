# 1231 × 07 · The Price of Creation

**Pixel hypothesis.** A view of a seeded room and an export of the same room should agree about which pixels they can inherit. Can we skip compilation, retain the same stage bytes and see a real lighting edit without losing the last playable file?

**3D outcome.** Two C17 actors stand beside a lamp in the Lantern Chamber. The first player and its unchanged repeat both use the exact 06 stage digest. Reducing intensity from 3 to 2.3 on the same saved recipe changed the stage and all four light variants. The revised player matched an independent unoptimized rebuild. The world remained at tick 0 with 24 gas. There are no gameplay AI requests.

## Where the time went

[Measurements](results.json) are one serial authoring sequence per version on a shared Linux host, Node 24.24.0. The original runtime is 3dbe3c0a. Other tests overlapped parts of the runs. The measurements show the size of the cost here. Use the work counts for a repeatable comparison across machines.

| Authoring step | 06 seconds | 07 seconds | 06 peak MiB | 07 peak MiB |
| --- | ---: | ---: | ---: | ---: |
| First prepared view | 19.980 | 15.710 | 544.7 | 545.7 |
| Same view | 0.064 | 0.049 | 87.7 | 88.0 |
| Export after that view | 118.524 | 35.066 | 600.0 | 604.2 |
| Repeat export | 113.396 | 1.086 | 670.0 | 321.1 |
| View edited world | 18.613 | 16.370 | 748.8 | 791.8 |
| Export edited world | 112.722 | 20.633 | 754.5 | 767.4 |
| Reopen world and request a view in the same process | 17.511 | 0.055 | 717.5 | 318.0 |

The sum of the timed operations including creation, edit and plain writes went from 401.137 to 89.374 seconds. Each plain file write took 24–55 ms. The measurement excludes test hashing between steps, startup, browser capture and publication durability. No FPS result follows from these timings.

The [dispatcher check](count.mjs) runs the actual selection code with an emitter double. It counted 15 single compiles on 06 versus batches of 1, 3, 1 and 3 on 07. The production counters confirm eight compiled pages and seven cache hits. First-command-line process sampling missed three short startup transitions on 06. Its counts are included as observations only. Memory is the greatest sampled sum of process-tree RSS at roughly 20 ms intervals. This can miss spikes and double count shared memory. Peak memory increased by 37.3 MiB with ordinary Node settings. Retained compressed pages occupied 20,158,125 bytes by the end. The blank player's modules and the motion data also consume memory.

A third run with Node old space set to 320 MiB and semi-space to 4 MiB reached 535.7 MiB sampled peak and 132.322 seconds overall. The first, repeat and revised exports took 58.801, 2.252 and 28.325 seconds. All three payloads matched the controls under the same comparison. These settings limit parts of each V8 heap, not total memory. No global limit was changed. Larger inputs can exhaust a small heap.

## What was inherited

- [Stage preparation](../../../world/stage-node.mjs) checks the pin and validates the complete family before compilation. It retains up to eight seeded page buffers within 24 MiB plus metadata. Callers get independent mutable assets. The cache precedes surface sharing and motion. A different recipe digest requires a new page. Unseeded rooms keep the individual compiler path.
- [The isolated compiler](../../../world/stage-compiler.mjs) can resolve up to four missing seeded variants serially per child. It still solves each distinct lamp and writes separate temporary pages. Sharing compiler startup is independent of skipping a compile. The cache, batching and static player reuse were measured together. Their individual time contributions remain unisolated.
- [Standalone export](../../../world/standalone.mjs) retains only two static template variants and constructs fresh payloads. Each export reads the current checkpoint. No persisted or caller-provided HTML can supply executable modules to the compiler. Reuse ends when the Node process exits. Restart after updating source. A fresh CLI invocation does not inherit a prior invocation's cache.
- The verification compares the full parsed payload for each export, excluding only the random save namespace and recorded compilation duration. It checks the decompressed stage hash, all four light, motion and scheduling bindings, view hashes and revision numbers. Different file sizes by a byte or two can reflect the duration field.

## What a creator actually sees

[Offline observation](observe.py) used three fresh Chromium 158 processes with SwiftShader, 840 × 585 and shader time fixed to 500 ms. After loading the PNG maps it requested the spawn camera again. Launch through screenshot took 19.503 s, 16.865 s and 23.134 s for original, same file again and revised. The first two reads used the same file digest. No compiler ran in this observer. Repeating changed 305 pixels by at most one level. The edit changed 450,960 pixels, with 188,449 exceeding the existing 12-level reporting threshold. This is not an assertion of exact screenshot equality.

[Publication interruption](recovery.mjs) killed a real world CLI child after the first 1,208,972 bytes of a separate 2,417,086-byte harbour player. The earlier player and checkpoint survived. No partial final name appeared. A retry succeeded and a name collision was refused. The implementation flushes a private file and uses an exclusive hard link on the same filesystem. A process kill can leave a private temporary directory. This is a process interruption test, not a power-loss guarantee. This publication path covers the world CLI and exportHTMLFile, not every studio writer.

The [studio observation path](../../../control/lib/mcp/tools/visual-observation.js) gets one fresh browser attempt after a renderer crash in the first 15 seconds of capture. It retains the same viewport and the same trusted bytes, uses one raster thread on retry and records the retry. This does not reset the external 150-second call limit. A script error, late crash or second failure leaves the receipt unverified. Four browser-double tests cover these cases. The real chamber was opened separately. We did not reproduce a naturally crashing F07C session here.

The fresh creator score stays at two initial images and zero observed revisions in ten historical visits. The next phase tests the creator surface. A successful standalone export in this experiment says nothing about whether the portrait can fit memory or a creator can express wood, polished metal and moving water within the original budget.

The light, browser, package preservation and offline install suites passed. The browser suite exercised the missing-adapter fallback. The change graph selected the observation tests and the dead-pointer guard. The latter hit its 120-second limit under Vitest transformation and passed unchanged in 12.28 seconds of test time with production imports handled by the Mojulo loader. The final four observation tests passed with Vitest. No npm release was made.

## Replay

Use [06's dependencies and C17 input](../06/README.md#reproduction), plus psutil. Set BASE to the repository at 3dbe3c0a with matching control dependencies. Use a new output directory for each replay.

```sh
OUT=$(mktemp -d)
export MOJULO_HOME="$OUT/home" MOJULO_UI_NO_FETCH=1 MOJULO_SEMANTIC_INDEX_DISABLED=1
mkdir -p "$MOJULO_HOME"
node research/1231/05/take.mjs "$C17" "$OUT"
node research/1231/07/cache.mjs
node research/1231/07/count.mjs "$BASE" . > "$OUT/count.json"
python3 research/1231/07/profile.py "$BASE" "$OUT/base"
python3 research/1231/07/profile.py . "$OUT/next"
NODE_OPTIONS="--max-old-space-size=320 --max-semi-space-size=4" python3 research/1231/07/profile.py . "$OUT/limited"
node research/1231/07/recovery.mjs > "$OUT/recovery.log"
python3 research/1231/07/observe.py "$OUT/next"
python3 research/1231/07/verify.py "$OUT"
```
