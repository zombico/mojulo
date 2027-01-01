# 0101 × 11 · The Gathering of Faculties

[Plan](../../../docs/4.0/0101.md) · [Commission](brief.txt) · [Requests and replies](visit.json)

**A Heel of Light** is a turn-based duel. A novice faces a veteran on steps above a village mill. His lifted blade can be a feint. Watch the shadow of his heel. On stone he stays upright through a parry. On the wet cedar sluice lid he slips for one beat. The ridge is about to swallow the sun.

## Try the decision

Run from the repository root with Node 24. Use B to retreat, a dot to wait, G to guard and C to cut. The replay prints the state available after each choice. The location and inputs are editable. No installation or rendering is needed for the recorded concept.

```sh
node research/0101/11/replay.mjs millDoor .GGC
node research/0101/11/replay.mjs millDoor ..GC
node research/0101/11/replay.mjs teaStair ..GC
node research/0101/11/replay.mjs teaStair .GB..GC
node research/0101/11/audit.mjs --time
```

| Starting point | What the player can learn | Winning paths | Losing paths | One shortest win |
| --- | --- | ---: | ---: | --- |
| Mill door | Guarding on the raised blade gets your guard hooked. Wait one more beat for the shadow. | 3 | 34 | `..GC` |
| Tea stair | A parry on stone gives no opening. Back down a step. | 11 | 248 | `B.GC` |
| Shrine bend | Backing down twice in a row ignores the first attack. Parry on stone, then move again. | 40 | 933 | `BGB.GC` |

The [audit](audit.mjs) branches on every input until the first ending. No path lasted beyond ten turns. Counts include different lengths and have no interpretation as player win rates. All wins included a wait, a heel shadow before the final guard and a slip before the finishing cut. The first draft allowed six wins without waiting. The author changed both rules and daylight across revisions, so the count difference alone cannot identify the cause.

Three checks isolate what mattered.

- **A recoverable mistake.** On the tea stair change only the third input of `.GG..GC` to retreat. The novice escapes the hook and wins with `.GB..GC`. At the mill door there is no step left for that escape.
- **The ground.** With eight beats of light in both cases, `..GC` wins on cedar and loses one step higher on stone.
- **Dusk.** On the same cedar, `..G...GC` wins with eight beats and loses with seven. The first opening still works with seven.

No fixed input string can win everywhere, even allowing one fight to end earlier. A single policy using only the previous observation reaches a shortest win everywhere. Cut on a slip. Otherwise guard on the shadow. Otherwise back down if still on stone and wait if on cedar. We derived this rule after the visit. A player who knows the starting place could memorize its winning string. The experiment establishes available information and consequences. Human readability, learning and fairness remain open.

## What the creator received

One fresh creator received the commission, a generated orientation page and a local [research CLI](board.mjs). No development history, worked solution, assigned study or required sequence. We adapted the [3.3 producer workflow](https://github.com/zombico/mojulo/blob/33bfcca60649096c29784ab57d3e294a92470556/plugins/mojulo/skills/design-game/SKILL.md) to one conceptual interaction. The installed CLI and MCP were unchanged.

| Source | Role in the visit |
| --- | --- |
| [Intention](../../../control/lib/mcp/intention.js) and [Shape a game](../../../control/lib/mcp/catalysts/shape-game.md) | Routed to game guidance. The opening included the action and proof questions, the Cube facets, study IDs and [operation guide](guide.md). |
| [Genre studies](../../../control/lib/graph/gameworld/intent.js) and [concerns](../../../control/lib/graph/gameworld/concerns.js) | The only keyword suggestion was arena brawler on “fight”. The creator chose versus fighter. The side-view study advised putting the consequential action on one line. It supplied no combat rules. |
| [Concept interpreter](../../../control/lib/world/concept.js) | The creator authored the state, simultaneous transitions, visible fields, endings and location overrides. The [adapter](play.mjs) supplies inputs, checks endings after each transition and stops play. |
| [Sword exercise](../10/duel/README.md) and [effects](../README.md) | Both were available. The author used neither. A separate test exercises the sword with and without an effect. Characters, art and export stayed outside this task. |

The route and study data came from Mojulo. We chose which tools to offer and wrote the adapter. The creator chose the study and invented the mechanic. One visit cannot measure an orientation advantage or demonstrate automatic selection of every dependency. The creator reported that long boolean rows obscured the exchange. The standalone trace now prints active observations by name.

## Accounting and verification

Orientation was free under the agreed call budget. The six sequential requests were draft, play, revise, revise, play and keep. They ran 3, 8, 7, 7, 12 and 12 trials respectively, including repeats. That is 49 runs, 21 distinct location and input pairs, 242 executed player decisions and a ceiling of 24 per run. Validation also probes the first input at each location. The last request kept 12 cases at revision 3. The creator separately checked possible paths by local computation. Authoring inference, local calculations, independent auditing and setup are outside the gameplay budget. No inference runs during play.

For a full replay install the control dependencies. From the repository root run the following on a POSIX host.

```sh
node research/0101/11/check.mjs
node research/0101/11/check.mjs --negative
```

The first regenerates orientation and compares every reply, including every trace, across separate processes. The second checks charging for errors, failed revisions, sword and feedback independence, freeze and exhaustion. To start a new visit use `node research/0101/11/start.mjs <fresh-directory> orient` and follow the generated ORIENTATION.md. The local ledger assumes a cooperative single writer.

After the visit we deferred the catalogue to orientation and edits, and the sword and effects modules to requests that use them. All recorded replies replayed unchanged. One cold full verification took about 24 s wall time and 33 s total CPU including orientation and separate CLI launches on the study host. In separate in-process samples, 100 repetitions of the 12 saved trials took about 300 ms wall time and 487 ms CPU from a fresh game, then 117 ms wall time and 120 ms CPU when timed after the audit in a new process. These samples measure different work. They give no frame rate or comparative speedup.

**Stop at this commission.** Keep the evidence as regression cases. If the next question is whether the player can actually read the exchange, preserve these decisions and test a human-facing cue before adding more techniques or genres.
