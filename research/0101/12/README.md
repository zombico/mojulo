# 0101 × 12 · The Virtual Cosmos Cube

[Commission](../11/brief.txt) · [Opening guidance](orientation.txt) · [Creator’s design](mill.md) · [Six requests](visit.json) · [Final rules](mill.json) · [Trace rows](traces.json)

One fresh author made **The Last Sun on Mill Bridge**. The novice needs to leave two chalk marks on a veteran’s sleeve before dark. The veteran drops his feint after the first touch. A mill wheel sprays the bridge every third beat.

The installed PCB supplied the author’s orientation. It recognized a possible one-on-one contest, raised the side-view study’s question about keeping the action on one line, and explained how to test original rules. The previous study’s separate game desk was absent. The author could ignore the study. The author wrote the entire duel, including its ground, clock and moves.

## What the player can do

On beat six the veteran has committed. The apprentice is standing on wet cedar, with one step of dry ground left behind. Both the attack and the spray are already in the observation. Waiting is a dot, P parries, B backs up and C makes a mark.

| Change | Start | Inputs | Result |
| --- | --- | --- | --- |
| Parry on wet cedar | Stair | `..PC.PC` | Slip on beat 6 |
| Advance only the wheel’s phase | Later | `..PC.PC` | Win on beat 7 |
| Retreat instead of parrying on beat 6 | Stair | `..PC.B.PC` | Win on beat 9 |
| Pass up the first opening | Stair | `..P...PC.PC` | Win on beat 11 |

The [independent check](audit.mjs) replays from the start. It branches on every key and reuses a suffix only for identical full observations at the same turn. The test checks that every state variable is observed. Counts end at the first win or loss. They do not estimate human odds.

| Start | Decision states | Wins | Losses | One shortest win |
| --- | ---: | ---: | ---: | --- |
| Stair | 142 | 58 | 5,265 | `..PCB.PC` |
| Later | 154 | 73 | 6,222 | `..PC.PC` |
| Bridge | 83 | 15 | 757 | `.BPC.PC` |
| Wall | 34 | 5 | 230 | `..PC.PC` |

All 151 wins include a wait. No fixed string wins everywhere, even if some fights stop early. **The wheel is avoidable.** Back up to the wall before fighting, then use `..PC.PC`. This wins from every combination of the three ground positions and three wheel phases. The setting changes possible results and supports a choice of strategy. It does not force the player to read the spray. Keep this counterexample for any stronger claim. A fair-feeling defeat, rewind UI, readable images and real-time controls remain proposals.

## What is native

- [Intention](../../../control/lib/mcp/intention.js) distinguishes a new game with decisions from inspection, revision or standalone effects. [Forward context](../../../control/lib/mcp/tools/context.js) checks whether the current caller has the rehearsal operation. It loads the [Cube questions and an optional study](../../../control/lib/mcp/virtual-cube.js) only on that route. The hint uses a bounded English heuristic and the existing genre and concern data. It does not infer the game rules.
- The existing [experiment tool](../../../control/lib/mcp/tools/research-sweep.js) accepts play alone. Its [choice evaluator](../../../control/lib/world/choices.js) passes the old state and current input to the concept interpreter, checks the new state for endings, and returns the requested fields. Each trial starts from its location overrides. No model calls, graphics, saves or new dependency. The JSON is the editable handoff. There is no automatic translation to a real-time controller.
- The operator supplied the unchanged brief to forward_context for the free opening. The [meter](meter.py) only forwards CLI calls and records the budget. No bespoke tool list, worked duel, earlier game or development history went to the creator. The measured candidate was an offline npm pack installed with the existing dependency kit. The author used the CLI. A separate [stdio MCP replay](transport.py) checked orientation, all four simulation batches and the final trace rows against the CLI. That check used the same rules and no second creator.

## Budget and friction

One free orientation, six paid calls including errors, up to 12 trials per request and 24 decisions per trial, as in [11](../11/README.md). The author set an earlier in-game deadline of 12 beats after the initial trial. The first two calls read a catalyst and opened design intake. No game book was stored. The other four calls tested 5, 12, 12 and 12 sequences. The 41 trials covered 25 distinct start/input pairs and 308 executed decisions, including replays. The final dozen split evenly between wins and losses. The check also reproduces every observation from the previous 49 trials after converting positional rows to named fields.

Cold CLI launches cost about 54 seconds across six calls plus 10 seconds for orientation here. Logged handler time for the four simulation batches totalled 57 milliseconds. Launch time includes loading the studio, dispatch, process shutdown and competing work on this host. Neither figure is a frame time. The author’s thinking, local scratch work and the separate checks are outside the playback budget. Equal caps do not establish equal compute or a speedup.

The author reported that the two design reads added little. After the visit we clarified that a rehearsal can start immediately, and shortened the flat game tool descriptions to keep the existing connection budget. The recorded opening predates that clarification. We checked the updated CLI guidance and MCP replay. Savings for a future visitor remain unmeasured.

## Reproduce

From the repository root on Node 24 the first check needs no install. The others use the installed build of this branch. The installed command reads the file before dispatch.

```sh
node research/0101/12/audit.mjs
mojulo call forward_context --intent "$(cat research/0101/11/brief.txt)"
mojulo call run_experiment_sweep --json @research/0101/12/mill.json
python3 research/0101/12/transport.py "$(command -v mojulo)"
```

For a new metered session place meter.py and the brief as brief.txt in an empty directory with the installation at kit/studio/node_modules. Run the script with no arguments for orientation, then with a tool name and the JSON on stdin per call. The archive stores the original requests, simulation endings and final observations. It omits host-specific logs and local scratch files.
