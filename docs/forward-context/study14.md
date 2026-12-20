# Study 14 · Can an operator reconstruct a causal relationship?

**Yes, with a supplied experiment interface and a scoped question.** Six fresh operators traced excavation through bearing and load failure to route availability. Each ran four controlled experiments and correctly predicted three new load cases on a second site. The physical result is especially useful for forward context. A seat can look unchanged, hold empty and still fail a crossing check.

## What stayed fixed

We used Sky S02G's archived west approach at 48-distance with a horizontal rock datum of 0.52. The same recorded approach points, endpoints and site data survived every Earth replay. Digging removed 0.43505 m³ from the local pad and reduced its bearing area from 1.2 m² to zero. The approach geometry was never regenerated. The seat itself moved after failure. This checks geometry identity and simulation state. It makes no pixel comparison or claim about a complete bridge.

| Controlled replay | Seat at current load | Separate 85 kg check | Final drop |
|---|---|---|---:|
| Intact, 85 kg, 300 kPa | Holds | Pass | 0 mm |
| Excavated, empty, 300 kPa | Holds | Fail | 0 mm |
| Excavated, 85 kg, 300 kPa | Fails | Fail | 362.5 mm |
| Excavated, 85 kg, 500 kPa | Holds | Pass | 0 mm |

These are common reference runs. Each agent chose its own test parameters. The empty unsupported seat produces 3,384.45 N·m of bending moment. The 300 kPa joint can resist 3,750 N·m in this model. An 85 kg occupant raises demand to 3,801.375 N·m. A stronger joint can restore support on the same cut surface. As a negative control, the same excavation request at 48-effort removes no material because the local rock reaches the surface. The seat holds.

At 60 ticks per second, the intervention at tick 60 immediately closes the loaded route. At tick 61 the seat drops 1.36 mm. At tick 77 it lands. Landing does not reopen the route. The companion West-Seat.html presents these four 181-frame histories as a schematic cross-section with a time slider. Select the excavated 85 kg case and step from 60 to 61.

## The operator experiment

Three sessions could search the code and its comments. Three could also search Markdown and JSON, including earlier findings. Both groups had Study 13's source search, links, snippets, twenty discovery calls and a host exposing the cut switch, load and joint strength. The task identified the three factors to isolate. The agents chose their levels and comparisons. Before each replay they submitted separate predictions for the current load and an 85 kg check. The final submission included source references, held-out predictions and timing. They did not see the challenge results before submission.

| Measure | Code only | Code and records |
|---|---:|---:|
| Discovery calls | 41 | 38 |
| Discovery reply bytes | 28,201 | 29,032 |
| Exact source witnesses | 9/9 | 9/9 |
| Single-factor contrasts reversing the outcome | 9/9 | 9/9 |
| Current-load predictions during experiments | 12/12 | 12/12 |
| Independent 85 kg predictions during experiments | 12/12 | 12/12 |
| New-site current-load predictions | 9/9 | 9/9 |
| New-site 85 kg predictions | 9/9 | 9/9 |
| Both timing values correct | 3/3 | 3/3 |

The source witnesses are the cell clamp in rupa/ground.js at line 93, slab failure in earth-03/support.mjs at line 63 and frame availability in sky-crossing/contact.mjs at line 36. The scorer requires each cited line to have appeared in an actual search or read result. All six agents independently returned all three. All chose an intact loaded case, a cut loaded case, a cut empty case and a stronger joint. Their joint settings varied from 290 to 350 kPa.

## What transferred

The challenge moved to 49-distance, with a horizontal datum of 0.50 and the same excavation. Each matched pair of agents received one new joint strength and three loads. The table lists the adjacent loads on either side of each observed reversal.

| Agents | Joint | Holds | Fails | Independent 85 kg check |
|---|---:|---:|---:|---|
| J and L | 296 kPa | 64 kg | 65 kg | Fail |
| N and M | 306.5 kPa | 91 kg | 92 kg | Pass |
| X and Y | 314 kPa | 110 kg | 111 kg | Pass |

All nine unique load cases had zero remaining bearing. The tightest passing margin was 0.445 N·m at 91 kg. These are deliberately chosen simulation probes. They provide no real-world structural rating. The independent check uses the same mechanical model with a different load. Repeated predictions within a pair are correlated. The challenge tests local interpolation and extrapolation under the same unsupported-seat rule. A supported or partially supported site would be a harder transfer.

## Implication for the interface

Keep three facts independently queryable for an operation. Which geometry revision was used? What holds under the present load? Which requested load has actually passed? A still frame at tick 60 cannot answer the last question. The empty case shows why a route planner needs a load-specific check even when nothing moves.

Both search conditions reached the same accuracy ceiling. This pilot gives no basis for dropping the documentation. The supplied interface already identified the knobs, earlier examples remained in source code, and the simulator returned moment, capacity and outcome after each trial. The agents worked in fresh contexts with a shared filesystem under CLI-only instructions. They did not independently build the simulator, discover an arbitrary experiment API or prove the mechanism from raw geometry. The next useful test would withhold the intervention menu and include cases where retained bearing invalidates the unsupported-seat calculation.

## Reproduction

The portable package includes Sky's two sets of terrain records, the pinned source overlay, six raw transcripts, and the actual Earth functions. The adapter follows the centre-sampled Strata calculation. Tests compare all 36 archived cases for removed volume, availability, landing and displacement. A scoring bug initially counted identical prediction strings as misses because the comparison omitted the character index. It was corrected before reporting. The tests also check the submissions directly against the simulator rows.

Use Node 24.24.0 in docs/forward-context. Execute only trusted source snapshots. The index digest is checked in the session host. Replay reproduces recorded operations without making new model calls.

```sh
node run14.mjs inputs > replay.json
diff -u study14.json replay.json
STUDY14=inputs node --test study14.test.mjs
node replay14.mjs inputs > West-Seat.html
```

[Simulation adapter](crossing14.mjs) · [Experiment interface](host14.mjs) · [Scoring](run14.mjs) · [Results](study14.json)
