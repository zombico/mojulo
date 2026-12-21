# Alpha 6C · Relief and light

This study tests whether material construction changes what illumination can reveal. A is the Alpha 6B scene. Its original capture matched the previous PNG byte for byte. B adds occlusion. C rebuilds the stone edges, sills, timber fastenings and paving without extra shadowing. D combines them. E restricts the work using an error budget. F is a follow-up chosen after observing A–E. It keeps E's geometry and adds the directional shadow map.

| Treatment | Frame error | Façade | Paving | Main triangles | Static depth maps |
| --- | ---: | ---: | ---: | ---: | ---: |
| A · 6B | 26.791 | 37.93 | 27.71 | 323092 | 0 |
| B · Shadows | 26.511 | 36.21 | 28.78 | 323092 | 3 |
| C · Relief | 26.783 | 36.54 | 29.07 | 328378 | 0 |
| D · Both | 26.551 | 35.03 | 30.19 | 328378 | 3 |
| E · Selective | 26.702 | 36.37 | 27.92 | 324470 | 1 |
| F · Selective plus sky | 26.487 | 35.02 | 28.78 | 324470 | 2 |

Lower mean absolute channel error is closer to the GenImg reference. Only the 1536 × 1024 original view has a target. The reference informed selection and evaluation. F narrowly wins on this frame, with 1,378 added triangles versus D's 5,286. Its façade score is effectively tied with D. C to D shows what the shadows reveal, with a façade improvement of 1.51 and a paving penalty of 1.12. The marginal full-frame gain of shadowing was smaller with relief than without it. These scores do not establish a universal preference or a positive interaction.

## Scope and evidence

The scope module admits four assemblies and three shadow sources. Altering the rail, camera or lamp power is outside its menu. This is a study-level allowlist, not a sandbox. Patches in page.mjs check the original code seams and preserve random draws. rank.py sums baseline absolute channel errors in four authored rectangles. E chooses the two largest sums and one associated map. This favors large regions. The selection chose façade and supports and missed the utility of the directional light. Permissions restrict edits, not every resulting pixel. Even unmodified slabs receive shadows.

decision.mjs replays the common-outcome idea from Authority 03 using the observed exact minima. With full-frame or façade fidelity as possible objectives, the original five require a B versus D choice. F resolves both by these numbers. If minimizing paving error is also a possible priority, review only F versus A. These are illustrative priorities chosen after measurement. No model wake, token saving or human preference was measured. F is an experimental candidate, not an automatic replacement for 6B.

## Implementation and checks

The original illumination pools, emissive glass and local darkening under the bench remain. The return of the stone surround projects beyond the fixed glazing. The renderer bakes two 1024² downward lamp projections and a 2048² directional projection when enabled, then samples depth with nine taps per map. Only the near station receives them. These are static, cone-limited approximations. Regenerate them if casters or lights move. Light sprites are unchanged. No reference pixels are used to draw the world.

The five inherited cameras and an additional side view of the window use the same poses in every treatment. All 36 views rendered. The valley-facing frame stayed pixel-identical. All six runs passed 2,230 mesh probes each on the two separate paths. See report.json for native RGB scores, uncompressed frame changes and traversal results. The probes do not certify complete collision.

The times.json samples are milliseconds at 768 × 512 on software Chromium, one warm-up then three frames with synchronous one-pixel readback. B was retimed after concurrent work affected its first run. F and other timings remain approximate. A's median was 989 ms, D's 1300 and F's 1294. The geometry savings did not establish a meaningful frame-time advantage over D. Timing omits static depth-map setup. The viewer renders live at 1152 × 768 and compares saved images offline.

## Replay

Use the Alpha 6B dependencies, including Pillow, NumPy and ImageMagick. In an empty output directory save reference.png from the viewer. Set absolute THREE_BUILD and MOJULO_CHROMIUM if needed. Run bash with the absolute path to replay.sh. This regenerates all inputs, renders, audit, timings, decision and offline viewer. Only measured reports and sources are tracked. The viewer exposes all six treatments live, a reference wipe and three-way crops. Choose Window for the additional close inspection.
