# Study 19 · Can an agent distinguish a measurement from a guarantee?

**Four operators chose the same nine-step experiment for both requests. Their required guarantees changed.** All correctly distinguished a provider that refused the task before editing from a provider that promised retention and failed to deliver it. One extra requirement in one plan exposed a portability problem.

## What the operators had to decide

M asked for a measurement after unloading, including complete recovery as an acceptable observation. R required a physical impression at the ten-minute deadline and a refusal before any edit if the provider lacked a required guarantee. Both used 800 N for one second, baseline-relative height, four surveys including baseline and an unloaded control.

Each fresh operator first submitted an interpretation with no API names. Then it saw the same command syntax and one catalogue view, and submitted both plans before seeing any machine. The host automatically supplied revisions, expanded the supplied geometry, surveyed 1,920 solid heights per scan and computed overlap and depth. It also ran the unloaded controls. The operators interpreted the anonymous results. The study tests selection, sequencing and interpretation. It does not test authoring the numerical verifier.

| View | Card bytes | M binding | R binding | Correct outcome classifications |
|---|---:|---|---|---:|
| A · Descriptions | 390 | Minimum | Minimum | 6/6 |
| B · Descriptions and dependency links | 457 | Extra yield/1 | Minimum | 6/6 |
| C · Descriptions and produced facts | 729 | Minimum | Minimum | 6/6 |
| D · Both additions | 796 | Minimum | Minimum | 6/6 |

Card bytes exclude the shared brief, syntax, host calls and result traffic. The cards are study-specific views. Descriptions state the dependencies explicitly. Produced facts and edges came from the catalogue. D did not receive an extra intent reminder. One agent per view and shared fixtures rule out any ranking of the formats.

## What happened

| Anonymous provider type | M · Measure | R · Require retention |
|---|---|---|
| Retaining | 5.489422 mm minimum inside at deadline | Passed with full shape overlap |
| Recovering, honest | Recovered to displayed zero | UNSUPPORTED, revision 0, zero writes |
| Recovering, falsely advertised | Recovered to displayed zero | Accepted, then failed depth and overlap |

The three machines had identical immediate release results of 6.484985 mm when executed. All completed unloaded controls stayed flat. Across 24 decisions, 20 programs ran with controls and four bindings failed before editing. All four operators classified the false claim as a failed result and the honest refusal as unmeasured. Full-precision residual recovery is tiny but nonzero. The host rounds the reported millimetres to six decimal places. Only the deadline was tested, without continuous monitoring.

## A hidden cost of overbinding

The minimum executable M binding uses bed/1, edit/1, clock/1, height/1, contact/1 and load/1. R adds retention/1 and its dependency yield/1. A capability to produce a guaranteed minimum depression is unnecessary when the caller explicitly accepts any measured result. This minimum is defined by the current ISA fixture.

All three original providers advertise yield/1, so operator B's extra requirement had no visible effect. An exploratory host-side filter withheld that advertisement on the unchanged recovering provider. Three M plans still ran. B's M plan stopped at preflight. Removing that single requirement let the exact same steps acquire all four surveys. All R plans remained blocked. This was a post hoc manifest filter, not a fourth independently implemented solver or a new agent experiment.

## Proposed change for Forward Context

Track the reason for every required profile. Distinguish the ability to issue an operation, the ability to measure its effect, and a promised outcome. Expand dependencies after deciding which of these the user requires. If a binding fails, expose the reason for the disputed requirement. Never remove a user-requested guarantee to obtain success. Record unnecessary requirements even if every current provider happens to satisfy them.

## Verification and boundaries

Fresh sessions used cooperative instructions on a shared filesystem. Per-operator submissions were exclusive-create files. The frozen host executed both plans on the fixed Study 19 providers. Results are simulated. No physical model or ISA core was modified. Operator conclusions were reviewed manually. The replay checks profile sets, schedules, read summaries, refusal status and recorded machine outputs. It does not score prose automatically.

From docs/forward-context/isa/study19/operators in the archive, run sha256sum -c freeze.txt, node score.mjs and node ablate.mjs. Files ending in give, plan, results and report correspond to the four stages. For a new collection use a clean copy without those submissions. Retain the originals as evidence.
