# 0101 × Prime 05 · The Inheritance of Limits

[Prime](../../../docs/4.0/PRIME-0101.md) · [Commission](../prime-04/brief.txt) · [Before](../prime-04/README.md) · [Receipts](results.json) · [Requests](requests) · [Installed manual](manual.json)

Two fresh artists using the installed package delivered both versions of the Signal Run painting in six operations each. Both located the first arrival on the second island at tick 149, sample 37. Both used the recorded material observation to distinguish their artistic splash from a footprint. The rain-treated field recorded no contact and zero new marks at that instant.

| Visit | Calls | Final canvas | Marks | Layers | Changed pixels | Changes outside the accent |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| CLI · 55 | 6 | 816 × 510 | 215 | 6 | 4,448 | 0 |
| Packed MCP · 56 | 6 | 1150 × 736 | 227 | 11 | 8,847 | 0 |

Both pairs match the original recording and measured revision. In each pair exactly one layer opacity changed. The ground and part atlas were byte-identical. We checked the pixel differences against the positioned alpha mask and the projected feet. All four saved sketch manifests in each home matched their initial hashes.

## How each artist used the information

1. Both read the existing book and rendered a landing guide using the inherited observation.
2. CLI call three reported three invalid IDs, a stroke that collapsed after removing a repeated point and excess work together. The artist corrected them, rendered on call four, revised on five and reused the exact fitted recipe on six. The final 960 × 600 request cost 88,451,349 units. Fitting preserved all 215 marks at 63,993,789 units.
3. The first MCP painting used 129 ink strokes and 63 fills. The requested 1000 × 640 image fitted at 717 × 459. The artist switched to 155 brush strokes and 63 fills, which fitted the full canvas. On call five the artist increased the canvas and added nine fills. The final work cost 61,926,388 units. Call six hid the glint.

In Prime 04 neither Prime 03 visitor completed the pair. The other two visitors using Prime 02 also stopped short. This is one fresh visit per interface per version on one commission. We matched the six studio calls, including errors and lookups, 12,000-character reply cap, 150-second operation limit after the host lock, introduction, brief, recording and access to handoff files. Model tokens and elapsed time were unmetered. There is no isolated causal estimate or blind quality score.

## What the machine now exposes

The [painter](../../../control/lib/graph/visual-development/paint.js), [rehearsal](../../../control/lib/graph/visual-development/edition.js) and manual share [the same rules](../../../control/lib/graph/visual-development/limits.js). The declared work budget, tools, accepted keys, size and mark limits, and an example capacity for the current canvas come from that code. The wording and artistic advice are authored. This is a painter integration. Other faculties still need to expose their own constraints.

- Inspect `workingEdits.paintingGuide` or the guide in the painting reply. The existing word-painter card, examples, decision guidance and recording route remain available.
- Set `rehearse.painting.preflight=true` for a [static check](check-only.json) without a browser, drawing or file output. The work calculation uses paths after removing consecutive repeats. It can report multiple independent problems. Invalid shapes can prevent later checks. The check cannot certify the camera, replay, actual pigment coverage, sheet layout or reservoir execution.
- Set `rehearse.painting.fit=true` to authorize consecutive duplicate removal and proportional reduction of a valid canvas in the render call. The checker searches integral long sides, rounds the short side, scales offsets, points, widths and dot spacing subject to tool minima, then rechecks the result. A collapsed path still requires author judgment. Without fit the studio preserves the requested size and rejects excess work. Hidden layers share the same budget.
- Keep the rendered recipe for revisions. Use finish 0 for local edits. The whole-picture finish can still change distant pixels. The optional accent object is lighting advice. Give the editable effect its own layer.

The [nine Prime 04 rejections](previous.json) all fail the new static check in their original form. Eight pass with fit enabled and retain their mark counts. The ninth still requires the author to supply layers and marks. These are static results only.

## Separate trials and package checks

The first two live visits, 51 and 52, were interrupted after three calls when the host disconnected under memory pressure. Their proposed pairs were collected separately. For 51 we removed an invalid lighting field in both requests. For 52 we projected the supplied camera in memory. The resulting painting shows the wake without a visible runner. Neither counts as a live success.

While the host was offline, 53 and 54 each used six operations through a manually relayed in-memory subset of the painter. These visitors received the original introductions, a [shorter handoff](handoff.json) and [partial readout](working-edits.json). The first used readout, word-painter, placement, painting, revision and hiding. The second used readout, a failed pack lookup, a reference card, a partial studio readout and two paintings. The restored package reproduced both pairs using the measured crossing. These trials are separate from the table. Files 51–54 contain their two final design arguments. Files 55 and 56 contain complete wrapper argument lists.

After recovery we used fresh contexts for 55 and 56 and restored the full Prime 04 harness, including independent game copies. All twelve operations ran through the requested transports without host fallback. The final package also states the ID rule in the guide, corrects singular wording and derives the manual's numeric example from the same budget. These additions followed the live trial. The final extracted package reproduced all four scored output IDs, including the full serialized recipes, images and placements. We also checked the public CLI manual and a check-only MCP request. The focused suite passed 25 tests.

## Reproduce

Run from the repository root with Node 24, Chromium, Python 3 and Pillow. The study used Node 24.24.0 and Chromium 158. Use an installed package root with dependencies. Each work directory below is disposable. Keep the seed closed between steps.

```sh
set -eu
study=research/0101/prime-05
node "$study/verify.mjs"
node "$study/previous.mjs" | cmp - "$study/previous.json"
(cd control && node_modules/.bin/vitest run lib/graph/game/course-observation.test.js lib/graph/visual-development/{limits,paint}.test.js --maxWorkers=1)
kit=/path/to/extracted/package
export MOJULO_CHROMIUM=/path/to/chromium
seed=$(mktemp -d)
work=$(mktemp -d)
out=$(mktemp -d)
node research/0101/prime-02/check.mjs "$kit" rain "$seed"
node research/0101/prime-03/measure.mjs "$kit" "$seed" measure
python3 "$study/setup.py" "$work" "$kit" "$seed" "$MOJULO_CHROMIUM"
node "$study/replay.mjs" "$kit" "$seed" "$out" 51 52 53 54 55 56
```

For a fresh trial give each artist only their own introductory command, `python3 "$work/visit.py" 55` or `python3 "$work/visit.py" 56`, with the same Prime 04 rules. To replay the archived operations on untouched homes instead, use the following. The audit checks live output files, masks and saved manifests. Fresh visitors may legitimately produce different images.

```sh
python3 - "$work" "$study" <<'PY'
import json,subprocess,sys
from pathlib import Path
work,study=map(Path,sys.argv[1:])
for seat in ['55','56']:
    for argv in json.loads((study/'requests'/(seat+'.json')).read_text()):
        subprocess.run([sys.executable,work/'visit.py',seat,*argv],check=True,stdout=subprocess.DEVNULL)
PY
python3 -B "$study/audit.py" "$work" "$out" > "$work/results.json"
```
