# 0101 × 07 · The Virtual Cosmos Cube

Can a rule learned from a guard survive in a kiln? This [local study](../../../docs/4.0/0101.md) recovered one temporal relationship, compiled it into two playable designs and changed one design's goal. The source is [the 3.3.0 release](https://github.com/zombico/mojulo/tree/33bfcca60649096c29784ab57d3e294a92470556). The target uses the 4.0 [concept interpreter and inheritance operations](../../../control/lib/world/concept.js). The compiler lives here as a research CLI. The installed MCP and CLI are unchanged.

## What the player can try

- **Moon bridge.** Dash across 18 spans or hide. The watch alternates three lit beats and three dark ones. The third distinct sighting loses the crossing.
- **Night firing.** Fuse 12 layers. A flame raises the heat one point. Venting removes two. Above six the glass melts. Three separate ignitions crack it. Try five flames, two vents, four flames, two vents, three flames.
- **Revision.** The same actions leave three layers to go. Only the goal changed. Each game grants 24 decisions. Inside the Cube shows which operations the compiler chose.

These are original, turn-based illustrations. The released game contributed the behaviour of one watcher and its failure mechanic. The layouts, controls, target bindings, new hazards, artwork and goals were designed for the experiment. The export does not recreate a full 3D level, animations, combat or the original guard's navigation.

## Chibaku Tensei and the Cube

Start with the consequence the player must be able to bring about. Pull in its producers, their inputs and the visible feedback needed to act. The Cube describes the responsibilities of these relationships. [Assembly](weave.mjs) follows dependencies from the requested output and unifies the roles of stimulus, progress and local hazard. A verified pair of Mind and Power in the source supplies the timing study. Changing the desired result changes which operations execute. A second provider for a required role must be resolved.

| Responsibility | Moon bridge | Night firing |
| --- | --- | --- |
| Soul | Dash or hide | Flame or vent |
| Space | Alternating watch over the bridge | Capacity of the chamber |
| Mind | Did the guard see the dash? | Did heat rise? |
| Power | Advance, resolve alarm and exit | Add layers, check overheating and strain |
| Time | One decision per beat | One decision per beat |
| Reality | Show crossing, light and warning | Show glass, heat and warning |

The final programs have nine shared operation names, five specific to the crossing and six to glass. The common hazard slot is empty for the crossing. A colour inquiry pulls just three dependencies in the planner. That is a scope check only. No colour-only player was built. The verifier removes the chamber or warning, tries a cycle, duplicates a provider and removes the source resonance. All are rejected. The supplied operation catalogue is small. Checking a declared dependency is easier than discovering a missing one.

**Manufactured ignorance.** Keep the player question fixed. Give the learner a binary input channel and the first failure beat only. Keep the release source, event stream, clock, threshold and answer outside its interface. The experimenter chose the channel and wrote a family of 32 possible laws after inspecting the source. The learner independently discriminates within that family. It cannot infer arbitrary mechanics or recover an author's motives.

**Catapult.** Ask whether one long exposure and several short exposures have the same consequences. A deterministic search chooses the probe with the smallest worst remaining group. The first answer left six candidates and the second left one. A contradictory answer or unresolved tie blocks compilation. Total exposure, streaks, decay and several quiet intervals compete. Only supported interval laws have a target binding.

**World Seed.** Preserve the verified source relation, source digest, assumptions, observations, selected rule and unresolved questions. Inherit the concept using 4.0, omitting a deliberately supplied source distance variable. Enumerate its ten reachable states with the actual interpreter. Validate the table on reopening. Only local play operations and fixed transition tables are needed in the HTML. This seed is a study record, distinct from a live resident save. The public World Tree and GPU subsystems were not part of this trial.

## What the source actually did

The [inventory](inventory.json) enumerates six facets with 86 settings, 55 genre presets, 35 rails, 63 mechanics, 28 concerns, three registered resonances, nine departments and 24 chapters. It also lists recipe, skill and catalyst files under the documented selectors in [source.mjs](source.mjs). A listing establishes availability only.

We generated a 3.3 quick sneak game with one watcher and a three-alarm limit. The released Studio produced a level whose watched-sneak resonance passed. We placed its guard and a stand-in player in controlled positions before each real simulation step. Six metres in front means exposed and 40 metres means out of range. We retained the released mind, cast events, bus reactions, watches and lowered failure condition. This isolates the timing law from pathfinding and geometry. A run stops on failure or after 24 inputs.

