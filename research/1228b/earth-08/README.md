# Earth 08 × Digital Sand   /   The History of a Place

Can a viewer read a ground-level scene without the boot or a cleared path? The control and treatment share the same seeds, terrain, initial rocks, initial plant placement, light, breeze and camera trajectory. The switch in history() admits a sequence of events on the right. Both sides move through the same five-second approach. The event happened before the shot. Neither film is a time-lapse.

## The six experiments

| Start | History | What controls placement | What was chosen by the artist |
|---|---|---|---|
| 0 s | A fallen limb | An obstacle stops the branch. Raised wood and stones catch litter. | Release position, branch shape, extra leaves on its far side and bracket fungus candidates |
| 5 s | Canyon rain | A connected search follows locally low terrain with a valley bias. The channel loses height and collects stones at its margins. | Source, valley curve, width, cut profile and discharge direction |
| 10 s | Wind change | A scan from the left records how much each cell lies below the declining shelter of upstream relief. Ripples diminish, sand gathers and dry stems lodge in the wake. | Wind direction, ripple frequency, initial stones and wake decay |
| 15 s | Retreating tide | A higher water threshold gives a strandline on the pre-event beach. Shells, wrack, driftwood and a damp band follow that line. | High-water level, shell sizes and the offsets for the large shell and forked branch |
| 20 s | Drying flood silt | A flood level sets sediment thickness. Drying exposes cellular cracks while wetter cells admit sedges. | Flood height, crack scale and plant density |
| 25 s | Colonization | Exposed stone edges shelter adjacent ash. Local shelter and a seed field admit moss, grass and tiny flowers. | Rock anchors, shelter radii, palette and plant form |

All six are authored procedural reconstructions on new 4.2 m square patches at 1.5625 mm grid pitch. The film revisits the same terrain families as Earth 07. It makes no claim of atlas coordinate continuity, equal gas, autonomous composition or physical calibration. The height field cannot reproduce true overhangs. Moisture, sediment, shadowing, ripples, growth and decay are illustrative. The placement rules do not conserve transported mass. The light and camera are composed for each shot. The before and after pair uses identical framing.

## Reproduce

On Linux with GCC C++17, OpenMP, FFmpeg, libx264 and DejaVu fonts, run these in the extracted directory.

1. Run `bash shoot.sh` for the two 900-frame takes. The renderer uses the adapted Earth 07 terrain projection, texture functions, shading, grass and lens. Footstep generation and walking-line placement were removed.
2. Run `bash compare.sh` to assemble Earth-08-Comparison.mp4, Earth-08-History.mp4 and Earth-08-Plate.jpg. The plate pairs wide and close shots of each aftermath.
3. Run `bash audit.sh` to reproduce audit.csv. It rebuilds the initial terrain independently and checks that every starting height, wetness and albedo sample matches. It measures the area with more than 1 mm of elevation change before water shading, wetness increases above 0.01, and additional grass blades. The pixel test uses the full 960 × 540 image 83% into each shot, counting pixels with a difference of at least eight RGB levels in any channel. It checks for a visible effect and does not score beauty or causal accuracy.

Event counters A and B are diagnostics local to each rule. For the fjord they count placed leaf calls and successful tufts including the shared base. For the canyon they count strongly cut cells and stone calls. For the dune they count sheltered cells and stem calls. For the beach they count wetting candidates and strandline scatter calls. For the floodplain they count cracked cells and total successful tufts. For the caldera they count colony seeds and the sum of tuft and flowering calls. Object calls can be occluded and do not measure the number of visible objects.
