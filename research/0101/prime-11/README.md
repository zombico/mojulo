# 0101 × Prime 11 · The Inheritance of Difference

**A successor can ask when the light comes on and what that costs without reading both simulations.** The executable rules say that enabling the circuit can affect the relay after one step, the light after two and consumption after three. Running both versions confirms the timing and checks that standby power never changes.

[Plan](PLAN.md) · [Recorded forecasts and outcomes](records/proof.json) · [Context measurements](records/metrics.json) · [Prime 10](../prime-10/README.md)

## Try it

Use the local operator's studio. Send these arguments to `run_experiment_sweep` directly or through `pack_plan` with `tool:"run_experiment_sweep"` and the argument object in `args`. Start once with the entire [lighting recipe](switch.json) as the value of `work.start`. For example, from this directory with the branch's CLI installed:

```sh
mojulo call run_experiment_sweep --json "{\"work\":{\"start\":$(cat switch.json),\"observe\":[\"lit\",\"energy\",\"standby\"]}}"
```

Keep the returned `from` as SOURCE. Each edit yields its own REVISION. You can apply the edit directly when you already know the change.

| Goal | Arguments |
| --- | --- |
| See eligible inputs | `{"work":{"from":"SOURCE","read":"changes"}}` |
| See possible effects without saving | `{"work":{"from":"SOURCE","preview":{"set":{"enabled":true}}}}` |
| Run the revision | `{"work":{"from":"SOURCE","set":{"enabled":true}}}` |
| **Reopen the measured comparison** | `{"work":{"from":"REVISION"}}` |
| Recover the portable recipe | `{"work":{"from":"REVISION","read":"recipe"}}` |
| Recover the ordinary sampled result | `{"work":{"from":"REVISION","read":"full"}}` |

For recipe and full pages, submit each `next` object to the same tool until null. Join the `json` strings in order and parse once. To continue in a different studio take the recipe and specify what to observe again. References require the same local home and outcomes directory. Each revision stores another immutable record under work-v1. Cleanup is manual.

The same inspection and preview syntax works with `design_game` on [Prime 10 editions](../prime-10/README.md). Put one `move`, `season` or `play` inside preview as appropriate. A flat painting exposes its actual layers, offsets and displacement limit. A journey can preview a change of season or run the controller in memory to predict a change to the checkpoint's recorded inputs. Preview leaves the stored work and output files unchanged.

## Where the guidance comes from

- The user chooses outcomes and what the change means. The caller still has to select the intended parameter. An eligible parameter can violate a real-world constraint the model never encoded.
- The tool author declares the operations and the policy. A model edit may change one finite number or boolean of the same type, with no update rule, that can reach a watched output within the horizon. Each operation supplies a field and validator. A shared check compares the proposed recipe with the original outside the permitted field and verifies the returned recipe before retaining it.
- The compiler records the variables that each transition reads. The PCB follows those reads through the model, including both conditional arms, and returns one shortest path per reachable observation. Each step reads the previous state. In `via`, the key is the output and the value is its prior input. A null earliest step means no route within this horizon.
- Execution replays the source, checks its saved trace and compares every variable at every step including zero. A change on an unreachable variable or earlier than predicted stops the comparison. A null first difference means no measured divergence. The returned trace still uses the requested sampling interval.

These comparisons require computation and local storage. They support three kinds of work through two handlers. The package does not infer arbitrary write permissions from schemas or know which real-world quantities the user intended to hold fixed.

## Four independent visits

One fresh visitor per row, six operations including errors and help, identical task within each pair. A received a portable Prime 10 recipe. B received a Prime 11 local receipt. Neither visitor was told which reads to make. The same dependencies served both packed builds. Each operation ran in a new process.

| Visit | Calls | Opening | Arguments | Replies | Supplied tokens | Reduction |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Queue A · CLI | 6 | 1,603 | 676 | 3,682 | 5,961 | — |
| Queue B · CLI | 3 | 1,673 | 200 | 858 | 2,731 | 54.2% |
| Lighting A · MCP | 4 | 1,102 | 305 | 4,310 | 5,717 | — |
| Lighting B · MCP | 4 | 1,168 | 211 | 2,219 | 3,598 | 37.1% |

