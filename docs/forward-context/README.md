# Forward Context 4.0 research

Start with the [agent interface](entry/README.md), its [interactive preview](entry/Forward-Context-4.html) or the [Rain Pavilion recording](start/Rain-Pavilion.html). Run Node 24 from this directory.

~~~sh
cd entry
node fc.mjs
node --test test.mjs
~~~

The preview uses the Study 19 resolver, the reference ISA and a snapshot of the memory and interrupt adapters. The installed Mojulo CLI and MCP are unchanged. The [virtual PCB](board20/README.md) and [composition results](compose25/README.md) explain the earlier experiments.

## Study 01


Can a new caller find a possible cause, distinguish a previous finding from a current measurement and inspect a change without owning the simulation?

From this directory, run with Node 22 or newer. No install or studio required.

```sh
node cli.mjs
node cli.mjs locate "Why are there wet footprints under the roof?"
node cli.mjs inspect surface.marks
node cli.mjs trace rupa.water surface.marks
node cli.mjs recall life.contact
node cli.mjs resolve form.roof
node --test forward.test.mjs
```

The first call returns six addresses and the available operations in 497 UTF-8 bytes of compact JSON. The default response budget is 1,600 bytes. Pass a budget of at least 128 bytes to the JS function. A response that exceeds a valid budget reports the size needed. Locate matches explicit English words. Inspect shows incoming and outgoing relationships. Trace follows a shortest directed path through the documented relationships. A roof masks direct rain, yet water can arrive from elsewhere. A path alone cannot establish which cause produced a particular mark.

## Observe an existing world

