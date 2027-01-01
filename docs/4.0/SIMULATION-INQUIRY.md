# Comparing two periods

Start with one question. Did the reported result change, and can the supplied rules reproduce it? Return the change and any unexplained difference. Stop there unless the task requires more.

Use the existing `run_experiment_sweep` tool. Pass `{"inquiry":{}}` for the format. For a local CLI call, keep the complete argument object in a JSON file and use `mojulo call run_experiment_sweep --json @review.json`. Packed MCP uses `pack_plan` with `tool` set to `run_experiment_sweep` and the same object in `args`. Each call is independent. No report is saved or retrieved by the tool.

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

For a worked example, see [The Shape of Understanding](../../research/0101/inquiry-02/README.md). It follows one agent from monthly reports to an offline dashboard, then tests what happens when a new month changes the main finding.
