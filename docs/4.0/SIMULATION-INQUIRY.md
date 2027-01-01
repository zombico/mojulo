# Comparing two periods

Use this guide when someone wants to understand a change in their records or test a decision. A recurring set of reports can describe a complete conceptual world. The records supply observations, the assumptions connect them, and the controls describe what someone could change. Graphics are optional.

Start with one question. Did the reported result change, and can the supplied rules reproduce it? Return the change and any unexplained difference. Stop there unless the task requires more.

Use the existing `run_experiment_sweep` tool. Pass `{"inquiry":{}}` for the format. For a local CLI call, keep the complete argument object in a JSON file and use `mojulo call run_experiment_sweep --json @review.json`. Packed MCP uses `pack_plan` with `tool` set to `run_experiment_sweep` and the same object in `args`. Each call is independent. No report is saved or retrieved by the tool.

## Follow the question

| If the person asks… | Open only what helps |
| --- | --- |
| “What changed?” | Match periods, units and definitions. Reconcile the reported totals with the model. Give the change and flag any gap. A short answer may finish the work. |
| “Where did that figure come from?” | Trace the figure to its source and period. Keep the rest of the records local. If a source is missing, say what remains unknown. |
| “Why did it change?” | Test one possible driver at a time. Distinguish a recorded change from a modeled sensitivity. Name the next observation that could distinguish competing explanations. |
| “What could we do?” | Compare each feasible action with doing nothing under the same conditions. Include costs and limits. Model combined actions together when they draw on the same capacity. |
| “Would that still work if demand changed?” | Pair the proposed action with the relevant input. Show when the choice changes and which assumptions matter. |

A proposed remedy can be useful even when the historical cause is unknown. A plausible explanation does not establish that a remedy will work. Keep these questions separate until the decision requires both.

## When a deliverable is requested

Choose the form for the reader and the decision. A spreadsheet lets someone audit rows. A report can explain a finding and its uncertainty. A dashboard can let a team compare periods and inspect evidence. A simulation can test how a decision changes under different assumptions.

Use the person's existing tools where they fit. Derive each view from checked values. Lead with the consequential change and give the reader a way to inspect the supporting records or assumptions. Label observed figures and hypothetical outcomes distinctly. If a view has its own formulas, compare its displayed values with the model at the observed inputs and at a boundary where the decision changes.

## When the next period arrives

Keep the dated inputs, source labels, units, rules, effective terms and assumptions with the local study. Preserve a checked result and the steps to reproduce it. The agent or analyst maintains these files between calls.

1. Inspect the new delivery for changed definitions, corrections and new terms. Apply each assumption to the periods it covers. Retain the earlier basis for comparison.
2. Reconcile the new totals and rerun the earlier decision with the new evidence. Check that an earlier period still reproduces its original result, or explain any restatement.
3. Revisit the headline, labels and next investigation. Open the delivered view and switch periods if possible. A correct total can sit under an obsolete explanation.

For example, a warehouse may have fewer late dispatches even as customer credits rise. Check which claims account for the increase and when the underlying orders shipped before attributing the change to dispatch. Evaluate a staffing quote separately against the overtime it could actually displace.

## A synthetic monthly review

```sh
mojulo call run_experiment_sweep --json '{"inquiry":{"study":"monthly"}}'
```

Contribution fell from CAD 20,000 to CAD 18,000. The example defines contribution as sales less unit costs, overtime and intervention costs. Fixed costs are excluded. The two values under `reportedMinusModel` are the unexplained differences for the earlier and later months. Both are zero here. A match establishes that the arithmetic reconciles. It cannot establish a cause.

Select a view inside `inquiry` to go further.

| Question | Fields to add | What remains out of the answer |
| --- | --- | --- |
| Where did the time figures come from? | `"view":"evidence","input":"minutes"` | Other reports and scenarios |
| How sensitive was the result to handling time? | `"view":"causes","input":"minutes"` | Proposed actions |
| What would each action do under current conditions? | `"view":"actions"` | Historical explanations |
| Would the action still help if handling time returned to its prior value? | `"view":"test","input":"minutes","action":"streamline"` | All other scenarios |
| How is the example defined? | `"view":"source"` | Returns the full example only on request |

Omit `input` from `evidence` for the reported total or from `causes` for all changed inputs. Each sensitivity resets just one input, holding the rest at current levels. Interactions can make their sum differ from the observed change. The action calculation uses current inputs and the specified controls. Compare both only when the decision calls for it. These views limit the returned information. An agent that has already seen a prior result still knows it.

### Checking one decision

The example ships 1,200 orders. Handling takes 18 minutes each, up from 12. The roster covers 240 hours. The model charges CAD 30 per overtime hour. Reducing handling by three minutes saves 60 overtime hours, worth CAD 1,800. After the assumed CAD 900 setup cost the improvement is CAD 900. At the earlier handling time the same volume needs exactly 240 hours. There is no overtime to save, so the same intervention costs CAD 900.

## Supply another model

Extract comparable figures into JSON locally, preserving units, time windows and source labels. The tool takes structured observations. It does not parse statements or infer rules from files. Never substitute the example for missing evidence.

```json
{
  "inquiry": {
    "study": {
      "metric": "remaining",
      "unit": "jobs",
      "reported": [2, 5, "Closing queue"],
      "inputs": {"arrivals": [3, 6, "Intake log"]},
      "model": {
        "initial": {"remaining": 0, "capacity": 1},
        "next": {"remaining": ["max", 0, ["-", "arrivals", "capacity"]]},
        "steps": 1
      },
      "actions": {"pair": {"capacity": 2}}
    }
  }
}
```

Set the optional `synthetic` flag to preserve the origin of a study. An omitted flag means unknown. Each observation is `[before,after,source]`. The model runs independently for the two periods and reads the final numeric `metric`. Supply `initial`, `next` and 1–10000 steps following the [concept model rules](CONCEPT-WORLDS.md). Inputs become fixed variables, separate from `initial`. Together they must fit the model's 32 variables. Each action sets existing controls in `initial` that have no update rule. Omit actions if there are none. A study can offer up to 12 actions. No action changes a source report or performs an external operation.

## Optional case studies

[The Shape of Understanding](../../research/0101/inquiry-02/README.md) shows how a dashboard can retain a stale headline after the calculation updates. [Two analysts, one business](../../research/0101/inquiry-03/README.md) tests dated assumptions, next-month replay and conflicting records. Both use synthetic data.
