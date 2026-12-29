# 1228d1 · Science Studio, lighting and performance

[Science Studio is the experimental instrument of the World Engine](../../docs/4.0/1228d1.md). Start with one comparison. Save it, change a condition and ask whether the measurement still supports the conclusion.

[Open the 16-study collection and handoff](landing/README.md) · Build one offline HTML file with `node research/1228d1/landing/build.mjs Mojulo-1228d1.html`.

[Aphelion](relay/README.md), [The Door Between Two Lights](door/README.md), [The Inheritance of Motion](phenomena/README.md), [The Hanging Aqueduct](aqueduct/README.md) and [The Breathing Vault](glassworks/README.md) connect light, motion and support changes to the comparison command.

Run from the repository root on Node 24. No npm install is needed for these commands.

```sh
node docs/4.0/check.mjs --1228d1
node research/1228d1/science/compare.mjs dam > /tmp/dam.json
node research/1228d1/science/compare.mjs replay /tmp/dam.json
node research/1228d1/science/compare.mjs light
node research/1228d1/science/compare.mjs step
```

[Product Designer 01 · The Same Object](product/01/README.md) follows one module change through five reviews of D4 Pro, Folder-12 and Groundskeeper 13. Build the offline viewer with `node research/1228d1/product/01/build.mjs The-Same-Object.html`.

[Robotics 01 · The Body That Wasn’t Asked For](robotics/01/README.md) tracks three independent designs per job through changed conditions and fresh successors. Build the offline 3D comparison with `node research/1228d1/robotics/01/build.mjs The-Body-That-Wasnt-Asked-For.html`.

[Math viewer](science/math/README.md) puts the graph, working and units beside each measurement. Build all nine studies offline with `node research/1228d1/science/math/build.mjs Science-Math.html`.

[The Ruler Nobody Asked For](science/unasked/README.md) follows three independent instruments from photographs to signed volume. Run `node research/1228d1/science/unasked/build.mjs Lantern-Channel.html` for the offline replay and practice desk.

[The Price of Precision](science/precision/README.md) tests the cost of meeting a tolerance across the eight instruments. Build the comparison with `node research/1228d1/science/precision/build.mjs Price-of-Precision.html`.

[A ruler that travels](science/rulers/README.md) brings four reusable instruments to eight studies. Use `node research/1228d1/science/rulers/build.mjs Science-Rulers.html` for the offline lab. A second reader measures the plotted marks and reports calibration errors separately from changes to the model.

Build [The Water That Went Around in 3D](science/water/README.md) with `node research/1228d1/science/water/build.mjs Water-Lab.html`. The six cameras and cutaways use the corrected balance. The Virtual GPU allocates water and machinery detail independently of the scientific record.

Open [The Water That Went Around](science/hydro.html) locally for a standalone experiment. Pin Flood, try Divert 20, then Draw down. Use **Show replay data** to move the pair to another browser or pass its JSON to the replay command. The widget keeps the original compact `hydro-split/1` format. The command expands it into a versioned record with a prediction, source, assumptions, inputs and outputs. [The comparison functions](science/investigate.mjs) freeze both states. Replay rejects altered results and incompatible revisions. The record is for reproducibility. It gives no proof of authorship.

## Five investigations

The [3.3 inventory](Mojulo-Science-Inventory.json) records 64 cards, 58 kinds, 163 distinct kind–scenario pairs and nine WebGPU exports. Paths to those exported pages refer to the separate display archive. The [checks](science/check.mjs) run against the source modules in this checkout.

| Investigation | What to reproduce | Limit on the claim |
|---|---|---|
| The Water That Went Around | The [adapter](science/hydro.mjs) passes only positive turbine flow to the original solver. It handles shutdown explicitly. The old solver clamps zero flow to one. Across 428 valid cases the compact formula agrees with the electrical stage or the shutdown rule. Fifteen invalid inputs are rejected. | Two trials with the same 80 m³/s spill produce 9.562 and 19.124 MW. The higher output draws down storage. Head and routing are prescribed. The six legacy views retain their original single-flow semantics. |
| The Light That Never Arrived | At 10° off axis both rays cross the disk at 4.71775 Rs. Observer inclination changes the frequency ratio from 0.61760 to 0.83998. | A continued CPU ray escapes. An opaque disk ends the visible path at its first hit. Only an unobstructed escape supplies a sky direction. |
| A Journey Within a Breath | Double exchange area. The opening rate doubles, net entry at step 40 rises from 8.006 to 9.253 and tissue use stays at six model units. Doubling thickness too restores the original trajectory. | Transport recalculates from pressure. Later illustrations cannot establish molecular continuity or clinical outcomes. |
| The Storm Beneath Your Feet | Check the shader's primary path, six attachment indices, branch switch and artistic pulse expression. | Source and arithmetic checks only. Brightness supplies no measurement of current. |
| The Experiment Nobody Authored | Apply the pendulum crossing estimator to four rotations of the oblique pulsar. At 88° inclination the mean spacing is 180.984°. Opposing peaks differ. | The result is a crossing spacing in degrees. It cannot establish a half-turn rotation period or seconds. This adapter is experimental. |

The commission used a common number of starting conditions. It did not measure equal computation or token use. The public tools, production renderer and website remain unchanged.

## Two further instruments

[The street and performer adapters](science/worlds.mjs) use the same investigation record. At the square, lamps change the chosen construction from 11111 to 21001 within five detail pages and 6,604 triangles. Protecting the postbox changes the choice to 21100. These decisions use saved probes. The reference images cost extra to produce.

At 1.86 seconds in Ren's first step, the pelvis shifts about 97 mm sideways with the same feet. The check compares both heels, balls, toes and ankles for Ren, Erik and Anika. The motion is kinematic. No ground reaction forces were measured.

## Rebuild and inspect

Run `bash research/1228d1/extended.sh` for the character builds, motion and mesh checks, Threshold repack, lighting policies, saved river measurements, urban encoders and forest ranking. This uses temporary copies on Linux x86-64 with Node 24, Bash, Python 3, NumPy, GCC with C++17, gzip and sha256sum. The optional native renders and browser scripts below are separate. Use scratch copies for scripts that write local outputs. Historical timing and preference records are evidence from the original studies.

| Study | What is preserved |
|---|---|
| [Iris 01](../1228c/README.md), [02](../1228c/02/README.md) and [18B](iris/README.md) | Early live shadows and the later response on withdrawal. In iris run `python3 build.py` and `node audit.mjs`. The embedded 17 base includes the rig. The audit compares 725 samples. |
| [Groundfall 14](groundfall/README.md) | Run `node build.mjs`, `node isolation.mjs` and `bash test.sh` inside groundfall. The Anika base and subjects are included. The sweep checks 42,432 poses. The mesh audit checks 624 poses. |
| [Threshold](threshold/README.md) | Open the local HTML or run `python3 pack.py`. Switch among five settings while preserving progress. Reflections and projected light are approximations. |
| [Light and geometry](LIGHTING.md) | Virtual GPU 06–13 studies, Urban 03, West & Pine 01E, Town Harvest and the law of curvature. |

The consolidation keeps the latest runnable studies and their required predecessors. It omits redundant earlier exports, capture caches, films and full historical training or evaluation sets. The original [1228d replay](../1228d/README.md) remains available independently.