Both pairs cleared the planned 25% target. The receipt increased opening cost in both cases. The savings came from subsequent calls. Including the original production request and reply gives 7,412 → 3,084 and 7,697 → 3,960 tokens. Local B records occupied 5,243 and 7,833 bytes. Counts use o200k_base over the wrapper introduction including handoff, serialized argument arrays and visible replies. No visit hit the 12,000-character reply cap. These counts exclude internal reasoning, host overhead and final prose. Four visits establish feasibility. They cannot isolate the effect of foresight from retention or individual tool choices. Neither B visitor requested a preview.

| Study | Result verified against both ordinary executions |
| --- | --- |
| [Queue](queue.txt) | Capacity 4 → 6. Waiting first differs at step 1 (69 → 67). Final waiting 18 → 1, done 72 → 89. Expense stays 216 at the end and matches throughout. |
| [Lighting](switch.txt) | Enabled false → true. Light first differs at step 2, energy at step 3. Final energy 0 → 140. Standby matches throughout and ends at 44. |

All four completed the numerical task. Queue A recovered after one malformed optional inheritance call. Queue B verified both recipes but incorrectly suggested `read:"changes"` to inspect past differences. That lists eligible future edits. The revision reference alone returns the comparison. The corrected instructions above and the replay check cover this distinction. The scored implementation remained frozen. The lighting task supplied steps without a clock unit, so the visitor's description of minutes is unverified.

## How much explanation to supply

Independent packed MCP checks charged both requests and both replies for producing the original and revising it. Optional preview and full recovery each have a separate cost. Full recovery here includes both traces.

| Model | Ordinary pair | Retained pair | Add preview | Add both full reads |
| --- | ---: | ---: | ---: | ---: |
| Queue | 2,862 | 824 | 253 | 1,770 |
| Lighting | 3,928 | 843 | 257 | 2,478 |
| Conveyor | 598 | 678 | 242 | 568 |
| Conveyor, scanner off | 598 | 664 | 246 | 576 |

The conveyor was introduced after freezing the implementation. A change in supply travels through a belt to packing. Only steps 0, 4 and 8 are sampled. The comparison finds the first difference at step 2 and final totals of 28 and 35. With scanning disabled the same path exists and neither total moves. Watching waste instead changes the eligible input to the unrelated waste rate. Giving supply its own update rule removes it from eligible constants.

A follow-up varied only the sampling interval on the active conveyor. Sparse ordinary replies can omit the step needed to answer the question.

| Rows per run | Ordinary pair | Retained pair |
| ---: | ---: | ---: |
| 2 | 476 | 676 |
| 3 | 598 | 678 |
| 5 | 842 | 690 |
| 9 | 1,330 | 689 |

**Keep both routes available.** For a short trace that answers the question, return it directly. Prefer the comparison for exact timing between samples or when the user wants a narrow explanation of a large result. The crossover depends on the model, observed outputs and serialization. No automatic threshold was introduced.

## Repeat the checks

Use Python 3 and Node 24. Set OLD to the installed [Prime 10](https://github.com/zombico/mojulo/commit/4771a9943902e9b865ca3f579e9dd32a005587a4) package directory, KIT to this packed package and ROOT to a disposable absolute directory. Use the same dependencies. From this directory run the following.

```sh
(cd ../../../control && sha256sum -c ../research/0101/prime-11/frozen.sha256)
python -B proof.py "$KIT" "$ROOT/proof"
python -B ../prime-10/fixed.py "$KIT" "$ROOT/editions"
python -B setup.py "$OLD" "$ROOT/elm" portable
python -B setup.py "$KIT" "$ROOT/oak" local
```

For each of elm and oak, give a fresh visitor slot 1 and another slot 2. Run `python "$ROOT/elm/visit.py" 1` with the corresponding directory and slot. Use only the indicated wrapper for six operations, read each response and report results and evidence. After the visits, run the checks below. The audit expects the recorded strategy of ordinary paired runs in A and one direct revision in B. Other strategies require reviewing the ledger. The meter uses study-only gpt-tokenizer 4.1.2.

```sh
python -B verify.py "$ROOT/elm" "$ROOT/oak" "$ROOT/proof"
node measure.cjs "$ROOT/elm" "$ROOT/oak" "$ROOT/proof"
```

Packed checks reopened both versions in a third process, recovered every recipe and sampled result, and rejected cross-tool, multiple, protected and mistyped edits. The earlier painting still changed 3,900 pixels with zero outside the two crops. Both journey seasons retained the first hit at tick 429. Registration and the six relevance checks passed. The focused suites passed 41 machine, model, journey, limits and relevance tests and 38 tool tests.
