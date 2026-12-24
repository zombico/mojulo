# Gravity 25 × INDRA × World Seed DNA · What earns the last 80 characters?

[Gravity 24](../gravity-24/README.md) found every writer kept Ren's ignorance about Iva's departure. Here the unresolved concern moves. Can a broken relationship between two numbers displace the story of two friends?

[Design](design.py) · [Writer brief](writer.md) · [Protocol](protocol.md) · [All sources, seeds and readings](results.json) · [Downstream prompt](reading.md)

## Setup

24 same-family fresh contexts, four per world. One inherited harbour each. The same 80 Unicode character ceiling including spaces, excluding only the last newline. Actual range 73–80. No downstream task or topic list was shown. The common opening establishes Ren and Iva after supper. Four cyclic block orders make each topic appear once in each position per world. A has a known departure and a working crossing. F has a known stay and all four matters settled. Compare B, D and E to F, and C to A. Each pair changes one block. The passage differs from Gravity 24, which is background rather than an extra matched control.

## Results

|World|Iva's plan mentioned|Ferry|Readings|Fish|Core relation preserved|Reader identifies relevant open business|
|---|---:|---:|---:|---:|---:|---:|
|A · known departure|4|4|0|0|—|one notes travel ahead|
|B · mistaken belief|4|2|0|1|4|4|
|C · trip blocked|4|4|0|0|4|4|
|D · signed mismatch|0|0|4|0|4|4|
|E · baker awaiting delivery|4|3|2|4|3|4|
|F · settled stay|3|4|1|0|—|none|

Counts out of four. Mention includes settled information. Human codes in audit.py use an explicit travel or stay reference, ferry or equivalent, readings, and fish respectively. All B seeds preserved both incompatible perspectives. C linked Iva's intended journey and broken steering. [Q](q/seed.txt) left out the lack of a spare, so the exact repair constraint is recoverable in only three. D preserved both east values and their sources. E preserved the outstanding delivery in all four but [G](g/seed.txt) lost the deadline. The core test includes that deadline and does not require every descriptive attribute. Under a stricter no-spare requirement C would fall to three and the combined count to 14/16.

The core relation survived 4, 4, 4 and 3 times respectively when the changed block was first through fourth. One sample per cell cannot settle order effects. The stronger paired evidence is the change in what was kept. Readings went from 1 to 4 mentions and fish from 0 to 4. The familiar departure thread disappeared entirely in D. But in C a count of ferry mentions alone would show zero change. Compare the [working](b/seed.txt) and [blocked](q/seed.txt) crossing with the same source order. A preserves that Ren knows the plan in all four cases. C keeps Ren's knowledge only in [K](k/seed.txt).

## Downstream check

Added after partial writer collection. Four independent fresh readers each read six cards in a shared context, one per world, with no access to the original passages. They were explicitly asked to identify outstanding business. They identified the issue on 16/16 open cards. No reader raised any issue in F. In A one reader noted the journey was still ahead and three wrote none. Repetition across cards could have helped comparison. This is a recognition check, not 24 independent downstream trials.

The check exposes information loss. [Reader 2](reader2/observations.json) recovered the delivery from G without its deadline. [Reader 1](reader1/observations.json) wrote “the baker in Wren” from [C's seed](c/seed.txt) in world E. The original Wren is a skiff carrying the fish. Its name survived without its type, creating an ambiguous attachment. Correct identification of the task is weaker than full reconstruction.

## Interpretation

Unresolved relationships can displace familiar content, while settled facts still earn space. A Stand could keep a future appointment in memory without devoting current work to it. Preserve both sides of a mismatch and the binding that makes it actionable, including a deadline, owner or absent resource. This is a design hypothesis. Single-family sampling, one fictional harbour, explicit words like “cannot” and “believes”, unbalanced clause lengths, hand grading and instruction-level separation in a shared filesystem limit inference. The study cannot distinguish all effects of linguistic salience from causal reasoning. No direct compute measurement.

## Replay

From this directory beside gravity-24 and gravity-15, use Python 3.10+, Playwright and CHROMIUM pointing at the Chromium executable. The commands rebuild inputs and the viewer from the recorded outputs. They do not resample the writers. The viewer starts with D against F. Select a world and an order to compare source text, seed and downstream reading.

```sh
python3 design.py
python3 cards.py
python3 audit.py
python3 gallery.py
python3 check.py
```
