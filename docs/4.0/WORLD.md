# One world within a work

[Baseline](MOJULO-4.md) · [Evidence](EVIDENCE.md)

## Follow a change from intent to observation

A station wall has a shared joint. The creator moves it. Keep the neighboring stones identifiable, preserve the opening and derive both the elevation and the visible faces from the updated layout. A texture alone cannot answer which stone changed. The [masonry study](../world-masonry/README.md) stores the layout in JSON and embeds it in the SVG. Bare SVG paths cannot reconstruct the layout.

For a managed revision, identify the base, affected objects, inherited constraints and proposed delta. Evaluate the combined result before publication. Recheck stale proposals against the current revision. On rejection preserve the previous world and report the reason. Store the accepted revision and the observations that motivated it.

## Choose what must be realized

| Question at the railway cutting | Representation | What must survive |
| --- | --- | --- |
| Does the distant station still read quietly? | Coarse face and broad pigment | Massing, band placement and visual hierarchy |
| Does a band turn around the bend? | Directional shading, with geometry where parallax matters | Continuity across patch boundaries |
| Can the observer approach the seam? | Local displacement | Agreement with the contact surface within a declared tolerance |
| Where does an object touch rock? | Query the authoritative surface regardless of camera | Stable contact across visible detail changes |

Sky supplies the intended reading. Earth supplies shared material and surface relationships. The observer determines which differences matter for this use. A newly important physical feature needs a world edit before other systems depend on it. Visual grain can remain a depiction choice.

Compare selective work with a fuller reference. Record local error as well as whole-frame error, cost and contact. Inspect the transition in both directions. In the [cutting](../world-alpha6f/README.md), the quiet station view needed far fewer triangles, while the seam used the full local surface. The distances, 2.5D field and material choices belong to that scene.

The same question applies to reasoning. Reuse decisions whose inputs and governing scope still hold. Invalidate affected dependencies on change. Verify selective results against a full evaluation on a fixed case before relying on reuse. An unobserved fact stays unknown until supported.
