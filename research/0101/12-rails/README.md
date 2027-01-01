# 0101 × 12 · The Virtual Cosmos Cube across six game rails

**What does the player have to notice to win?** Six fresh authors each received an ordinary game brief and the installed PCB's opening. All six produced editable, deterministic games by the sixth call. In each one, changing just one input can turn defeat into victory. In only two did we find that a player who sees the opening must also use information revealed later to guarantee a win across the supplied starts.

Start with [The Last Downbeat](rhythm.md). Call and listen with `D.`. At the mouth the echo is −1. In the mirror cavern it is +1. The openings had looked identical. Choose left in one and right in the other. Try every possible fixed sequence and none wins both. In [The Blank Watch](story.md), asking Kit what happened plays the same role.

## Results

The first link in each row opens the author’s controls and examples. The second opens the recorded brief, guidance and requests. The last successful `args.play` is the final game. The counts in the middle include all revisions and repeats. The last column concerns only the final rules.

| Rail and game | Calls used | First trials on call | Trials | Decisions | Starts | Least information shown sufficient to win across starts |
|---|---:|---:|---:|---:|---:|---|
| [Stealth · Slack Line](stealth.md) · [visit](stealth.json) | 6 | 2 | 60 | 362 | 4 | Fixed sequence `WLHGLLHG` |
| [Racing · Last thaw on Switchback Pass](racing.md) · [visit](racing.json) | 6 | 1 | 66 | 607 | 3 | Fixed sequence `RLrLlrlRLR` |
| [Farming · Salt at the Sill](farming.md) · [visit](farming.json) | 6 | 2 | 54 | 684 | 3 | Fixed sequence `GRBBBBBBBSBS` |
| [Tactics · The Last Toll](tactics.md) · [visit](tactics.json) | 4 | 1 | 39 | 486 | 4 | Choose a route from the visible opening |
| [Rhythm · The Last Downbeat](rhythm.md) · [visit](rhythm.json) | 6 | 2 | 24 | 407 | 3 | Read a later observation |
| [Dialogue · The Blank Watch](story.md) · [visit](story.json) | 3 | 1 | 28 | 128 | 5 | Read a later observation |
| **Total** | **31 / 36** | | **271** | **2,674** | **22** | **All 22 individually winnable** |

We withheld the start name from the decision rule. The reader gets the fields in `see` and can remember previous observations. Each game's starts share a single set of rules. An input sequence stops separately at each start's first ending. The tests ask what is sufficient for a guaranteed win within these finite sets. Inferring the name of a level from the menu or memorizing its route would change the test.

## Principles extracted

1. **Give the author a decision to test immediately.** All six openings named the intended genre and exposed the same rehearsal operation. Racing, tactics and dialogue started testing on call one. The other three read the optional design card first. No author needed a game book. Keep that card optional.
2. **Let a genre suggest a question.** Tactics inherited room to walk abreast and regroup. That became a paired stride across broken ground. The story study suggested places and daily routines. The author instead made listening change the promises the keepers would accept. The guidance supplied no executable game rules.
3. **Distinguish an effect from a demand on the player.** Gritting one bend rescues a failed drive. Yet a more cautious route wins every supplied road. A designer can reasonably want either property. Test the stronger one before claiming it.
4. **Vary conditions, then check that each remains playable.** A new phase of the quay guard makes a shared route impossible while preserving individual wins. Icing bend three defeats the old racing route but admits another shared route. Icing bend two makes even a solo win impossible. These are three different design outcomes.
5. **When the goal is discovery, match the openings.** Moving the north gap in tactics defeats a rehearsed crossing. The map already exposes the change. In the cavern and lighthouse, the player has to obtain information during play. For both, we found a winning strategy using only observed history and ruled out a common route for two identical openings.
6. **Budget time for a recoverable mistake.** In the cavern, raising initial oil from 19 to 20 lets a player use the flare after a wrong final stroke. On the farm, the cistern is useful because flushing after a missed tide still leaves enough time for the crop to recover. Measure the last turn on which the player can act.
7. **Keep execution, interpretation and playtesting separate.** Archive the brief, the rules that ran, the inputs and the observed outcomes together. Machine replay can establish a choice and its consequences. Human testing must establish whether the cue was legible, the defeat felt fair or the action was enjoyable.

