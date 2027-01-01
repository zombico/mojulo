# 1231 × 14 · The Discernment of Matter

31 December 2026 · [Programme](../../../docs/4.0/1231.md) · [Measured rooms](results.json) · [Installed visits and player](visits.json)

**Pixel hypothesis.** A creator can discover that the press hides the point they want to see on a workbench before paying for room preparation. The recipe, the actual kit faces and the eye position are sufficient to make a limited prediction.

**Big 3D outcome.** The press can fit and still obscure both the workbench and the chest. Another placement looks plausible while cutting into masonry. One geometric question cannot stand in for the other. The player export moves the original press 40 cm inward on a copy. It keeps the original finish choices from 10. The seven comparisons use a separate explicit-finish control.

## What changed

The existing CLI and MCP preview calls return a disposable room review alongside the pin. The installed core supplies the prop faces and lamp capacity. No agent, renderer, canvas, scene compiler, database write or game turn is needed for the review itself. Binding still validates the original pin. The world and exported player do not carry a review or require model calls. Existing stage admission and historical replay remain unchanged. These warnings leave the decision with the creator.

The first profile handles bounded single-room, gen-7 Gothic night stages. The 250 mm inset is a measured profile assumption. Verify it again if the emitter changes. Earlier shelf and crate rooms can be reviewed but remain studio-only. Missing core, unsupported camera or unknown profile returns unknown. The review has no rule for taste or physical substance. See [usage](../../../packages/world-runtime/USAGE.md).

## Correction to 10

The previous boundary check compared 5.975 m with the nominal 6 m. In the compiled wall mesh the interior face is at 5.75025 m. Decoding the press gives 5.97541 m at x = 5.48 and 5.57541 m at x = 5.08. Both signed clearances agree within 1 mm with the simple plan. The old compiler guard still handles gross bounds errors. This additional check warns about the interior lining without invalidating saved workshops.

Of the four archived steps from 09 (CLI and MCP at calls 4 and 6), all four gave wall warnings. The later MCP press crossed the inner wall by 530 mm and the ceiling by 100 mm. The deliberately oversized example from 10 also raised an overlap against the bench. These are retrospective controls.

## Matched observations

Each variant starts from the same three pieces, camera and fixed clock. The control moves the press, specifies oak, steel and oak and keeps both authored lamp colours. Each contrast changes only its named factor. The blocked placement also changes press scale from 0.45 to 0.56. All pixel counts compare RGB against the control at 840 × 585 in the review camera. A count says nothing about artistic quality.

| Variant | Prediction before preparation | Independent observation | Changed pixels |
| --- | --- | --- | ---: |
| Control | No findings | All three rays hit the intended groups | 0 |
| Wall | 225 mm overlap | Decoded geometry confirms it | 44,082 |
| Sightline | In bounds, blocks two targets | All three rays hit the press | 393,977 |
| Kit | Three unassigned finishes | All three groups have slate tiles | 63,357 |
| Palette | Key hue may change | Emitted key has equal RGB channels | 491,034 |
| Range | No prop bounds within either radius | Both emitted radii are 0.32 m and surfaces remain visible | 491,033 |
| Capacity | Six lamps compete for four slots | Active indices 4, 3, 5, 1 exclude the orange key | 352,826 |

The checker projects a large face centre and traces the corresponding pixel centre through axis-aligned furniture planes. The replay takes the predicted coordinates, then queries the compiled Three.js scene independently. There were 42 agreements in 7 rooms × 2 cameras × 3 props. These are repeated observations of related geometry. The review-camera screenshot also matched the framebuffer RGB at every sampled point. Each results row lists points as x, y, observed owner, red, green, blue in prop order. A single ray cannot certify full visibility. Trim, the room shell and actors are omitted from the prediction. Box overlap is conservative. Range ignores shadow, ambient light and occlusion. Unspecified or nonpositive light parameters suppress the range conclusion. Live slot assignment excludes baked contributions.

## Cost and reach

The first preview including lazy kit loading took 115.37 ms. The median of seven per-room medians was 1.042 ms over 31 warm previews per room. Median separate stage preparation was 9.444 s across seven single preparations. The latter includes process and asset work. These timings came from one shared environment. They do not measure FPS, net time saved or Mac hardware. Every room was compiled for verification.

Two scripted visits through one private offline install exercised create, preview, edit one coordinate, preview, bind and inspect. Each preview traced one review, three kit geometry calls and zero stage compiles or scene emissions. The same digest was saved through CLI and packed stdio MCP. Both ended at revision 1, tick 0, gas 24. With fresh processes and coverage, preview calls took 7.6–19.7 s end to end. There was no matched transport baseline. Keep the work in preview and avoid an extra round trip. Fresh-agent discovery remains for 16.

The separate corrected player passed motion, pixel inspection, two relights and reopening offline. Motion changed 41,360 pixels. Relighting uploaded zero pose bytes. Reopening reproduced the relit image exactly.

## Replay

Use Node 24 at the repository root. The full run requires the usual core build dependencies, Playwright, Pillow and Chromium configured via MOJULO_CHROMIUM. Keep outputs outside the checkout.

```sh
D=research/1231/14
out=$(mktemp -d)
node "$D/check.mjs"
node "$D/measure.mjs" "$out"
python "$D/views.py" "$out"
node "$D/verify.mjs" "$out"
node "$D/report.mjs" "$out" "$out/comparison.html"
```

The offline report embeds captured frames and the same review function with precomputed furniture faces for two fixed scales. The plan translates them locally. The photographs stay at their measured placements.

For the private candidate, follow 09 with candidate.py and the original kit. Use the 11 go.py and coverage04.py runner, the installed studio and a disposable copy of the 09 slot 7 state under seed. Run visit.py with unused odd and even slots. For the player run player.mjs with the 10 finished world, 05 motion JSON and a fresh play directory. Run the 10 offline.py test with the relocated press sample at (648, 268) instead of (699, 268). Use receipts.py with the run directory and two slot numbers to reduce those logs. Private state, instrumented HTML and dependencies stay outside Git.
