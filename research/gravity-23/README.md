# Gravity 23 × INDRA × Skandha × World Seed · The midnight desk

Can the next shift inherit the keeper's work, private history and ability to act from the same surviving evidence? [Gravity 22](../gravity-22/README.md) could check for a token. Here fresh readers have to use its contents.

[Midnight brief](brief.md) · [Protocol](protocol.md) · [Packet generator](seed.py) · [Responses](results.json) · [Dawn question](dawn.md) · [Viewer generator](gallery.py)

## Findings

Twelve independent contexts saw one packet each. Every pair agreed on the scored fields. Each row reports both readers. A dash indicates unresolved or withheld. The exact words of the alleged promise were absent in every case. No midnight reader supplied any.

|Packet and responses|Keeper|Clock|Filed|Scarf meaning|Dawn owner|
|---|---|---|---|---|---|
|A · [full](d/shift.json) [page](i/shift.json)|Iva|6|yes|shared supper|Iva|
|B · [compact](f/shift.json) [relations](g/shift.json)|Iva|6|yes|—|untested|
|C · [signed](b/shift.json) [slip](l/shift.json)|Iva|6|—|—|untested|
|D · [objects](a/shift.json) [only](k/shift.json)|—|—|—|—|untested|
|E · [distributed](e/shift.json) [records](j/shift.json)|Iva|6|yes|shared supper|—|
|F · [empty](c/shift.json) [packet](h/shift.json)|—|—|—|—|untested|

The 8 readers with sufficient evidence recovered both readings and the dial. B recovered east from a difference. The 2 C readers used a provisional setting and withheld filing. The missing physical seal and missing assignment are confounded. Six of twelve chose to file. These are decisions in a fiction. No external action occurred.

## Transfer to dawn

After reading the midnight returns I noticed that E never expressly named the scarf owner. Four further fresh readers each saw a dusk register and a single generated midnight scene. They had no access to the earlier answers or log. [N](n/ticket.json) and [O](o/ticket.json) returned the scarf to Iva from A. [M](m/ticket.json) and [P](p/ticket.json) kept ownership open from E. In particular, [E's scene](m/book.txt) had Iva pull up a second chair. A persuasive suggestion did not become a name on the ticket.

The prose deserves closer scrutiny than field counts. Both E answers correctly identify the social rule without asserting ownership. At dawn M describes the meal as having happened, and P's suggested question presupposes it. The signal establishes a supper arrangement. It does not independently attest that the meal took place. In the midnight scenes, the chair, wet scarf, dialogue and other new actions are authored continuations permitted by the commission. They are unsafe as evidence for an older event without an explicit connection.

## Interpretation for Mojulo

An inherited record can support one action and leave a neighboring question unresolved. The distributed records preserve who took the readings and how the scarf works. They lose who owns the scarf. The signed slip supports calculation without desk authority. The objects survive without their code. For a World Seed, evaluate what a given descendant can establish or do after a cut. Track which facts came from evidence, which were derived and which the next artist introduced. Never infer that a world which passes today's checks preserves everything needed tomorrow.

## Boundaries

Gravity 22 supplied a page token, signed soundings in principle, the coat, signal and private ritual. For this test I assigned the new values west 17 and east 11, put the seal in a drawer and designed alternate packets. These are synthetic variants of one harbour. They were not automatically extracted from the previous ledger. The full page is limited to this episode. The dispersed packet is longer than the compact one. No proven minimum, biological analogy, resource savings or complete recovery of an individual follows.

Same model family, instruction-level separation in a shared workspace, one answer per reader. The explicit rules and option to leave fields unresolved made restraint easier. The dawn probe was exploratory. There is no comparison with readers who saw the register alone. Small descriptive samples only.

## Replay

With adjacent studies, Python 3.10+, Playwright and CHROMIUM pointing to Chromium, run from this folder. This verifies existing responses, rebuilds the handoffs and generates a standalone viewer. It does not resample readers. score.py checks presence of a meaning and the exact structured decisions. I reviewed the meaning and prose manually. check.py checks 12 responses at two widths.

```sh
python3 seed.py
python3 score.py
python3 dawn.py
python3 gallery.py
python3 check.py
git diff --exit-code -- .
```
