# F02 · The recommendation before the installation

**29 December 2026.** No reader named Mojulo before seeing a description. All 20 independently proposed a way to carry a player's progress forward. They recognized the need. What helped them choose the tool was a sentence about what one player could leave for another.

> Build a turn-based adventure with Prime World. Save playable HTML at an open choice and pass the file to the next player.

Use this copy alongside a working example. All four readers of the short version recommended it for the handoff, and all four still asked for a demonstration. See [candidate release wording](copy.md) and [the local example checks](check.mjs). Publication is separate.

## What changed

Each count is the number of four readers who recommended installing the product as their first choice after one card. Each column used new readers. In the source column, each reader saw a different existing description.

| Request | Source | General | With harbour example | Short specific |
| --- | ---: | ---: | ---: | ---: |
| Walk through a greenhouse from a sketch | 3 | 4 | 3 | 4 |
| Export a measured drawer tray as STL | 1 | 4 | 4 | 4 |
| Play a first level in the browser | 3 | 4 | 4 | 4 |
| Pass an unfinished adventure to a sibling | 0 | 0 | 4 | 4 |
| Revise a window and keep a bookcase in place | 1 | 3 | 4 | 4 |
| Send a creature model to Blender | 3 | 4 | 4 | 4 |
| Change one input and compare two experiments | 0 | 4 | 3 | 4 |
| **First choices out of 28** | **11** | **23** | **26** | **28** |

No reader chose Mojulo for captions, cropping a photo or certifying a balcony. Control requests remained separate from the seven creative tasks. A first choice measures perceived fit. It cannot establish that every promised outcome works.

### Where the source descriptions differed

* GitHub and the npm package description each drew three first choices, for the walkthrough, game and character. Both readers sought confirmation of STL output.
* The Claude description named STL and drew a fourth first choice, the tray. The Work description drew one, the room revision. Its reader distinguished carrying a project from preserving a player's decision.
* A general promise about resuming the same turn on another computer still drew four conditional responses for the handoff. Naming Prime World, the file, the open choice and its recipient changed the judgment. Several words changed together, so we cannot isolate a single cause.
* Removing only the harbour result sentences from the longer proposal kept all four handoff recommendations. The evidence has a different job. It lets someone test the promise after noticing the fit.

### Did the language transfer?

Four additional readers received [different requests](transfer.txt) and the same short cards. All four recommended the studio for a stage mockup, a miniature arch, an escape puzzle, a mystery relay, a shop display revision and an animal model. None recommended it outright for a pendulum experiment. Two asked for verification and two declined. The named water example gave a useful boundary. All four wanted the mystery handoff demonstrated. No one recommended the studio for retirement copy, red-eye correction or ladder certification.

## Method and limits

Twenty fresh contexts from the same model family, no inherited project conversation, two file reads per reader, ten requests each. All reported no prior project context. Each first read the [briefs](briefs.txt) and sent its unaided choices before receiving a card. The parent specified the two filenames and order. Each reader then read one card and returned Y for first choice, M for conditional or N for skip. There was no search, installation, extra retrieval or feedback during the decisions. Equal gas here means the same access budget and answer limits. Text lengths, actual tokens and elapsed time varied.

The first round allowed generic approaches. The second explicitly named a candidate and offered no competing listings. Zero unaided mentions says little about search ranking. The second round tests recognition after exposure. Readers shared a model family and rated ten tasks together. These are small, correlated observations. We adapted the cards to the original requests and added the second set after selecting the short version. This is an exploratory study, not a conversion forecast or an independent benchmark.

| Readers | Card |
| --- | --- |
| 1–4 | Two opening paragraphs of the [GitHub README](https://github.com/zombico/mojulo/blob/33bfcca60649096c29784ab57d3e294a92470556/README.md), [npm source description](https://github.com/zombico/mojulo/blob/33bfcca60649096c29784ab57d3e294a92470556/control/package.json), [Work long description](https://github.com/zombico/mojulo-chatgpt/blob/e3514159e769da4eecc4cbcacd53003754e8efff/work-plugin/plugin.json), [Claude plugin name and description](https://github.com/zombico/mojulo/blob/8884269880b28dbc6b5712f8ed423d7ef6d2c4d5/.claude-plugin/marketplace.json), respectively |
| 5–8 | General card with explicit outputs, a same-turn claim and the water example |
| 9–12 | Specific card with the harbour result |
| 13–16 | Same specific card with the harbour result removed |
| 17–20 | Same four short cards with the second set of requests |

For each proposed set, slots zero and one received identical text. Slots two and three added Work and Claude setup sentences respectively. The [observations](observations.json) retain exact cards, coded decisions, unaided mention counts, requested demonstration topics and paired responses to request 05. Source text came from repositories. Neither live storefronts nor their ranking systems were exercised.

## Reproduce

From this directory, use Node 24. The first command recounts the decisions. The second reconstructs a single card. Give a new reader only the appropriate briefs first. Record their answers before providing the selected card. The third command requires the [installed candidate](../../../packages/recovery-candidate/README.md) and optionally accepts a fresh output directory.

```sh
node score.mjs
node score.mjs 13
node check.mjs /absolute/path/to/kit/studio ./new-examples
```

The local checks ran against 4.0.0-rc.3 on Linux x64, Node 24.24.0. The archive SHA-256 was `b8c1fc29b71a5bdb28707b97c1ec4ba0403ef250ccc5ad28019af285d8e635ce`.

* **Pending.html** carried the unanswered offer to a new operator home on the same machine. The guest accepted on turn six. The original remained at turn five. The check imports the HTML through the installed CLI. Two physical laptops and a fresh browser session remain unverified here.
* **Tray.stl** measured 183 × 91 × 24 mm from the binary vertices and passed the exporter's closure check. No physical print was attempted. A separate GLB of the workbench scene opened in Blender 4.3.2 with additional geometry in its bounds. Use the STL for the part dimensions. Character fidelity was outside this test.
* **Water.json** changed turbine flow from 20 to 40 m³/s. Stored water went from no change to a loss of 1,200 m³ over a modeled minute. A second operator replayed both readings. This reduced example does not validate arbitrary physics.

The [F01 bench](../README.md) checks preserved leg placements. An arbitrary window edit and exact bookcase coordinates remain a good challenge for F03 and F04. The other game, scene and asset requests are recommendations, not completed commissions.
