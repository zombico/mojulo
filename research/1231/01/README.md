# 01 · The Return to Form

[Original plan and scorecard](../../../docs/4.0/1231.md) · [F07C](../../1228f/craft/README.md) · [Measured baseline](baseline.json) · [Clock control](clock.json)

**Pixel hypothesis.** If the lamp is the cause, changing its hue should have a visible consequence on the stone receiving light from it. Hold the world seed, camera, materials and shader time fixed. Check the exported light values as well as the spatial extent of the changed pixels.

**3D outcome.** Switch an amber torch to blue in the original Lantern Chamber. Its flame changes. The wall stays neutral. The archived palette gives a light key of 6.1791 in all three channels in both gen-7 pages. The two pages have 17 embedded normal maps each. Switching the same reference to gen-6 drops that count to zero. This control tests the room kit. It does not fulfill the whole workshop brief.

## What survives

* The original [three commissions](../../1228f/craft/briefs.json), [six-call adapter](../../1228f/loop/visit.py) and [visit records](../../1228f/craft/results.json) remain unchanged. Ten historical visits, two first images, zero observed revisions. Two later room reopens are operator evidence. No new creator score until 08.
* All seven distinct archived triples of recipe, HTML and screenshot agree with F07C's SHA-256 records. The comparison repeats one stage. Count it once.
* The offline F06E distribution and both plugin archives match their recorded digests. The CLI and packed stdio MCP orientation hashes match the revised F07C guide. Both return the stage and greybox cards. The original simple edit passes through both surfaces in six calls, with identical corresponding pages and images. The observation contract also preserves an unverified export when Chromium is unavailable.
* Replaying the original input without an explicit palette generated a different seed. Replaying the saved manifest restored **all three HTML exports and recipes byte for byte**. The normal live screenshots differ from their archival counterparts by 8,840, 8,884 and 0 pixels above threshold. Pixel identity of a moving capture is a separate test.

## The clock control

Reopen the exact saved gen-7 pages offline with the built-in shader clock pinned before page load. Each row compares a fresh browser context to the amber lamp at 500 ms. A pixel counts when the absolute difference in any RGB channel exceeds 12 of 255. The viewport is 1,120 × 780 CSS pixels at 0.75 scale. Bounds are half-open.

| Other observation | Pixels changed out of 491,400 | Bounds |
| --- | ---: | --- |
| Same amber lamp at 500 ms | 0 | None |
| Blue lamp at 500 ms | 10,654 | x 172–282, y 64–208 |
| Same amber lamp at 1,500 ms | 10,472 | x 177–293, y 66–203 |

The count by itself cannot distinguish motion from an edit. The gen-7 solver explains this result. [Stage construction](../../../control/lib/graph/era/stage.js) selects a neutral solve for a toned room. The [room solver](../../../control/lib/graph/form/room-light.js) can preserve the lamp's own hue in specific hued designs. The ordinary stage light did not request it. Preserve existing art direction when exposing that distinction. A later test should sample surfaces outside the entire fixture region and require the expected direction of color change. No runtime defaults changed here.

## Reproduce

From the repository root, with Python 3.12, run the compact check without the private artifacts.

```sh
python3 -B research/1231/01/check.py
```

For the full study use Linux x64, Node 24, npm, Python 3.12 with Pillow and Playwright, Chromium with SwiftShader, Bash, unzip and sha256sum. Use a checkout containing the pinned F07C commit. Put the original Mojulo-4.0-F06E-Test-Kit.zip and Mojulo-F07C.html in the input directory. The script verifies both before use. Supply an absent output directory. Use only trusted original captures.

```sh
export MOJULO_CHROMIUM=/absolute/path/to/chromium
bash research/1231/01/replay.sh /path/to/inputs /tmp/return-to-form
python3 research/1231/01/clock.py /tmp/return-to-form/logs/23 /tmp/return-to-form/clock
python3 research/1231/01/compare.py /tmp/return-to-form/clock /tmp/return-to-form/compare.html
```

The study installs the local kit and overlays seven original source and guide files. It leaves the historical dashboard, installed host selections and public packages alone. Slots 25 and 26 check cards, 27 and 28 exercise the simple edit, 21 repeats original requests and 23 uses the archived recipe. This is a historical reconstruction. It exercises neither the subsequent PCB runtime nor an installation inside a native chat host. It measures no GPU speedup. The standalone viewer uses the four exact captures, with a browser-computed difference mask and the recorded counts as checks.

## Where 02 should start

1. Trace both ways from the workshop. The [ordinary export](../../../control/lib/mcp/tools/sketch-model-export.js) calls `withObservation` on a built page. The [crossing](../../../world/crossing.mjs) and [resident frame](../../../world/render/frame.mjs) call the shared light machinery. Find the first place an ordinary saved stage can use that machinery and test through the public tool. The [PCB test](../../../world/light.test.mjs) covers its own path.
2. Check the external Game Studio C17 study by content. In the inspected Game-Studio-C17.zip (SHA-256 `f29e2ab005a79ae3b571442126a44fdbd47e1e7a049bbd85d272e17ba03ce653`), 2,344 of 2,351 files under `shrine/S01/core40/lib/` exactly matched corresponding files in `control/lib/`. Six names ending in `33.js` were absent at those paths. [Groundfall](../../../control/lib/graph/versus/groundfall.js) differed. This count excludes the separate articulation, motion and actor sources. Audit their consumers before moving any code. No vendor copy or C17 integration here.
