# 0101 × Prime 12 · The Price of Explanation

**An answer can fit the reply budget and still waste the visit budget.** Both initial visitors with the new tool kept their replies under the requested limits. One used more context overall than the Prime 11 control. A follow-up gave the next two visitors a short explanation of which answers already contained the facts they needed. Both finished the measurements in one call.

[Plan](PLAN.md) · [Actual calls and costs](records/metrics.json) · [Packed checks](records/proof.json) · [Prime 11](../prime-11/README.md)

## Ask about a saved revision

Use `run_experiment_sweep` on a [retained model](../prime-11/README.md) or `design_game` on a [painting or journey](../prime-10/README.md) in the original operator's studio. Use the same arguments on CLI or inside the respective MCP pack. For the [orchard](orchard.json) start with the fixture's start and observe fields in work, then send its edit as set alongside the returned from. Use the revision's from below.

```json
{"work":{"from":"REVISION","ask":{"need":"why","outputs":["watered","fruit","rent"],"bytes":2400}}}
```

| Question | need | Evidence |
| --- | --- | --- |
| Where did it end? | final | Last values or the edition's final state and output path |
| What changed and when? | difference | Saved comparison or two complete traces when every step is present and the pair costs less |
| Which rules explain it? | why | The same measurements plus the relevant model rules and inputs, or the edition's protected fields and check |
| Can I inspect the entire ordinary result? | full | Complete saved result, including the original sampling interval |

Go straight to **why** when the rules matter. Specify only the watched model outputs needed. Omit outputs for full and for editions. A request for recovery instructions can be answered with the call and paging procedure. Fetch the trace if the user needs it or asks to verify recovery.

- For `ask`, the valid budget is 512–11,000 bytes per successful JSON reply, default 4,096. A complete answer has a form such as difference, traces or full. For form page, repeat the identical question with `ask.offset` set to `nextOffset` until null. Concatenate the json strings in order and parse once. For a full answer take the result field.
- For the existing `read:"full"` and `read:"recipe"` routes, pass each returned `next` to the same tool until null. Join the json strings and parse once. The ordinary receipt and `read:"changes"` remain available. Those routes have their original reply sizes.
- Model comparisons need a revision and its parent. Full and final need only the requested record. The rules describe structural dependencies, including dormant conditional arms. The first measured difference comes from the saved execution. Model reads never create another run.

## What the PCB decides

The agent translates the user's question into a need, optional observed names and a reply limit. The owner supplies sufficient representations. The common selector prices their complete two-space JSON in UTF-8, picks the smallest eligible one and checks each escaped page against the cap. It has no access to the host's remaining tokens. The cap excludes the RPC envelope, host text, errors, requests and any further calls.

For example, these packed comparisons use ten watched variables and change one constant. Every variable is requested, so complete paired traces may compete with the per-variable measurements. The last row deliberately skips steps.

| Steps | Sample every | Paired bytes | Measured bytes | Selection |
| ---: | ---: | ---: | ---: | --- |
| 1 | 1 | 1,342 | 1,868 | Both traces |
| 2 | 1 | 1,850 | 1,868 | Both traces |
| 4 | 1 | 2,866 | 1,868 | Differences |
| 12 | 1 | 6,938 | 1,870 | Differences |
| 12 | 12 | 1,348 | 1,871 | Differences, since two endpoints cannot establish first divergence |

Filtering the request to specific outputs rules out the unfiltered pair. A request for rules takes the compiler's backward dependency slice, including both branches and each cycle once. A request for full always preserves the ordinary result. Pricing is local to one reply before pagination. A smaller byte count can cost more tokens. In the two-step example, the size advantage is only 18 bytes.

## Fresh visitors

Each visitor received a revision reference, the package's own next-step guidance, the corresponding task and the studio introduction. There were six available calls including help and errors. A used [Prime 11](https://github.com/zombico/mojulo/commit/7e73e22d92b861e58ea7cfbe04a280fd63e8ed8c). B used the frozen Prime 12 build. The two visitors in C came after seeing those results, with the same build and an [extra handoff note](guidance.txt). One visitor per cell. All six read the same two underlying records per task. The visits gave matching numerical answers.

