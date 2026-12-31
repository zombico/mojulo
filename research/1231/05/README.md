# 1231 × 05 · The Inheritance of Motion

**Pixel hypothesis.** A moving hand may leave one pixel and enter another. A point bound entirely to that hand should follow the wrist through a change of arm length. The neighbouring sleeve can still bend.

**3D outcome.** Ira and Tavi walk past the tomb in the Lantern Chamber. Use **Wait one turn** or **Play 4 turns**. Change the lamp, inspect an actor, then save playable HTML. The saved actors resume at the same support phase. The next step produces the same mesh bytes and transform as uninterrupted play.

## The contact failure

The Game Studio C17 compiler supplied both a skin weight and a sleeve section address for some of the same vertices. The sleeve pass could move them a second time. For example, the initial Ira lean build had no rigid overlap. Tavi's powerhouse build had 92 such points in a single appearance, reaching back as far as row 70 of 76. A fixed cutoff at the cuff would miss some of them.

The [binding pass](../../../world/motion/articulation.mjs) uses all points to derive the ring centre and normals, then excludes fully hand-weighted points from sleeve displacement. The rest of the elbow, shoulder, hip and knee corrections stay enabled. The old inputs, fitted fingers, test and **0.001 mm** limit are unchanged.

| Original hand test | Samples | Joints off | C17 on | Repaired on |
| --- | ---: | ---: | ---: | ---: |
| Ira | 142,856 | 0.0000858 mm | 1.536716 mm | 0.0000858 mm |
| Tavi | 145,684 | 0.0000869 mm | 4.645579 mm | 0.0000869 mm |

[Baseline](base.json) and [repaired results](fixed.json) measure maximum coordinate residual from the expected wrist translation across both sides, four builds, two appearances and seven poses. These are vertex observations, not unique points or a measure of visual quality. The test says nothing about grasping a physical prop.

## From Game Studio to a world turn

1. The [authoring adapter](take.mjs) uses C17's own walking controller. It takes the strong build of each compiled actor, one appearance each, and captures 145 joint and foot samples per actor. The controller runs at 60 Hz during capture. One world turn selects six successive samples. A fresh open seeks directly to the sample for its saved turn.
2. The [exporter](../../../world/motion/bake.mjs) places the two bodies, skeletal tracks and local mesh functions inside the verified stage page. The [resident projection](../../../world/render/stage.mjs) reads the named inhabitants in the local view. A clock change requests pose and image. A light edit changes the lamp without advancing the motion. An absent actor is hidden. The player makes no model calls.
3. The [surface player](../../../world/motion/player.mjs) rebuilds skin, joints, bridge and clothing from the pose. It shares the chamber camera and depth buffer. The actor shader uses a simplified light and foot shadows. The room uses its own baked lighting. The demo supplies an authored path with no collision response to furniture. A browser animation frame advances each intermediate sample, so elapsed playback speed is device dependent.
4. A sampled screen pixel at (315, 238) reached Ira's body, triangle 49076 and CCA cell 591945. The cell describes a position. Ira's character reference identifies her through movement.

The [geometry run](proof.json) found zero additional displacement of the 2,560 and 2,608 rigid hand points against the joints-off control across the two chamber tracks. Grounded foot anchors held steady during consecutive planted samples. The maximum absolute sole gap was below 0.000001 mm. This checks the authored level floor. [The test](prove.mjs) also checks every vertex color, visibility changes, camera-only work, stale records and invalid inputs.

## Price of a turn

The [first interleaved implementation](interleaved.json) and [separated streams](browser.json) used the same chamber, poses, 840 × 585 camera and first wait. The first version transferred ten floats per vertex including static color and padding. The second keeps RGB and indices resident and transfers position and normal only.

| First turn of six samples | Interleaved | Separated |
| --- | ---: | ---: |
| Bytes in WebGL buffer updates | 17,602,560 | 10,561,536 |
| bufferSubData calls | 24 | 24 |
| bufferData calls | 0 | 0 |
| Counted draw calls | 336 | 336 |

This saves 40% of the transferred bytes against that motion implementation. CPU posing, array packing, redraws and persistent memory still cost work. The motion export is 8,760,348 bytes compared with 6,384,834 for the four-light room alone. No frame-rate improvement or Mac hardware performance was measured.

## What the save recovered

An offline Linux Chromium run under SwiftShader checked the two bodies and both sets of trim directly in Three.js. [The browser probe](browser.py) compared index, color, position and normal arrays and world matrices after the light edit, a fresh open on turn 1, and the next turn. They matched exactly. The four-turn command then reached turn 6. The live C17 court separately passed its desktop and touch control check.

**Full-frame equality failed.** With the visual clock set to 500 ms, the instrumented run found 90 different pixels on reopening and five on the following turn, with at most one level of channel difference. [An earlier run](first-replay.json) differed by up to two levels. [Two cold opens](cold.json) of the same untouched player differed at 7,110 of 491,400 pixels by up to two levels, with identical actor geometry. No edit was needed to see variation. This control does not identify its cause or prove it harmless. Keep the strict comparison separate from the motion checks. Phase 06 should price this variability before choosing a rendering default.

## Replay

Use Node 24, a matching core checkout with dependencies, Python 3, Pillow, Playwright and Chromium. Set MOJULO_CHROMIUM to the binary. Set C17 to an unpacked local Game-Studio-C17.zip directory containing wind and shrine. Its original archive digest was f29e2ab005a79ae3b571442126a44fdbd47e1e7a049bbd85d272e17ba03ce653. C17 belongs to the creator's separate study. Only the needed runtime components and tests are in this branch. The compiled actors and controller remain external authoring inputs.

```sh
OUT=$(mktemp -d)
export MOJULO_HOME="$OUT/home" MOJULO_UI_NO_FETCH=1 MOJULO_SEMANTIC_INDEX_DISABLED=1
mkdir -p "$MOJULO_HOME"
python3 research/1231/05/audit.py "$C17" "$OUT"
(cd "$OUT/fixed" && CHROME="$MOJULO_CHROMIUM" python3 wind/check.py)
node research/1231/05/take.mjs "$C17" "$OUT"
node research/1231/05/export.mjs "$OUT"
node research/1231/05/prove.mjs "$OUT"
python3 research/1231/05/browser.py "$OUT" --cold
python3 research/1231/05/browser.py "$OUT"
```

The last command writes measurements and reports the actor checks before asserting whole-image equality. A differing frame exits nonzero. The initial replay used an isolated copy of C17 with the same ported files as the audit script. The test player reused 04's shared room during iteration. A fresh four-compile export matched its checkpoint and payload after excluding the random save namespace and recorded compilation duration.

C17's full npm test passed on the repaired copy, including replay with eight bodies. Runtime light, browser, package preservation and offline install checks passed. The control import graph selected no suites for this change. No npm release or ordinary creator retest was performed.
