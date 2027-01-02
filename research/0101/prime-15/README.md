# 0101 × Prime 15 · The Price of Guidance

**The first useful question about a local reference is who can open it.** Both fresh Prime 15 visitors found the right owner and field on their first call and used the reference successfully on their second. They completed both briefs in six calls each. The painting used more context and finished the work. The simulation used less context for the same verified result.

[Plan](PLAN.md) · [Briefs](tasks.json) · [Visits](records/visits.json) · [Artifact checks](records/checks.json) · [Upgrade checks](records/upgrade.json) · [Receipt costs](records/prices.json)

## Start with a description

```sh
mojulo call forward_context --json '{"dependencies":{"intent":"move a layer in my saved illustration"}}'
```

The [parallel search study](../prime-13-search/README.md) supplied three relationship guides. Their shipped words form a process-local SQLite index. A match needs a saved-work clue, two distinct words across subject and goal, and at least one distinctive word. The lookup checks the caller's visible tool, field and handoff on every request. It can offer choices or fall back to the earlier dependency search. The index contains no saved references or artwork. A match suggests a tool. Only that tool can validate the actual work in its original local studio.

Use the returned pack and tool with the following arguments. Replace REFERENCE with the local handle. Each row is an alternative.

| Need | Arguments |
| --- | --- |
| Inspect the source or reopen a comparison | `{"work":{"from":"REFERENCE"}}` |
| Read eligible edits only | `{"work":{"from":"REFERENCE","read":"changes"}}` |
| Get instructions, actual options and ready-to-use review requests | `{"work":{"from":"REFERENCE","read":"guide"}}` |
| Check one painting edit before saving | `{"work":{"from":"REFERENCE","preview":{"move":{"layer":"light","by":[380,0]}}}}` |
| Explain two watched outputs on a revised simulation | `{"work":{"from":"REFERENCE","ask":{"need":"why","outputs":["revenue","rent"],"bytes":1600}}}` |
| Recover portable inputs | `{"work":{"from":"REFERENCE","read":"recipe"}}` |

The guide reads the same owner validators used to apply changes. The example asks for final state on an original and an explanation on a revision. The priceReview request quotes three sibling reads by default. Change rounds to the actual count including now and optionally supply remaining reply bytes. The quote is a forecast. Run the ask without quote to read the answer. The [Prime 14 protocol](../prime-14/README.md) explains independent and anchored replies, rolling tickets and pages. The original topic, manual, vocabulary, preview and full recovery routes remain available.

## Six calls with the same briefs

| Brief | Prime 14 | Prime 15 | Result |
| --- | ---: | ---: | --- |
| Painting, CLI | 5,257 tokens | 5,567 tokens | Baseline edit rejected. Prime 15 moved the light and fetched both portable recipe pages. |
| Print shop, packed MCP | 5,284 tokens | 3,717 tokens | Both correct. Prime 15 used 1,567 fewer tokens, down 29.7%. |

The painting moved from (301, 221) to (681, 221). Independent image comparison found 3,900 changed pixels and zero outside the two crops. The revised recipe differed only by the offset. Prime 15 had finished the edit at 2,932 tokens on call four. Retrieval and verification of the recipe used the remaining two calls. The clean control spent its final call using the wrong field names.

For the press, changing batch from 6 to 8 affected feed, printing, boxing, shipping and revenue on successive steps. Revenue first differed at step 5, from 21 to 28. It ended at 336 versus 448. Rent remained identical across all 21 states, reaching 200. Both agents recovered the saved five-step samples. Each original remained intact.

The first painting control lost one lookup when the host killed its process. Its six calls, 4,869 tokens and unsuccessful edit remain in the ledger as A1. R1 is a clean replacement with a fresh visitor and the same brief. A2 is the original press control. B1 and B2 are the new visits. No replies were truncated. Totals include the task, introduction, serialized arguments and visible replies using o200k_base. Seed receipts are separate. The meter excludes private reasoning, wrapper status lines and provider framing.

A single clean pair per task gives directional evidence only. The fixtures came from earlier studies. The combined change includes wording, lookup, examples and shorter receipts. These trials cannot attribute the gain to SQLite alone. On [replay](records/replay.json), nine of ten earlier lookup strings reached the correct owner and work field. One search omitted a saved-work clue and found the simulation tool without the field.

## When does the guide pay for itself?

For six identical reads across a package upgrade, receipts fell from 3,563 to 2,705 tokens. All six retained their facts and the earlier instructions were recovered verbatim through the guide. The owner rejected mixed reads and wrong owners. Opening guides and asking for prices left the stored work and assets unchanged.

| Kind | Tokens saved per receipt | One guide including request | Receipts to cover one guide |
| --- | ---: | ---: | ---: |
| Painting | 131 | 788–792 | 7 |
| Journey | 131 | 672–688 | 6 |
| Model | 167 | 710–738 | 5 |

These are measured examples. A longer list of layers or variables changes the price. Reuse general instructions while they remain relevant. Check live limits on each new source. Neither visitor needed the full guide to finish.

## Reproduce

Use Node 24 and extracted packages with installed dependencies. BASE is Prime 14 at c8871369. KIT is this build. ROOT is an empty disposable study directory. Run from this directory.

```sh
python -B setup.py "$BASE" "$ROOT/elm" A
python -B setup.py "$KIT" "$ROOT/oak" B
python -B setup.py "$BASE" "$ROOT/ash" A 1
```

Give each visitor only `python PATH/visit.py SLOT` with the assigned directory and slot. Use slots 1 and 2 for elm and oak and slot 1 for the replacement. Each can append arguments to that command for six operations. Run serially on memory-constrained hosts. The verifier checks these recorded strategies, including the two recipe pages. Review different successful strategies separately.

```sh
python -B verify.py "$ROOT"
python -B proof.py "$KIT" "$ROOT/paired" "$BASE"
node measure.cjs "$ROOT"
python -B ../prime-14/proof.py "$KIT" "$ROOT/continuity"
```

Evaluation uses Pillow, NumPy and gpt-tokenizer. The [visit build](frozen.sha256) preceded a package boundary fix and flat description edits. The [final build](final.sha256) shares the flight trial limits between the manual and the graphics studies. The flat inventory for 104 tools measured 188,745 characters on Prime 14, 188,793 on the visit build and 188,719 after editing. The previous ceiling of 187,396 was already exceeded. The new test caps the inventory at the measured Prime 14 size. The fresh visits were run once on the visit build. The upgrade checks, lookup replay and inventory checks were repeated on the final package.