| Visit | Calls | Opening | Arguments | Replies | Total tokens | Change vs A | Largest reply in bytes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Dock A · CLI | 3 | 1,652 | 179 | 1,095 | 2,926 | — | 2,602 |
| Dock B | 2 | 1,722 | 146 | 626 | 2,494 | −14.8% | 1,393 |
| Dock C · follow-up | 1 | 1,786 | 79 | 206 | 2,071 | −29.2% | 545 |
| Orchard A · MCP | 4 | 1,135 | 238 | 1,644 | 3,017 | — | 2,728 |
| Orchard B | 4 | 1,205 | 269 | 1,691 | 3,165 | +4.9% | 1,853 |
| Orchard C · follow-up | 1 | 1,269 | 81 | 456 | 1,806 | −40.1% | 1,450 |

**Both initial visits missed the planned 20% reduction.** B dock asked for the comparison and the full result. B orchard read the manual, comparison, explanation and full result. The latter two full reads verified recovery. C required 64 extra opening tokens each. Its dock visitor gave the right full call but incorrectly advised following next for an ask page. This fails the paging instruction check. The orchard visitor correctly used the ordinary full read. C is exploratory evidence, with no estimate of typical savings.

The [dock](dock.txt) budget was 1,600 bytes. Rate increased from 3 to 5. Shipped first differed at step 3 (3 versus 5) and ended at 114 versus 190. Overhead matched throughout. Sampling every ten steps hid the first difference. The [orchard](orchard.txt) budget was 2,400 bytes. Opening the gate let the pump run with supply 9 above the threshold of 5. Watering changed at step 2 and fruit at step 3. Fruit finished at 0 versus 66. Rent reached 144 in both runs.

Counts use o200k_base over the introduction including handoff, serialized argument arrays and visible reply texts. No reply reached the study's 12,000-character cap. Internal reasoning, host overhead and final prose are excluded. Including the two original production calls gives 4,301 / 4,009 / 3,586 tokens for the dock and 4,464 / 4,752 / 3,393 for the orchard (A / B / C). C reuses B's production cost. The visit counts are separate from fixed queries. At fixed 512-byte limits the same dock comparison required two pages and the orchard explanation four. Tightening the cap can increase total context.

## Regression checks and scope

The final package incorporates the distinction between previous reads and budgeted pages and a shorter version of the follow-up advice in the model receipt. [Only guidance changed after the scored visits](after-visits.patch). The final wording has packed and unit checks. It has no fresh-visitor score.

Packed checks compared the complete recovered results against ordinary reads and verified unchanged records and art across requests. The same reader reported 3,900 changed pixels with zero outside both layer crops, and the first journey loss at tick 429. Both old model receipts reopened in place. All 86 focused tests passed. These three work types remain experimental. No default request was redirected, and the feature does not plan a sequence of agent calls.

## Replay

Use Node 24, Python 3 and installed npm pack extracts with the same dependencies. OLD points to Prime 11, KIT to the current package and ROOT to a fresh absolute study directory. For the original scored build, reverse the guidance patch in a disposable checkout using `git apply --unidiff-zero -R research/0101/prime-12/after-visits.patch` at its root. Verify `sha256sum -c ../research/0101/prime-12/frozen.sha256` from control and pack that build as FROZEN. From this directory run the following.

```sh
python -B proof.py "$KIT" "$ROOT/final"
python -B proof.py "$FROZEN" "$ROOT/proof"
python -B setup.py "$OLD" "$ROOT/elm" control
python -B setup.py "$FROZEN" "$ROOT/oak" candidate
python -B legacy.py "$KIT" "$ROOT/elm"
```

For each arm, give slot 1 and slot 2 to separate fresh visitors. Run `python "$ROOT/elm/visit.py" 1` with their respective arm and slot. Use only the indicated wrapper, allow six operations, read each reply, report evidence and call count. For the exploratory follow-up, run `python -B followup.py "$ROOT/oak" "$ROOT/ash"` then repeat with two new visitors. It copies only the test setup and model records into a clean study home. The ledger audit checks the observed strategies. Review new strategies separately. The study meter uses gpt-tokenizer 4.1.2 outside the package and writes records/metrics.json.

```sh
python -B verify.py "$ROOT/elm" "$ROOT/oak" "$ROOT/proof" "$ROOT/ash"
node measure.cjs "$ROOT/elm" "$ROOT/oak" "$ROOT/proof" "$ROOT/ash"
```
