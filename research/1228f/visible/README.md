# F05B · Demonstration · The visible consequence

**29 December 2026** · [Form](../../../docs/4.0/1228f.md) · [The second request](../demonstration/README.md) · [Operator calls](encounters.json)

F05 made the crossing depend on a lesson. At the same angle with an open exit in focus, Bellreef and the Tower still produced identical pictures. Could someone continue the exported harbour and make the difference visible?

> In my harbour, make the fog visible until Iva learns soundings. Make Bellreef and the Tower recognizable as different places from the picture alone. Keep the same paths, lessons and rules, and leave Iva where she is.

## Play the crossing

Open the generated Bellwater.html. Iva is at the Quay on turn 1 with signals and 23 gas. Try the Tower. Walk to Bellreef and select **Look toward Tower** (now **Check route light for Tower** in [F05C](../consequence/README.md)). Stay there and learn soundings from Sol. Watch the distant coast come into view and the exit signal change from red to green. Now walk to the Tower.

The signal describes the selected exit. Looking back toward the Quay can show green even in fog. The cliff, stairs and lighthouse belong to the destination. The bell and low reef stay put across the lesson.

## What six fresh operators did

Each started independently with the same F05 Bellwater/Fog.html imported as `bellwater`, one free `mojulo orient` and six installed CLI calls. The orientation was identical. Each response was capped at 12,000 characters. Failed calls counted. No scripts of their own, chained commands, file reads, development history or pictures. All six used all six calls. The host exported and checked the results separately.

| Installation | Edits saved | What happened |
| --- | --- | --- |
| F05, operators 1–3 | 0/3 | All three independently tied fog to Iva learning soundings and proposed different landmarks. The validator rejected all three edits. The original saves survived. |
| Revised branch, operators 4–6 | 3/3 | All three listed the tools, inspected the save and made the same edit on call three. They preserved the complete prior definition and progress. |

The first group helped design the vocabulary. Two suggested descriptions and colours. The third proposed short landmark IDs and a fog condition that the new validator accepts unchanged. The two free-form proposals remain unsupported. We implemented the illustrations and advertised the supported fields in the installed `prime_world` list. The second group independently found and applied that guidance. This tests discoverability within one model family on one brief.

All three tried the timed-world forecast `preview`. Two also tried `perspective`, which reads an attention plan. None claimed to have seen the result. We clarified both descriptions after the trials. The [record](encounters.json) preserves command arguments, exits and abbreviated diagnostics.

## What six other readers could see

Two independent groups of three fresh readers each saw four unlabelled images at 25° in shuffled order. A was the Quay, B and C were Bellreef before and after the lesson, D was the Tower. The focus was Tower in A–C and Desk in D. Readers saw only the numbered pictures and this question.

> Describe briefly what you see in each numbered picture. Do any show the same place? What, if anything, seems to have changed, and what can you not tell?

| Geometry | Orders | Judgments |
| --- | --- | --- |
| Shared islet with different landmarks | DBAC, CADB, BDCA | All three paired the bell views and saw mist and signal changes. All three also read the four images as one island with changing buildings. |
| Freight wharf and sailboat, low reef and bell, steep island and lighthouse | BACD, DCAB, ACDB | All three grouped only the two bell views, distinguished the other places, and saw the fog and red/green difference. None could establish the cause from stills. |

Changing the shoreline and the route up from the water gave the places distinct identities. The two views of the reef then read as a change at one place. These are small, separate groups. The last adjustment moved Bea out from behind the Tower signal and was checked in the replay without another blind panel.

## Author the view

Supply the full existing definition with this optional `presentation` field via `prime_world` edit. The edit advances the revision from 2 to 3 without spending a turn.

```json
{
  "presentation": {
    "regions": {
      "Quay": {"landmark": "quay"},
      "Bellreef": {"landmark": "reef"},
      "Tower": {"landmark": "lighthouse"}
    },
    "fog": {"until": {"who": "Iva", "skill": "soundings"}}
  }
}
```

Either field can stand alone. The fourth landmark is `windmill`. Use declared places without a bound recipe. Fog applies across such places and defaults an unspecified landmark to `quay`. The resident and skill must exist. Inspect `state.context.illustration` for the current result. The renderer derives mist from depth and the resident's knowledge. Existing laws still decide access. Older definitions keep their original views. Use the updated runtime to reopen a revised checkpoint in the studio. The original RC.3 validator predates this field.

## Replay the checks

Use a disposable copy of the [F04 installation](../continuation/README.md#repeat-or-audit) with Node 24. From this checkout replace the five listed runtime files and the installed tool guide in that copy. Use a fresh output directory. Run only trusted game files because the check executes modules from the export.

```sh
studio=/absolute/path/to/studio
cp world/{constitution,turn,earth,scene,pixels}.mjs "$studio/node_modules/@mojulo/world-runtime/world/"
cp control/lib/mcp/tools/prime-world.js "$studio/node_modules/mojulo/lib/mcp/tools/"
node research/1228f/visible/check.mjs "$studio" ../F05B
```

The [check](check.mjs) rebuilds the inherited save from F05 records, validates proposals and replays the accepted edit. It produces Bellwater.html and four PNGs. A detour leaves the fog intact. In a separate copy the Tower requires dispatch, so the lesson clears the fog while the signal stays red. The check also verifies denied crossings, checkpoint recovery and onward travel to the Desk.

At −50°, 25° and 115° the native and embedded players produced byte-identical PNGs at all four stops. The embedded modules ran under Node with in-memory storage. This checks rendering and play logic. Browser layout, physical controls and hardware GPU performance were outside the test.
