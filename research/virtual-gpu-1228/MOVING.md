# Advanced Virtual GPU 03 × SATI · The Moving Witness

A previous observation can propose today's colour. The current world can disqualify a proposal before any new shading. The Independent Witness can then check specific survivors.

## Integration

```js
import {rememberView,moveView,auditView} from './world/render/moving-witness.mjs'

const history=rememberView(oldFrame,oldPixels,materialRevision)
const prediction=moveView(history,newFrame,materialRevision)
const audit=auditView(prediction,materials,64,'motion',0)
```

Provide full-detail CPU pixels (w, h and filter-prefixed RGB rows) from exactly oldFrame. Use a non-null stable epoch and change it for material field, shader, workload or world identity changes. Keep newFrame immutable. The module rejects missing or duplicate surface addresses. It compares face geometry, surface, group, fill, ambient, shadows and Ember data by value. Changed faces lose all prior samples, even where the change has no effect. A changed epoch rejects everything.

History holds world positions, face identity and colour for old geometry only. This implementation replays old visibility once to obtain positions. Forward projection assigns each surviving point to one current pixel. The nearest point wins. Prediction owner zero means unknown, including sky. Otherwise owner minus one indexes the current faces and color holds proposed RGB24. Do not present missing pixels as black or treat unchecked proposals as verified. Audit returns the checked failures and their current colours. It does not fill gaps, propagate repairs or advance history.

## Independent checks

A failure means a different current visible owner, including sky, or an absolute difference above four in any RGB8 channel. Four is an experimental tolerance. Same-face depth differences are not independently classified. Exact requires both same owner and identical RGB.

Uniform selects one prediction per equal population interval in scan order. Risk chooses among up to eight alternatives in each interval using subpixel displacement, neighbouring colour changes and ownership boundaries. Motion reserves half the checks, rounded up, for predicted pixels within projected rectangles of new or moved faces. Remaining checks use risk elsewhere. Spare capacity transfers between groups. Without two nonempty groups it uses risk everywhere. Near-plane crossings conservatively use the whole view. Bounds alone never prove an occlusion.

Run `node research/virtual-gpu-1228/moving.mjs` with Node 24. Each line reports one 1200 × 620 pair. Each policy runs at 1, 4, 16, 64, 256 and 512 probes for 16 deterministic starting offsets. The arrays count offsets detecting at least one failure. Budgets are separately stratified, so samples are not nested. The 512 suffix gives mean failed probes and distinct failing 16 × 16 tiles found. All probes run before the current full render. Replay asserts agreement with the offline oracle for every selected set. These offsets are sensitivity tests, not independent random trials.

## Evidence

Percentages divide valid predictions by all current geometry pixels, excluding sky and counting missing geometry against reuse. Last two columns show motion offsets detecting any failure out of 16.

| Change | Exact | Within 4 | 16 probes | 64 probes |
|---|---:|---:|---:|---:|
| Still | 100% | 100% | 0 | 0 |
| Yaw 0.05° | 76.12% | 95.86% | 16 | 16 |
| Yaw 2° | 53.16% | 88.35% | 16 | 16 |
| Yaw 20° | 20.86% | 45.89% | 15 | 16 |
| Sun change | 0% | 0% | 0 | 0 |
| Walk | 26.97% | 31.13% | 16 | 16 |
| Slide | 36.42% | 36.42% | 16 | 16 |
| Slide and yaw 2° | 28.34% | 32.80% | 16 | 16 |
| Post-slide yaw 2°, plain | 57.53% | 89.18% | 16 | 16 |
| Same motion, patterned field | 50.12% | 71.33% | 16 | 16 |

Still had no errors. Sun invalidated all predictions and spent no probes. All except the final row use a zero-filled Stillwater field. Each pair starts from a full prior render. No accumulated drift was tested.

At 2° yaw the 631,115 proposals included 35,365 failures, 4,431 from owner mismatch. Motion at 512 probes located 64.75 of 1,913 affected tiles on average versus 27.94 for uniform. With a stationary camera and sliding cargo, the old edge heuristic located only 3.81 of 27 affected tiles versus 5.63 uniform. Adding motion bounds after observing that failure raised the result to 24.06. This is in-sample tuning. The combined slide and yaw case found 49.56 of 827 tiles. Detection is much cheaper than localization.

Costs outside probe gas include old visibility capture, per-pixel storage, a full reprojection and neighbourhood scan, face comparisons, changed bounds checks and witness preparation. No current raster is needed for prediction or auditing. These experiments establish neither a frame-time improvement nor a universal minimum budget. The next question is how much a detected contradiction should invalidate around itself without discarding correct history.
