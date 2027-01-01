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

## Hand on one question

Use a handoff when another caller needs to continue a specific observation. For instance, hand on the waiting count after one turn. Supply one argument to `run_experiment_sweep` on either CLI or MCP.

```json
{
  "inherit": {
    "model": {
      "initial": {"waiting": 4, "done": 0, "rate": 1},
      "next": {
        "waiting": ["max", 0, ["-", "waiting", "rate"]],
        "done": ["+", "done", ["min", "waiting", "rate"]]
      },
      "steps": 4
    },
    "at": 1,
    "observe": ["waiting"],
    "stepUnit": "one review turn",
    "units": {"waiting": "jobs", "rate": "jobs per turn", "done": "jobs"},
    "assumptions": ["No arrivals. Capacity stays fixed."]
  }
}
```

Keep the returned `resume` object. Send `{"resume": …}` alone with that object as the value. A fresh caller will see three jobs waiting at step 1, two at step 2, one at step 3 and none at step 4. The rate travels because waiting depends on it. Add `done` to `observe` before the handoff if the recipient must verify conservation. Otherwise the completed count is omitted.

- `at` is any original step from zero through the last step. `observe` lists distinct state names. Supply units for each retained number and explain the meaning of flags in assumptions. Labels describe meaning. The runner checks shape and presence, without dimensional analysis.
- `reads` lists direct dependencies for each retained name. `omitted` lists the excluded state. All branches count even if they are currently inactive. An unchanged variable has no reads. A model containing only unchanged values uses an identity update on replay.
- `resume` carries a version, the original step number, the resolved observation interval, remaining transitions, projected state and rules, requested outputs and meaning. The resumed trace includes the handoff row, the original sampling grid after it and the final row. The returned `steps` counts remaining transitions. Rules read the previous snapshot simultaneously.
- The sender runs the full original horizon to check for errors before handing on the selected slice. Keep the original model for a different question, a change that applies from the start, or an audit of earlier events. A handoff is editable data. Shape checks cannot establish the origin or correctness of a claim. No named save is created.

See [The World Before Form](../../research/0101/03/README.md) for a comparison with a resident's clock.

## Keep a picture fixed or let it follow a model

A pure run remains stateless. For an explicitly requested local relationship, the operator can use `prime_world` with `{"op":"projection"}` for the contract and index, `{"op":"projection","id":"quay-watch"}` to reopen a rule, or `{"op":"projection","recipeRef":"sk_example"}` to find its sources. Use `pack_game` on packed MCP. These operations need Node 24 and the same local studio database. They use a projection id and revision, separate from the resident save and its clock.

Start with one to eight different existing greybox sketches. Each target selects one already painted block by **one-based** number. Decide explicitly which sketches should follow future changes. For example, this preview reads a flag at step two, where all rules read the prior state. Replace both sketch refs and block numbers with those of the intended panels.

```json
{
  "op":"previewProjection",
  "id":"queue-light",
  "change":{
    "source":{
      "model":{
        "initial":{"jobs":2,"empty":false},
        "next":{"jobs":["max",0,["-","jobs",1]],"empty":["<=","jobs",1]},
        "steps":4
      },
      "at":2,"observe":["empty"],"stepUnit":"one service interval",
      "units":{"jobs":"orders"},"assumptions":["One order completes per interval. No arrivals."]
    },
    "targets":[
      {"recipeRef":"sk_still","block":2,"mode":"snapshot","whenTrue":"#1555ff","whenFalse":"#f33532"},
      {"recipeRef":"sk_live","block":2,"mode":"linked","whenTrue":"#1555ff","whenFalse":"#f33532"}
    ]
  }
}
```

Check the step, meaning, before and after colours and targeted sketch refs. For an authorized commit, preserve the same `id` and `change`, set `op` to `applyProjection` and supply the preview's `revision` and `digest`. Reopen and verify each requested view with `export_model` using `observe:true`.

For three initial orders preview `{"op":"previewProjection","id":"queue-light","change":{"basis":"fromStart","initial":{"jobs":3}}}`. This reinterprets the initial conditions from step zero. Only the linked sketch is eligible for repainting. A fresh preview is required after a competing change. A manually changed panel stops automatic replacement. To leave all linked panels as they are and end their links, preview and review `change:{"detach":true}` through the same process.

A reverse lookup reports the current source revision and the revision and boolean at which each binding was last evaluated. Inspect the projection for target status. The original and current inputs survive locally. The system keeps no complete intermediate history. A standalone HTML export contains the resulting view. It cannot refresh itself from the studio database.

See [The Continuity of Knowledge](../../research/0101/05/README.md) for recorded handoffs.