At eight samples per second, three complete quiet samples between contacts rearm a sighting. Continuous exposure counts once. At four samples per second, one quiet sample suffices. Transfer preserves beats at the chosen sampling interval. Changing the sampling interval requires checking the rule again.

| Release condition | Learned quiet beats | Failure on episode | Unseen traces matched |
| --- | ---: | ---: | ---: |
| Three alarms at 8 Hz | 3 | 3 | 1,280 / 1,280 |
| Two alarms at 8 Hz | 3 | 2 | 1,280 / 1,280 |
| Four alarms at 8 Hz | 3 | 4 | 1,280 / 1,280 |
| Three alarms at 4 Hz | 1 | 3 | 1,280 / 1,280 |

Each condition checks all 1,024 ten-beat strings and 256 seeded 24-beat strings against the release, comparing both event positions and the terminal beat. The same test inputs recur across conditions. These [checks](audit.mjs) were separate from discovery. We searched reachable states of the three designs, then replayed one witness per ending through the original rig and offline Chromium. [Browser results](browser.json) cover eleven paths, undo, reset, all three tabs and a phone-sized viewport. No unexpected requests or page errors occurred. The HTML is a local game with no inference, remote assets or agent dependency.

## Where the representation fails

Two guards can produce identical uninterrupted visibility while requiring different outcomes. In five beats AAAAA gives one sighting. ABBBA gives three. A's memory resets while B watches. A shared visibility bit cannot distinguish those histories. In a separate [boundary test](identity.mjs), two copies of the released watcher supplied the evidence to choose between pooling visibility and keeping separate observer states. Pooling got 116 of 729 six-beat histories wrong. Separate memories with one shared alarm total got [all 729 right](identity.json). The inputs allow either guard or neither to see the player each beat. Simultaneous sightings remain open. The second representation was supplied by the researcher and selected by the check. The shipped demonstration uses one channel.

Keep a distinction when collapsing it changes what the player can do or what happens next. Record the counterexample alongside the condition under which the cheaper representation is valid.

## Cost and scope

[Recorded run](results.json) · [six calls](run.sh) · [offline audit](browser.py)

| Search over the same 26 probes | Source runs | Actual source steps | Median warm time |
| --- | ---: | ---: | ---: |
| All probes | 26 | 484 | 12.502 ms |
| Stop at the first unique fit in fixed order | 5 | 105 | 3.321 ms |
| Choose a separating question and stop | 2 | 31 | 1.276 ms |

Fifteen timed samples per method after three warmups, rotating the order. Selection time is included. This measures the search inside a loaded process. Two observations for this candidate set do not establish optimality. The first two CLI calls spent about 13.7 seconds combined, including two Studio loads, inventory and source preparation. The remaining four spent about 44 ms combined inside the handlers. Timings exclude process startup. Shortening the search does little for that total. Loading only what the chosen source needs, or keeping an already verified source resident during authoring, is a higher priority to measure. No frame-rate or end-to-end speedup was demonstrated.

The six calls were scripted research CLI invocations in separate processes. Development, reference setup, measurement, negative controls and verification are outside that count. This is distinct from 06's independent agent visits. The two source probes were internal work billed in the table above. A decision costs one simulated unit with the same 24-unit ceiling in each game, including the revision. No resident turns or gas were spent. No AI tokens were used in play. Authoring used AI.

## Reproduce

Use Node 24, the control dependencies, Git with the 3.3 release object, Python Playwright and Chromium. From the repository root, use a new directory per visit. The archived modules execute locally. Use only a trusted checkout.

```sh
set -eu
d=research/0101/07
work=$(mktemp -d)
git archive 33bfcca60649096c29784ab57d3e294a92470556 control/lib control/package.json | tar xf - -C "$work"
ln -s "$PWD/control/node_modules" "$work/control/node_modules"
sh "$d/run.sh" "$work" "$work/visit"
node "$d/study.mjs" "$work" "$work/visit"
node "$d/identity.mjs" "$work" "$work/visit"
python "$d/browser.py" "$work/visit"
```

Set MOJULO_CHROMIUM if using an existing Chromium executable. The visit folder holds the source specimen, editable plans, seed, call ledger, reports and The-Virtual-Cosmos-Cube.html. Use the source and rules to revise and regenerate. The page is a standalone export.