The CLI is portable and disconnected. To observe, import forwardContext and compare from forward.mjs in a host with the [tidal mill](https://github.com/zombico/mojulo/tree/fc991e028cd77e44eb8d228dbf2994006895d4b4/docs/cosmos-composition/mandala) public interface. Pause the simulation before taking precise samples.

```js
const here = () => forwardContext({op:'observe', x:5, z:3}, world);
const before = here();
// The host can now issue a transaction through world.apply.
const delta = compare(before, here());
```

Coordinates and depth are metres. Each tick is 0.05 seconds. Compare only samples from the same point in the same study. Unchanged means equal at the two observations for the returned fields only. The sole and mark counts refer to the player and whole world respectively. Resolve checks interface presence only. The reader never calls apply. Sampling copies the study state once per observation, so keep this off the frame loop.

## Reproduce the simulation check

Save the exact [Mandala.html](https://github.com/zombico/mojulo/blob/fc991e028cd77e44eb8d228dbf2994006895d4b4/docs/cosmos-composition/mandala/Mandala.html) bytes and run `node probe.mjs /path/to/Mandala.html`. The probe verifies the archived file digest and runs its simulation section in Node with UI updates stubbed. Only the test host issues edits. WebGPU rendering is outside this check.

At (5, 3), moving the roof in dry weather changed cover without changing direct rain. Moving it during coastal rain immediately exposed the cell. Wetness stayed at zero until time advanced. After 40 ticks wetness was 0.95 and depth was 6 mm. A protected-route conflict left the serialized state intact and undo restored the initial state in the dry trial.

## Boundary and next experiment

This branch leaves the installed MCP and CLI untouched. Six hand-authored addresses cover one experiment. The brief, source and saved state can remain independent of this reader. To test transfer, give a fresh caller a second study and ask which observed changes persist after the cause is removed. Track wrong turns, bytes retrieved, unsupported claims and successful edits against the existing orientation tool. Keep expected results outside the starting context.

## Study 02 · Navigate the frozen PCB

Use the JSON with observations or the standalone HTML from [Study 00.5](https://github.com/zombico/mojulo/tree/c958d4738ac6347f26221d1b22204abf8c8737c0/docs/cosmos-composition/pcb). The original HTML embeds the data in one declaration. The reader parses that declaration without running the viewer. The snapshot is an external input. Unset PCB to return to the six coastal addresses.

```sh
export PCB=/path/to/Mojulo-PCB.html
node cli.mjs
node cli.mjs locate "Why is there rain in my world?"
node cli.mjs inspect card:weather
node cli.mjs meet card:weather card:geocube
node cli.mjs meet card:weather card:geocube control/lib/graph/worlds/
node cli.mjs trace card:weather world-scene.js
node cli.mjs trace card:geocube world-scene.js
BUDGET=512 node cli.mjs out world-scene.js
node cli.mjs in tool:compose_world
node cli.mjs recall water-contact.js
node --test *.test.mjs
unset PCB
```

In a long-lived host, import readPCB and openPCB from pcb.mjs. Call openPCB(readPCB(text)) once and reuse the returned function with requests like `{op:'meet',id:'card:weather',to:'card:geocube',focus:'control/lib/graph/worlds/'}`. IDs are local to the returned revision. Use full paths for ambiguous suffixes. For any paged result pass its numeric next as OFFSET (JS offset) with the same request until next is null. The 1,600-byte default covers compact JSON excluding the CLI newline. Increase BUDGET when one row cannot fit. The host reads the full snapshot even for small replies.

### What the reader learned

On 3b688c9e, the 515-byte opening response summarizes 10,693 files, 8,818 reported modules, 108 cards and 169 declarations. The snapshot records 216 scan gaps. Of 33,863 links, the reader follows 17,930 card entries, imports, dynamic imports and re-exports after excluding test origins. It skips mentions, text reads and lowering references. Locate ranks matched English tokens by rarity with a preference for cards and exact addresses. It cannot infer missing concepts such as footprints from filenames alone.

Weather and GeoCube shared 3,966 reachable files. The world resolver ranked seventh by combined hops with file ID breaking ties. Limiting candidates to the worlds directory put it first among 118. The prefix filters destinations only. Weather reaches it through compose-world in two steps. GeoCube takes three via sketches and sketch-mint. Its 292 outgoing references reach 229 distinct files. These paths describe source dependencies. They cannot establish that two operations used the same world revision.

Recall lists recorded run names and counts of recorded function names per file. Water contact appeared in Signal Point and GeoCube. The resolver had no observation in the four recordings. An empty result leaves execution unknown. The board includes existing authored routing cards. No new paths or destinations were encoded in the reader.

Next test whether an incoming agent can choose a useful scope without seeing the folder name or receiving the expected destination. Measure bytes read and wrong turns. The checks here exercise software, with no independent agent trial yet.

## Study 03 · Metasimulation

[Experiment, results and reproduction](study03.md) · [Recorded metrics](study03.json)

Two deterministic drivers operate against the board and the tidal mill under a common metered host. No language model participates.

## Study 04 · Choose and preview an edit

[Experiment and limitations](study04.md) · [Episode data](study04.csv) · [Summary](study04.json)

A bounded planner follows incoming relationships in the coastal drawers, tests actions in a scratch world and applies the first successful plan to a second world. The frozen PCB supplies a separate entry-ranking benchmark.

## Study 05 · Schedule the same computation

[Paired results and replay](study05.md) · [Scores](study05.json) · [Action budget sweep](study05-curve.csv)

The same M1 driver uses seven scheduling policies over the same measured world responses. The test separates completion, plan length, total work and simulated decision rounds.

## Study 06 · Preserve routes and decisions

[Methods, limits and reproduction](study06.md) · [Measurements](study06.json)

The routing index retains the exact reference path from every registered entry card. The source archive keeps alternative paths, direct relationships, evidence and unobserved gaps. A second experiment tests which distinctions the M1 controller actually uses.

## Study 07 · Variable resolution

[Protocol, measurements and reproduction](study07.md) · [Scores](study07.json)

After a goal is resolved, which checks can stay with the simulator, which facts should travel with a preview, and when does the controller need to ask for more?

## Study 08 · How much catalyst does M1 need?

[Decision and evidence](study08.md) · [Measurements](study08.json)

Compare the checks needed to distinguish archived edits with the checks needed to catch isolated faults. Measure conditional delivery separately from removing a requirement.

## Study 09 · How few questions?

[Decision and evidence](study09.md) · [Measurements](study09.json)

Compare identifying the full intent with selecting a compatible edit. Check how omitted combinations of requirements can make an apparently sufficient question tree fail.

## Study 10 · First live M2 pilot

[Report](study10.md) · [Decisions](study10.json) · [Counterfactual audit](audit10.json)

A language model chooses questions and preview indices. Check the selected action against every interpretation still consistent with the exchange.

## Study 11 · Cold start

[Report](study11.md) · [Scores](study11.json) · [Vocabulary probe](vocabulary11.json)

Four fresh operators navigate the PCB and coastal graph, then choose among the same previews. An edit can be justified even when the operator has located the wrong source file.

## Study 12 · Names and relationships

[Report](study12.md) · [Results](study12.json)

Six cold starts compare searchable addresses, behavioral checks and their combination. Only scenarios with verified routes release previews.

## Study 13 · Automatic source discovery

[Report](study13.md) · [Scores](study13.json) · [Search diagnostics](probe13.json)

Six fresh agents recover exact implementation lines and values from two previously untested compositions. The index builder runs independently of the tasks and answer key.

## Study 14 · Crossing experiments

[Report](study14.md) · [Measurements](study14.json)

Can a fresh operator trace a change from terrain to load failure, design controlled trials and predict a second site? Six recorded sessions use the same frozen source index as Study 13.

## Study 15 · A natural-language crossing request

[Report](study15.md) · [Agent answers](answers15.json) · [Verification](study15.json)

Six fresh agents received a project copy and a natural-language brief. Independent replay checks diagnosis, minimum joint changes and when to leave the scene alone.

## Study 16 · Repository navigation and stale reports

[Report](study16.md) · [Decisions](answers16.json) · [Replay](study16.json)

Six fresh agents navigated a full path inventory with sparse local source and on-demand reads. Each condition included one stale pass and one stale failure.

## Study 17 · From intent to capability

[Report and replay instructions](intent17/README.md) · [Scored decisions](intent17/results.json)

Eight agents inferred requirements before seeing their machine catalogues. Four additional agents checked a wording ambiguity separately.

## Study 18 · Local water and transport

[Report](water18/README.md) · [Programs and results](water18/results.json)

Eight agents supplied 48 programs executed on both candidate ISA providers. The portable study includes the reference runtime.

## Study 19 · Minimum profile resolution

[Report and replay](resolve19/README.md) · [Generated machines](resolve19/sweep.json) · [Live bindings](resolve19/integration.json)

One resolver joins versioned guarantees to installed profiles and keeps evidence separate.

## Study 20 · Generated virtual PCB

[Report](board20/README.md) · [Offline inspector](board20/Mojulo-PCB-20.html) · [Example graph](board20/Board-20.json)

The inspector and JSON export expose the same resolved graph.

## Study 21 · Evidence scheduling

[Report](schedule21/README.md) · [Offline timeline](schedule21/Mojulo-Scheduler-21.html)

The scheduler tests bounded fallback and speculative reads using the ISA branch's Study 21 routes.

## Study 22 · Portability of authored techniques

[Report](skill22/README.md) · [Quiet Watch](skill22/SKILL.md) · [Scores](skill22/results.json)

Eight fresh operators ran a read-only technique across five virtual computers. A follow-up changed the author's threshold.

## Study 23 · Extracted techniques

[Report](extract23/README.md) · [Recovered technique](extract23/C/SKILL.md)

Fresh extractors and separate operators tested how much of Quiet Watch survives receipt-only and intent-preserving histories.

## Study 24 · Generalization by declaration

[Report](declare24/README.md) · [Four techniques](declare24/Four-Techniques-24.html)

Four author declarations over identical receipts produced distinct read strategies. Separate operators implemented each Skill.

## Study 25 · Quiet Watch

[Report](compose25/README.md) · [Trace viewer](compose25/Mojulo-Composition-25.html)

Six compositions agreed on all outputs. The short brief left responsibility for unresolved audits open.

## First integrated boot

[Rain Pavilion](start/README.md) combines the MMU, interrupt engine and ISA in a standalone replay. The pinned dependencies are included here.
