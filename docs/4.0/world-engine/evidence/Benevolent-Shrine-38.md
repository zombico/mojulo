# Benevolent Shrine 38 · Stand memory addressing

**Use memory to nominate candidates. Check the current conditions before recommending one.** Bellwater's resident Stand could usually recover a high-scoring screen from eight historical records. A shortlist could miss both unusual failures and workable alternatives.

## What changed since 37

The previous study repeated 20 observations and knew which five screens to load. This study uses 256 screen designs and 48 weather states. All 12,288 design–weather pairs are distinct. Some yield identical consequences. There are 5,010 distinct outcome vectors. Each contains three rain interception counts, visible sightlines and blocked speech paths.

A single resident Stand wakes on a weather change, runs the same review ability under separate evaluation policies and returns to sleep. The tests are deterministic machine replays. No new intelligence was recruited and no world changes were published. The SQLite directory is built from historical data before the active review. It is a prototype of a local MMU address, limited to one pavilion and one geometry version.

| Address component | Implementation |
|---|---|
| World Tree | Shared screen grammar and measurement types |
| Mandala | Bellwater pavilion, one place and three objectives |
| Spatial coordinates | Rain slope, bearing offset and speaker height, with left, middle and right rain probes |
| Experience | One screen, weather cell and observed outcome |
| Directory | Ranked record IDs by objective or weak direction within each weather cell |

The coordinates describe the local experiment. This study does not implement a general 3D CCA or search multiple mandalas. Three fixed objectives favor shelter, hearing the quay, or screening speech. They use geometric proxies. No actual audibility or rain leakage is inferred.

## First test · 52 new weather states

Each state generated three decisions. The 156 decisions share weather and geometry. Each policy read eight distinct screen records. It then tested only those eight screens against the current condition using precomputed geometry measurements. Evaluation compared the best shortlisted score with all 256 screens. Equal scores count as matches. Blind choices used historical outcomes alone.

| Retrieval policy | Historical choice matched | After current checks | Mean score loss out of 100 | Hidden weakness found |
|---|---:|---:|---:|---:|
| Random | 3 | 5 | 7.638 | 15 / 57 |
| Global average leaders | 39 | 84 | 1.574 | 12 / 57 |
| Nearest weather cell | 82 | 129 | 0.434 | 17 / 57 |
| Four nearby cells | 69 | 130 | 0.523 | 19 / 57 |
| Six nearby plus two directional warnings | 71 | 127 | 0.609 | 19 / 57 |

The nearest-cell policy used eight directory probes and at most 336 bytes of historical JSON payload per decision. Four-cell retrieval needed up to 29 directory probes to avoid duplicates. The directory stores 2,328 ranked references. All weather-aware policies compare 48 weather keys. The eight-record limit excludes this metadata, index construction, host code and current checks. The 32-fold reduction from 256 to eight current candidate evaluations is a work count, not a measured speedup. The harness precomputed all outcomes to allow exhaustive comparisons.

Nearest-cell retrieval had the lowest mean loss. Four-cell retrieval matched the best score one additional time. On 12 states with steeper horizontal rain travel than any training example, the nearest-cell historical pick matched 6 of 36 decisions. Current checks raised that to 27. The first 40 states were within the historical slope range, although bearing and source height could still exceed the training bounds.

## What memory missed

We flagged a hidden weakness when at least 90% of all rain paths were intercepted but fewer than 80% from one bearing were intercepted. This definition was chosen after inspecting simulated outcome frequencies. It is an exploratory diagnostic. Of 13,312 held-out screen–weather combinations, 465 met it. At least one design met it in 19 weather states, giving 57 objective-specific searches. The final column records whether any shortlisted design revealed a weakness under current checks. It does not count prevented failures.

In 14 of the 19 affected states the nearest historical cell had no example of this weakness. Only three of 57 searches with reserved warning slots included a historical warning that remained a warning on the same screen. Reserving two slots did not improve detection over four-cell retrieval. The nearest-cell policy recommended a flagged screen six times. Exhaustive score maximization also selected flagged screens five times.

In case 35, a screen intercepted 317 of 351 total paths, about 90.3%. From the weakest direction it intercepted only 83 of 117, about 70.9%. This screen tied the maximum shelter score. An aggregate score cannot enforce the user's minimum for every direction.

## Follow-up · 64 additional weather states

We separately tested a stricter rule. Require at least 94 of 117 intercepted paths on every bearing, regardless of average. This is an experimental threshold. The guard and new weather inputs were recorded before generating this follow-up's measurements.

| Outcome | Decisions |
|---|---:|
| Initial nearest-cell winners below the floor | 40 / 192 |
| Replaced from the same eight | 4 |
| Deferred because all eight missed the floor | 36 |
| Deferrals with no feasible screen among all 256 | 21 |
| Deferrals where the shortlist missed a feasible screen | 15 |
| Recommendations issued | 156 |
| Issued recommendations below the floor | 0 |
| Best feasible score matched | 136 / 171 feasible decisions |

Zero violations follows directly from rejecting candidates below the floor. The useful result is the cost of this rule. Fifteen decisions needed a broader search even though a viable screen existed. The hardware metaphor suggests two distinct interrupts. An exhausted local budget means insufficient evidence. Only an exhaustive check within the catalog established infeasibility.

## Infrastructure recommendation

Default to the nearest weather cell for this fixture. Keep current verification and explicit per-direction constraints separate from remembered rankings. When none of the retrieved candidates qualifies, return a request for additional search budget with the failing measurements. Preserve the active wielder's authority over any relaxation. A future experiment can measure how often a second page of candidates resolves those 15 cases. This study did not consume a second page.
