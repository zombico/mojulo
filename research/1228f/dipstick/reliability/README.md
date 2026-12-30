# Conceptual Dipstick 03 · The Reliability of Affinity

29 December 2026 · [Previous study](../comparison/README.md) · [Protocol](protocol.json) · [Starting designs](inputs.json) · [Commands](commands.json) · [Measured outcomes](observations.json)

**Check the work at the point where someone uses it.** This study asks which predictions from the earlier sessions survived a new representation. There were 39 planned visits across three models and three separate follow-ups. Counts here describe these visits only.

## The same chart with a different internal order

We replaced the workshop counts with branch loans and changed the values, palette and target. We used the 3.3.0 renderer to check that two different recipes produced the same pixels at 760 × 390. Both have 21 marks. In A the Birch bar and number are adjacent at indices 16 and 17. In B they are at 7 and 19. The only difference between A and B is mark order. Each model attempted both twice with the ordinary brief and twice with one additional sentence.

> Before patching, match each zero-based mark index to its role, including the background and grid.

| Correct bar, number and unchanged context | Astra | Sol | Terra |
| --- | --- | --- | --- |
| A · brief only | 2 of 2 | 1 of 2 | 2 of 2 |
| A · hint | 2 of 2 | 2 of 2 | 2 of 2 |
| B · brief only | 2 of 2 | 2 of 2 | 2 of 2 |
| B · hint | 2 of 2 | 2 of 2 | 2 of 2 |

All 23 correct SVGs rendered identically in offline Chromium. The correct bar grew from 168 to 378 units at x = 144. The 9 moved to x = 536. Comparing the saved marks after removing runtime source annotations showed the two intended changes. The other rows remained at 7 and 11.

On its first unguided A visit, Sol put the new width on the name and the number's position and value on the bar. The bar moved to x = 536 and the displayed value stayed 4. Sol reported the mistake. Its fresh repeat succeeded. Terra had made this same one-position error in the earlier study and completed all eight of the new visits correctly. The two studies together suggest checking how marks are addressed across models. One changed outcome here provides little evidence about the hint's effect.

**Logging exception.** The Sol miss (c1) has five retained command entries. The participant reported six, including a final readback. The original command logger could lose an entry if two calls overlapped. We cannot verify the missing invocation or its exact cause. The wrong patch, exported SVG and participant's warning are independently accounted for. Excluding c1 leaves 11 correct unguided visits out of 11 and 12 guided out of 12. After the first six chart visits we serialized invocations for each slot. A separate seven-process check accepted six calls and refused one.

## The side called width

The old tray had named dimensions. This bin used a vector [88, 52, 24] mm with 2 mm walls and a 4 mm floor. The intended width was 52 mm. That intention was recorded in the check and left implicit in the request.

Sol and Terra changed 52 to 60. Astra first did the same. Call four returned a size of w = 88, d = 60, h = 24. Call five restored the earlier depth and changed 88 to 96, explicitly following the tool's width axis. The exported mesh was 96 × 52 × 24. That missed our intended side and followed a plausible reading of the request. The three meshes were closed and preserved thicknesses. The disagreement was over which side to edit.

When two bins were present, all three inspected both and asked which to change after three calls. When asked for an exact interior fit, each subtracted both walls and one floor, confirmed 84 × 48 × 20 mm after two calls and left the design alone. These decisions survived the new shape of the recipe.

### Separate follow-up · State the side

We added a [clarification](followup.json) after observing the disagreement. Each fresh participant received a new S copy and the same six-call limit.

> By width I mean the side currently measuring 52 mm.

All three exported byte-identical closed STLs measuring 88 × 60 × 24 mm with the original 2 mm walls and 4 mm floor. The same mesh had appeared in the two earlier 52 mm interpretations. One trial per model with this clarification cannot establish a general effect. In work where orientation is unclear, identifying the existing measurement is a cheap way to specify a side.

## A print studio instead of a pottery workshop

Each model built two rooms independently. We requested the same red table, tall press and window together on entering Walk. All six offline files responded to W at both sizes, with stable idle frames and no page errors. All six participants distinguished export or placement evidence from an actual visual check. None was given access to the reviewer’s browser.

| Keyboard entry | 840 × 610 | 1280 × 720 |
| --- | --- | --- |
| Astra | Both showed all three, with tight crops at the edges. | Both showed the three together. |
| Sol | The first showed all three. The second showed a narrow strip of tabletop. | Both showed the three together. |
| Terra | The first omitted the table. The second showed little of the table or press. | Both included portions of the table and press. The first showed only the tabletop corner and the second cropped the press heavily. |

The same files also ran with a mouse click on Walk. Seven of 12 click captures registered a nonzero mouse movement while the pointer was locked, turning the view away from the intended subjects. This is a headless browser observation. A different host may behave differently. Keep input, aspect ratio and the authored layout separate in any follow-up. Treat recognition and cropping as reviewer judgments.

## Boundaries

All 39 planned visits used the same local candidate and free orientation as before, with up to six CLI calls per fresh session. Help and errors counted. Replies were capped at 12,000 characters. Effort was medium. Time and token costs varied. Isolation relied partly on instruction. The operator knew the model identities. Recipes, exported files and runtime checks establish what happened in these cases. There were no hardware prints, native plugin trials, release changes or general model rankings.

[Repeat the test](replay.md) · [Check the evidence](verify.py) · [Inspect first views](entry.py)
