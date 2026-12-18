# Biology Studio · MCP and CLI

Use a Mojulo build containing the Biology Studio changes. In a source checkout with dependencies installed, run commands from control and substitute `node scripts/mcp-stdio.mjs` for `mojulo`. An existing released installation may predate the integration.

## Discover

```sh
mojulo call get_exhibit --json '{"hall":"life","detail":true}'
mojulo call run_experiment_sweep --json '{"design":{"lab":"biology"}}'
```

The first response includes a biology field. The second returns the same catalog separately. The catalog lists route IDs and allowed next studies. Use journey-of-a-breath, oxygen, plant-life, leaf-exchange or handedness. The agent matches the user's question to the available evidence and flags any missing capability.

## Preview and publish

```sh
mojulo call run_experiment_sweep --json '{"design":{"lab":"biology","route":"journey-of-a-breath","preview":true}}'
mojulo call run_experiment_sweep --json '{"design":{"lab":"biology","route":"journey-of-a-breath","lesson":{"className":"Grade 11 Biology","objective":"Compare oxygen entry with tissue use. Explain how the model accounts for the difference."}}}'
```

On MCP, call run_experiment_sweep with the same JSON. On the packed surface, call pack_plan with the following arguments.

```json
{
  "tool": "run_experiment_sweep",
  "args": {
    "design": {
      "lab": "biology",
      "question": "When can carbon dioxide leave a leaf?",
      "steps": ["plant", "leaf", "energy"],
      "minutes": 25,
      "preview": true
    }
  }
}
```

Preview writes no lesson. Check the plan, timed stops and model limits. Use the returned call object as the next tool input, or as args in pack_plan. No second approval step is built in.

Choose either a route with optional question and duration overrides or 2–6 distinct connected steps with a question and 10–120 whole minutes. The optional lesson object accepts className, objective, band and minutes. Supply duration in only one place. Band controls print presentation. The shared study text is written for secondary biology. Connectivity checks do not establish whether an arbitrary new question is answerable.

## Use the outcome

The publication returns stash_ref, cook_ref, outcome_dir and files. Paths refer to the machine running Mojulo. Keep the full folder together for the teacher. The independent student files work after download.

| File | Use |
|---|---|
| index.html | Teacher plan, checks, timing, references and links to the lesson and studio |
| student.html | Share this interactive page. It includes the chosen studies and local notebook. Use WebGL 2 in a current browser. |
| handout.html | Printable prompts and response spaces for offline learners |
| studio.html | Reorder or replace connected studies and export new student pages |
| recipe.json | Rebuild the lesson in another workspace using the same build |
| manifest.json | Outcome inventory and provenance |

For another publication use the exported recipe directly. The browser studio also saves Lesson.json in this format.

```sh
mojulo call run_experiment_sweep --json @recipe.json
```

The recipe contains the design only. Students save their own notebook separately. No remote publishing or student tracking is required. These are classroom models with illustrative geometry and specified model units. Each study explains its limits.

## Packaging

Run npm pack from control with lifecycle scripts enabled. The prepack task builds the offline template in lib/outcomes/template. The packaged publisher reads the embedded studies without a compiler. In the source tree the publisher builds the same template on first use in a temporary directory. Restart the source process after changing scene assets.
