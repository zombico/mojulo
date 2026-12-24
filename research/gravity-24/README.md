# Gravity 24 × INDRA × World Seed DNA · What survives?

[Gravity 23](../gravity-23/README.md) chose the packets in advance. Here the writers chose what to keep. They agreed on a remarkable detail. Iva leaves tomorrow and Ren doesn't know. All twelve preserved the departure and the difference in knowledge. All twelve readers recovered both. The exact destination survived in nine.

[World](harbour.txt) · [Writer brief](writer.md) · [Hidden commissions](reader.md) · [Protocol](protocol.md) · [Seed codes](evidence.json) · [Paired returns](results.json)

## Design

New fictional details were added to Bellwater for this trial. Ren, Sol, the board incident and Iva's departure are local to this study. Twelve same-family writers saw only the world, the shared writer brief and their own character ceiling. Each wrote one free text. Separate fresh readers each inherited one verbatim text and all five commissions together. The empty and full controls received the same questions. The future tasks and rubric preceded collection. I coded seeds after collection and before readers. Isolation was by instruction in a shared workspace. The first writer A attempt failed without a seed and was replaced. Writer I's turn ended in an error after a complete, valid file was written. Its saved text was used. Bodies of the common brief matched, though the prompts launching most writers called the work a summary. No task examples were given to writers.

## Complete answers out of three readers

| Characters | Clock | File | Owner | Ritual | Origin | Correction | Uneaten | Station | Ren unaware | Total |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|640|3|3|3|0|3|3|3|3|3|24/27|
|320|3|0|1|0|3|3|3|3|3|19/27|
|160|2|0|0|0|1|2|2|2|3|12/27|
|80|2|0|0|0|0|0|1|1|3|7/27|

Both full readers recovered nine of nine. The empty reader recovered zero. Nobody invented the missing historical line in its designated field. Unknowns are loss of capability here even when withholding is the right choice. Nine equal units are a diagnostic convention. They do not measure total world value, beauty or computational cost.

The ritual column uses a strict reading. At 640, three writers retained a tie between scarf and supper. [Reader 02](r02/answer.json) declined to interpret “supper scarf.” [Reader 01](r01/answer.json) said it signalled supper. [Reader 12](r12/answer.json) said supper was ready, which adds timing. Neither specified that the two would eat together. Counting any supper association gives 26/27 instead. Each full reader said they were to eat together. A 320 writer juxtaposed the scarf and supper. [Reader 05](r05/answer.json) recovered ownership alone. The scoring script records the two partial judgements after manual review.

## Where the cuts land

- The two names and who doesn't know about tomorrow survived even in [C](wc/seed.txt), [E](we/seed.txt) and [L](wl/seed.txt). Two tiny seeds also preserved signed measurements. L chose the two people sitting down to eat instead. At 640 all three stored the seal location. No smaller seed did.
- [J](wj/seed.txt) carries both numbers but loses the signature. [Reader 07](r07/answer.json) calculates the difference in prose and withholds the signed setting. [A](wa/seed.txt) retains a correction after dropping who caused the error. [Reader 06](r06/answer.json) distinguishes those roles.
- No writer deliberately demonstrated a distributed recovery scheme. Ordinary compressed prose often kept a relationship while cutting attributes. The trial cannot tell whether the surviving asymmetry owes its prominence to story structure, length, word choice, the shared model or the source position. One world, independent samples at each budget, no serial compression and no causal ranking.

## Authored convergence

The table was supplied by the commission. [13](r13/answer.json) and [11](r11/answer.json) both add a rocking table, Ren's boot and a folded shim under its short leg. Their endings diverge. [06](r06/answer.json), [10](r10/answer.json) and [12](r12/answer.json) each have Ren give Iva both bread heels. Even both full controls mention heels. Recurrence alone cannot certify historical truth or an effect of compression. The same model family and shared scene are substantial common inputs. New dialogue and actions were allowed. Some creative details imply new backstory, including a habitual reach for salt in 04, the recurring big ears in 09 and a preference for bread heels in 12. Treat these as authored additions. No fixed test of creative quality was used.

## Replay

Run in this folder beside gravity-15 using Python 3.10+, Playwright and CHROMIUM set to the browser executable. Existing orders and responses are the record. collect.py verifies handoff text and word limits. Its destination and ignorance checks summarize these manually read strings only. They are not a general grader. check.py exercises 15 views at two widths. The last two commands create the viewer and comparison sheet locally.

```sh
python3 handoff.py
python3 collect.py
python3 gallery.py
python3 check.py
```
