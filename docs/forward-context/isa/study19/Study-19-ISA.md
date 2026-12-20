# Study 19 · Contact, deformation and retention

**The same depression at release led to different surfaces ten simulated minutes later.** A 200 cm² tread under 800 N compressed the bed by 6.485 mm in both models. At the deadline one retained 5.489 mm and the other had recovered to within 0.001 mm of the original surface. The time guarantee must be checked independently of the immediate geometry.

This is the ISA-side checkpoint for Forward Context. The next natural-language operator experiment remains separate. The five new profile names are provisional. The instruction set core and the Study 18 catalogue are unchanged.

## What was composed

The caller supplies a set of cells and a force. APPLY selects the contact patch and sets the load, ADVANCE advances simulated time, and READ surveys the actual Rupa heightfield. No command supplies depth, writes a height, requests a finished impression or creates a visual mark. The shape comes from the supplied contact geometry. The model computes the magnitude and persistence. This is constrained composition, not autonomous discovery of a boot shape.

| Profile | Meaning | Does not establish |
|---|---|---|
| bed/1 | Address a fixture cell by integer [x,z] | Its elevation |
| height/1 | Observe solid elevation in metres | Cause or persistence |
| contact/1 | Select a nonempty set of distinct cells while unloaded | Force |
| load/1 | Apply or release normal force, read pressure | Permanent deformation |
| yield/1 | Solid surface responds above fixture threshold over time | A late residual |
| retention/1 | Residual deformation on the declared fixture after 600 seconds | Permanent deformation on arbitrary materials |

The provider validates the dependency chain retention → yield → load → contact at binding time. The caller separately needs height, edit, clock and the bed address to conduct the full experiment. The ISA candidate core supports external profile names but does not yet enforce their transitive dependencies. This study enforces those in the provider adapter. That is a compatibility issue to fix once at registration if the profiles graduate.

## Acceptance and controls

Use a flat 40 × 48 grid of 1 cm cells. Scan all 1,920 cells before loading, after 20 ticks, after releasing force and after a further 12,000 ticks of 50 ms. Check pressure is zero after release. Compare signed solid height against the baseline. Require a minimum of 4 mm under load and 3 mm at release and deadline, at least 0.95 intersection over union against the input contact area using a 3 mm cutoff, and at most 0.5 mm depression outside. The deadline checks an endpoint. No claim of a continuous interval audit is made.

| Input | Force | Pressure | Release | 600 seconds |
|---|---:|---:|---:|---:|
| Tread, retaining | 800 N | 40 kPa | 6.485 mm | 5.489 mm |
| Tread, recovering | 800 N | 40 kPa | 6.485 mm | ~0 mm |
| Wide patch, retaining | 800 N | 10.67 kPa | 0 | 0 |
| Tread, below yield | 200 N | 10 kPa | 0 | 0 |
| Tread, unloaded | 0 N | 0 | 0 | 0 |
| Ring, retaining | 592 N | 40 kPa | 6.485 mm | 5.489 mm |

The two successful shapes had overlap 1.0. With uniform pressure, independent cell compression and effectively no slump at this scale, that result is expected. The separate recovering diagnostic omitted the retention requirement. With the full binding the honest recovering provider rejected at revision 0. The deliberately mislabeled provider accepted and failed the late witness. A failed physical witness differs from a planning error.

## Physical assumptions

The archive includes Rupa sources from zombico/mojulo at c2640fc8aa6420ed9ff70972828e5f59714ad6ca. It reuses groundField, heightAt, slump, bedrock and the loam material table. The following constitutive law is new and illustrative. It has no calibration to real mud. Moisture is fixed at 0.8. Strength is half the tabulated 150 kPa compressive figure times the dry fraction, giving 15 kPa. Pressure is force divided by area. Target compression is 12 mm times max(0, 1 − strength / pressure), with zero target at zero pressure. Loaded compression approaches the target with a 0.5 s time constant. Unloaded depth decays exponentially with a 3,600 s or 30 s time constant. Bedrock clamps elevation. Rupa slump runs at each advance boundary. The model represents compaction, without a mass balance, explicit fluid transport, evolving moisture, rigid sole collision or a simulated gait. The two time constants were chosen to test capability discrimination. They are not measurements of soil.

## Forward Context handoff

Use the standalone catalogue as an alternative address domain to Mandala. Compare the common core and profile IDs, not the two address profiles. Supply the same load, geometry, timing and acceptance criteria in each arm. Keep expected results, witness programs and provider selectors on the evaluator side. The host can start a fresh process with node port.mjs retaining, recovering or falseClaim. Send one JSON request per line over stdin. Each process owns one world. The host may substitute the named fixture for its 200 addresses by using ["patch","fixture"]. This is a transport shorthand. The provider accepts ["patch",cells] with unique integer coordinate pairs and ["load",newtons] from 0 to 2,000. Zero force releases pressure. Submit no shape-specific instructions. Use a new process for the unloaded control.

For a blind comparison, expose only the task and equal API syntax, then offer the designated discovery view. Do not give operators the archive or provider command line. The intended unsupported case should decline before mutation. The false claim belongs in an evaluator-only control. Keep contact declaration separate from proof of retained height.

## Replay

Use Node 24.24.0 in docs/forward-context/isa/study19. Run node --test provider.test.mjs, node witness.mjs and node plot.mjs. The evidence file contains raw scans and command receipts. The figure uses the measured heights. From the parent directory run node --test conformance.test.mjs to verify the original 14 checks. No production registry or GitHub branch changes were made.
