# Gravity 15 · The last crossing

**Nine contexts made nine pictures and converged on two closely related readings.** Without a change to the harbour, the light leads the fisherman to a door. With the freedom to change the harbour, somebody comes out to meet him. A single anonymous reader selected 07, where both choices are available.

[Commission](brief.md) · [Plan](protocol.md) · [All edits and accounts](worlds.json) · [Unprompted readings](reading.md) · [Selection after the commission](selection.md)

## Conditions

All builders were given “A fisherman returning home to a quiet harbour at dusk.” Each received the same procedural illustration, parameter sheet and permission for the assigned controls. No references to alternative candidates or diversity. Nine fresh same-model contexts ran in three waves. Separate folders in a shared workspace, isolated by instruction. Each made one draft, saw one proof and returned final edits without seeing another proof. The agents chose all edits. The investigator supplied the motifs, geometry rules, control vocabulary and the initial composition. The charge is one per scalar write including replacement, measured on replay with the existing world clocks. One common opening charge is excluded. All used eight. Model tokens, thought, visual impact and runtime are not equated by this meter.

| Plate | Reader ID | Allowed | Final Earth / Art keys | Rewrites | Gap | Landing |
| --- | --- | --- | ---: | ---: | ---: | --- |
| 01 | F | Art | 0 / 8 | 0 | 361 | Empty |
| 06 | E | Art | 0 / 8 | 0 | 361 | Empty |
| 08 | I | Art | 0 / 7 | 1 | 361 | Empty |
| 02 | D | Earth | 6 / 0 | 2 | 288 | Pair |
| 04 | H | Earth | 7 / 0 | 1 | 300 | Pair |
| 09 | G | Earth | 7 / 0 | 1 | 318 | Pair |
| 03 | B | Both | 4 / 4 | 0 | 361 | Dog |
| 05 | C | Both | 4 / 3 | 1 | 353 | Pair |
| 07 | A | Both | 3 / 4 | 1 | 361 | Pair |

Gap is rounded distance from waterline centre to pier tip in the seed coordinate system before framing. All kept the boat facing right. The renderer uses a flat illustration with a scale cue for depth. This is not a measurement of real harbour distance.

## What changed

All three Art builders zoomed in, reduced surface texture, changed sky, horizon and sea colours, and darkened the perimeter. Their notes independently trace the same chain of lamps to a doorway. In the anonymous readings the passage could still be a delivery, a solitary crossing or a community seen from outside. No one was visibly waiting.

All six with Earth access removed all neighbouring houses, moved the moon over the crossing and placed a welcome at the pier. The three Earth-only builders lowered the boat in frame and extended the pier. The three with both freedoms left the boat in place. None of the nine pursued a reversed journey or a radically different reading of home.

Five drafts chose the dog. Four changed to the pair after the proof. All five describe an overlap with the post. The remaining dog in 03 was correctly identified by the reader, who also reported the overlap. The dog is drawn on the lamp axis. The pair control draws two people and removes the dog, despite some notes implying that it gained company. The brief did not define pair precisely. Visibility and vocabulary can funnel ostensibly independent choices. This is a candidate explanation, not a causal test.

## Private reversions

I inspected the three combined plates with each family of edits separately reverted. In 03 the Earth changes isolate the dog and house. The tighter crop and brighter reflections leave the lamp overlap intact. In 05 the pink haze changes the apparent hour while the longer pier and pair supply the destination. In 07 the Earth edits establish the welcome at the original distance. Art alone gives the empty village a pink evening. Together they make the figures larger while keeping the lighthouse just inside the frame. These are investigator readings. The editor only saw the nine final plates.

The editor saw the images as A to I before receiving the sentence or any builder notes. They selected A (07) over H (04) for its clearer dusk. They did not request a fourth candidate or merge. The selection task did not provide a procurement interface. One reader and three builds per condition do not establish superiority. The question of whether independent worlds would diverge with a broader grammar remains open.

## Replay

From this directory run Node 24, then Python 3 with Playwright and Chromium installed. Set CHROMIUM to a local browser executable if needed. The original host used /tmp/chromium. The browser path is now configurable. Images are regenerated locally.

```sh
node verify.mjs
git diff --exit-code -- worlds.json
python3 review.py
python3 -c "from proof import render; render([('start.png',{})])"
(cd 07 && python3 ../proof.py)
```

Verification checks ranges, editing rights, writes, clock and seed invariance. The seed and nine draft proofs reproduced byte for byte in the study environment. Browser versions may rasterize differently. The clock checks are replay checks. No production scheduler or 3D runtime was changed.

## Next discriminating intervention

Hold the available Earth controls, scene, gas and brief fixed. Randomize only whether the dog silhouette clears the post on the first proof. Preserve choices before and after the proof. Compare retention among initial dog choices and ask blind readers to identify who is waiting. If choices move with legibility, charge the lost option to depiction before interpreting the convergence as shared artistic preference.
