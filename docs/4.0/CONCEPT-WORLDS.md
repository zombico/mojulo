# Pure concept worlds

A world can consist entirely of relationships and rules. Graphics are optional. A transition, a counterexample or a table of results can answer the whole question.

Start by naming the question, what can change, what stays fixed, what one step means and which observation would settle the question. For an existing model, preserve its input and assumptions. For a conceptual explanation alone, describe the relationships directly. Only run a simulation when the question needs one.

## When will the queue empty?

Four jobs await review. No new jobs arrive. Each turn the reviewer completes up to `rate` jobs. The world has two changing counts and one fixed capacity. The invariant is that waiting and completed jobs always total four.

Read the agent guide with `mojulo call forward_context --json '{"path":"simulation"}'`. Run the model directly from the CLI with this command.

```sh
mojulo call run_experiment_sweep --json '{"model":{"initial":{"waiting":4,"done":0,"rate":1},"next":{"waiting":["max",0,["-","waiting","rate"]],"done":["+","done",["min","waiting","rate"]]},"steps":4}}'
```

On MCP, use the same JSON as the arguments to `run_experiment_sweep`. In packed mode send `pack_plan` the object `{"tool":"run_experiment_sweep","args":…}` with that JSON as `args`. The call returns `trace` rows with `step` and `state`. The model creates no sketch, chart or named save. Keep the input JSON to rerun it.

Change only `rate` to 2 and compare the results.

| Turn | Waiting at 1 per turn | Waiting at 2 per turn |
| ---: | ---: | ---: |
| 0 | 4 | 4 |
| 1 | 3 | 2 |
| 2 | 2 | 0 |
| 3 | 1 | 0 |
| 4 | 0 | 0 |

The queue empties two turns earlier under these assumptions. Check the invariant in **both** traces. Try a capacity of 3 to check the final partial turn.

## A world with no quantities

Can a request be granted on the same turn it is approved? This model starts with a pending request, approves it on the first turn and checks the previous approval before granting it.

```json
{"model":{"initial":{"pending":true,"approved":false,"granted":false},"next":{"pending":false,"approved":["or","approved","pending"],"granted":"approved"},"steps":2}}
```

Approval becomes true at step 1 and the grant at step 2. All rules read the same previous snapshot. Rearranging keys cannot make the grant happen earlier. To grant on the approval turn, change only the grant rule to `["or","approved","pending"]`.

## Model contract

Pass `model` alone. This is a deterministic discrete-time model. Specify a numerical method and time increment explicitly when approximating continuous change.

- `initial` declares 1–32 finite numbers or booleans. Names start with an ASCII letter and contain up to 32 letters, digits or underscores. Object prototype names are reserved.
- `next` supplies one or more updates. Omitted names hold their value. A rule must preserve its variable's type. A string reads a declared variable. Numbers and booleans are literals.
- Use nested JSON arrays such as `["+", "x", ["*", "velocity", "dt"]]`. Binary arithmetic supports `+`, `-`, `*`, `/`, `min`, `max`, `pow`. Compare numbers with `<`, `<=`, `>`, `>=`. Combine booleans with `and`, `or`, `["not",value]`. Use `["if",test,yes,no]` to evaluate only the chosen branch. Rules allow 256 expression nodes in total and nesting to depth 16. Non-finite arithmetic stops the run.
- `steps` is an integer from 0 through 10000. The optional positive integer `every` controls observation frequency. At most 100 intervals can be returned. By default the stride is the larger of 1 and `ceil(steps / 100)`. The initial and final states always appear. Every transition runs regardless of sampling.
- A sampled trace can miss a transient event. For full coverage use runs of at most 100 steps with `every: 1` and carry the last state into the next `initial`. Step labels restart at zero. Keep elapsed time in state if a rule needs it.

For an existing resident, action history or persistent game, use the `world` path and inspect the save. For a requested visualization, use the verified trace as the data source and check the view separately. State the assumptions behind any prediction.

For recurring reports, [start with the decision](SIMULATION-INQUIRY.md). Choose the form that serves the reader. A direct answer may suffice. Open the guidance on spreadsheets, reports, dashboards and replay only when needed.
