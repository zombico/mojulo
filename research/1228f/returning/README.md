# F06D · The Returning Creator

29 December 2026 · [Goal progress](../../../docs/4.0/1228f.md) · [Recorded file and frame hashes](evidence.json)

**Four projects made by the published 3.3.0 CLI reopened and remained editable in the 4.0 candidate.** We copied a closed local home including its database sidecars and files. The four references, titles, creation versions and complete manifests matched on first read. The recipe writer version changed. A second copy reopened with 3.3.0 and matched all four original recipe files. The old installation and its home stayed separate.

| Project | Before the edit | Edit on the 4.0 copy |
| --- | --- | --- |
| Parts tray | Identical binary STL | Changed length from 100 to 110 mm. Mesh bounds confirmed width 60 and height 20 mm. |
| Regional chart | Identical SVG using the 3.3 stored-sketch renderer and the 4.0 CLI | Recoloured South. One SVG element changed. The recipe gained expansion metadata and source indices for its 21 marks. |
| Cedar Cottage | Identical GLB | Disabled windows. Blender 4.3.2 imported both versions with 13,290 and 12,152 polygons respectively. |
| Slip & Cobalt | Same opening image. Different HTML and Walk entry | Translated 16 bench and tabletop blocks by 20 cm. The overview changed and W moved the viewer offline. |

The workshop's explicit walk flag previously put the viewer beside the furniture. [F06C](../front-doors/README.md) restores the entry at (0, −2, 1.7) m. Chromium 143 with SwiftShader at 840 × 610 opened the three files offline. The two pre-edit overview frames were byte-identical. Selecting Walk changed the initial viewpoint between versions. In all three files consecutive idle frames matched and holding W changed the frame without a page error.

## Boundaries

These are newly made 3.3 fixtures. The earlier workshop did not accept block paint, so its source is unpainted. The 3.3 CLI could store the chart but its model export tool limited SVG to CAD. [chart.mjs](chart.mjs) uses the 3.3 package's diagram renderer to establish its baseline. Neither difference calls for a conversion of these saved projects.

This checks local data compatibility on Linux x64 with Node 24.24.0 and OpenSCAD. The candidate was the F06B kit with the four [F06C source changes](https://github.com/zombico/mojulo/commit/cd4b1dff5df9df8192613bcc61f9f823be1293ed) installed locally. It still prints 4.0.0-rc.3.f06b.1. Plugin delivery, an in-place installer update, downgraded writes, long-lived databases, uploaded assets and game saves have no coverage here. No migration code was added.

## Replay

Run [check.py](check.py) with Python 3 and three arguments. Supply the path to the published 3.3.0 npm executable, the path to the candidate executable and a new output directory. Use the installed node_modules/.bin/mojulo files directly so the harness can choose isolated homes. The test uses the [same creation inputs](cases.json), captures both baselines and checks the edited recipes, geometry and exports. It ran from scratch a second time. The Chromium and Blender observations above were made separately.
