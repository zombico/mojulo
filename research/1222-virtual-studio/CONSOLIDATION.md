# Consolidation notes · 22 December 2026

## Current boundary

The studies in this folder sit on zombico/mojulo main at 33bfcca60649096c29784ab57d3e294a92470556. The game studies used the same Action Lab source bytes as that commit. The Git blob IDs for control/lib/graph/gameworld/feel are 2284f47eddeb003f584cb21bb26a0b1c01034984 for cards.js and a0972b2db8190a50b6157e4d5c573afeb32af498 for kernel.js. The runner copies both from the current checkout so a later engine change is visible. Use this base for historical comparison.

These are research prototypes. The office reducers, miniature games, movement studies and test generators execute separately. Nothing registers a production office, changes an existing game or runs a persistent background service. The other 4.0 tracks, including the PCB, World Engine, Drala governance, Local Stand, character and audio branches, are external integration targets. No other branch is required for the default replay.

## Decisions worth retaining

1. **An office can outlast its occupant.** The durable part is the commission, adopted decisions, supporting evidence, authority, scope, revision and remaining freedom. The bible is what a particular office needs to read from those records now. The art-01 and art-02 experiments distinguish principles from examples. Visual identity was less stable than the player-facing decisions in studio-03.
2. **The Producer translates in both directions.** It can reduce a concern to a cheap observation, reserve work, return a defect and report consequences. It cannot grant itself creator approval or change direction. See studio-02/producer.mjs and the six receipts. Keep reversible sampling separate from a canonical write.
3. **Preserve a decision separately from a precedent.** A countdown, a particular jump arc and a painting are local solutions. Even the words on a button can change an inheritance score. Studio-05's stronger matches after masking counters were exploratory.
4. **Keep the rails.** Differentiate what the kernel can execute, what the game exposes, and what the current room permits. Steel Serpents exposes a low jump on its card but omits it from the studied demo controls. Similar travel distances can have different protection windows. Fallen Angel could clear every tested yard in game-02, sometimes bypassing the intended decision.
5. **Treat tests as revisable interpretations.** Keep a successful script, a near miss and a counterexample where two interpretations disagree. A new hypothesis needs an owner before it becomes studio policy.

## Recommended first integration slice

Start with the Chain Toll only. Preserve one historical replay before refactoring. The following boundary is proposed. It is not an existing public API.

| Responsibility | Source to inspect | Integration action |
|---|---|---|
| Office projection | studio-01/studio.mjs, initial, reduce, project, packet | Keep accepted direction separate from local treatment. Carry owner, scope and parent revision. |
| Procurement | studio-02/producer.mjs, start and receive | Attach sample inputs, evidence, cost and rejected alternatives. Check revision and authority before receipt. |
| World adapter | game-04/engine.mjs, game-04/rules.mjs | Bind a read-only probe to the checkout's Action Lab state. Keep the special fixture assumptions local. |
| Successor audits | game-04/rook.mjs, tern.mjs, wren.mjs | Call audit(probe) under a budget. Preserve the observation order and any uncertainty. |
| Governance | game-03/criteria.txt and game-04/score.mjs | Keep the accepted principle separate from a proposed measure. Escalate when a capability is absent or acceptable repairs disagree about the promise. |

Suggested first event flow. A revision to the patrol, cover, card or binding wakes the relevant gameplay Drala. It resolves the active office projection, samples outside the canonical world and emits a receipt against the observed revision. If a local repair lies within authority, test the fallback and compare it with doing nothing. Reject stale receipts. Let the Producer return the competing outcomes to the Game Director if the meaning changes. The creator retains acceptance.

Where a consolidated governance or decision record already exists, extend it. Avoid creating a parallel identity or event store here. Keep the frozen evidence and experiment-specific constants outside the live runtime.

## Acceptance fixtures for the next agent

- Run bash run.sh quick. Check the office tests, frozen hashes and regression.mjs. Then run bash run.sh game-04 full after any probe or kernel change. Compare with the pinned checkout if a score moves.
- In game-03 the first audit accepted all 15 local proposals. The wider toll search revealed 15 or 17 plain starts instead of the original six. A new director and a fixed-width sweep found different beams that agreed on all 20,840 tested roll scripts. Both move the single winning roll at departure 50 from 220 to 195. The earlier even-frame grid never tested 195.
- In game-04 all three auditors discovered 195 and agreed with the first 16 classifications. Walk and bare starts alone could separate that set. The additional four pairs are a diagnostic follow-up and reuse controls. Standard 74 and Extended 74 both allow plain starts 74–79. Across those two yards all 195 protected rescues became hits when invulnerability was disabled. The extended yard still protects the runner, while its best arrival only ties waiting.
- Keep the heavy-load case unresolved at the level-design office. Moving a crate cannot restore an unavailable air jump. Do not silently edit the card to turn this case green.

## Technical traps

- game-04 memoizes a grounded runner's trajectory relative to launch. It assumes inert waiting, fixed centreline geometry, unchanged body and movement, no cover effects on movement, and beams that terminate a run. A new controller, moving platform, stamina drain, steering or collision response can invalidate it. Compare against unmodified step before extending the cache.
- Several offline batches rewrite the state-copy line in memory for isolated trajectories. The HTML bundler also wraps the source. Neither technique is a production integration strategy. Prefer normal module imports and immutable step until a replacement has its own conformance tests.
- These measurements count probe calls, not tokens or wall-clock costs. Independent sessions shared a model family. The numeric evaluator is a study-specific reading of the brief. Human playability and cross-model transfer remain open.
- The tests are historical fixtures. Do not train new auditors on the hidden cases and then call them blind. Give new occupants only their brief and observation API. Freeze new worlds and their interpretation before measuring them.

## Next experiment · Game Director 05

Return the pair of arrival-time replays to three independent studios. Let each decide what the roll should earn and record its authority and exceptions. Give only the adopted principle to new occupants on an unfamiliar commission. Include a no-bible control. Ask successors for an observation that could reverse their own verdict. Freeze those tests before revealing the new results. Investigate whether doctrine travels beyond the original mechanic and whether changing the model family matters.

Wren's proposed advantage in arrival time is still a proposal. Neither speed nor the evaluator's twelve-input threshold has been adopted as a universal rule.
