# 0102 × Co-processor 03 · The Price of Discernment

A player walks twenty ticks without losing health. The short receipt correctly says there were no losses. Reading that receipt alone would miss the change in position. For this edit, the PCB compares the saved checkpoints. For a change of season with the same recording, the receipt can answer the question by itself.

## Ask what changed

Use the existing owner of the saved revision, `run_experiment_sweep` for models or `design_game` for paintings and journeys. Replace LATEST with a local revision reference.

```json
{"work":{"from":"LATEST","ask":{"need":"review","bytes":4096}}}
```

The response has form `difference` or `impact`. Read the form before interpreting the fields. For a paged reply, repeat the request with `ask.offset` set to each `nextOffset` until null. Join the JSON fragments and parse once. The reply limit is 512–11,000 bytes per page, default 4,096.

- Use `ask.outputs` to select watched model outputs. Omit it for all watched outputs.
- Supply `ask.base` to cover an ancestor up to eight edits back. Otherwise the comparison covers the last edit.
- Supply `ask.box` for a painting rectangle [x, y, width, height]. When the evidence cannot settle the region, the impact report flags it for inspection.
- For the full distinction between structural preservation, observed equality, changes and open questions, request [impact](../coprocessor-02/README.md) explicitly. Existing requests for difference, why and full keep their meanings.

## How the choice works

The [reader](../../../control/lib/machine/review.mjs) checks coverage first. A longer history needs impact so a reversal cannot hide an earlier change. A specific rectangle and a play action also require impact. These reads use the existing local evidence and verification rules.

For a single model revision, a layer move or a season edit, the reader verifies the parent once and checks the direct evidence. If it fits on one page and costs no more than even the empty impact report with its required metadata, the reader skips building the full report. Otherwise it compares eligible replies by number of calls, then total bytes. This includes page wrappers, JSON escaping and continuation requests. The choice is calculated from the first page so subsequent requests follow the same representation.

To inspect the decision separately, add `"quote":true` to the review ask. This returns the decision and available costs in place of the answer. It can give a lower bound when it skipped the other report. The quote estimates an ordinary review without the quote flag. It costs an extra read and is unnecessary for normal use.

## What the experiment found

Across [12 scripted MCP cases](results.csv), six reviews returned direct evidence and six returned impact. Five skipped constructing impact, three required it for coverage and four compared both forms. The predicted cost of the selected form matched every measured delivery.

| Policy | Calls | Requests and replies | Added guidance | Total bytes |
| --- | ---: | ---: | ---: | ---: |
| Always request impact | 16 | 11,655 | 0 | 11,655 |
| Request difference whenever sufficient, otherwise impact | 16 | 11,709 | 0 | 11,709 |
| Request review | 15 | 10,089 | 636 | 10,725 |

Review saved 930 bytes (8.0%) against always requesting impact after charging the new guidance once per case. Asking for a quote before every review would add 5,112 bytes and 12 calls. An agent already holding sufficient evidence can skip the read entirely.

With three watched outputs and a 4,096-byte limit, impact took 731 bytes against 756 for an explicit difference. At 512 bytes per page, both needed two calls and review selected the direct evidence at 1,110 bytes against 1,153 for impact. With twelve outputs at 512 bytes, impact needed three calls against four for difference.

The accounting uses compact UTF-8 work arguments and the actual indented MCP reply text. The comparison prices both candidate forms under the same review request. The direct baseline in the table uses the explicit spelling `difference`, four bytes longer per call. The script looks up the route for each of three intents and reuses each result. The table charges 53 bytes of incremental guide text per case as if each required its own lookup. Shared setup, transport envelopes, host processing and model reasoning are excluded. These are delivery measurements for this workload. Token savings and agent task success remain unmeasured.

## Local cost and replay

Choosing a representation takes time. With 31 watched outputs and a 512-byte limit, the [local median](timing.csv) was 7.26 ms for review, 4.90 ms for explicit impact and 10.58 ms for explicit difference. When the required report is already known, ask for it directly. Timings depend on the machine and filesystem cache. The selector optimizes calls and bytes, with no latency guarantee.

Run from the repository root with Node 24, control dependencies and Python 3.

```sh
python3 research/0102/coprocessor-03/check.py
node research/0102/coprocessor-03/time.mjs
```

[check.py](check.py) uses a temporary home, runs the packed MCP tools, checks the quotes and both baselines, and repeats a model read in a fresh CLI process. [time.mjs](time.mjs) times complete local model reads including validation and continuations. It rotates the order, discards five warmups and reports the median of 31 runs per option. Transport and inference are outside the timer.