## One changed input

[Pressure checks](pressure.mjs) replay these examples from the same initial state and assert identical observations through the turn before the change. A suffix after an ending is ignored. These include post-visit probes. The recorded visits above remain the evidence for the authors' own trials.

| Start | Loss | Win | Decision |
|---|---|---|---|
| Yard | `WHGLWGGG` | `WHGLWGHG` | On bell 7 recast high after missing the low crossing. |
| Summit | `RLRLrLrlRlR` | `RLRLRLrlRlR` | On bend recovery, steer right under power. Finish in 52 seconds instead of 53. |
| Calm | `..B...B..S.S.` | `..BR..B..S.S.` | Flush on day 4 after the missed tide. |
| Last | `D` | `P` | On the last beat move both couriers. |
| Mouth | `D.LD.RD.RD.LD.RD.RD.L` | `D.LD.RD.RD.LD.RD.RDFL` | Strike the flare on pulse 20, then use the remembered echo. |
| Bank | `KRMLSSS` | `KRMLMSS` | On line 5 ask again after making the wrong promise. |

## Method and limits

- The branch starts at [×12](../12/README.md), commit `6d073df0`. Its full Git tree matches the candidate used during the trials. The installed package identifies itself as `mojulo@3.3.0`. It is the local research build with the updated ×12 opening, including immediate rehearsal. We compared the installed guidance, route, sweep and evaluator sources with the candidate. No runtime changes were made for these six games.
- Six independent authors worked in two overlapping groups of three. They had no prior conversation, no source inspection and no access to one another's designs by instruction. Each had its own working directory and state, the same [meter](../12/meter.py), the same installed CLI and a single free `forward_context` using its verbatim brief. We queued CLI launches via a shared lock after four concurrent free launches exited with signal 9. All four were retried before paid testing. The timing records include those attempts. This is not a latency benchmark.
- Each author could spend up to six calls including errors, with 1–12 trials per sweep and 1–24 inputs per trial. Local input preparation and analysis of replies were free. Authors were asked for a tested choice prototype, controls, cues, a failure and a recovery. They could stop early. All 31 paid calls completed, including three design reads and 28 sweeps. Equal ceilings do not imply equal tokens, reasoning time or CPU use.
- [Replay](check.mjs) checks every executed turn via full trace digests. A separate [packed MCP replay](transport.py) reproduced all six openings and all 271 trial traces. The 22 starts include a checkpoint in tactics. The [observation check](sight.mjs) repeats the no-common-win test without it. No second author used MCP.
- [Search](probe.mjs) branches over every legal key. It merges identical full states at the same depth, retaining hidden state. For a common input, it tracks the ordered tuple of still-active worlds, stops each win, and discards the entire branch on any loss. All searches completed within the 250,000-state limit. Every reported witness is replayed by the native evaluator. [Summary](summary.json) records the counts, shortest winning sequences and one substitution per game. A separate lookup built from winning traces checks if identical observed histories prescribe consistent next moves, then replays without using hidden state or the location name to select moves.
- One author per hand-selected English brief. The two groups differ in genre and author. There is no comparison against an unaided author. The result demonstrates feasibility under the installed guidance. It cannot establish the gain attributable to the Cube, general reliability, or an advantage for any genre. The probes beyond the authors' starts were chosen after examining the results. These are turn-based choices, with no rendering, audio, real-time controller, VFX or human playtest.

## Reproduce

From the repository root on Node 24, with no install for the first three commands.

```sh
d=research/0101/12-rails
node "$d/check.mjs"
node "$d/sight.mjs"
node "$d/pressure.mjs"
```

For an installed copy of this candidate, replay through packed MCP or try one final game over the CLI.

```sh
python3 "$d/transport.py" "$(command -v mojulo)"
node -p 'JSON.stringify(require("./research/0101/12-rails/rhythm.json").calls.at(-1).args)' | mojulo call run_experiment_sweep --json -
```

For the next author test, keep the opening and budget fixed. Ask for two individually winnable starts that look identical until the player investigates. Check whether a fresh author can produce that distinction deliberately and whether a fresh player can use it.
