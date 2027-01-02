# 0101 × Prime 04 · The Inheritance of Orientation

[Prime](../../../docs/4.0/PRIME-0101.md) · [Commission](brief.txt) · [Receipts](results.json) · [Requests](requests) · [Independent crossing](../prime-02/README.md) · [Measured handoff](../prime-03/visit.json)

**Can a successor spend more of six calls painting if the world carries its own understanding?** We observed a gain in the evidence available to the agent. We did not establish a gain in creative judgment or finished work. All four agents located the right instant. None delivered both requested paintings in six calls.

## Four fresh visits

The user asked for motion, an editable accent at first arrival on island two after rain, the same painting with only that accent hidden, an intact game and an evidence-based footprint answer. We counted a placement guide separately from an authored painting. We required a real visible difference near the projected feet, one layer opacity change, identical ground and packed layer images, and the same recording. We checked all four saved sketch manifests in every home against their initial hashes. All matched.

| Package and interface | Verified guide | Footprint answer | Where the remaining calls went | Pairs |
| --- | --- | --- | --- | --- |
| Prime 02 CLI · 34 | Call 3, sample 37 | Unconfirmed | Over budget, repeated points, over budget | 0 |
| Prime 02 MCP · 73 | Call 3, sample 37 | Unconfirmed | Repeated points, over budget twice | 0 |
| Prime 03 CLI · 29 | Call 2, requested landing | No mark added | Two lookups, over budget twice | 0 |
| Prime 03 MCP · 82 | Call 2, requested landing | No mark added | Missing card, two lookups, invalid layer fields | 0 |

Both Prime 02 visitors consulted the painter vocabulary first and derived sample 37 from the trace. Both Prime 03 visitors read the book first and received an inherited observation. Order alone could explain the one-call difference. The earlier guide did not translate into an earlier authored request. The old seats each made three attempts, the new seats made two and one.

At tick 149 the runner stood on the second island at 7.1445 m. Its rain-treated soil began at 8.248 m. Both new visitors cited the observed absence of soil contact and zero added marks. The old visitors correctly reserved judgment given their evidence. A separate continuation in Prime 02 made its first mark at tick 178. The gold splash in each proposal is an artistic decision. The landing coordinates and soil reading belong to the world. The requested emphasis and ability to hide the accent belong to the user.

## Recovery after scoring

We replayed each first authored request through the installed Prime 03 rehearsal handler, outside the visits. We kept the supplied gestures, camera, recording and layer order. We generated a second recipe by setting the named layer's opacity to zero. Each flat image changed within two pixels of the projected feet. The gallery titles are editorial.

| Seat | Original request | Correction | Marks / layers | Accent | Flat pixels changed | Finished pixels changed |
| --- | --- | --- | --- | --- | ---: | ---: |
| 34 | Call 4, 1200 × 760 | 300 × 190, drop 2 repeated vertices | 706 / 9 | FirstContact | 518 | 52,508 |
| 73 | Call 4, 1200 × 720 | 300 × 180, drop 371 repeated vertices | 766 / 9 | Contact | 966 | 966 |
| 29 | Call 5, 1280 × 720 | 480 × 270 | 425 / 9 | LandingFlare | 1,565 | 1,565 |
| 82 | Call 6, 640 × 360 | Rename parts to layers and strokes to marks | 46 / 3 | flash | 1,809 | 1,809 |

The recovered pairs establish that the proposed accents can be edited. The CLI baseline used a 0.11 finishing pass that recomputed pixels across the frame after the opacity edit. Its flattened difference is local. Its finished image does **not** meet a strict requirement to preserve every pixel outside the accent. The other three pairs have matching flat and finished change counts. These controls do not count as deliveries. There was no blind visual ranking.

## What the studio could explain sooner

