# Game Director 03 · The living practice room

**The successors recognized what to protect. The practice room determined which failures they could see.**

Three fresh directors independently reviewed eight changed versions of Bellwater. They agreed on all eight classifications. Each repaired five, left two alone and referred one to an office with wider authority. All 15 repair proposals passed the first audit. A broader search then found the same defect in all three patrol repairs.

## What was inherited

The original five layouts, four Action Lab cards, Pole Vault patch and synthetic body came from Game Director 02. The attached HTML matched the previous build byte for byte. The executable controls, court and deadline stayed in place. A move is a probe input at 60 Hz. The north ferry must be reached by frame 299.

The returning office received a written principle, current physical measurements, selected successes, a restricted local edit and a way to test up to 12 settings per case. Directors did not receive earlier versions, change labels, the expected number of violations, the full scoring file or each other’s answers. They saw all eight snapshots, including two versions of some yards. They could therefore compare snapshots. These are three independent sessions with the same model and inputs. The exercise tested diagnosis and constrained repair. It did not test invention of an unrestricted repair vocabulary.

The study translated the earlier gameplay intentions into numeric acceptance bands before delegating. They are study choices. For the toll we preserved the working choice found in study 02, where a player waits and spends a roll on the second beam. The original designer had predicted using the roll on the first beam. That prediction had already failed in study 02.

## Casebook

| Event | Condition | Decision and measured consequence |
|---|---|---|
| Storm tide · Steel Serpents | Water advances 68 cm. The cut loses all four launch frames. | All added an 80 cm landing board. Five consecutive launches now clear the cut. The arcade retains 22. |
| New watch · Artesia | A patrol phase changes by four frames. | All kept it. Jumping at 60 still clears either route. At 76 only the sheltered route succeeds. |
| Night shift · Ebon Spirits | A new pulse allows a plain run after waiting 50 frames. | All shifted the second sensor south. The narrow audit passed. The wider audit exposed a bypass. |
| Deck cargo · Fallen Angel | Stacking cargo to 3.08 m blocks the intended airborne route. | Directors chose 2.30, 2.18 and 2.10 m. The respective high-route windows were 18, 20 and 20 starts. The floats retained both tested ground timings. |
| Spring boots · Pole Vault | A higher jump expands the pit window from 8 to 17 frames. | All moved the receiving edge to y = 2.6 m. The window fell to seven. The stores kept all 28 second-press choices present with the new boots. |
| Torn canvas · Artesia | Lost cover removes the whole 60–110 recovery window. | All extended cover to y = −3.7 m. All 51 timings returned. |
| New mooring · Steel Serpents | A bollard moves off the tested path. | All kept it. Neither straight route changed its winning timings. Sideways movement remains untested. |
| Heavy cargo · Fallen Angel | The load disables the air jump. | All escalated. Lowering the crate can never grant a missing action. The cargo route remains unresolved. The ground route still works. |

The two cargo failures produced identical initial route counts. In one, moving the roof restored the action. In the other, the card reported zero air jumps. The current capabilities gave the successors evidence to distinguish those causes.

## How well the first audit worked

We sampled alternating launch frames. The evaluator filled in every intervening integer in each defined interval, checked the fallback against the changed world and repeated the inputs one frame later. All 15 repairs passed the specified windows and retained the other route's tested behavior. They also passed the one-frame shift of the same tests. Five recovered the exact original winning sets, across all probes for that case. These are repeated proposals for five cases. Agreement is descriptive and cannot estimate reliability on new projects.

Weather here changes water boundaries and cover. Patrols are height-sensitive timed zones. Foot contact with water ends a run. The automation never steers or sprints. Free play in the viewer supports both. A pass applies only to this body and the tested inputs.

## A successful repair that hid a bypass

First-round directors saw slip departures at 0 and 50 without a roll. With a roll they saw even press frames from 180 through 244 after departure 50. The evaluator initially added intervening timings through 245. The directors had no evidence about earlier rolls or departures at 68.

A later search enumerated every plain departure through 299 and every roll start from 50 through 299 with departure fixed at 50. A scheduled roll can occur after the hazard, so the table counts successful input scripts, including those whose success required no protection.

| Second beam | Plain winning departures | Successful roll scripts | Sole winning press |
|---|---:|---:|---:|
| Original | 6 | 1 | 220 |
| Changed clock | 23 | 250 | — |
| Reed and Larch · move −1 m | 17 | 119 | — |
| Briar · move −1.1 m | 15 | 109 | — |
| Fourth director · edges 1.80 and 4.95 m | 6 | 1 | 195 |
| Fixed width · edges 1.80 and 3.75 m | 6 | 1 | 195 |

An early roll changes the arrival time even after protection has ended. A courier who waits 68 frames can also cross without rolling under the first three repairs. All three directors solved the supplied tests while leaving this route open.

The fourth director received a wider test, a larger search allowance and permission to move both edges. They reported 74 candidates. Their sensor returned the original unassisted departures, 74 through 79. The new roll at 195 is 25 frames earlier than before, about 417 ms. Timing 195 was invisible on the even-frame grid. The fourth round changed several conditions together. Its success cannot be attributed to a more capable director.

An independent sweep kept the original width and tested 71 offsets at 5 cm spacing inside the initial authority. Only −1.75 m met the widened targets. That solution was available all along. There is no uniqueness claim between samples.

## Where equivalence ends

We replayed one roll scheduled at or after each departure from 0 through 79, up to frame 299. This yields 20,840 scripts per world. Both repaired beams agreed on every success and failure. Each admitted 948 scripts, against the original 1,098. A total of 320 outcomes changed relative to the original. At departures 50–58, successful counts matched and the roll timing moved earlier. At 59–64 each repair lost 25 successes per departure. The two repaired geometries could still behave differently under lateral movement, other controllers or another clock.

## What to give Drala

A practical studio rule follows from the failed patrol repairs. Keep a **failure the director cares about** beside every successful replay. If a move is supposed to be necessary, try omitting it, starting outside the usual window and using it early enough that its protection expires before the obstacle. Vary both the departure and the button press. Check the untouched route separately.

When several local edits pass, prefer the smallest edit with the same measured effect. Preserve earlier player timings as a separate requirement when continuity matters. For the toll, the fixed-width move is the simplest measured candidate. It still changes learned timing. For heavy cargo, the Game Director must decide whether to grant a different movement capability or revise what that mission asks of the player. No ability change was applied.

This is a research prototype with replayable decisions. There is no background service running in Mojulo, and no repository changes or live deployment were made.
