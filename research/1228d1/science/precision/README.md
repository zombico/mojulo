# The Price of Precision

Take the eight [Science Studio rulers](../rulers/README.md). Give each measurement an allowed error. A rendering agent has to decide which plots deserve the next block of pixels.

## Try the experiment

From the repository root, build the offline lab and open it in a browser. Node 24 is sufficient.

```sh
node research/1228d1/science/precision/build.mjs Price-of-Precision.html
node docs/4.0/check.mjs --1228d1
```

Choose **Reservoir**. Compare **Earlier calibration** with **Fresh calibration**. The prior setting had no change in storage. It was easy to measure at any resolution. Once 1,200 m³ leaves the reservoir, all 32 readings miss the ±10 m³ goal at 48 rows. The fresh policy allocates 144 rows. Click an error bar to rerender and scan that position.

Select **¼×** and raise the budget. A tolerance may remain out of reach even when all the extra pixels are available. The cost panel withholds a full quote if any study has no qualifying tier in the pilot. A quote that passes still needs verification on new observations.

## What was decided before the run

The [protocol](protocol.mjs) defines the questions, tolerances, sampling grids and primary policies. The tolerances are illustrative design choices for these lessons. They describe *additional error from vertical rasterization* relative to the same ruler on recorded source samples.

| Study | Error allowance | Source quantity | Rows in the equal-total-cost follow-up |
|---|---:|---|---:|
| Pendulum | 0.005 s | Mean rising-crossing interval | 96 |
| Pulsar | 0.5° | Mean phase gap | 48 |
| Vertical flight | 0.05 m | Displacement from signed velocity integral | 96 |
| Calculus | 0.01 area units | Signed integral of the recovered ribbon | 96 |
| Reservoir | 10 m³ | Change in storage | 144 |
| Gas exchange | 0.05 model units | Change in combined stores | 96 |
| Black hole | 0.05° | Angular width of the capture region | 48 |
| Double slit | 0.12 scene units | Central band width at a threshold in display code | 48 |

The [agent](agent.mjs) is a deterministic allocation algorithm using the existing [Virtual GPU page solver](../../../../world/render/surface-budget.mjs). It receives anonymous per-tier pilot errors relative to tolerance and mean squared vertical errors. It has no study names, source arrays or test observations. The physical targets, candidate tiers and loss rule were supplied by the experimenter. This tests an allocation algorithm. It does not establish what a fresh language model could infer without that rule.

[Rendering](experiment.mjs) draws one marked cell per recorded point in a 1,440-column RGBA buffer. The existing scan function reads those columns. The vertical origin moves within one pixel together with the scale. A deliberate fault moves only the marks. Missing marks, unresolved readings and calibration errors over one row cannot earn a pass. A flat pulsar signal is checked separately as an example with no measurable interval.

Each of eight plots has 48 rows by default. A page buys 48 more, up to 144 rows. At the default eight extra pages, each policy spends 16 blocks per eight-plot render. Each calibration uses eight origin offsets per tier per study, costing 8 × 8 × (1 + 2 + 3) = 384 additional blocks. Each test offset is a different registration of the same traces. The trials are correlated and do not establish accuracy on unseen scientific models.

## Primary comparison

The policies below have the same per-render cost. Their setup costs differ. The local agent minimises predicted tolerance misses. Ties favour smaller clipped errors relative to tolerance. The visual policy minimises average squared mark displacement as a fraction of plot height. This measures plot fidelity. We did not conduct a subjective evaluation of beauty.

| Method | Calibration setting | In tolerance out of 256 | All offsets passed |
|---|---|---:|---:|
| Equal shares | None | 248 | 7/8 |
| Visual accuracy | Current | 248 | 7/8 |
| Earlier calibration | First setting | 224 | 7/8 |
| Fresh calibration | Current | 256 | 8/8 |
| Hindsight ceiling | Test outcomes available | 256 | 8/8 |

The ceiling is an evaluator. It is excluded from deployment. Changing the budget or allowed error changes the comparison. At a budget of two extras the local policy passes 236 checks and the ceiling passes 240. At twice the allowed error the uniform policy already passes all 256.

## What broke on closer inspection

The follow-up analyses were developed after the primary comparison. The cheapest allocation that passed the pilot used 12 blocks per render. It passed the initial 256 checks. A denser grid of 257 positions per trace found 11 misses among 2,056 readings. Two came from flight, nine from calculus.

We added two checks for the cost estimate. For a signed integral, the recovered heights shift together between successive changes of pixel row. The trapezoid sum is affine in that interval. Inspect both limits of each interval in floating point. At 48 rows the largest errors were about 0.052974 m and 0.013982 area units. Both exceed their goals. Taking 96 rows brings them down to about 0.025997 m and 0.006265 area units.

For a difference of endpoints on one grid, the measured gap is one of the adjacent integer multiples of the pitch. The hydro plot spans 1,584 m³. With 96 rows the pitch is 16.5 m³, and the endpoint error can be 4.5 or 12 m³. At 144 rows the pitch is 11 m³. The possible errors are 1 and 10 m³, both acceptable. These checks cover integrals and endpoint differences. Spacing and width still depend on pilot observations.

## Same total raster budget

The revised quote uses 14 blocks instead of 16. At 192 renders the saving of two blocks per render exactly pays for 384 calibration blocks. A fresh sequence of offsets given by the fractional part of i × √2 minus 0.5 for i = 1 through 192 tested this comparison.

| Method | Total blocks | Readings within tolerance | RMS vertical error as a share of plot height |
|---|---:|---:|---:|
| Equal shares | 3,072 | 1,484 / 1,536 | 0.301% |
| Calibration with the two checks | 3,072 | 1,536 / 1,536 | 0.431% |

All 52 misses were in the reservoir. This result depends on stable reuse. For a short run the same calibration is more expensive. If the trace or scale changes, revisit the estimate. Blocks count raster cells only. The test omits solver work, calibration analysis, CPU and GPU timing, illustrations and compositing. The offline lab embeds the precomputed comparison and rescans the selected observation. The animated drawings give context. They are outside the budget and scoring.

## Reproduce

From this directory run the commands below. The full test covers the denser sweep and the fixed equal-cost comparison. The optional browser check uses Python Playwright and Chromium. The plate command renders the study data as an HTML graphic for a full-page capture at 1,460 px width.

```sh
node run.mjs
node run.mjs --json > observations.json
node stress.mjs
node check.mjs --full
node replay.mjs Precision-comparison.json
node plate.mjs comparison.html
python browser.py ../../../../Price-of-Precision.html "$CHROMIUM"
```

**Save comparison** records the selected budget, tolerance, study, grid position, policy, scores and pilot cost estimate. Replay recomputes the comparison and rejects changed evidence. The fixed follow-up can be regenerated separately using the full test and plate script.
