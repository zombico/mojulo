# 0101 × 13 · The World That Holds Together

**A spare flare changes what a player has to know.** In the cavern, you can use it to buy time for a wrong guess and steer by how many forks you crossed. Take the flare away and you have to listen to the echo. Miss the final stroke and you need the flare to survive. It drowns out the echo, so now you have to remember which way it pointed.

We ran the same search on the [Mill Bridge duel](../12/README.md) and [six independent games](../12-rails/README.md). The rules, starts and controls are the originals. We hid start names. A controller can count turns and knows the rules and possible starts. A guaranteed win means one strategy works from **every supplied start** for that game within 24 inputs. A player can stop at the first ending.

## What the rules demand

| Game | Starts | Least observation sufficient with all controls | Controls required across winning strategies |
| --- | ---: | --- | --- |
| [Slack Line](../12-rails/stealth.md) | 4 | One sequence, `LLHGLLHG` | Cast high and signal. A blind sequence also needs low. |
| [Switchback Pass](../12-rails/racing.md) | 3 | One sequence, `RLrLLrLLLlR` | All four steering and braking combinations |
| [Salt at the Sill](../12-rails/farming.md) | 3 | One sequence, `GRBBBBBBBBSBS` | Both harvests, gate and flush |
| [Mill Bridge](../12/README.md) | 4 | Read the ground once at the start | Wait, parry, retreat and mark |
| [The Last Toll](../12-rails/tactics.md) | 4 | Read the first bell count or the north gap | Paired stride, A east and A south are common to every solution. At least two more controls are needed. |
| [The Last Downbeat](../12-rails/rhythm.md) | 3 | Read the live echo or the count of completed forks | Call, listen, left and right |
| [The Blank Watch](../12-rails/story.md) | 5 | Read Kit's response as it changes | Both questions and all four promises |

The controls column allows every visible cue and recall. It lists what becomes impossible to remove individually. The listed actions alone need not suffice for the strategy in the previous column. In tactics four different minimal control sets work. In dialogue Mara's response plus either fog timing or distance to the reef can substitute for Kit's response. In tactics either courier's current column can substitute for reading the opening.

From all 26 starts, a turn counter and the **current** observation suffice, even where the opening also offers a route. This is an existence result. A timed sequence can be hard to learn. The test asks whether the game forces the player to react or to retain a vanished cue. It says nothing about human attention, readability, enjoyment or skill.

## What changes after a mistake

[Recovery search](recovery.mjs) pairs recorded wins from different starts where different readings led to different inputs at the same turn. It substitutes a third input in both. If both are still playing and now see identical values, it freezes those prefixes and searches all continuations. The original clock runs throughout. The test concerns recovery after those histories, regardless of whether a perfect strategy would take them.

We found 21 distinct pairs of prefixes. The three dockside pairs could recover on the current view. All 18 cavern pairs needed an earlier view. Fifteen needed a window of three observations including the current one, and three needed four. Repeated physical situations can have different prefixes. This is a targeted search of recorded paths, so zero pairs elsewhere leaves other mistakes open.

| Before input | Mouth | Mirror | Decision |
| --- | --- | --- | --- |
| 18 | Echo −1 | Echo +1 | Miss the last stroke in both by pressing `.` |
| 19 | Two oil | Two oil | Call with `D` |
| 20 | One oil | One oil | Light the flare with `F` |
| 21 | Echo gone, three oil | Echo gone, three oil | Left at the mouth, right in the mirror |

All displayed fields agree on inputs 19–21. Switching just that final key leaves five forks crossed with two oil and no winning continuation. Keeping one left/right distinction from input 18 is enough. The four-observation window measures how far back to look. It does not imply a need to store four full screens.

## A check for the creator

Ask whether another action substitutes for the intended perception. With just high cast and signal on the dock, both guards must be read. Adding low cast permits a fixed sequence. In the cavern the flare creates both a shortcut and a recovery. Removing it would erase the very moment that tests memory. Before changing a rule, preserve a replay of the alternative it offers and decide which choice the player should have.

This covers the relationships encoded in the choice rules. The author supplies the meaning of actors and places. Separate actor and geography references, physical controls, rendering and human perception remain untested.

## Reproduce

Run `node research/0101/13/check.mjs` with Node 24. Add `--write` to regenerate [results.json](results.json). No installation, network, model or GPU is needed. The original seven visits used 37 of 42 possible paid calls. This follow-up reuses their final games, with no new author calls and zero AI tokens in play. The 24-input ceiling and native limit of 12 trials per request stay fixed. The extra offline search has its own cost.

- [Study](study.mjs) removes visible fields and controls without renumbering inputs. Once a set works, it shrinks the set and tries excluding each surviving member. Every other minimal set must omit at least one of them. Cues and controls are tested independently and then cues are tested again for each minimal control set.
- [Search](witness.mjs) groups live worlds by what the controller can see at a given turn. Fixed sequences ignore observations. Opening and full-history groups can split permanently. With only recent views, worlds may become indistinguishable again. The search assigns actions jointly across groups each turn. A single unwinnable world rules out a shared continuation. A limit of 250,000 expanded states per search stops the check as unknown if reached.
- Every successful policy is rebuilt as a table indexed by input number and permitted views. The verifier rejects conflicting actions, then replays through the native choice interpreter. Per-start tapes are evidence for this table. The controller never receives a start name or hidden variable.
- The seven studies and recovery searches used 891 searches, 641,179 state expansions and 83,928 uncached state/action transitions. Peak expansions per search were 7,433. Counts cover the final search run and exclude candidate generation, native replay verification, separate regression assertions and development runs. These are offline research costs. No speedup or equal CPU use is claimed.
