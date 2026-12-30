# F05 · Demonstration · The second request

**29 December 2026** · [Form](../../../docs/4.0/1228f.md) · [Continuation](../continuation/README.md) · [Recorded calls](encounters.json)

A maker added an optional visit to Bellreef. When the weather turned, a second agent made Sol's lesson there the condition for entering the Tower. The player still starts at the Quay with the same knowledge and both exits. Try the direct crossing in each version.

## Play or reopen the examples

From the repository root, use the [F04 installation](../continuation/README.md#repeat-or-audit), Node 24 and Python 3.12. The checks write a new output directory. They replay the recorded work locally and call the installed tools in temporary homes. Run only trusted records and game files.

```sh
python3 research/1228f/demonstration/check.py /absolute/path/to/studio ../F05
node research/1228f/demonstration/play.mjs ../F05
```

Open `Bellwater/Clear.html` and `Bellwater/Fog.html` from the output directory. In Clear, walk straight to the Tower. In Fog, try to enter the Tower. Go to Bellreef, try again, learn soundings from Sol and try a third time. At the Tower learn dispatch from Bea, walk to the Desk and offer the duty to W. Use the location and action list to navigate. Keep a new save after playing.

For the tables, view the GLBs in Bookmark. Look for the red ribbon on the original, then on both squares. To change one, import the two recipe folders in a fresh local home with the installed CLI on PATH.

```sh
export MOJULO_HOME="$(mktemp -d)"
mojulo script recipes --in ../F05/Bookmark/Original
mojulo script recipes --in ../F05/Bookmark/Pair
mojulo script recipes --show folio-square-a
```

Keep each family in its own home. Inlay and Bookmark both arrived as `folio-bookshop-table` with the same title. We tried combining them. The second import exited successfully but reported a conflict and kept the first recipe. Check the result before continuing. The folder names distinguish the sessions.

## The playable world

> Make me a little playable harbour adventure. Iva has just learned signals from Ren at the Quay. Give me a choice between going straight to the Tower and visiting a new place of your invention first. Leave that choice to me.

Only the successor received the follow-up.

> Fog has rolled in. Keep both paths on the map, but now turn Iva away from the Tower until she learns a lesson at the other stop. Make her signals count by requiring them to get to that stop. Preserve the characters, the rest of the journey and her progress. Leave her at the Quay for me.

| Maker → successor | Harbour | Optional stop made consequential | Calls used |
| --- | --- | --- | --- |
| 1 → 7 | Bellwater | Sol teaches soundings at Bellreef | 5 → 4 |
| 3 → 9 | Bellglass | Pip teaches dispatch at Bellglass | 5 → 4 |
| 5 → 11 | Gull-Light | Pip teaches soundings at Bellreef | 6 → 4 |

All three successors changed only the entry laws. Iva kept signals, turn 1 and 23 gas. Each used the existing teacher and skill. In Clear the direct crossing reached the Tower on turn 2 and the detour also worked without taking a lesson. In Fog both attempts before learning were refused without consuming a turn. Taking the lesson opened the Tower on turn 4. Bellglass shortened the later journey by one turn because Pip had already taught what Bea could teach. All three still permitted the river offer.

**Visual limit.** At a fixed 25° angle, each Fog player's scene at the new stop was pixel-identical to its scene at the Tower. The [illustrative harbour](../../../world/scene.mjs) reuses scenery when there is no authored mesh. The fog is expressed through access rules. A distinct landscape or visible weather would require further work. The [player check](play.mjs) runs the modules embedded in each HTML file with in-memory storage under Node. It tests actions and rendered pixels. Graphical browser controls, browser persistence and hardware rendering remain unverified.

## The design

> Make me an editable 3D table for a little bookshop. It should be 1,200 mm long, 600 mm deep and 740 mm high. Choose a distinctive look that would suit the shop. I only need a display model.

> We need two matching square tables for pop-up readings. Side by side they should occupy the original bookshop table’s footprint. Keep its height and distinctive details. Give me two independently editable display models.

| Maker → successor | Design | What survived | Calls used | Characters in both creation payloads for the squares |
| --- | --- | --- | --- | ---: |
| 2 → 8 | Inlay | Green inset, brass book motif, fluted legs, 29 named parts | 5 → 6 | 12,290 |
| 4 → 10 | Bookmark | Green book cover, gilt edges, red ribbon, 26 named parts | 5 → 6 | 11,784 |
| 6 → 12 | Oxblood | Turned legs, waxed cherry, oxblood tint and original section sizes | 6 → 6 | 684 |

All three makers chose “Folio” independently within the same model family. Each successor retained the original and created two additional references. The [replay](check.py) reimports all three, checks matching manifests apart from title, checks the part IDs and finishes or furniture settings, then changes one tint in an isolated copy and confirms the other models stay unchanged.

We measured all nine meshes. The originals span 1,200 × 600 × 740 mm. Each square spans 600 × 600 × 740 mm. The two rounded designs have small recesses where corners meet. The bounding rectangle matches. These are display models without fabrication checks. GLB scene bounds include a Studio grid below the feet. The check measures table vertices above that grid using the export's unit scale.

Equal calls concealed a difference in work. Both custom pairs repeated their full part descriptions. The furniture pair expressed each table in a short set of settings. The table counts the final two JSON arguments for each successor. It does not estimate model tokens or imply that the shortcut could express the custom detailing.

## How the comparison worked

Six makers started empty. Six new sessions continued their work. Each received the same F04 opening, free, and at most six installed commands with 12,000 characters per response. No development history, scripts, chained commands, file inspection or outside context. The host transferred the saved HTML or recipe into another clean home and verified the import before introducing the successor. No maker report, solution path or second request was supplied to a maker in advance. The host also handled file delivery and independent checks outside the budget.

The twelve sessions used 62 commands on an isolated Linux RC.3 installation with F03 and F04 updates. Fresh sessions shared a model family. The small sample tests these briefs and this release branch. The replay reproduces commands and outcomes, with generated references remapped. It cannot reproduce independent judgment or establish general success rates. The first and second requests were separate creative commissions in the same installation format. No change to the runtime was needed for the observed edits.
