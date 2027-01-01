# 0101 · Running transfer tally

**Four passes, nine principles.** Continue the numbering when another pass yields something that can be tested in a second game. The links lead to the design notes, fixtures and reproduction steps.

## Merge order

| Pass | Where it lives | What travels |
| --- | --- | --- |
| [01 · Six rails](12-rails/README.md) | [2a53610b](https://github.com/zombico/mojulo/commit/2a53610b64442a2158527c4c2c1574dfb7a9ca33) · inherited by ×14 | Six briefs, transcripts, trials and checks of what a player must observe. Already in the shared base. |
| [02 · Tabletop strategy](board-strategy/README.md) | [e1d1ccc9](https://github.com/zombico/mojulo/commit/e1d1ccc99093623a5a33a1f1e82aee9ae400b6db) | Independent authoring, playable rules, player help and rehearsal via run_experiment_sweep. |
| [03 · Game books](game-books/README.md) | [174b09ca](https://github.com/zombico/mojulo/commit/174b09ca55b4f46572b9b06d73f346f02910b67e) | publish_game_book, linked blocks, offline editions and reissue. Uses the boards from 02. |
| [04 · Battle City](battle-city/README.md) | [Branch history](https://github.com/zombico/mojulo/commits/0101-tabletop-strategy/research/0101/battle-city) | design_game rehearsal, verified track results, board retry and full-game recipes. Shares the example resolver with 03. |

Passes 02–04 are cumulative on **0101-tabletop-strategy**, based on ×14 at 3407c2df. Take the branch as a whole starting from that base. A three-way check of shared source files against 0101-consolidated at df1fb276 resolved cleanly for the cumulative diff. Applying earlier commits separately may collide with the third-person sword guide. Keep all routes in control/lib/mcp/intention.js and machine-guide.js, and both gameplay and tabletop studies in tools/research-sweep.js. Recheck against the current destination before merging.

## Principles to carry forward

1. **Give independent authors the same questions.** Describe the player, decision, consequence and budget. Let the agent choose state, controls, rules and feedback. Six authors made six different games within six calls each.
2. **Test whether observation matters.** Compare a fixed winning sequence with a policy that can read the opening and one that can read later events. Across 22 sampled starts only rhythm and dialogue required later information to guarantee victory. A changed button that flips the result is a weaker test.
3. **Rehearse the rules that will ship.** Start from the actual legal choices, try a rival reply and return to the same position. In 83 tabletop lines and 851 actions, 39 finished, 42 stayed open and two stopped on illegal input. Count those separately.
4. **Make denial visible.** Let the player see the blocked path, occupied port or unaffordable purchase. Try removing a move or changing a cost before adding another system. Compare the replies.
5. **Give each document a job.** Decide who carries it and what they need to do next. Let the author write the witness account. Resolve costs, diagrams and playable examples from the game. Keep hidden information out of player material.
6. **Separate editions from recipes.** A printed sheet records one result. Reissue after a rule edit and reject a stale example. Raising the wax cost from two to three invalidated a third purchase. Authored strategy still needs review.
7. **Keep the referee independent of the view.** Hold the seed and opponents fixed. Replay button changes through the same simulation. Preserve ties, disqualifications and fouls. Changing track lighting left the downloaded record byte-identical.
8. **Return to the last real choice.** Reconstruct a legal prefix, skip forced replies and offer a different action. Ember Pass opens its manual's example with ten options. A mate and a lost Ram are both one choice away.
9. **Name what survives a change of medium.** The manual and practice page share an example. The arena inherits the game's rules and starts from the opening. A heat can feed a sheet. Camera direction belongs to spectators. Each handoff should state what it carries and where it starts.

## Evidence boundary

Only 01 and 02 ran independent author trials. 03 and 04 used scripted checks with the installed CLI, packed MCP and browser. No balance study, player study or general claim about every sport follows from these samples.
