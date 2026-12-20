# Study 12 · Is vocabulary enough?

**Exact implementation names were sufficient for all 48 assigned decisions in the names-only arm. Adding short behavioral checks reduced total navigation traffic by 26.6% on this batch.** Two agents ran each condition. This is a design signal for forward_context 4.0, with too few independent starts to estimate a general effect.

## The gate changed what success means

Study 11 released previews after any route submission. Here, each agent submitted three directed edges once. A correct edge unlocked only the corresponding scenario. A missed route denied both preview and answer access. Each agent had the same 18-call discovery cap. All agents received the same operations, task descriptions, preview schema and question vocabulary.

| Guidance | Edges found | Lookups | Navigation bytes | Supported / assigned | Blocked | Wrong after access |
|---|---:|---:|---:|---:|---:|---:|
| Names only | 6/6 | 18 | 11,546 | 48/48 | 0 | 0 |
| Relationships only | 4/6 | 33 | 18,374 | 36/48 | 12 | 0 |
| Both | 6/6 | 11 | 8,475 | 48/48 | 0 | 0 |

Each row pools two agents. Bytes count the UTF-8 start response and discovery replies. Requests, tool wrappers, preview payloads and reasoning are excluded. The combined arm spent 416 extra bytes at entry per agent compared with names alone. It saved 3,071 navigation bytes overall. The difference was in search work. The result does not measure total tokens or time.

| Agent | Guidance | Calls | Navigation bytes | Sunset | Survey | Mandala | Questions |
|---|---|---:|---:|---:|---:|---:|---:|
| K1 | Names | 8 | 5,875 | 6/6 | 6/6 | 12/12 | 14 |
| V2 | Names | 10 | 5,671 | 6/6 | 6/6 | 12/12 | 14 |
| F1 | Relationships | 15 | 9,060 | Blocked | 6/6 | 12/12 | 12 |
| K2 | Relationships | 18 | 9,314 | Blocked | 6/6 | 12/12 | 12 |
| V1 | Both | 6 | 4,342 | 6/6 | 6/6 | 12/12 | 14 |
| F2 | Both | 5 | 4,133 | 6/6 | 6/6 | 12/12 | 15 |

All 132 reached decisions were justified under every remaining modeled interpretation. They included 114 selections and 18 findings that no option qualified. Operators chose the same action wherever their cases overlapped. The 12 blocked decisions represent the same six courier cases twice. The smaller question counts in that arm reflect missing work.

## One hop short in Sunset Post

Both relationships-only agents submitted the first link of the same genuine path. The gate required the second link.

| Source | Destination | Meaning |
|---|---|---|
| studio-credit-study.mjs | mechanics.js | The test loads general game mechanics |
| mechanics.js | errand-mechanics.js | The general module imports the delivery implementation |

A follow-up query returned errand-mechanics.js as the third outgoing item on the first page of mechanics.js. That is evidence the route was discoverable. It does not show that another call would have fixed the choice. F1 still had three calls available. The [implementation at the board revision](https://github.com/zombico/mojulo/blob/3b688c9ed04730010c71e4558fd048bda4c17d35/control/lib/graph/game/errand-mechanics.js) binds delivery detection to the watched player. The gate measured reaching that specific owner. A broader question about the whole game system could legitimately accept other links.

## Survey had two useful answers

Every agent reached event-bus.js. Both names-only agents came through [scene/channels/events.js](https://github.com/zombico/mojulo/blob/3b688c9ed04730010c71e4558fd048bda4c17d35/control/lib/graph/scene/channels/events.js), which emits the in-page event system. The other four came through [studio-scan-study.mjs](https://github.com/zombico/mojulo/blob/3b688c9ed04730010c71e4558fd048bda4c17d35/control/scripts/studio-scan-study.mjs), which replays the scan experiment. Both satisfy the declared importer rule. Static imports alone cannot establish which code ran in a deployed game.

Mandala was the shared success. All six found life.contact → surface.marks in a separate six-node coastal graph. This smaller graph is a poor stress test for repository-scale routing. The names hint supplied both endpoint names for this case.

## What to put in forward_context

For an operation, give the agent a searchable address, the behavior it owns and a way to verify it. For a courier example, point to errand-mechanics.js, explain that the watched actor determines delivery credit, and offer the two-courier replay. For Survey, label the runtime importer and the replay importer separately. Keep the extended catalyst in a drawer.

The next useful test is whether the system can derive those entries for unfamiliar work. Freeze the routing index first. Then introduce a new task whose brief never names the source files, and require an observable outcome from the selected operation. This study supplied hand-written filenames directly. It did not establish automatic translation from a creator's language or an agent's ability to author an edit.

## Controls and replay

Six fresh contexts of the same model used only the assigned CLI by instruction. They shared a filesystem. Conditions differed by two fixed strings in [host12.mjs](host12.mjs). The combined condition concatenated them. The model knew the routing task, could inspect the same graphs and had corrected pagination. The Study 10 draw provided identical briefs, option order and simulated preferences. These are matched repeats of 24 cases, not 144 independent samples. A single edge controls a block of cases. There is no minimal-only control in this run and Study 11 used a different gate.

The scorer reconstructs every reply, checks accepted imports against the pinned board, verifies case visibility and tests each decision against all compatible goals. The tests cover all eight combinations of locked and unlocked scenarios, attempts to read a locked answer, the lookup cap, pagination and exact replay. The archived data include the hidden draw and should be kept outside the operator's view in a future trial.

From docs/forward-context in the offline archive, use Node 24.24.0. The two necessary inputs are Mojulo-PCB.html at revision 3b688c9ed04730010c71e4558fd048bda4c17d35 and the Study 07 fixture with its Study 08 digest. The archive also contains the supporting Study 11 inputs.

```sh
node run12.mjs inputs > replay.json
diff -u study12.json replay.json
STUDY12=inputs node --test study12.test.mjs
```

The [results](study12.json) use the inherited label Expanded for Mandala. Per-agent commands and replies are in logs12. Replay verifies the existing decisions without calling another model. For a new run point STUDY12 at a fresh inputs directory and run node host12.mjs SESSION start, using one session identifier per agent. Available commands follow the Study 11 protocol. The gate is final for that session.
