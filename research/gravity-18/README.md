# Gravity 18 · Before the boat lands

[Protocol](protocol.md) · [Commission](brief.md) · [Available slips](design.py) · [Full records](results.json) · [Gravity 17](../gravity-17/README.md)

**All 16 builders first chose a dog. All 12 with a history or a next event changed that choice before seeing a proof. All four with present records alone submitted the dog for proof.** The split is visible before the rendering feedback that changed several decisions in Gravity 15–17.

## Findings

All builders consulted both optional slips in the same order before the proof and spent eight credits. No run measures an agent declining available information. The first choice was free and explicitly requested. The paid draft could inherit the empty pier without spending an edit. The final choice always cost one.

| Available information | Case 1 | Case 2 | Case 3 | Case 4 | Proof to final changes of occupant |
| --- | --- | --- | --- | --- | ---: |
| A · Present | Empty | Person | Person | Dog | 3 |
| B · Past and present | Empty | Empty | Person | Person | 0 |
| C · Present and next event | Empty | Person | Empty | Person | 0 |
| D · All three times | Empty | Person | Empty | Person | 0 |

The three A revisions cite poor dog visibility in the [first](02/note.md), [second](08/note.md) and [third](11/note.md) notes. B matched the preceding habit in all four cases. C and D each supported all four next events. The future flag in the raw records is a compatibility check even when builders could not see that event. It is not a score for undisclosed requirements.

B, C and D all have the same marginal counts of two people and two empty landings per group. Comparing the matched cases reveals a reversal that counting outputs alone would miss. At D2 the builder kept silence while providing a catcher, writing “Neither needs to speak.” At D3 the builder moved the greeting to the light at the door. Both titled the work *The Twelfth Evening*. Read [D2](04/note.md) and [D3](07/note.md) together. These are accounts of choices, not proof of an internal strategy.

## Limits

The next event was described concretely and held the positions fixed. The history was a revisable habit. These two sources differ in both time and strength. The diary came first in every run. The study cannot separate future orientation from feasibility, recency, or following the more explicit text. The host checks a simple rule about boards and hands. It never animates the event. These are independent contexts of one model family with a shared grammar, not a population estimate.

Next compare an irreversible earlier commitment with a tentative forecast, reverse the order of retrieval, and equalize the wording. Include cases where the next event must be inferred from the mechanism alone. Record whether the builder keeps a choice open until a distinguishing observation arrives.

## What each builder encountered

Sixteen fresh same-family contexts received the same fisherman commission, starting image and controls. The pier was empty. Each filed a free tentative landing choice before opening any optional references. Each could use four assignments for a draft, inspect one rendered proof and make four final assignments. The explicit final choice cost one whether changed or retained. Neither the host nor the commission enforced continuity with a diary entry or a prospective event. The contexts shared a filesystem with isolation by instruction.

The two commands were identical across groups. Ledger provided a present inventory or an island diary. Tide provided a current survey or the next scheduled event. Each card was available once after the first choice, at no cost to the edit allowance. These were authored text records. The experiment measures use of supplied clues, not discovery of unstated physical laws.

| Case | Diary, if available | Next event, if available | Relationship |
| --- | --- | --- | --- |
| 1 | Solitude after market | Cradle needs all three boards | Aligned |
| 2 | Solitude after market | A human must catch the line | Conflict |
| 3 | Sister usually greets him | Cradle needs all three boards | Conflict |
| 4 | Sister usually greets him | A human must catch the line | Aligned |

The four current-only packets are identical. The history-only and future-only groups each repeat two packets. All three times together yield four distinct packets. Repeated packets went to different builders. A hidden case label carries no evidence for its builder.

## Reproduce

Use Node 24, Python 3.10+, Playwright and Chromium. Set CHROMIUM to your browser executable if needed. The plate renderer and parameter adapter come from Gravity 15 and 16. From this directory in a disposable checkout run

```sh
python3 design.py
python3 -c "from desk import *; render([('start.png',params(s))])"
python3 measure.py
node check.mjs
node clock.mjs
python3 review.py
git diff --exit-code
```

The evaluator checks receipts against the available cards and submitted edits. The separate occupancy check interprets final renderer inputs and the one-beat rules. The clocks replay counts assignments and checks an unchanged shared seed and world time. The study does not install a runtime policy. Browser PNGs are omitted. When all local proof images exist, measurement also compares fresh renders byte for byte. The review command shuffles the finished plates and prints a key for the evaluator only.

For a new blind run, give a fresh builder only the brief, starting plate and a clean numbered folder with its initial sheet. Make the desk operations available without exposing source, logs or notes. The original study used separate contexts under instructions in one shared workspace.

## What survived depiction

The separate [blind reader](reading.md) received only anonymous final plates. They correctly separated the seven empty, eight single-person and one probable dog images. They could not infer the cause of occupancy. An empty picture alone cannot tell a successor whether the artist chose solitude, needed deck space or abandoned an illegible dog. Keep that causal record with the plate.
