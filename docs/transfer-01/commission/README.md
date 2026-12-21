# The Last Orange • transfer pilot

Open the HTML inside each folder directly. Branch1 and branch2 are the original and revised Mojulo Freestyle exhibit. Control1 and control2 are the equivalent unaided deliveries. Folder names are lowercase. The files preserve the submissions without corrections. See protocol.md for the brief and preselected checks.

Both makers used a single illustration and camera change, protected the fruit and preserved the slider across views. The control offers a clearer exterior silhouette. The branch maker left an embedded design note separating the brief from discretionary choices and specifying a review procedure. Its seeded lit and shaded passes redraw the same material forms under one aperture. The control positions an SVG shaft and bench patch with the roof control. Both makers performed checks, neither delivered a repeatable automated acceptance test. The branch maker reported using orientation and Freestyle. This tests access to guidance, not a requirement to use runtime modules.

## Change and preservation

At 25% opening the horizontal centre of brightening in the sampled bench strip moved from 317 to 969 px for the branch and 469 to 811 px for the control. Both reversed the motion. Both retained their own initial slider values (57 and 62), greenhouse view and exact closed fruit crop. Both changed the fully open light. The branch mirrored the projected bands along with the mechanism, reversing their slope despite the fixed sunset. The control moved its whole light footprint at full opening. The creator did not explicitly demand pixel equality, so treat endpoint differences as diagnostics. Roof hardware can reasonably move. The more revealing question is whether changing the motor should move the sun.

## Recheck

Use Python 3 with playwright, numpy and Pillow. Install Playwright Chromium or set CHROMIUM to your executable. From this directory run each command.

    for name in branch1 branch2 control1 control2; do bash run.sh "$name"; done
    python compare.py

The test used offline Chromium at 1280 × 840 with reduced motion. The probe checks state through both view changes and records errors and network requests. All four runs finished without either. In metrics.txt each row gives percent opening, count of pixels brighter than the closed image by over 12 mean RGB levels in rows 600–649 and their mean horizontal coordinate in pixels. This strip samples bench and objects, not a semantic mask. Repeat compares full opening before and after a view round trip. Changed pixels compare the entire viewport across revisions. Rendering differences across machines are possible. No aesthetic threshold is implied.

The observed difference is consistent with transfer of authorship habits. A single pair cannot identify a causal effect. The agents made the edits with their own history. A stronger test would use fresh successors with only the source and edit request, varying access to the branch separately.
