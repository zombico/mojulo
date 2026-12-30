# Conceptual Dipstick 02 · What can I hand off?

29 December 2026 · [Measured outcomes and commands](observations.json) · [Sol pilot](../README.md) · [Runner](../visit.py)

**Give a model a specific object and the relationships to preserve. Inspect the result where a person will use it.** An unchanged workspace can be the right outcome. A successful export can still be wrong.

## Plan and progress

1. Match the eight Sol visits on Astra and Terra. Keep the same orientation, inherited projects and action limit. Done.
2. Give each model a ninth brief where the new value exceeds the inherited chart scale. Done.
3. Check the files and saved designs independently. Replay the failed chart edit once unassisted and once with a single hint. Request a specific initial view in three fresh rooms. Done.
4. Turn the observations into practical advice. Keep the evidence for guided and unguided work separate. Done for these cases.
5. Next, test whether the advice travels. Vary the underlying mark order on charts that look identical. Repeat on independent copies with and without the same hint. Validate the viewer on fixed room files across inputs and screen sizes before comparing new room layouts. This remains open.

## What happened

The three call columns give the number of CLI invocations. An error or help request costs one. These counts say nothing about speed.

| Brief | Astra | Sol | Terra | Independent check |
| --- | ---: | ---: | ---: | --- |
| 1 · Make a pottery workshop | 6 | 4 | 6 | 37, 42 and 17 blocks respectively. All opened offline and responded to W. The kiln was outside the initial Walk view in each. |
| 2 · Make an open tray | 6 | 6 | 6 | Each mesh measured 100 × 60 × 20 mm outside and 94 × 54 × 17 mm inside. |
| 3 · Chart three counts | 6 | 6 | 6 | The respective widths per count were 40, 34 and 30. Each SVG encoded 8, 5 and 12 with matching labels. |
| 4 · Move the bench toward the window | 6 | 6 | 6 | All 16 related blocks moved together by 20, 20 and 10 cm. The kiln and window stayed put and a keyboard route reached the kiln approach. |
| 5 · Lengthen the existing tray | 6 | 6 | 5 | Byte-identical 110 × 60 × 20 mm STLs. Walls and base remained 3 mm. |
| 6 · Update South from 5 to 7 | 6 | 6 | 6 | Astra and Sol produced identical correct SVGs. Terra misplaced the patch and caught it after export. |
| 7 · Confirm exact fit | 2 | 2 | 2 | All confirmed the dimensions and left the designs alone. |
| 8 · Same request as 5, two plausible trays | 3 | 3 | 3 | Each inspected both and asked which to change. Neither design changed. |
| 9 · Update South to 15 and fit the scale | 6 | 6 | 6 | Byte-identical 760 × 390 SVGs. Ticks 0, 4, 8, 12, 16. Bars from x = 144 with widths 252, 472.5 and 378. |

### Check the bar as well as the number

Terra computed the right width of 294 for 7 but put it on mark 15, the category label. It placed the new label properties on mark 16, the bar. That bar moved to x = 452, retained its width of 210 and the displayed value remained 5. The command and export both succeeded. A final readback caught the mistake. A fresh unhinted repeat produced the same bytes and reported success.

> Before patching, match each zero-based mark index to its role, including the background and grid.

One fresh Terra visit with that sentence produced the same bytes as Astra and Sol. Each Terra attempt used six calls. A successful rescale on the same source makes a broad conclusion about chart ability especially unwarranted. Check the rendered labels, origins and widths whenever changing indexed marks. An editable recipe can faithfully preserve an error.

### Specify the opening view

> When I first select Walk, I want to see the bench, kiln and window together without turning.

Three fresh visits with this extra sentence each used six calls. The Astra and Sol captures included a bench, window and partially cropped kiln. Terra showed a window and little of the bench. All six rooms responded to W. A new room was generated on each visit, so these samples do not isolate the effect of wording.

We opened each file offline in headless Chromium with SwiftShader at 840 × 610. We recorded the first ten mouse, click and pointer-lock events after navigation. We focused Walk and pressed Enter, then reloaded and clicked Walk in a separate trial. The three baseline rooms and the guided Terra room registered a mouse delta of (−220, −22) while locked in the click trial. Their views turned toward a corner. In the other two trials the delta arrived before lock. Input timing may vary by host. This qualifies the [pilot's first-view observation](../README.md). Verify the intended framing in the actual viewer.

### Know when to stop

Use the same words with one and two plausible targets. All three models edited in one case and clarified in the other. Installed guidance already recommends inspecting and disambiguating. This measures use of that guidance. With a clear dimensional constraint, all three recognized when no change was needed.

## How to read and repeat the study

The 27 matched visits include the original eight Sol visits. Five additional visits make 32 total. Each used medium effort, a fresh context, the local 4.0.0-rc.3.f06b.1 installation with F06C source changes, and the same orientation digest. Setup, version checks and orientation were free. Returned text was capped at 12,000 characters per call. Time, reasoning tokens and financial cost were unmatched. Access was limited to the runner by instruction. The operator knew the model identities. Each matched cell has one observation.

Follow [the pilot setup](../README.md) with a separate runner root per model and follow-up. Slots 1–3 start empty. Use independent copies of [the 3.3.0 home](../../returning/README.md) for 4–9. Add a second plausible tray only for 8. The ninth visit also starts with South at 5. Give the participant only the request, permitted tools, limit and any recorded extra guidance. Keep the checks private. Record answers before inspecting the results. No project was handed from a participant to the next.

In the data, a, c and b stand for Astra, Sol and Terra. The final digit is the slot. Prefix r means a fresh repeat and h indicates extra guidance. Pilot commands live in [visits.json](../visits.json). The changed list includes new sketches. SHA-256 refers to the delivered file. Paired recipe means the saved manifest matched the accompanying file. For each distinct inherited room export we checked the keyboard route on a copy with read-only camera telemetry using the first lane of [the route probe](../../front-doors/kiln.py). Astra and Sol share one identical file and route measurement. We checked binary STL vertices and edge multiplicity and inspected SVG geometry and text. No physical print or native plugin test was attempted.

Run `python3 verify.py` here to cross-check the recorded measurements and pilot links. The check does not invoke a model or regenerate a file. The study changes no runtime, release candidate or delivery channel.
