# The Inheritance of the Brush · Shrine Lite 01–08

An artist can start with an empty canvas or a built island course. Ask to paint a landscape, open [word-painter](../../../control/lib/graph/sketch-vocab/word-painter.md) and run its JSON through `design_game` with `rehearse.study="painting"`. The package returns a local PNG and an editable recipe. This is a tool for authoring marks. Composition, subject and timing remain artistic decisions.

| Source | What enters Prime | What to verify |
| --- | --- | --- |
| 01–03 | Choose the frame separately from the world. Keep the edition and its source revision. | Moving the eye leaves the game intact. |
| 04 | A small warm accent can suggest a cool field on the opposite side. | A central or broad accent or an occupied field gets no proposal. |
| 05–06 | Project clipped floor polygons, the pilot and the goal with a Z-up camera. | Points outside the view are null. Projection alone cannot establish visibility. |
| 07–08 and Brush Desk | Loaded bristles, finite ink, paired Rendrant dots, polygon fills, transparent Jigsaw parts and an optional Painter finish. | Hide, move or reorder a part. Its paint survives. |

Use `recipe.json` to repeat or revise an edition. In `placement.json`, each part has a crop on `parts.png`, a destination and an opacity. Composite in list order over `ground.png` to recover the flat frame. Keep `flat.png` when comparing an optional finish. A change of depth can change the finished picture even though the underlying sheet is identical.

## Checks

Run [the package check](../prime/check.py) for a standalone painting and revision through packed MCP. The focused [tests](../../../control/lib/graph/visual-development/paint.test.js) also reassemble the unfiltered frame pixel for pixel.

For the original game comparison use the archived Shrine Lite 06 `source/world.json` and 07 `evidence/return-inputs.json`. With Node 24, the package's dependencies and Chromium available, run from a disposable working directory with absolute paths.

```sh
node "$REPO/research/0101/visual-development/check.mjs" "$PACKAGE" "$WORLD" "$INPUTS"
```

The approach includes a second jump before the final crossing. Replay checks the launch floors and the timing of the airborne press. At tick 636 the feet project to (383.101, 188.707) at 800 × 450. Omitting only the final second press gives (387.468, 379.347) and a different landing. The check compares all four saved records afterwards. This is a placement study. The full hand-authored *Two Heartbeats* remains a separate Brush Desk example.
