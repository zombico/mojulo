# Study 10 · From a player's request to the first useful response

A person who asks for a one-lap race wants a playable result. A person who asks for help designing a game may need a conversation first. Test those choices without an expert supplying the tool names, settings or development history.

## Observed failure

Starting from `07a2de5`, the installed CLI's `orient` already distinguished a one-level request from a longer design. The game routing card and size guide then showed `quick: { goal }`. The goal vocabulary listed the world among shared settings. The schema omitted the required location of its ID. A one-lap car race sent with just the goal, track, ride and laps failed with “the world needs an id”. Adding `quick.id` failed again. Nesting it in `quick.world.id` worked.

The updated schema, routing card, size guide, per-goal vocabulary and generated game skill put the ID in the right place. The tool tells the agent where to put a missing or misplaced ID. The skill also separates immediate builds from producer intake before asking the person for anything.

## Checks and limits

The [Work probe](https://github.com/zombico/mojulo-chatgpt/blob/81b405371dbf0336cfca68a3d678dd73086b8d58/tests/orientation/probe.mjs) exercises a workspace-local launcher. The run used Node 24 and a checkout of core reporting 3.3.0 with the study edits. It exercised reuse of a development runtime. It did not fetch an npm release.

- The producer start returned one current intake question and `stored: false`.
- A complete race request made a vehicle, level and game. Exporting the game ref produced nine files. The reported sizes matched disk, including the game page, level and editable recipe.
- Orientation returned 5,040 bytes. The additional routing index returned 9,738 bytes. A direct route can avoid the second read when orientation already identifies a tool. Neither value measures billed tokens or includes model reasoning.
- An intermediate wording exceeded the routing and goal card limits. Shorten the wording and retain both ceilings. Verify future changes with the routing, card and generated skill tests.

The probe already knows the calls to make. Use the [fresh-context scenarios](https://github.com/zombico/mojulo-chatgpt/blob/81b405371dbf0336cfca68a3d678dd73086b8d58/tests/orientation/README.md) to measure agent behaviour separately. Hold the model and core build fixed when comparing skills, then hold the skill fixed when comparing core builds. Count questions, rejected calls and evidence of a useful result. A human still needs to try the game.

## Study 18 · Does the written action decide how you win?

Bramble Bay exposed a gap between character design and level design. A power named “deliver parcels” satisfied the character check. The level still ended at the tavern, even with every parcel undelivered.

On a standalone glyph map, writing “deliver” as a moment verb now prompts a separate check for a delivery goal. An agent selects the stops. The designer never guesses the recipients or deadline from quest prose. For the original harbor, set `/levels/harbor/goal` to this value.

```json
{
  "deliver": {
    "stops": { "cottage": "H", "bakery": "S", "workshop": "W" },
    "before": "dusk"
  }
}
```

Each glyph must mark exactly one building. The round starts with one parcel per stop. Walking up to a door exchanges one parcel for a receipt, once. All receipts win in any order. The optional deadline runs from 15:00 to 18:00 in 120 seconds. Omit `before` for untimed play. The map's existing goal door still informs layout. It no longer ends the round.

Read `design_game` with the book ref and `chapter: "build"`. In two planning calls with the saved Study 17 book, removing generated references and changing only the goal gave these results.

| Planned rule | Original book | With delivery goal |
| --- | --- | --- |
| compile.delivery.bound | false | true |
| Delivery stops | 0 | 3 |
| Required receipts | none | 3 |
| Exit wins | yes | no |
| Dusk fails | no | yes |

A build can be ready while the action remains unbound. The diagnostic compares planned orders. It does not certify a playthrough. The check covers one linear glyph level without zones, sketch or play layers, foes or other errands. Existing maps retain their original rules until a goal is written.

From `control`, run `npx vitest run lib/graph/gameworld/delivery-goal.test.js`. The tests use the real event bus, starting inventory from the planned store and door positions from the map. They sample each door directly. All six orders, repeated visits, the old exit, expiry and an untimed round are covered on a compact layout. A second check follows the original 13 × 11 map. Path accessibility, travel time, wayfinding and whether the player understands the handoff remain separate play checks.

## Study 19 · Can a player find and complete the handoff?

Use the same goal as Study 18. Choose short stop IDs that make good names on screen. For example, `boat-yard` becomes “Boat Yard”. An isolated house can decorate a grid, but a delivery stop needs a door beside the connected path network. The designer now checks that when reading the goal.

The level guide reads each stop's position, radius and completion flag from the delivery rules. It shows a name, a camera-relative bearing, metres and a light at the handoff. The active door stays selected until another unfinished door is over two metres closer or the handoff registers. Walking to any other stop works. The timer and progress bar read the same clock and receipts that end the round. The overhead camera pulls back to show more of the lane.

For the agent, `compile.delivery.guided` compares the planned guide targets and completion condition with the compiled delivery rules. It can be checked alongside `bound` without rendering. A bearing points directly at a door. It cannot tell whether a tree or wall blocks the straight line. This check makes no claim about collision-free navigation or player comprehension.

### Reproducing the compact route

Use the Study 18 key with tile size 24, tavern as the layout goal and these rows.

```text
~H.W.I~
~#####~
~~.S.~~
~~~~~~~
```

The grid test uses an empty stage builder to verify that the guide reaches the scene. The guide test runs the emitted script against changing positions and delivery flags. For a heavier check, export the level and game from the book's orders with the hero available. Start the play shell so the bag receives its parcels. Use the grid's `walkFrom` predecessors to walk the path tiles between doors. Check receipts and the shell result. The controller can stop as soon as the handoff zone is reached, short of the exact position at its centre.

On the compact Bramble Bay export, two browser runs using the capture controller reached all 28 requested waypoints across both routes. Cottage → tavern → cottage → bakery → workshop took 53.9 simulated seconds, including a six-second start hold. The first three visits left the count at one. Workshop → bakery → cottage took 20.7 simulated seconds. Both won with three receipts. An idle run ended in failure at 18:00. These are scripted runs on one layout. Player times and the original 13 × 11 map remain unmeasured.

## Study 20 · Budget the map before building

A glyph grid is cheap to write. Exporting it builds a stage for each tile, including water. Two worlds with the same four buildings can impose very different workloads.

| Bramble Bay book | Grid | Stage builds | Water tiles | Delivery stops |
| --- | --- | ---: | ---: | ---: |
| Original | 13 × 11 | 143 | 58 | 3 |
| Compact | 7 × 4 | 28 | 15 | 3 |

On an ordinary book write, `advice.mapBudget` points out the largest literal grid above the compact example. To price the planned pages before building, read `design_game` with the book ref and `chapter: "build"`, leaving `run` off. Check `compile.estimate.exportMaps`.

- `largest.tiles` counts stages on the largest single page. `largest.apron` counts the neighboring cells drawn beyond a zone's own boundary, already included in the total.
- `totalTiles` counts stages across pages, including repeated borders and saved levels that export will render again. The separate seconds and calls estimates cover remaining design work only.
- The 28-tile comparison is one tested example. Tile complexity depends on terrain, buildings, dressing and render settings. No page size guarantees a memory fit.

When memory is tight, try the critical path in a smaller copy before expanding. Check the map again after resizing because changing the layout moves doors and can change the walk. For planned interconnected maps, check the apron before splitting pages further. A single-page delivery goal does not support conversion into zones. The advisor never shrinks a user's map or substitutes Quick Game.

## Study 21 · How much does the agent need to read to keep designing?

Keep the design book in Mojulo. Bring one decision into the conversation. For a new game, start with the first command. When returning to a book in the same store, use the second with its saved ref.

```sh
mojulo call get_catalyst --json '{"id":"game-studio","stage":"start"}'
mojulo call design_game --json '{"ref":"<book ref>","readout":"studio"}'
```

Follow the producer question and any open review. A ready machine cannot answer those for the creator. Intake with only a name gives a question and no saved book. Once the agent writes a level, keep the book ref through edits and builds. Read the indicated stage with the same catalyst id. A missing parcel handoff leads to `delivery`. A pending build stays on the book. Use `gameRef` for the current result, and treat `previousGameRef` as an earlier iteration. The play stage asks the agent to test the experience.

When a decision needs evidence, request an explicit chapter such as `build` or `level:harbor`. Omit the readout selector to inspect the full book. A locally minted method can also use unique `## @name` headings on their own lines. Keep each section self-contained. A stage read gives just that section with its identity and revision. Read the whole method for host and installation instructions.

### Controlled replay

From `control`, run `node scripts/studio-context-study.mjs --run` to include two real builds. Omit `--run` to stop at preflight. Each path gets its own disposable store. Every call starts a new CLI process.

Both paths use the same prewritten Sunset Post book, seed 306, on the compact Bramble Bay layout. Withhold the goal, detect the gap, patch it, verify three guided deliveries by dusk with no exit victory and a 28-tile page, build, then recover the same game ref in another process. The baseline reads the complete catalyst once and uses the build chapter for preflight. The compact path reads all five stages once each.

| UTF-8 bytes | Full | Staged + studio |
| --- | ---: | ---: |
| Catalyst guidance | 13,281 | 2,241 |
| Six design replies | 83,030 | 4,382 |
| All replies | 96,311 | 6,623 |
| Largest reply | 20,662 | 936 |
| Resume alone | 17,913 | 843 |
| JSON arguments | 2,701 | 2,856 |
| Arguments and replies | 99,012 | 9,479 |

Both builds and both recoveries passed. The four extra calls cost 155 additional argument bytes across the round. Replies shrank by 93.1%, or 90.4% counting arguments too. Of the 89,688 reply bytes saved, 78,648 came from the design readouts. Paging the instructions alone would still have left the agent reading the book repeatedly.

These numbers count pretty-printed CLI stdout including line endings and compact JSON inputs. They exclude stderr, tool schemas, invocation overhead, model reasoning and conversation history. No token, subscription, speed or memory savings were measured. The five guidance pages have a 512-byte regression test. Long briefs, checks, reviews and larger books can increase studio replies.

This replay supplies the design and patch. It measures the cost of carrying an existing creative decision through a build. Study 19 covers browser play separately. The next test is whether a fresh agent given only the player's words discovers the method, invents a coherent book and verifies the playable outcome within its budget. Count any extra vocabulary, chapter reads and retries in that trial.

## Study 22 · Can a fresh agent find the design loop?

At `628494e`, one fresh GPT-6.2 Sol agent received the original request.

> Make me a little seaside village where I play as a courier delivering parcels before sunset. I want it to feel like a cozy summer adventure.

The agent started in an empty workspace with the branch CLI, instructions to begin with `orient` and follow Mojulo's routing, and access to browser testing. It had no prior conversation, example book, catalyst name, or gameplay hints. It could write its own code. A disposable launcher counted stdout from this controlled experiment. No collection was added to Mojulo.

| Observed route | Calls | CLI stdout bytes |
| --- | ---: | ---: |
| orient and forward_context | 2 | 14,936 |
| pack_game and its three-tool manual | 2 | 16,703 |
| gameworld-quick, gameworld-guide, gameworld-quick-work | 3 | 12,754 |
| design_game with quick work and studio readout | 1 | 470 |
| Audio manual, composition and export | 3 | 5,597 |
| Total | 11 | 50,460 |

The agent found the compact readout. It never called get_catalyst. Its only game write chose the site shift with a courier mascot. The machine correctly returned a built game and stage play. The brief's addresses and deadline were absent from that request, so the compiler had no way to check them.

Sol supplied a separate Canvas game, Saltpost Bay, with four neighbors and a Mojulo score. Independent Chromium input checks reached all four doors, counted a repeat only once, won and then lost on a new round with a simulated clock advance. The saved Mojulo game still describes a work shift. A future edit to the book would leave the playable courier game untouched.

Score player success and editable continuity separately. This run passed the browser task and missed continuity. Study 21 supplied the design in advance. Its 6,623 bytes cannot serve as a baseline for total agent cost here. Counts exclude generated source, browser work, reasoning, input arguments and stderr.

### Follow-up change

Compare the player's action, target and win condition with the preset before selecting Quick Game. One level can still require a custom rule. The CLI orientation and design_game manual now name the first catalyst stage directly. The quick index points back to it when a preset changes the task. Existing recipes are unchanged.

The branch CLI returned the pointer in all three places. Orientation grew from 5,198 to 5,218 bytes. Fetching the start page took another 448 bytes. That measures availability only. Repeat blind with an unused prompt, then ask a new session to change one rule using only the saved book. Check the exported result again before attributing better decisions to the change.

## Study 23 · What can the next session inherit?

Two fresh GPT-6.2 Sol sessions used the branch CLI at `a54fe35`. Each started with `orient` and ordinary routing. Neither saw the studies or received tool names beyond the launcher and orientation. The first request was

> Make me a playable little autumn festival game. I'm the lantern keeper in a woodland village. I need to deliver a lantern to each of three different houses before dusk, in any order. I want warm windows and a feeling of hurrying home through falling leaves. Give me a playable export I can come back and edit later.

The creator found all five game-studio pages, built *Before the Last Light* with design_game and exported the native game. The first three discovery reads cost 31,384 bytes. All five catalyst pages together cost 2,241. The creator also wrote a separate 2D adaptation with a 45-second timer. The book only controls the native game, which gives the player 120 simulated seconds.

A second workspace received a SQLite snapshot of the saved book and its two compiled sketches, with no conversation, working files, HTML or export folder. The editor got only the book ref and this request

> I’d like to change my game, book ref [ref]. Remove the deadline so I can take my time, even after dark. Keep everything else as it is. Please update the saved game and give me a playable export.

The editor first tried to export the book ref directly. It recovered by reading the recipes and using design_game. It removed `before` and revised the brief and session description. The rebuild also dropped the visible clock. The agent restored the dial by editing the compiled level, then exported the same game ref. That last choice was missing from the editable book.

| Through first successful native export | CLI calls | Stdout bytes |
| --- | ---: | ---: |
| Creator | 18 | 59,983 |
| Editor | 23 | 55,255 |

These include failed calls and recipe listings. They exclude stderr, written files, other shell and browser work, inputs and reasoning. The editor spent 46,050 bytes through the first studio read, of which the read itself was 894. A single observation cannot establish a change in model success rate or token savings. The scripted cost of reading one page is a poor estimate of the cost of finding it.

### Preserve the clock decision

In a delivery goal, `before: "dusk"` supplies a clock and a loss at 18:00. Omitting both options keeps the existing untimed behavior. To keep a visible clock without a deadline, omit `before` and set `clock: true`. Guide language follows the loss condition. With this option added to the editor's book, planning from scratch reproduced the edited level manifest exactly. The clock is a gameplay dial. This study did not establish a visual day and night cycle.

Run `node scripts/studio-handoff-study.mjs <timed-export> <relaxed-export>` from `control` with two single-level exports. The checker reads their recipe directories. It verifies the same game manifest, level layout, camera, entities, inventory, door rules and clock. It checks that the guide loses its deadline. Both sets of rules passed all six delivery orders and ignored repeated visits. A one-house run failed after 120 seconds in the original and could finish after 600 seconds in the revision. Using the original twice failed the check.

All exported asset files also matched by SHA-256. The level and shell pages changed as expected. Chromium loaded both packaged games and showed the same first destination and clock, with the deadline only in the original. The rule checks send position events directly at door coordinates. Walking the full route, visual fidelity to the brief and human approval remain open.

The opening frame exposed two gaps. The book asked for top-down, while the exported view followed the player at eye height. The woodland was bright green in the opening view. The words about autumn in the brief did not establish an autumn palette. A future handoff check should compare visible promises with a rendered frame as well as comparing recipes.

## Study 24 · Can a reference change the game a second session inherits?

A fresh Sol session received the timed Amberwick book from Study 23, a frame of the green lane and an externally generated autumn village reference. The request was to keep the existing village layout, movement, delivery stops and deadline while revising the visuals in the editable book. The image showed three cottages at a fork, copper and gold trees, a violet sky, hanging lanterns and airborne leaves.

### Two paths through the same book

The agent used the tools at `70a9967`. Its first style settings changed the shell while the map retained its original kit. It recovered by specifying a geocube, dusk and a custom palette. That version retained the grid, player, guide and delivery rules. The geocube rebuilt the outdoors. Its page retained 21 of the original 33 named geometry groups under the comparison below.

In a separate checkout we added `glyphs.paint` and applied the reference colors directly to the original meadow map. The paint pass runs after tile placement. It preserves baked shading, including the alpha of grass cards. Optional lantern spans use straight path tiles and the local ground height. The poles, lanterns and bands use three instanced meshes. Leaves use one more. These additions are visual only. They introduce no collision or win conditions.

Both paths passed the six delivery orders, duplicate visit and deadline checks from Study 23. We checked the same game inventory and level references, grid, entities, camera, guide, events and gameplay manifest. For geometry, compare the referenced groups file from each exported level by name and its quantized position fields (q, o, s). The paint path retained all 33 groups. This check excludes colors, independent texture cards and new scene decorations. Replanning each saved book without its generated refs reproduced its corresponding level manifest exactly.

### A small Dream Loop for the CLI and MCP

Start with `get_catalyst({id:"game-studio",stage:"reference"})`. Follow the paint and compare stages as needed. Each stage fits the 512-byte guidance test. The creator supplies an image or invites a host to generate one. The agent interprets it, edits a book, renders the same view and checks the revision. No image service or collection of user work is built into this path. The blind run preceded these stages, so their effect on discovery and cost is still unmeasured.

For example, on a level called village, set `/levels/village/glyphs/paint` to this object, merging existing fields when appropriate.

```json
{
  "foliage": [
    "#ae2137",
    "#d4391c",
    "#f55c15",
    "#ff9810"
  ],
  "grass": "#d89138",
  "ground": "#b17730",
  "bark": "#703533",
  "path": "#ffb668",
  "rock": "#936077",
  "horizon": "#ffae87",
  "zenith": "#7c4eae",
  "haze": "#d48798",
  "cloud": "#ffc1ae",
  "ridge": "#994f7c",
  "roof": "#8c4341",
  "wall": "#ffbd72",
  "lanterns": "#ff9515",
  "leaves": [
    "#f9a222",
    "#d83e0b",
    "#ffce57",
    "#ae1c2e"
  ]
}
```

### Where the visual check mattered

The geocube level reached its HUD in a direct Chromium test, but the captured view was a nearly bare burgundy landscape. The shell stalled during warmup and the renderer emitted sampler warnings in this software WebGL environment. The cause is unresolved. Passing a level manifest comparison did not establish that the woodland was visible.

The first paint frame showed turned crowns, a warm sky and the lanterns. Grass still read as green. Its color came from the cutout texture, which the face color had not changed. The follow-up also recolors blade, rock and cloud textures, preserving their alpha. This is why the compare stage asks for a real frame. The artwork remains a direction for the scene. Matching the reference's arrangement of cottages would require a separate decision about layout or camera.

## Study 25 · Can fresh Sol find and use the paint workflow?

At `7bd79e9` a fresh Sol session received a copy of the original timed green Amberwick book, its opening frame and a generated winter reference. Keep the layout, controls, three deliveries and deadline. The image showed a moonlit snowy lane with an aurora, cyan lanterns and warm windows. We supplied no tool names, stage sequence or mid-run corrections. An earlier session stopped before opening Mojulo over authorization. We restarted with the user's authorization quoted. This is one completed trial.

### What the agent found

Sol opened all three game-studio pages and used `design_game` with a single `set` at `/levels/village/glyphs/paint`. It recovered from four failed calls (style chapter, glyph vocabulary, relative JSON path and unsupported add operation). The first export overlapped the edit and contained the original green level. Sol exported again after the build and inspected the result in Chromium.

| Launcher output through the second export | Calls | Stdout bytes |
| --- | ---: | ---: |
| Before the first catalyst page returned | 10 | 57,601 |
| Tool index alone, included above | 2 | 32,856 |
| Reference, paint and compare combined | 3 | 1,381 |
| Entire run through export | 26 | 79,143 |

Rows overlap. The launcher recorded completion order during this experiment. These are UTF-8 payload sizes, excluding stderr, file reads and images. They cannot tell us how much text entered the model context or how many tokens were billed.

### What survived

Recompiling the saved book at the same ref reproduced the revised level manifest exactly. The game recipe was byte-identical. The grid, camera, entities, guide, events and transforms of all 33 named geometry groups matched. A separate runtime check injected zone visits for all six delivery orders. Repeat visits counted once and an incomplete run failed at 120 seconds. We opened the packaged game through Play and checked the HUD and lane. The route checks did not walk every path through the browser.

The lane now has pale blue crowns, violet rocks and strings of cyan lanterns. Bright cyan grass still reads as grass. A large pale cloud dominates the sky. The moon, aurora and accumulated snow are missing. The saved brief still describes autumn, so a later session reading only the brief could undo the direction.

For a narrow color check, we counted pixels below the top 26% of each image with HSV hue in [165°, 275°), saturation ≥ 0.35 and value ≥ 0.22. The share rose from 0.9% to 61.0% against 98.2% in the reference. This measures palette coverage only.

Next, test whether orientation for an existing book and a reference can point directly to the first page and show one valid set operation. Measure discovery cost separately from whether the agent can identify missing visual features and preserve the game.

## Study 26 · How much does a direct route save?

A fresh Sol session received the same green Amberwick book and frame, this time with a generated tropical sunrise after rain. The request kept the map, controls, three deliveries and deadline. We changed orientation to point to the reference stage, showed a paint set operation and added a gap page for checking a mismatch against the active kit. No method hints or interventions during the run.

| Launcher measure | Study 25, winter | Study 26, sunrise |
| --- | ---: | ---: |
| Calls completed before reference | 10 | 2 |
| Stdout before reference (bytes) | 57,601 | 7,792 |
| Catalyst pages (bytes) | 1,381 | 1,781 |
| Calls through revised export | 26 | 31 |
| Stdout through revised export (bytes) | 79,143 | 64,684 |
| Nonzero exits through revised export | 4 | 6 |

Sol requested help, orientation and then reference. Neither full tool index read recurred. Discovery stdout fell 86.5%, yet total stdout fell only 18.3%. After reaching reference, Sol received 56,892 bytes versus 21,542 before, including a later forward_context read and adapter guidance. These are two different briefs with one session each. The launcher records completion order, including concurrent work. Output volume excludes stderr, files, images and model reasoning. It cannot establish subscription savings.

The first export process was killed while work overlapped. The cause is uncertain. Sol retried successfully. It opened both compare and gap before the revised export completed. Page access alone cannot establish that the agent performed the visual check. The book changed only in glyph paint and generated receipts. The game recipe stayed byte-identical and rebuilding at the same ref reproduced the level. All 33 geometry group transforms matched. Injected zone visits passed all six orders, duplicate handling and the two-minute failure check.

The standalone browser frame shows emerald and coral crowns, gold lanterns, pink falling leaves and a terracotta path. Sol also supplied a matched comparison at 15:02, 88 m from Foxglove. The scene lacks the rain, reflections and shafts of sunlight that define the reference. The clock still starts at 15:00 and the saved brief still says autumn festival. The edit conveys a sunrise palette without changing the time or season in the fiction.

### Corrections after measurement

Both sessions guessed a missing gameworld-glyphs card and tried a relative JSON file. The reference stage now names gameworld-world. The launcher already records the invoking directory before changing into the package for its assets. The CLI now resolves @files against that saved directory. We also clarified build ordering on the paint page. The table predates these corrections. A later trial should separate which effects this level can express from which tools an agent can locate.

[Studies 27–31](catalyst-orchestration.md) pick up that question with a proposed test of what a fresh agent can discover, combine and verify on an inherited game.
