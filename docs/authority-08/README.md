# Authority 08 · Light and distance

A viewer of [Two Studios](../authority-07/README.md) mostly chose B and noticed that some pictures were darker and closer. This follow-up found a strong tilt in the opposite direction. In the corrected panel, **all four neutral prints received an A majority. None of the 36 individual votes was B.** A match to A therefore says little about which note a director inherited on this commission.

Try the corrected set blind with `python gallery.py Light-and-Distance.html` in this directory. Open the HTML locally. The gallery pairs prints under matching light. Give each its own answer. The model panel saw shuffled contact sheets instead. The key is embedded in the local file and choices are not transmitted.

## What survived

Six fresh directors produced a balloon over salt flats at noon and above a mountain pass at midnight. Two inherited the exact A note from Authority 07, two the B note and two no editorial note. All 12 prints met the prescribed majority ink thresholds. Red was reserved for the balloon. On a 480 × 270 canvas, its visible red extent gives a rough measure of framing. Basket color and ornament can affect the bounds.

| Mean red height in pixels after repair | A | B | No handoff |
|---|---:|---:|---:|
| Noon | 84 | 111 | 108.5 |
| Midnight | 86 | 92.5 | 99 |

B's balloons were larger than A's within each setting. The neutral directors came close to B at noon and exceeded B at midnight. The clearer departure from the neutral baseline was A's smaller subject. This is descriptive evidence from two directors per condition. The jobs change terrain along with lighting. Neither the effect of darkness alone nor what drove the earlier viewer's choices can be isolated here.

## What failed

| Handoff | Original panel, majority labels | Corrected panel, majority labels |
|---|---|---|
| A | 4 A | 3 A, 1 split |
| B | 2 B, 1 A, 1 neither | 2 A, 2 neither |
| None | 4 A | 4 A |

In the corrected panel, every noon print received A. At midnight three received A, two neither and one split. The original panel assigned B once in each setting. Votes of both or neither were permitted throughout. Neither panel saw the notes, allocation, code or other votes. Reviewer labels are decoded back to the Authority 07 gallery. Split means three different votes. Neutral prints have no correct answer.

A drawing defect mattered. The first Birch submissions contained malformed polygons at the base of the envelope and basket, projecting long diagonal bands. [Reviewer 81](original/votes81.json) likened one to the rope in the B bell reference. That director repaired only the four broken paths. The stripes had also inflated the first bounding boxes to 244 and 178 pixels. We kept the original data and asked three new reviewers to judge the entire corrected set. Both repaired prints lost their B majorities. New reviewer contexts and layouts prevent attributing the entire change to the repairs. The second panel is a supplementary check, not a substitute for reporting the primary result.

The original protocol prevented a cropped balloon and restricted use of vermilion. Both constraints could suppress recognizable parts of B. Several reviewers cited the open horizon, hills and winding river when choosing A. A subsequent study could vary crop permissions while holding the setting fixed. These results do not establish that A is a universal default or invalidate the earlier viewer's report.

## Reproduce

Use Python 3.12, Pillow, librsvg and GdkPixbuf as in Authority 07. In this directory run

```sh
sha256sum -c frozen.sha256
python study.py /tmp/authority08 --original
python study.py --original
python study.py /tmp/authority08
python study.py
git diff --exit-code -- '*.csv'
```

[Design](protocol.md) · [Original scores](original/attribution.csv) · [Correction](correction.md) · [Corrected scores](attribution.csv) · [Measurements](measurements.csv)

Seeds 81–83 generate the original review sheets. Seeds 84–86 regenerate corrected ones. Reviewers 82 and 85 saw reversed labels. All agents used separate contexts and the same default model. No production or PCB changes.
