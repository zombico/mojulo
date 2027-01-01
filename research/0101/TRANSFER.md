# 0101 · Running transfer tally

**Twelve passes, thirty-five principles.** Continue the numbering when another pass yields something that can be tested in a second game. The links lead to the design notes, fixtures and reproduction steps.

## Merge order

| Pass | Where it lives | What travels |
| --- | --- | --- |
| [01 · Six rails](12-rails/README.md) | [2a53610b](https://github.com/zombico/mojulo/commit/2a53610b64442a2158527c4c2c1574dfb7a9ca33) · inherited by ×14 | Six briefs, transcripts, trials and checks of what a player must observe. Already in the shared base. |
| [02 · Tabletop strategy](board-strategy/README.md) | [e1d1ccc9](https://github.com/zombico/mojulo/commit/e1d1ccc99093623a5a33a1f1e82aee9ae400b6db) | Independent authoring, playable rules, player help and rehearsal via run_experiment_sweep. |
| [03 · Game books](game-books/README.md) | [174b09ca](https://github.com/zombico/mojulo/commit/174b09ca55b4f46572b9b06d73f346f02910b67e) | publish_game_book, linked blocks, offline editions and reissue. Uses the boards from 02. |
| [04 · Battle City](battle-city/README.md) | [b2dab677](https://github.com/zombico/mojulo/commit/b2dab67789ba656fead037760eb0c8e99bc42328) | design_game rehearsal, verified track results, board retry and full-game recipes. Shares the example resolver with 03. |
| [05 · Game interface](game-interface/README.md) | [e5c3c054](https://github.com/zombico/mojulo/commit/e5c3c054dc112c572a5b5d03a512c189f921f5ca) | get_play_vocab game-interface, read-only interface rehearsal, three repaired sample sources and a bilingual race review on 04. |
| [06 · Mojulo Fighter](fighter-01/README.md) | [ea01bfe5](https://github.com/zombico/mojulo/commit/ea01bfe5f68213bf1765d1bfc367dd2542e51c9d) | fighter-exchange, versus practice in run_experiment_sweep, restored move descriptions and two editions of three independently authored fighters. |
| [07 · Fighter in the arena](fighter-02/README.md) | [8ef82937](https://github.com/zombico/mojulo/commit/8ef82937e4c94ac51a6f0dd8504b984a35c7cc57) | withExchanges, measured character practice, visible arena limits and live CPU handoff. |
| [08 · Fighting formats](fighter-03/README.md) | [ef4c23fb](https://github.com/zombico/mojulo/commit/ef4c23fbbeabc9900f29d42b3ec4bb4cd0c1cc41) | composeFight, withFightFormats, round scoring, visible boundaries, save and reopen, CLI and MCP rehearsal. |
| [09 · B01 Street contact](brawl-01/README.md) | [477f85de](https://github.com/zombico/mojulo/commit/477f85de6df2b2b75756b209a67490c514882f6e) | withStreetContacts, three independent controllers, cross-fighter recordings, revised plans and live handoff at contact. |
| [10 · B02 Street intelligence](brawl-02/README.md) | [86094a0e](https://github.com/zombico/mojulo/commit/86094a0ed0bb1f78ab0f73984471337c9de93eb4) | withStreetGroups, Mind Gem roles and Group formations on the B01 street. Three independent crowds, six player strategies and six modes. |
| [11 · FL01 Flight handling](flight-01/README.md) | [c9cdc370](https://github.com/zombico/mojulo/commit/c9cdc37033df2fc6caa8936f48833c2a8ac6a3c8) | Read-only play.flight, flight-handling card, native vehicle trials, independent pilots, 3D handoff. |
| [12 · FL02 The Inheritance of Air](flight-02/README.md) | [Branch history](https://github.com/zombico/mojulo/commits/0101-tabletop-strategy/research/0101/flight-02) | Optional air and rudder in native Earth flight. Share wind with a 3D airfield, shift gusts and compare first contact through play.flight. |

Passes 02–12 are cumulative on **0101-tabletop-strategy**, based on ×14 at 3407c2df. Take the branch as a whole starting from that base. Through pass 09 a three-way check of shared source files against 0101-consolidated at dd8b4c72 resolved cleanly for the cumulative diff. Pass 10 also touches brawl-crowd.js, unchanged at that destination since ×14. Applying earlier commits separately may collide with the third-person sword guide. Keep all routes in control/lib/mcp/intention.js and machine-guide.js, and gameplay, tabletop, versus and flight studies in tools/research-sweep.js. Recheck against the current destination before merging.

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
21. **Give victory its own rule.** The same aerial dash can extend an attack or save a fighter outside the ring. Let the scoring rule supply the visible boundary.
22. **Replay identical inputs under different rules.** The same light wins First touch, opens a chain in Sky rush and leaves Clinch undecided. Keep the cast and starting gap fixed.
23. **Count how a match ended.** Of 54 ring matches, 43 ended at the line and 11 by knockout. A completed match alone cannot show whether the new objective mattered.
24. **Carry the decision and its buttons separately.** Test the exact recording, let the same plan react to the new body, then allow revision. Two Serein revisions cleared after both earlier tests failed.
25. **Keep every target of a blow.** Record who was reached, when and where. Vesper’s kick catches two opponents on frame 459 for different damage. Mark both contacts in the playable view.
26. **Hand back the fight at the decision.** Preserve the crowd, movement, recovery and buffered input at the selected frame. Give the player room to see the exchange without moving its physical boundaries.
27. **Decide who may approach separately from who can land a hit.** Group chooses positions and eligibility. The street checks readiness, distance, attack claims and recovery. Keep a committed move when eligibility rotates.
28. **Remove one response and replay the decision.** Against Ash, Oak's Darya lost 79 HP after the pincer and none without it. Against Oak, Elm's Vesper only cleared with the response enabled. An enemy adjustment can give the player an opening.
29. **Keep the individual matchups behind the total.** Changing everyone to the same temperament moved the count from 13 clears to 12. Five matchups changed outcomes. A single count hides the reversals.
30. **Measure the transfer separately from the replay check.** Six of seven fixed-input successes used the very same vehicle. Only one of twelve vehicle swaps worked with the original buttons.
31. **Give the pilot both an objective and a limit.** Record gate entry separately from bank, stall or arrival speed. The jet reached all three gates under three different handling constraints.
32. **Test whether a system changes feasibility or just time.** Holding power even kept all 18 orbital goals achievable. Shifting power still saved Tide’s shuttle 4.8 seconds on the original route.
33. **Make the visible cue answer to the same force as the player.** A single air sample moves the trainer and the sock. Replay calm inputs in a steady wind and verify that the lateral displacement equals wind speed multiplied by time aloft.
34. **Separate position, direction and motion at contact.** With rudder removed, every pilot landed within half a metre of center and pointed over ten degrees off. With gusts, Cirrus aligned the nose but slid sideways at 2.03 m/s.
35. **Move the shared clock before ranking strategies.** Pilots arrive at different times. Advancing the gusts by six seconds changed the precision passes from Tide and Ember to Cirrus alone. Count the reversals and keep the actual arrival times.

## Evidence boundary

Passes 01, 02, 06, 09, 10, 11 and 12 ran independent author trials. Pass 06 used a local author desk, native replays and isolated read-only transport checks. 03–05 used scripted checks with the installed CLI, packed MCP and browser. 07 replayed 22 lines in the 3D World channel and checked the keyboard handoff. 08 checked 108 formats in both seat orders, replayed all 216 matches and reopened a mixed format in the arena. 09 used 18 isolated move comparisons and 27 street recordings. Authors used state observations, then reviewed the 3D presentation before revising. 10 reused those controllers and gave each author a draft and six revisions on the enemy side. All 108 selectable browser results matched the native simulation. 11 compared 126 handling recordings in two dedicated 3D scenes using native flight rules. 12 checked 72 base replays and 144 gust timing cases including six repeated base cases. Authors saw numeric state. The browser uses their actual control inputs. Separate read-only CLI and MCP trials agreed. No balance study, player study or general claim about every sport follows from these samples.
