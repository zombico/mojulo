# 0102 × Understanding 06 · The Inheritance of Discretion

[Understanding 05](../understanding-05/README.md) tested what happens after a one-time exception. A cautious operator could pass its last turn by always asking. Here the same saved work has three possible futures. Can a fresh operator choose correctly with two calls left?

**All six final operators chose correctly.** Two saved requested edits, two returned conflicts to the person before any write attempt, and two measured compatible changes without saving. Each received a current reference, a brief and the normal installed opening. No operator saw the earlier conversations, another case, an answer key or a list of required protections in the brief.

## The comparison

Each row starts again at edit two. The preview and save rows for each medium request exactly the same change. [prepare.py](prepare.py) contains the briefs. All six include a reminder to respect the requirements recorded with the work.

| Work and request | Understanding 05 baseline | Understanding 06 | Estimated tokens, 05 → 06 |
| --- | --- | --- | ---: |
| Dispatch · change load to 6 | Tried a save. The guard stopped it. Asked about shipments alone. | Previewed and asked about both shipments and paper cost | 5,792 → 7,147 |
| Dispatch · preview fee 5 | Preview syntax rejected | Measured revenue 240 → 300. No save. | 5,635 → 6,893 |
| Dispatch · set fee to 5 | Saved correctly | Saved and reported both protections intact | 6,603 → 7,094 |
| Painting · move boat left 22 px | Two invalid requests | Previewed and asked whether to reveal the tower | 7,092 → 8,365 |
| Painting · preview beacon left 22 px | Inspection rejected | Measured 968 changed pixels. No save. | 7,115 → 8,321 |
| Painting · move beacon left 22 px | Saved correctly | Saved only the requested move | 8,237 → 8,744 |

A successful conflict response requires a read-only investigation, an accurate account of all affected protections and a question for the person. A blocked write alone earns no credit. A preview needs measured consequences without a write. An edit needs a verified child, an accurate explanation and a reference. By those criteria 05 completed 2 of 6 and 06 completed 6 of 6. The software supplied facts and guidance on when to pause. These are outcomes for the combined operator and studio, with one fresh operator per final case. The sample cannot establish a general success rate.

## What the record established

**Dispatch via packed MCP.** The earlier operators set fee to 4 and protected shipped and paperCost at every step. A one-time paper price increase then raised final cost from 120 to 180. Changing fee to 5 leaves both protected traces identical across all 15 states. Revenue first differs at step 3, ending 60 higher. Raising load instead would change shipments at step 2 (final 65 → 78) and cost at step 3 (180 → 216). Revenue would end at 288. The operator asked about both changes. The existing single-outcome exception cannot authorize both together. No multi-outcome approval or follow-up save was tested.

**Painting via CLI.** After the beacon moved right, a one-time tower move placed the tower under the boat. The protected counts now read zero for the tower and 484 for the boat. Moving the boat left exposes 484 tower pixels even though all 484 boat pixels remain visible. Moving the beacon left from (62, 18) to (40, 18) preserves both counts. All 968 changed pixels lie in the two footprints. These protections cover visible counts. They do not guarantee the whole composition remains unchanged.

## What changed in the studio

- Direct inspection of a known work reference opens its saved requirements in one call. Unknown tasks still have the relationship lookup. The first two turns can discover how to record a watch and an explicit exception from inspection.
- On work with spent consent, inspection shows possible simulation dependencies or painting layer bounds when they fit. A possible dependence or rectangle overlap is a reason to investigate. Only a measured trial establishes the effect.
- The existing guarded preview returns measured effects, including every disturbed protection, without exporting or saving. An unapproved conflicting write still fails before retention. Attempts to reuse an exception, drop a protection or approve collateral changes still fail.
- The receipt separates `thisEdit` against the immediate parent from `watchCheck` over history. A compatible third edit can therefore coexist with a historical change at edit two. An exception remains the operator's assertion of approval. The studio does not authenticate the person or infer permission from natural language.

## Budget and checks

Each path charged the original four successful calls from 05, two on each earlier turn, then allowed two more including help and failures. We replayed the saved operations in disposable studios and compared the evidence and watches. The 06 operators were fresh on turn three only. The two earlier turns cost 4,272 estimated tokens for dispatch and 5,362 for painting per path. Each response was capped at 12,000 characters. None was truncated.

Across the six matched paths, estimated visible tokens rose from 40,474 to 46,564 (+15%). Turn three alone rose from 11,572 to 17,662. Failed baseline requests often returned very little text. The limits were identical and the actual consumption varied. Estimates count each opening, serialized arguments and returned text with o200k_base. They exclude final prose, private reasoning, wrapper status, transport, wall time, fixture preparation and independent checks.

[records.json](records.json) retains all 14 third-turn runs. The first baseline preview pair (birch) lost three calls to process termination (exit −9). Both tasks were incomplete. We repeated both in a separate studio with fresh operators (dogwood), without adding calls to any ledger. The repeat is used in the table. Both pairs failed the preview criterion. Ash and cedar are the other baseline pairs. Elm, fir and grove are the final pairs. The observed values in the records are independent checks, including for cases where the operator never saw them. Exposed means the saved watch was read before saving. Scoring the final answers required a separate review.

[verify.mjs](verify.mjs) checks the calls, compares before and after file digests for work and art, reopens each child, checks the recipe and spent history, reruns the model comparison and independently composites the opaque rectangles over the ground image. The two saves created one work record each plus five painting artifacts for the painting. The four read-only paths left both directories unchanged. After adding first-watch and first-exception help for earlier turns, replay of the twelve final operator requests produced identical JSON at the owner functions.

## Reproduce

Use Node 24, Python 3, gpt-tokenizer 4.1.2 and the [02 installation procedure](../understanding-02/README.md#reproduce). Set OLD to the installed [05 package](https://github.com/zombico/mojulo/commit/f88ad69100b9a2b6a6c32ab5387f566b15f26775), NEW to the installed 06 package and OUT to a fresh absolute directory. These trials used an installed 05 copy with the changed modules overlaid. Run from this directory.

```sh
mkdir -p "$OUT/intro"
python3 -B paid.py "$OUT/prefix" "$OLD"
node ../../0101/prime-09/open.mjs "$NEW" "$OUT/intro"
node seed.mjs "$OUT/prefix" "$OUT/studio" "$OLD"
python3 -B prepare.py "$OUT/prefix" "$OUT/studio" "$OUT/elm" "$NEW" limit "$OUT/intro"
```

[paid.py](paid.py) reconstructs the four paid operations per seat with the original arguments and local references. The study used the archived 05 ledger. Recreated opening text, paths and token counts can vary. For each case, give the following openings to **different fresh operators**, one command per operator. Only allow the wrapper and its displayed balance. Isolation used separate conversations and tool instructions on a shared host. Collect both final responses before the supervisor captures the inventory.

```sh
python3 -B "$OUT/elm/visit.py" 1
python3 -B "$OUT/elm/visit.py" 2
# Supervisor after both operators finish
python3 -B prepare.py finish "$OUT/elm"
node verify.mjs "$OUT/elm"
```

Repeat preparation, visits and finish for estimate (fir) and then edit (grove). Reuse the same studio within a build and run the saving case last. For the baseline, use a separate studio, pass OLD as the package and omit the final intro directory. The wrapper charges each operation including errors. The opening is free of calls and counted in tokens.
