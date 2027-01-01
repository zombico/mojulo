# 0101 · Running transfer tally

**Eight passes, twenty inherited principles and one test of transfer.** Continue the numbering when another pass yields something that can be tested in a second game. The links lead to the design notes, fixtures and reproduction steps.

## Merge order

| Pass | Where it lives | What travels |
| --- | --- | --- |
| [01 · Six rails](12-rails/README.md) | [2a53610b](https://github.com/zombico/mojulo/commit/2a53610b64442a2158527c4c2c1574dfb7a9ca33) · inherited by ×14 | Six briefs, transcripts, trials and checks of what a player must observe. Already in the shared base. |
| [02 · Tabletop strategy](board-strategy/README.md) | [c7b21b2b](https://github.com/zombico/mojulo/commit/c7b21b2b215948e1477b70f0efa9ddbf0c590556) | Independent authoring, playable rules, player help and rehearsal via run_experiment_sweep. |
| [03 · Game books](game-books/README.md) | [64129f26](https://github.com/zombico/mojulo/commit/64129f26846955436fd726e4c54575bbe33a1853) | publish_game_book, linked blocks, offline editions and reissue. Uses the boards from 02. |
| [04 · Battle City](battle-city/README.md) | [33d5fa83](https://github.com/zombico/mojulo/commit/33d5fa83463f8c7e35f50bcc18d78af7c77c6c2e) | design_game rehearsal, verified track results, board retry and full-game recipes. Shares the example resolver with 03. |
| [05 · Game interface](game-interface/README.md) | [4f9aceff](https://github.com/zombico/mojulo/commit/4f9aceff7181d9262cc21b74369ad2c3615bc642) | get_play_vocab game-interface, read-only interface rehearsal, three repaired sample sources and a bilingual race review on 04. |
| [06 · Mojulo Fighter](fighter-01/README.md) | [fa42b73f](https://github.com/zombico/mojulo/commit/fa42b73f1b082b63b39d3cc94266d16a3dc63f22) | fighter-exchange, versus practice in run_experiment_sweep, restored move descriptions and two editions of three independently authored fighters. |
| [07 · Fighter in the arena](fighter-02/README.md) | [6040f5ea](https://github.com/zombico/mojulo/commit/6040f5ea276578d4bc82a9976ce815a9627ea6fc) | withExchanges, measured character practice, visible arena limits and live CPU handoff. |
| [08 · The Inheritance of Decisions](22b/README.md) | 0101-consolidated × 22B | game-decision, island input recordings, matched replays and read-only reviews. |

Passes 02–07 were integrated together from 3407c2df through 6040f5ea on **0101-tabletop-strategy**. The destination at dd8b4c72 also carries local work through ×22. The shared guide, intention routing, creator and experiment sweep keep both lines. The hashes above identify the source lineage used for this transfer.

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
10. **Choose the reading pace.** Glance at the clock, scan choices between turns and study results when action stops. Leave the centre open during play.
11. **Distinguish fact, focus and request.** The game owns the fact. A screen owns focus and drafts. An emitted action records a request from a seat. Only the host can confirm the outcome. Reject duplicate broadcast coverage.
12. **Rehearse before styling.** Start in greybox, inspect the bindings and try a disabled choice. One sequence kept its focus and action across all 14 theme presets. A mandatory decision remained mandatory.
13. **Keep the words alive.** Art can change. Names, marks, directions and controls remain readable as data. The race review changes language without changing its recording.
14. **Return the controls.** The active screen gets the press. Give the desk focus back on exit and stop polling. Check the same trip with different input devices.
15. **Carry the opponent’s reply with the move.** Preserve the opening and a comparison. One frame of approach reverses June’s spacing result. Swap the opponent to learn what the body and reach contribute.
16. **Keep the old inputs when revising.** Four of six original rival tests passed after revision. Serein’s light answers a fifth pairing through a different decision. Keep the two results distinct.
17. **Measure the tactic and the match separately.** Darya won 21 of 32 first-edition rounds while her corner counter missed both rivals. Vesper’s bait improved as her wins fell from 15 to eight.
18. **Measure again when the body changes.** Character reach and the distance between planted legs can change an opening even with identical pad inputs. Recheck the actual roster and lane.
19. **Keep the old starting mark.** Show the player both spacings. At 800 mm Darya’s rush succeeds anywhere. At 1300 mm the wall matters. The new miss costs less than the old punishment.
20. **Let practice use the game camera.** Make the arena edge visible. Verify recorded choices in the same stage the player can enter, then hand control back for a fresh round.

21. **Give the next author the inputs as well as the outcome.** Carry a comparison across tools. Replay the same approach before changing the steering or timing. If the position cannot be reached, report where the evidence stops. A new approach answers a different question.

## Evidence boundary

Passes 01, 02 and 06 ran independent author trials. Pass 06 used a local author desk, native replays and isolated read-only transport checks. 03–05 used scripted checks with the installed CLI, packed MCP and browser. 07 replayed 22 lines in the 3D World channel and checked the keyboard handoff. No balance study, player study or general claim about every sport follows from these samples.

Pass 08 uses scripted visits on two copies of one save. It tests transfer between interfaces and revisions. It adds no independent author or player trial.
