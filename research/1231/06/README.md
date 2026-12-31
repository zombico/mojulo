# 1231 × 06 · The Inheritance of Discernment

**Pixel hypothesis.** If the camera is going to paint the same room again before the display can show an intermediate result, can it paint the new pose on its first attempt? Keep the turn, simulation, character geometry, camera, lighting and final RGBA values fixed. Count work before making any claim about speed.

**3D result.** In the Lantern Chamber, Ira and Tavi took the same step. At the five later display timestamps, the original live loop painted the previous pose immediately before the motion callback painted the current one. All five early images were byte-for-byte repetitions of the preceding image in the controlled run. One camera draw per pose was enough.

| One turn in the controlled run | Phase 05 | Golden Defaults |
| --- | ---: | ---: |
| World turns / poses | 1 / 6 | 1 / 6 |
| Scene renders | 11 | 6 |
| WebGL 2 draw calls, including instancing | 627 | 342 |
| Bytes passed to bufferSubData | 10,561,536 | 10,561,536 |
| Final images at distinct timestamps | 6 | 6 |
| Differing pixels against the repeated control | 0 | 0 |
| Gameplay AI requests | 0 | 0 |

This is **45.5% fewer draw calls during this step**. The same 57 calls remain in every full scene draw. Posing the actors, uploading their changing vertices and the cost of a single draw remain. Nothing was saved by dropping a sample, reducing resolution, hiding a character or changing a shader. There is no new per-pixel search or history buffer.

## The choice Mojulo makes

The [exporter](../../../world/standalone.mjs) accepts an opt-in [policy](../../../world/golden.mjs). It tries 04's correspondence check for prepared lighting variants and selects a motion schedule when the stage has a reviewed single-camera animation callback and enough potential shared draws. It does not key on the chamber, actor IDs or filenames. A changed callback must be reviewed again. A matching callback does not certify arbitrary changes elsewhere in a renderer. Each compiled stage carries the choice, reason, threshold and digest alongside the motion gem. The emitted player needs neither the authoring process nor an AI service.

The first pose is immediate. Each subsequent pose retains its own display callback. If the live camera reaches its draw first, it consumes that pose and cancels the pending callback. Otherwise the callback draws directly. The player reports the actual count after each turn. With a frozen camera it shared zero draws. A single sample, a stricter threshold, an altered callback and a second view inserted in that callback all declined the optimization. These are authored rules with automatic local selection. They do not infer new shader laws, choose a perceptual tolerance or establish an optimum for arbitrary worlds. Old exports and callers that omit the option keep their existing scheduling.

## Evidence and limits

- [Measurements and hashes](results.json) come from offline Chromium 158 with ANGLE SwiftShader on Linux. A 448 × 312 replay stepped the child display callbacks in order, including microtasks, with a shared simulation clock. It read RGBA from the actual WebGL buffer after each scene render. The last draw at each timestamp matched in two baseline runs and the selected path, covering 838,656 pixel positions. Four visible actor parts, their geometry, colors, indices, world transforms and the actors' support and wrist records also matched. This observes the renderer, not physical scanout.
- Three additional controlled turns per path reproduced the submission and upload counts. Aggregate synchronized scene times were 50.26 s and 37.59 s. These include a blocking read per draw and exclude work outside the draw such as posing. The separate 336 × 234 test leaves the browser clock running and measures from the stage receiving a motion message through the last pose's readback. Runs alternated by visit in baseline, selected, selected, baseline order. All six turns per path reproduced the counts. Median synchronized turn times were 14.82 s and 7.12 s, with totals of 87.17 s and 78.25 s. Other compilation and test processes overlapped parts of this run. Timing was noisy, including one selected turn over 43 s. No hardware frame rate or reliable latency improvement follows from these timings.
- During the separate 840 × 585 frozen test, picking, relighting, saving, reopening and continuing retained actor identity and buffers. Both actors passed 145 sampled poses with zero measured extra rigid displacement and zero foot-anchor drift. A lamp switch sent zero character bytes. **The strict full-image reopen assertion failed.** Two untouched baseline opens already differed at 436 pixels. Save/reopen and the following turn differed at 791 and 745 pixels. All three maxima were one 8-bit channel level. These comparisons are separate from the paired live replay. The control neither explains nor excuses the additional differences.
- A fresh four-choice export took 110.28 s under concurrent load. Surface sharing accounted for 1.12 s. The decision alone took a median 13.39 ms over 25 warm scans of the decoded phase 05 page. The test player reused 04's compiled room and grew from 8,760,348 to 8,762,515 bytes. Its stored matter time is inherited. A fresh build matched its payload after excluding the save namespace and compile duration. The controlled run used the same stage bytes, checkpoint and player before the reviewed loop digest was added to the decision record. The frozen and natural-clock runs used the final record.
- This exercise uses a prepared gen-7 take on WebGL 2. Arbitrary imports, WebGPU, free steering, the quality of a newly created scene and transfer to a different renderer or device remain open. The next cost to attack is the four original compiles.

The light, browser, package preservation and offline install suites passed. The control change graph selected no tests. The browser suite exercised its no-adapter fallback. The original strict screenshot failure is recorded separately above. No package was published.

## Reproduction

Use the [05 prerequisites](../05/README.md#replay) including the local C17 authoring input and core dependencies. Use the 05 checkout at da03d5fb for the original control, or run its exporter here for a current direct-scheduling control. The latter includes the updated player source even when sharing is off, so its byte size and digest will differ. Set BASE to the directory of that checkout. Run from the root of 06.

```sh
OUT=$(mktemp -d)
export MOJULO_HOME="$OUT/home" MOJULO_UI_NO_FETCH=1 MOJULO_SEMANTIC_INDEX_DISABLED=1
mkdir -p "$MOJULO_HOME" "$OUT/base" "$OUT/final" "$OUT/reference"
node research/1231/05/take.mjs "$C17" "$OUT/base"
cp "$OUT/base/motion.json" "$OUT/final/"
node "$BASE/research/1231/05/export.mjs" "$OUT/base"
cp "$OUT/base/player.html" "$OUT/reference/"
time node research/1231/06/export.mjs "$OUT/final"
node research/1231/06/rules.mjs "$OUT"
node research/1231/05/prove.mjs "$OUT/final"
python3 research/1231/05/browser.py "$OUT/base" --cold
python3 research/1231/06/compare.py "$OUT" reference base base:time final final:time
python3 -B research/1231/06/live.py "$OUT"
python3 research/1231/05/browser.py "$OUT/final"
```

The last command writes browser.json before asserting exact reopen equality. Record any failure. Run `python3 research/1231/06/verify.py "$OUT"` separately to check the controlled comparisons, print the independent reopen result and produce results.json. A controlled mismatch must be investigated, never rounded away.
