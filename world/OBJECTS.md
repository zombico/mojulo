# E03C · One Object, Many Forms

Create a Harbour in Prime World Studio. At Quay, open **Objects → Place Tide Bench** and choose **Save editable workshop HTML**. Open the downloaded file in a browser. It contains the world, the design, its last revision when available and the tools to edit it offline.

The bench has seven part definitions and eighteen occurrences. Change the **slat** width from 1560 to 1740 mm. All five boards lengthen. The posts, rails and remaining parts keep their dimensions. **Apply revision** updates the design and the physical set without spending a turn. **Reset draft** discards pending edits. Save a new HTML copy to take your work to another device. Import that copy under a new name in Studio to resume play or editing.

| View | What to try | What travels |
| --- | --- | --- |
| Assembly | Drag to rotate. Explode the assembly to inspect the parts. | Dimensions, placements and finish stay with the design. Camera and exploded positions are viewing aids. |
| Set | Tap the plan to move the anchor or type coordinates in metres. | The fixed deck, offset and turn determine the position of every collision block. |
| Drawing | Trace a mark over the front, end or plan view. Undo the last stroke if needed. | Strokes are normalized page coordinates. SVG is a publication copy. World JSON retains editable strokes and dimensions. |
| Print bed | Select the denominator and plate. For a tenth-size model enter 10. | Each occurrence gets a separate closed box on a packed plate. STL carries scaled triangles. The bed report maps stable occurrence IDs to placements. |

## Installed commands

Use Node 24 or later, a fresh directory and unused output names. The initial command below works in a POSIX shell.

```sh
mojulo-world yard create harbour
echo '{"tick":0,"revision":0,"change":{"op":"bench","ref":"tide"}}' | mojulo-world yard object Quay -
mojulo-world yard object Quay
mojulo-world yard plate Quay drawing.svg
mojulo-world yard bed Quay
mojulo-world yard stl Quay plate-1.stl 1
mojulo-world yard export --browser design.json
mojulo-world yard export workshop.html
mojulo-world back import workshop.html
```

Use `--studio NAME` in place of a directory for a named Studio save. The `prime_world` tool exposes the same operations through `object` and `reviseObject`. The outer reference identifies the save. Read its current tick and author revision before a write. The inner reference and revision identify the design.

```json
{"op":"reviseObject","ref":"yard","region":"Quay","tick":0,"revision":0,
 "change":{"op":"bench","ref":"tide"}}
```

Read back with `{"op":"object","ref":"yard","region":"Quay"}`. Modify the returned source in place. Supply the full source with `change.op` set to `revise`. The CLI accepts the same tick, revision and change envelope from a file or standard input.

```js
const {ref, revision, source} = world.object('Quay')
source.parts.find(p => p.id === 'slat').size[0] = 1740
world.reviseObject('Quay', {op:'revise', ref, revision, source})
const review = world.object('Quay')
console.log(review.previousSize, review.size, review.parts, review.fit)
```

## Use another design

Mount one assembly per editable greybox region with `{op:'mount',ref,source}`. Use a unique object reference. The bench shortcut supplies a harbour set only for an unbound Quay. Remove an assembly with `{op:'remove',ref,revision}` before replacing its underlying set. A generated Shrine owns its own layout.

- The source follows the existing parts graph. Set version to 1 and units to `mm`. Supply a title, integer print denominator from 1 to 100, and an empty `ink` list to start.
- Define up to 40 box parts with `id`, whole millimetre `size` in XYZ and hex `paint`. Reference each part from one or more `instances` with a unique `id` and `part`. Up to 40 instances fit per design, subject to the world's 32 KiB recipe budget.
- Give each occurrence one placement with its `id`, the footprint centre and base height in `at`, and `yaw` of 0, 90, 180 or 270 degrees. At least one part starts at zero height. The anchor uses a one-based fixed floor block number, `xy` in local metres from that block's centre, and a `turn` in degrees. The object stands on the deck's top plane. Check overhang and clearance in the set.
- The world checks the generated block list against the design. Dimensions and counts are compared with the previous source by part ID. Colour and annotations leave dimension readings intact. A change to the set manifest follows the existing recipe revision rules for movement and handling history. Drawing-only edits keep that manifest intact.

Face contact, overlap and deck-edge checks describe rectangular geometry. The deck check considers each bottom component’s footprint on the selected floor. They cannot establish joint clearance, strength, or stability. Print packing uses a 220 × 220 × 250 mm bed, 5 mm margins and 4 mm gaps. Each part rests on its broadest face. An oversized part remains editable. Review in a slicer and test the material and joints before fabrication. This example is a scale model.
