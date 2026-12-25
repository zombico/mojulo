# Evidence for the 1221 baseline

[Baseline and check command](MOJULO-4.md)

## 1224 consolidated replay

The optional `--consolidated` run extends every baseline check with the resident world, Gravity 28, the PCB studies, RIVER, CASCADE and Game Payload. It replays saved choices and deterministic consequences. Reproducing those decisions provides no new sample of independent agent behavior. See the [inventory](../../research/1224-consolidated/README.md#cascade-and-river) for the interventions.

The [focused checks](../../research/cascade/README.md) include optional full traversal and browser modes. The default combined run builds the HTML and checks commands in temporary projects. Visual acceptance, performance on arbitrary maps and production release readiness require separate evidence.

## Integrated revisions

| Line | Commit | Coverage |
| --- | --- | --- |
| Alpha 6F | [70a1231](https://github.com/zombico/mojulo/commit/70a1231a937553052a3fb528b100cced113d2513) | Inherits the 1220 baseline, Earth D13, Sky Bellwater, Forward Context 4 and causal spacetime. Initial consolidation point. See the second pass below. |
| Authority 09 | [59cfb80](https://github.com/zombico/mojulo/commit/59cfb80b30c7f2ce4fdad52886d11e7c00429d2b) | Authority 01 through 09, including corrections and negative results. |
| Paint Study 3 | [56a1262](https://github.com/zombico/mojulo/commit/56a12623adcceeb5ee726a05c7293daea19c0322) | Includes the paint-light lineage, brush, publication and observational tools. |

## What the runner executes

[check.mjs](check.mjs) runs the ISA provider suite, [Alpha 1](../world-alpha1/README.md) placement and palette replay, [masonry layouts](../world-masonry/layout.test.mjs), [Alpha 4M persistence](../world-alpha4m/test_store.py) and the control tests for world, paint, publication and Neo-Rembrandt. These exercise separate implementations. A passing run establishes bounded regression coverage.

The runner also checks two archived datasets. It verifies the frozen Authority inputs and recomputes sustained crossings from the saved curves. It checks the cliff capture counts, relative geometry cost, seam image error and recorded contact tolerances. These checks do not repeat simulation or rendering.

## What the studies support

| Evidence | Observation | Limit |
| --- | --- | --- |
| [4M persistence](../world-alpha4m/README.md) | Twelve publications agreed with full recomputation. | One evening with defined edits. |
| [5E registration](../world-alpha5e/README.md) | Reference views expose layout and appearance differences. | Image matching remains incomplete. |
| [6D discovery](../world-alpha6d/README.md) | Six feature improvements also worsened regional RGB error. | A proxy alone cannot authorize a change. |
| [6E instruments](../world-alpha6e/README.md) | An agent authored three detectors before seeing intervention results. | Familiar station and camera. Cross-scene transfer remains open. |
| [6F cutting](../world-alpha6f/README.md) | Station detail fell from 61,440 to 3,840 additional triangles. Both variants used 36,864 at the seam. | Geometry savings alone establish neither frame rate nor artistic improvement. |
| [Authority 08](../authority-08/README.md) and [09](../authority-09/README.md) | Active selection reached sustained 80% and 90% mean accuracy after 7 and 15 choices for stable synthetic patrons. Random selection took 10 and 29. | Panel bias and contextual preferences complicate inference. No human sample requirement follows. |
| [3G compute](../world-alpha3g/README.md) | The available WebGPU adapter was SwiftShader. | Hardware GPU throughput remains unmeasured here. |

## Next test of transfer

Give a fresh agent an unfamiliar commission with one protected relationship and two viewpoints. Request one scoped change after the first delivery. Have a successor recover the reason for the protection and replay the change from saved work. Compare against full recomputation where available. Record missed consequences, changed protected facts, manual interventions and the creator's independent visual judgment. This is a proposed experiment.

## Second consolidation · 21 December

The initial baseline remains at [498f9e510](https://github.com/zombico/mojulo/commit/498f9e510f6d7be800ac84935352ac664433ee49). The following studies extend its evidence. The locks and runtime defaults are unchanged.

| Addition | What carries forward | Boundary |
| --- | --- | --- |
| [Coasts](../cosmos-composition/coasts/README.md) and [Mandala](../cosmos-composition/mandala/README.md) at fc991e028 | The original reconstruction briefs, world edits and oracles are available alongside Forward Context. | Mandala is the same HTML specimen as the ISA fixture. Count it once. |
| [6G](../world-alpha6g/README.md) at bafea36d3 | A visible discrepancy can promote rock detail. An offscreen contact can independently require it and release it. | This changes display geometry. Earth already answers contact at full precision. |
| [6H](../world-alpha6h/README.md) at 15bae56cc | Separate the decision to inspect from the decision about what to draw. Interrupt cached decisions on a cut, contact change or revision. | Across two fixed routes the forecast-free policy took 217 reviews versus 221 with forecasts and returned the same choices. Both differed from the every-step reference on 13 of 1,080 ticks. |
| [Transfer 01](../transfer-01/README.md) | Editable source can carry an artistic priority and a review procedure to a successor. | Both successors preserved the focal subject. The design confounds code, notes and art. No causal advantage is established. |

The regular check also compares Mandala and handoff files and exercises the scheduler with and without forecasting, including contact, release, revision, cut and timeout. For live observer checks set MOJULO_CHROMIUM to a compatible Chromium executable with WebGL 2. Run the following from the repository root. This writes audit.json and trace.json in a new temporary directory.

```sh
root=$PWD
out=$(mktemp -d)
(cd "$out" && node "$root/docs/world-alpha6g/audit.mjs" && node "$root/docs/world-alpha6h/run.mjs")
```

For blind trials, pin the tested commit and keep the evaluation rubric and held-out cases outside the maker's context. An agent with full checkout access can consult the published studies.
