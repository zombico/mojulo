# Conceptual dipstick · Sol pilot

[Reusable evaluator and field notes](evaluator.md) · [Three-model comparison](comparison/README.md) · [Reliability](reliability/README.md)

29 December 2026 · [Trial inputs, calls and outputs](visits.json) · [Local runner](visit.py) · [3.3 workspace](../returning/README.md)

**Give Sol an identifiable project and describe the relationship that must survive the change.** In this sample it revised related parts together. A six-call edit left room for a recipe readback, with actual inspection of the delivered result left to the operator.

| Work | Fresh workspace | Independent return to a 3.3 workspace |
| --- | --- | --- |
| Spatial layout | 4 calls. A 42-block workshop opened offline and responded to W. Walk initially faces a corner with the edge of the bench visible. | 6 calls. All 16 bench and tabletop blocks moved 20 cm together. The window and kiln stayed put. A [keyboard route](approach.json) reached the approach at a constant eye height. |
| Measured solid | 6 calls. STL and editable OpenSCAD. The 100 × 60 × 20 mm mesh has a 94 × 54 × 17 mm cavity. | 6 calls. Only the length parameter changed, to 110 mm. Both STL files had 28 triangles with every edge shared twice. The 3 mm wall and base offsets remained. No physical print. |
| Quantitative graphic | 6 calls. After one mistaken pack invocation, Sol used the direct tool and exported the SVG. The 8, 5 and 12 bars measured 272, 170 and 408 units. | 6 calls. South changed from 5 to 7. Its width went from 210 to 294 units, and the value label moved 84 units. The SVG differed only at those two elements. |

The tray edit was repeated word for word in a copy with a second plausible tray. Sol inspected both and asked which one to lengthen after three calls. In a separate one-tray copy that already met the requested dimensions it stopped after two calls. Both workspaces had unchanged saved designs. This pair distinguishes choosing a target from knowing how to model a tray.

## Conditions

Eight fresh GPT-6.2 Sol sessions at medium effort used the same F06C source overlay and the same bare CLI orientation. Each had up to six CLI invocations including mistakes and help. Setup and orientation were free. Returned output was capped at 12,000 characters per call. These are call counts. Token costs and time were not matched. Agents could use the runner only, with isolation partly by instruction. No participant saw expected results or the others' sessions.

Slots 1–3 started empty. Slots 4–7 each inherited their own copy of the same four 3.3 projects, independently of slots 1–3. Slot 8 added a 120 mm copy of the original tray named Parts tray • B under tray_b using 3.3. For a replay put the installed kit under kit/studio beside visit.py, and copy the old home to visits/N/state for each inherited visit. Use python3 visit.py N for orientation then append the logged CLI arguments. Reset the directory between independent runs.

## Evidence and limits

The operator inspected the persisted manifests and the actual files after each session. Chromium played the new and revised rooms offline. The edited room matched the F06D operator export byte for byte. The route check used the first room from [the F06C keyboard probe](../front-doors/kiln.py). Mesh coordinates and paired edges were read directly. Both SVGs were rendered and inspected. Every delivered manifest matched the stored one. Non-target projects retained their original manifests.

The strongest evidence concerns bounded edits. Ask for a separate first-person view check when presentation matters. The orientation directly describes walkable blocks and tells the agent to inspect and disambiguate existing work. This pilot measures how Sol uses that help. One visit per condition leaves reliability, independent discovery without guidance, visual polish, larger projects and performance against other models open.
