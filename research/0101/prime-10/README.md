# 0101 × Prime 10 · The Inheritance of Work

**A successor can move one light in a finished painting by naming the layer and the displacement.** The studio keeps the fitted recipe, renders the revision and counts changed pixels. The same local handoff lets another creator change the season of a playable journey and test what the player experiences next.

[Plan and expected outcomes](PLAN.md) · [Visit and fixed measurements](records/metrics.json) · [Independent checks](records/artifacts.json) · [Prime 09](../prime-09/README.md)

## Use an existing edition

Call `design_game` directly on CLI or through `pack_game` on packed MCP. Use one operation at a time. In the original local studio, take the edition ID from its output folder or URL. A path is never accepted as an ID.

```sh
mojulo call design_game --json '{"work":{"adopt":"painting_5ee9c2eacefa1b7db057da17"}}'
```

The example ID belongs to the [left-light painting](coast.json). If it does not exist in this studio, start once with `{"work":{"start":RECIPE}}` where RECIPE is the whole JSON object from the file. The same procedure works with the [rainy checkpoint](rain.json). For a new edition give an ordinary free painting or journey recipe inside start.

Use the returned `from` value in place of SOURCE. Send the following objects as the arguments of design_game.

| Intention | Arguments |
| --- | --- |
| Inspect the current receipt | `{"work":{"from":"SOURCE"}}` |
| Move the light right | `{"work":{"from":"SOURCE","move":{"layer":"light","by":[380,0]}}}` |
| Change only the season | `{"work":{"from":"SOURCE","season":"winter"}}` |
| Try the next encounter | `{"work":{"from":"SOURCE","play":["W100",".26"]}}` |
| Recover the editable source | `{"work":{"from":"SOURCE","read":"recipe"}}` |
| Recover the complete ordinary result | `{"work":{"from":"SOURCE","read":"full"}}` |

Keep the original reference to branch again. Use the returned reference to continue the edited edition. On a read, submit each returned `next` object unchanged to design_game until null. Join the `json` strings in order and parse once. Reads check the archived result and its files without executing the creator again. The original manual queries and normal full-result calls stay available. Use `forward_context({"manual":{"tool":"design_game","field":"work"}})` for the installed entry.

## What four fresh successors did

One independent visitor per cell, six operations available including errors and help. No assigned lookup or access to other files. The tasks, introductions and wrapper rules matched within each pair. A received the complete portable recipe from Prime 09. B received a Prime 10 studio receipt for the identical work. Both sources were produced before the visits. Each operation started a fresh process. The handle itself and the extra instructions in the receipt count against B.

| Visit | Calls | Opening¹ | Requests | Replies | Supplied tokens¹ | Change vs A |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Painting A · CLI | 2 | 3,654 | 4,490 | 5,563 | 13,707 | — |
| Painting B · CLI | 1 | 1,751 | 76 | 428 | 2,255 | −83.5% |
| Journey A · MCP | 6 | 1,164 | 831 | 6,903 | 8,898 | — |
| Journey B · MCP | 5 | 1,347 | 333 | 2,600 | 4,280 | −51.9% |

¹ Estimated separately with gpt-tokenizer 4.1.2, o200k_base. Opening includes the brief, studio handoff, instructions and orientation. Requests are serialized argument arrays. Replies are the actual visible text capped at 12,000 characters per call. Both A painting replies hit that cap. Totals exclude platform framing, reasoning, model commentary and final answers. They estimate supplied context only. Including the producer's initial request and visible reply as well, painting cost 18,737 vs 4,798 and journey cost 10,188 vs 4,821. This small study supports a narrower claim about two kinds of continued work. It does not measure general adoption, billed usage or renderer speed.

### Painting

The [brief](coast.txt) specified only a 380-pixel move. A submitted the long recipe twice to compare the source and result. B submitted one layer move and received a measured comparison. The light went from (301, 221) to (681, 221). Both outputs matched the previous right-hand PNG byte for byte. Independent inspection found 3,900 changed pixels and zero outside the two 50 × 50 crops. The source recipe differed only by the light offset. The check makes no artistic judgment.

### Journey

