# E08 · Preservation and removal

A creator should be able to use a capability, verify the result and give it a different interpretation. A successor should be able to reproduce the result without reading how we arrived at it.

The [installed guide](../../packages/world-runtime/USAGE.md) starts with a player heading to a sanctuary. A direct crossing is blocked. Protecting 20 of 24 turns puts a five-step route on hold. After a separately approved lesson, the player can check the same note and see four steps left. The example works with an offline install and carries no research prompt.

## What the recipient gets

| Question | Public operation | What survives |
| --- | --- | --- |
| What can this resident do here? | Look at actions and obstacles | Reach, body, tools, learned skills, current laws and consent |
| How do I reach my destination? | Find route | Shortest supported route within the search limit, cost and reserve |
| Does the earlier advice still work? | Check note | Simulated replay, changed conditions and a fresh decision before each step |
| What would happen next? | Preview next turn | Local clocks, schedules and the unchanged save |
| What did looking cost? | Observation budget | Cost, coverage, accuracy and repeated observations |
| What can I change without losing progress? | Edit the layout | The generating rules, existing edit checks and explicit replacement of a layout |

A host can use its own language for those operations. The guide, Studio and the player present the decisions directly. Existing commands, source identifiers, part IDs, record keys and stored definitions stay compatible. For example, a body still limits reach after a costume change. A diagnosis still conveys no permission to act.

## What stays out

The release has no obligation to reproduce the research programme. Personal offerings, invocations, ceremonial exchanges, reflections and speculative interpretations have no place in shipped instructions, examples, agent prompts or an optional heritage bundle. There is no replacement ceremony or translated edition. Existing development history is left alone.

The [maintainer reference](../../packages/world-runtime/README.md) stays in the checkout. The archive's README is the task guide. E09 found that the installed Studio viewport also preloads the renderer dependency hook. The runtime includes that hook and the installed check fetches both viewport entries. Reproducible measurements, saved fixtures and tests can remain in source even when a user never needs them.

This is a rule for what we distribute. Users may author their own worlds. The duty transfer command and the Ember Pass chest are ordinary game content. Changing the chest label would invalidate recorded captions and obstacle descriptions. No save is scanned, rewritten or filtered.

## Why these files still ship

The [review list](../../packages/world-runtime/preservation.mjs) covers 51 runtime inputs under research. The standalone player embeds 27 of them. The other 24 support native operations, checking earlier observations or building the player.

| Inputs | Count | Consumer |
| --- | ---: | --- |
| Cascade and PCB integration | 3 | The turn evaluator imports the settlement, regional transition and site evaluation. |
| Rendering | 6 | Frame projection and layout use four modules. The Stillwater builder launches the field bake. The separate Studio dashboard preloads the dependency guard. |
| Character | 12 | Identity, appearance, practiced movement, performance and project import. |
| Ground contact | 10 | Character motion and the instrument that measures a step. |
| Science, aqueduct and town measurements | 7 | Four investigation modules, the bridge section and two files read for the light model. |
| Robotics | 13 | Simulation, benchmark, rules, protocol, three integrity lists and six controller designs. Removing an apparently unused text file breaks replay validation. |

Other non-obvious dependencies include the Python regional provider and the geometry fixtures under docs. Bellwater checks source identity. Keep the matching runtime with older saves. Matching bytes in two directories alone say nothing about which path a builder, a saved consumer or a future replay requires.

## Check the boundary

Run from the repository root with Node 24, npm and tar.

```sh
node packages/world-runtime/preservation.test.mjs
node packages/world-runtime/test.mjs
node packages/world-runtime/cli.test.mjs
node world/instruments.test.mjs
node world/render/view.test.mjs
```

The packer requires the exact reviewed research paths, scans project-owned files for known ceremony phrases and checks the installed guides and selected public surfaces for research vocabulary. It compares the archive inventory to the staged list. A phrase check catches known regressions. Read new copy in context as well.

The first test unpacks the real tarball, follows static imports from package entries, adds declared reads and checks that each reviewed path has a consumer. It builds the offline player from the extracted files, compares the static file list to the embedded graph and runs the route example. The negative cases check an extra file, a missing dependency and disallowed prose. The install and CLI suites cover data and subprocess behavior that an import graph alone cannot establish.

When retiring another file, identify each reader and whether a previous save or record depends on it. Remove only the unnecessary distribution copy. Rebuild, replay an older record, reopen the export and check the recipient's next action. Record any intentional format change separately.

E09 checks the combined installation and host adapters. These runtime checks do not certify a published registry package, a plugin host or a desktop installation.
