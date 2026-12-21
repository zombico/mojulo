# Authority 07 · Two studios, new directors

All three blind model reviewers independently matched all eight successor prints to the correct founder. Both studios scored 4/4 by majority, clearing the [prespecified threshold](protocol.md) of 7/8 overall with at least three per studio. The reviewers shared a default model. These are eight works from two successors, not 24 independent replications.

## Try it blind

Run the gallery before opening the notes or results.

```sh
cd docs/authority-07
python gallery.py Two-Studios.html
```

Open the resulting standalone HTML in a browser. It displays both founder pairs, then eight shuffled prints one at a time. The key and handoffs appear in the interface after all votes. This is a local self-test, with the key embedded in the file. Reviewers received raster sheets only.

## What changed hands

Two fresh founders received identical jetty and bell commissions and the same drawing constraints. I supplied different fictional histories of editor feedback to seed the difference. The first invited distance and slow recognition. The second asked for immediate physical involvement. Each founder made two prints and summarized its judgments in prose. A fresh director inherited only that note alongside the shared tool sheet and four new briefs. No artwork, old brief, original feedback, conversation, code or palette assignments passed to the successor.

| Studio | Inheritance | Successor | Matched by each reviewer |
|---|---|---|---|
| North | [64 words](north-note.txt) | [Rowan](rowan.json) | 4/4 |
| South | [76 words](south-note.txt) | [Alder](alder.json) | 4/4 |

The only drawing operations were opaque rectangles, circles, paths and strokes. Each print used all four inks. The common renderer placed the source marks with no style-specific processing. The actor assignments are study identifiers. All seven roles used fresh model contexts. No PCB changes or new production components.

## Where the difference survived

| Commission | North | South |
|---|---|---|
| Viaduct | Both ends of the train fit within the mountain view. | The train runs out of frame above piers that fill the ravine. |
| Sea stacks | Open water separates the boat and rocks. | Cliffs crowd the sail and reflections cut across the water. |
| Observatory | A small building sits below a broad sky. | A larger dome and a zigzag path bring the eye forward. |
| City gate | The traveler approaches across a long causeway. | The traveler is close to the threshold beneath cropped battlements. |

The subjects are present in all eight prints. Both city gates have a centered bright opening and a traveler. The narrower constraints did not erase the difference, although all three reviewers gave the North gate relatively low confidence (0.59, 0.60, 0.69). The South founder's bell print crops tightly into the bell structure. It does not show a complete tower. The sailboat also revisits a subject already present in the references. Excluding both boat candidates leaves unanimous matches on all six other prints.

## Blind review and shortcut check

[Reviewer 71](votes71.json), [reviewer 72](votes72.json) and [reviewer 73](votes73.json) each received [the same question](review.txt) and a separately shuffled sheet. Reviewer 72 saw the reference labels reversed. They did not receive the notes, production briefs, candidate source, studio allocation or answer key. [Decoded votes](attribution.csv) record each match. Reviewers repeatedly cited relative scale, cropping, negative space and foreground movement.

The [supplementary baseline](diagnostic.md) was fixed after inspecting the founders and before inspecting successors. Vermilion coverage alone matched 4/8. All four ink fractions together also matched 4/8, assigning every successor print to South. [Ink measurements](colour.csv) weaken a simple color-coverage explanation. They cannot rule out other visual shortcuts.

The result demonstrates recognizable continuity under deliberately different editorial histories in this small set. It cannot isolate the effect of the notes versus a no-note control, establish spontaneous identity formation, or establish human or cross-model recognition. A useful replication would swap the notes among multiple directors and add a neutral arm.

## Replay

Use Python 3.12 on Linux with Pillow, librsvg and GdkPixbuf. Run from this directory. Raster sheets are regenerated locally. Candidate ordering is deterministic for the named Python version. Font rendering can vary by machine.

```sh
sha256sum -c frozen.sha256
python render.py /tmp/authority07
python assess.py
python colour.py
git diff --exit-code -- attribution.csv colour.csv
```

The design was frozen at bd9464e. The founder work, handoffs, sheets generator, scoring and supplementary baseline were archived at b5b9b3f. The final commit contains unchanged successor art, reviewer votes, measurements and gallery generator.