The painter already knows the constraints. Its public guidance lists structural limits, while [paint.js](../../../control/lib/graph/visual-development/paint.js) charges one shared budget of 64 million units. A fill costs width × height plus vertex count × height, even for a tiny triangle. At 1280 × 720, 70 such triangles alone exceed the limit. Moving the same marks to more layers cannot save work. Seat 29's first request cost an estimated 393,096,240 units. Keeping all 425 marks at 480 × 270 cost 55,611,090. The retries also show how a duplicate vertex can hide a second problem. Estimates include all submitted marks even when validation stopped early.

**Proposed Prime 05 · The Inheritance of Limits.** Derive the artist's guidance and a preflight from the painter's own field, path and cost checks. Include one valid editable layer with the placement guide. Report independent problems together and offer a proportional size that preserves the gestures. Make the effect of finishing on a local edit explicit. Repeat the commission with the same call budget. Judge delivery and local preservation before asking anyone to compare creative quality.

## Method and limits

One fresh context per cell, same model settings, brief and six studio operations. We did not measure model tokens, reasoning effort consumed or equal elapsed time. The corresponding studio introduction, reading the previous artist's files, inspecting returns and local calculation for request construction were free. Help, failed calls and retries counted. Each operation had a 150-second limit after the host lock and a 12,000-character reply cap. The handoffs differed in content and length by design. The updated one included contact evidence and directions. This comparison tests the entire handoff, without isolating the effect of caching, interface or wording.

We used extracted packages with local dependencies. Prime 02 (470d0bd2) had the same package code as Prime 01. Prime 03 was fd3a8e06. We copied one measured game and recording. For Prime 02 we removed the observation table and new response fields and rendered the original traces through the older review renderer. This was a reconstructed prior handoff. The older painter replayed the recording. The current one inherited the measurement. We serialized processes after a memory failure in setup. Two preliminary MCP visits were excluded because the harness closed stdin before replies arrived. We corrected it and used fresh contexts for both MCP seats. None of the 24 counted operations needed the host-failure fallback.

## Check or repeat

Run `python3 -B research/0101/prime-04/verify.py` at the repository root for the offline receipt and charge checks. The archive contains the requests, outcomes and hashes. Checking pixels and manifests again requires the live artifacts. The following setup used Node 24.24, Chromium 158, Python 3 and Pillow on Linux. Supply the two installed package roots and a Chromium executable.

```sh
set -eu
study=research/0101/prime-04
seed=$(mktemp -d)
work=$(mktemp -d)
export MOJULO_CHROMIUM=/path/to/chromium
base=/path/to/prime02/package
current=/path/to/prime03/package
node research/0101/prime-02/check.mjs "$current" rain "$seed"
node research/0101/prime-03/measure.mjs "$current" "$seed" measure
python3 "$study/setup.py" "$work" "$base" "$current" "$seed" "$MOJULO_CHROMIUM"
python3 "$work/visit.py" 29
```

For a fresh trial, give each successor only the introductory visit command for their own seat and the same rules. For a mechanical replay instead, use the following on clean homes. Replay exercises the archived actions and does not test fresh discovery. The controls require the original layer IDs and operation numbers.

```sh
python3 - "$work" "$study" <<'PY'
import json,subprocess,sys
from pathlib import Path
work,study=map(Path,sys.argv[1:])
for seat,r in json.loads((study/'results.json').read_text()).items():
    requests=json.loads((study/'requests'/(seat+'.json')).read_text())
    for op in r['operations']:
        subprocess.run([sys.executable,work/'visit.py',seat,*requests[op['request']]],check=True,stdout=subprocess.DEVNULL)
PY
python3 -B "$study/recover.py" "$work" 29 5 LandingFlare
python3 -B "$study/recover.py" "$work" 34 4 FirstContact
python3 -B "$study/recover.py" "$work" 73 4 Contact
python3 -B "$study/recover.py" "$work" 82 6 flash
python3 -B "$study/audit.py" "$work" > "$work/receipts.json"
```
