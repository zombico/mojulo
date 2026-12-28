# Advanced Virtual GPU 01 · Reviewing deferred detail

Based on 1228-consolidation at 803691ef, alpha.52. This opt-in CPU experiment adapts the Reconstruction 14 question of when to relax vigilance. It does not reproduce that study. No renderer defaults, package exports or world state change.

Run `node research/virtual-gpu-1228/check.mjs` from the repository root using Node 24.

## Contract for parallel sessions

```js
import {detailReview} from './world/render/detail-review.mjs'
const review = detailReview() // one per viewer, outside the draw loop
// Inside the loop, use retainedCPU().draw with a persistent renderer
const view = renderer.draw(frame, materials, {coverage:true, gas:detailGas})
const result = review(view, {epoch, gas:reviewGas, sample})
```

Use a finite numeric detailGas to produce meritMap. Only value 3 (deferred) is eligible. Supply an independent synchronous sample(pixelIndex) returning packed 0xRRGGBB for the current visible point. Index is y*w+x. Return result.rgb for display only. It copies the resident RGB rows including their leading filter bytes. Keep the original view for future renderer work. No colour, depth or visibility history crosses frames here.

Change epoch on cuts, world or material revisions and viewer changes. Resize resets automatically. Within an epoch risk follows screen tiles, so camera motion may waste checks. Never let risk certify visibility or change simulation. Failed samples throw before review state commits. Sampler side effects are the caller's responsibility.

## Decision rule

For G positive integer checks, reserve up to ceil(G/8) probes. Rotate one across eligible addresses and distribute the others across linear screen intervals. A continuously eligible pixel receives a probe within w*h positive-budget calls at fixed epoch and size. In each 8 by 8 tile keep a counter initially zero. Maximum absolute RGB channel error above 4 replaces only the checked pixel and sets the counter to four. Each agreement subtracts one down to zero. Spend remaining checks on untested deferred pixels in tiles with positive counters. Stop when none remain. No pixel is sampled twice per call. The thresholds are provisional.

## Evidence and limits

The test creates a Shrine world, renders a 1200 by 620 view at zero initial detail gas using a zero-filled Stillwater input and compares against cpuFrame. Of 398,488 deferred pixels, the frame had 386,400 pixels above tolerance. With 512 reference lookups, review repaired 508 versus 500 from evenly spaced eligible indices. 385,892 errors remained. The original single probe stopped after one agreement. The distributed probes address that failure. Synthetic checks cover recovery, renewed error, resets, fairness, padding, invalid samples and caps.

This is a high-error fixture. The small difference cannot establish general quality gains. Gas counts sample calls only. The full reference is precomputed for testing. A frame copy and scans can cost O(w*h) even at low gas. Existing merit gas buys surface squares, so adding the two budgets would misstate cost.

Next independent contribution is a current-point sampler from the fused visibility pass. Compare it to cpuFrame before measuring cost. Another session can test moving cameras, sparse local errors and light changes against uniform sampling at matched calls. Hardware timing and a WebGPU implementation remain open.

## 1228b additions

- [Dormancy](dormancy) tests conditional mesh generation, including reflection-only houses. The four cameras share the pool for one moment.
- [Atlas](atlas) retains parent identity through scale changes, removal and restoration. Only the small visual inputs are stored. The terrain and SQLite working set can be regenerated.
- [Earth 05](earth-05) includes the Earth 01–04 surface, near field and relief code and a CPU reference. The [shared planner](../../world/render/surface-budget.mjs) accepts three losses per patch and returns mode choices under an explicit page limit. Reset its previous modes at a cut. Omit exact spending when some patches have no visible benefit.
- [Digital Sand 03](sand) and [04](contact) preserve history and account for transfers independently of a viewer. These are separate experiments.
- [Earth 06](earth-06) tests reuse of the evidence for each choice when checking has a cost. Run the audit before adopting a price. The Survey keeps a previous mode for stability but refreshes the inputs each frame.
