# Bellwater Cut · S19

Open Sky-S19.html offline on a WebGL2 desktop browser. Switch S18 / S19 or press B to compare at a fixed camera. Try Falls, Bridge, Reverse and Under arch. Reference displays the original S17 clay. Orbit, walk and fly share the scene. Tour follows the market route. Lower trail starts across the bridge. Drag to take control. WASD moves, Shift speeds up, F switches flight, Q and E change flight height and R resets.

The S18 comparison changes the displayed mesh. Navigation remains on S19. The Rain panel compares changes relative to S18 and includes the rejected overhang as a map only. The map shows the dominant direction of change per quarter-metre plan bin across elevations. Counts use individual surface samples.

## Decisions

| Visible problem | Authored choice | Repeated by code | Physical consequence |
|---|---|---|---|
| Cliff resembled stacked blocks | Place an undercut above the stalls and leave a strip of sky along the water | Carry a fractured profile through uneven beds and taper exposed lips | Overhead coverage changes even when the floor is untouched |
| Fall resembled pipes | Choose two ledges and where the sheet breaks | Sweep a spreading, folded sheet along two curves with narrow side streams | Static form only. No flow, spray or splash calculation |
| Maple resembled a radial stand | Lean the trunk and stagger crown heights around the planter | Taper branches along curved axes. Attach foliage clusters to tips | Branches and coarse canopy intercept rain. Fine leaf fans stay visual |
| Abutments met the river abruptly | Place broken stone aprons along supporting walls | Vary block size and offset within chosen bands | Leaves the lower walk clear |

The guidance I would reuse is to draw the intended opening in the sky as deliberately as the occupied area on the floor. A rock edge high above a market aisle can undo a decision about that aisle. Preserve large deliberate gaps when refining the silhouette. Compare spatial changes in shelter as well as totals.

## Independent checks

All 117 receiving panels retained their positions, dimensions, materials and local axes. Two independent dry starts used the D09 headless surface owner. The comparison pairs identical receiver IDs and verified frames across snapshots. Revision keys are distinct. This is an exposure study, with no attempt to transfer S18 water history.

| Market floor | Exposed samples out of 258,400 | Fraction |
|---|---:|---:|
| S18 | 72,786 | 28.2% |
| Deep lip | 5,164 | 2.0% |
| S19 | 76,664 | 29.7% |

Across the complete scene 24,636 samples gained shelter and 28,916 became exposed. The plaza alone gained shelter at 12,016 points and lost it at 11,521. Aggregate counts would conceal the redistribution. The three old probes still read 0 mm in the market, 1 mm on the plaza and 0 mm below the arch after one 20 s pulse.

The vertical subset has 28,346 patches versus 165,784 full physical patches. All 1,023,615 vertical receiver samples matched in a separate comparison. Use the subset only for vertical rain. Triangle margins act as occluders. The stored access is a point sample and coarse leaves act as solid shelter. Wind, runoff, diffuse illumination and water motion are outside this test.

Both walks passed forward and backward over 5,690 sampled steps with the S18 movement rules. The 67.07 m tower route has 3.90 m minimum sampled centre clearance. The 32.16 m lower route has 3.36 m. The risers reach 0.18 m. The test is limited to these paths and sampled body offsets. The first edited cliff intruded into the tower landing and was pulled back before the final tests. Inspection lighting is unchanged, with no Sand or added material passes. Faceting and repetition remain visible in the rock and water. No frame-rate target was tested.

## Replay

The kit includes the original S18 scene source, S19 source and rejected deep.js test, the S18 rain control, a frozen D09 runtime subset, the S17 clay and Mandala, results and the two S19 physical exports. With Python 3 and Node 24 run these from the extracted directory.

1. Run python3 build.py to create the viewer and model.
2. Run node verify.mjs, then node rain.mjs.
3. Run node compare.mjs, then node earth.mjs and node delta.mjs.
4. Run python3 build.py again to embed refreshed results. Optional python3 check.py uses Python Playwright with CHROMIUM_PATH set to a Chromium executable.

To reproduce the rejected variant, in a separate copy substitute deep.js for world.js before steps 1–3. The original Deep-lip.json records that variant’s delta. The numbered surface keys are snapshot-local, so never load the rejected branch as another edit under the same revision.
