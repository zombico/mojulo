# Alpha 6E · Can an observer write its own lookers?

One fresh agent chose three measurable relationships and wrote the executable detectors in lookers.py. It saw the painting, Alpha 6C F, the 6D findings and the prior review. It did not see the new validation renders. See brief.md for its request. The parent implemented the separate 3D edits, measurements of agreement, operational safeguards and offline viewer. The original agent did not get test feedback. The camera and scene are familiar, the interventions unseen. These are purpose-built measures for one station.

## Frozen predictions and results

Before writing code, the agent proposed measuring projected rail gauge, illuminated paving area and the height of the upper band of warm settlement lights. It predicted more space between rails after an outward move, more amber area from a wider light and an increase in row number after lowering the upper houses. The code and validation plan were hashed before reading the holdout scores. The interventions deliberately address those proposed properties. Read protocol.md and results.json for the full design and the numbers.

| Looker | Painting | F | Small | Large | Reverse | 15 cm camera shift |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Projected rail spacing at row 960, px | 298 | 303 | 314 | 323 | 283 | 303 |
| Amber area in the paving crop, px² | 16,133 | 5,336 | 7,699 | 11,177 | 2,834 | 5,319 |
| Row of upper light peaks, px from top | 388 | 400 | 412 | 419 | 380 | 400 |

Every large edit produced a larger response in the predicted direction than its small counterpart, and every reverse edit reversed the sign. None of the other six targeted edits changed each looker's reading. The subjects are spatially separated, which favors specificity. Replaying F yielded identical RGB pixels. Running all seven previous 6D measures on the same regions at their existing thresholds fired on three of nine interventions. That comparison illustrates the different questions answered by general and specialized measures. Those thresholds were not tuned for this task.

## What can go wrong

The rail detector reports 265 px on blank input. Suppressing distant windows makes the settlement detector return its default row 480. A 4.3° camera turn with no edits returns 310 px, 4,168 px² and row 408. The post-test wrapper withholds unregistered views, flat crops and sparse peak evidence. It uses known capture metadata for registration. It cannot prove that an arbitrary feature is a rail, or that five maxima belong to different windows. Raw measurements remain available. Overlay locations are reconstructed from the frozen detector steps and checked against each reading.

Two treatments differ by 49 amber pixels despite different causes. A 45% wider horizontal footprint reaches 11,177 px². A 55% increase in the local illumination term reaches 11,128 px². The follow-up flags the less than 1% disagreement and compares the 6D brightness readings, 162.573 and 177.295, against 174.498 in the reference. The brighter treatment improves regional error but worsens full-frame error. It is a diagnostic outside the original menu. This specificity test and its appeal rule were added after observing the initial responses.

## Action boundary

The post-test rule in choose.py preserves the rail alignment. For the light and terrace it requires the feature gap, regional RGB mean absolute error and whole-frame RGB mean absolute error to decrease. Of eligible edits it chooses the smallest feature gap. Only the pool changes in the walk. Raising the town gets closer in light height and further away in regional RGB. Widening the first lamp footprint by 45% closes 54.1% of its area gap, changes regional error from 32.74 to 29.09 and changes frame error from 26.487 to 26.444. The trial reproduced the measured intervention byte for byte as RGB. It passed the two 6C routes and 2,230 sampled mesh checks with no step failures or holes. No user preference or other scene was tested. The parent branch stays intact.

The follow-up also maps the 6D notes to the three lookers by at least 70% region coverage. This yields seven spatial associations for three measurements. These are possible subscribers, not verified semantic dependencies. No new runtime authority is implied.

## Replay

Use the 6D dependencies, ImageMagick and the native reference.png and F0.png from the 6C replay. Set absolute THREE_BUILD and MOJULO_CHROMIUM if needed. Run bash with the absolute path to replay.sh in a clean directory containing those two files. The script generates the full-size renders, measurements, walks and offline HTML. Keep the hashes in frozen.sha256 for the recorded experiment. Existing scores are in results.json. The viewer offers original-resolution overlays, the camera and lighting challenges, and both live versions.