The [brief](rain.txt) asked for the same progress in winter and a matched first hit. Both visitors kept the original and pre-hit winter exports at tick 303 with 60 HP, the same position, Bell and opponents. Both reached One-Eye at tick 403. A shortened a 100-frame wait to 60 and recovered a matching 58 HP. B first tried 70 steps, then used the measured first loss to isolate frame 26 in both seasons. The independent controller check found the first hit at tick 429 and the second at 478. The pre-hit winter HTML still matched Prime 07.

The journey handoff itself grew from 134 to 317 tokens. The savings came later from sending control changes and receiving the relevant state and damage trace. This distinction matters when deciding whether to introduce a reference for a short recipe.

## Equal operations and recovery

A separate [packed MCP experiment](fixed.py) submitted identical changes using both interfaces. Each row below counts request and reply tokens without orientation. Full ordinary replies are uncapped in this comparison. Fresh-visitor counts above use the cap. Both measurement paths passed the predeclared 25% target.

| Fixed work | Calls per arm | Ordinary | Reference | Reduction |
| --- | ---: | ---: | ---: | ---: |
| Move light | 1 | 9,274 | 483 | 94.8% |
| Winter and two matching trials | 3 | 4,023 | 1,768 | 56.1% |

A separate process recovered the complete painting response in two more operations (3,796 tokens) and winter in one (989 tokens). The JSON matched the corresponding ordinary result. Reopening a compact receipt cost 334 and 439 tokens respectively. The full cost of recovery belongs in the budget whenever the next decision needs it.

## Limits and storage

- The shared mechanism retains a complete JSON result plus file checksums. Each owner validates and executes its own changes. The painter compares actual pixels, including changes outside the moved layer. The journey checks identity and inherited state and replays validated controls to verify first damage and the final checkpoint. It still renders and measures locally.
- Local operators can retain free paintings and standalone journeys. Painting moves require finish 0. Book-driven paintings, arbitrary JSON edits and changing rules on an existing recording are outside this interface. Other faculties still use their usual tools.
- Studio references are scoped to the local home and outcomes root. They are content references, not credentials. Records are kept under `work-v1` in the Mojulo home, separate from served files. Missing, moved or altered evidence fails verification. There is no automatic cleanup. The two B visits retained about 19 KB and 18 KB of records in addition to the normal output files. Take the portable recipe for another studio.
- Adoption was added after the independent visits. It validates the existing edition against a render in memory before saving its local receipt. It does not rewrite the source. A separate [compatibility check](legacy.mjs) opened the earlier painting, rain and a played save at tick 463. The original submitted request may differ from the stored fitted recipe. Recovered results describe that saved edition.

## Repeat

Use Node 24 and Python 3 on Linux. From this directory set OLD and KIT to absolute installed package directories for [Prime 09](https://github.com/zombico/mojulo/commit/2e938a8e3d655ec1b65af357ea1563307ff499a1) and this revision. Use a disposable absolute ROOT, with equal-length directory names for the arms. Both builds in the study were packed with npm pack from control and extracted with the same installed dependencies.

```sh
python -B setup.py "$OLD" "$ROOT/elm" portable
python -B setup.py "$KIT" "$ROOT/oak" local
python "$ROOT/elm/visit.py" 1
```

Give a fresh successor each of seats 1 and 2 in each directory. The initial invocation delivers the assignment, handoff and normal introduction. Use that wrapper alone with appended arguments for up to six operations. No external inspection or hints. Request a short report of evidence, operations and limitations. For a matched automated run, use fixed.py separately. Then check in a disposable checkout.

```sh
python -B fixed.py "$KIT" "$ROOT/fixed"
node measure.cjs "$ROOT/elm" "$ROOT/oak" "$ROOT/fixed"
python -B verify.py "$ROOT/elm" "$ROOT/oak"
node legacy.mjs "$KIT" "$ROOT/elm"
node ../prime-08/verify.mjs "$KIT"
```

The checks use gpt-tokenizer, NumPy and Pillow outside the product. Measurement rewrites records/metrics.json. The legacy test references the exact prior A visits including the 60-frame wait. Adjust the played ID if an independent repeat uses another duration. File names and argument placement can change the counts.
