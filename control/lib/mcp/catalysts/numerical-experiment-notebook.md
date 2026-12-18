---
{
  "id": "numerical-experiment-notebook",
  "name": "Numerical experiment notebook",
  "summary": "Run a quantitative physics question as a parameter sweep over supported science views or pulsar geometry, keep every run in a stash as a reproducible experiment, and cook a finding whose every number is read back from a recipe.",
  "valueHook": "Turn 'what happens to X as I vary Y?' into a lab notebook: every run reproducible from its recipe, every number in declared units, read back from the recipe before it is written down.",
  "version": 8,
  "category": "research-science",
  "tier": "design",
  "parameters": [
    {
      "name": "question",
      "prompt": "The quantitative question, with the varied parameter and its range (e.g. 'how does projectile range change from Moon to Jupiter gravity, v0=18 m/s, 45°?')"
    },
    {
      "name": "sweepPoints",
      "prompt": "How many points across the range? (each is one minted view + one bound experiment)",
      "default": 5
    }
  ],
  "mcpTools": {
    "mojulo": ["mint_stash", "run_experiment_sweep", "create_exhibit", "gather", "get_exhibit", "get_stash", "cook"]
  }
}
---

# Numerical experiment notebook

The mapping insight this catalyst earns its shelf spot with: **a stash is a lab notebook, and a
parameter sweep is just repeated mints.** The science views are not illustrations — each one is a
deterministic simulation whose stored recipe IS the exact initial conditions (same recipe →
byte-identical world) and whose read-back is the measured outcome. Gathered into a stash by its
ref, a view becomes a citable, re-runnable experiment: the notebook holds the pointer, the recipe
holds the conditions, and the numbers are recomputed from it on every read. Nobody designed the
stash as a lab bench; the primitives compose that way, and this catalyst is the composition
written down.

## Design a notebook in one call

Start with `run_experiment_sweep({design:{}})` to list the supported relationships.
Choose a lab by matching the requested change, measurement and fixed conditions.
The question is a teaching prompt. Never use it to imply a change the model cannot make.
Use the ordinary tools below if the question falls outside the catalog.

```json
{"design":{"lab":"projectile","question":"Can different angles give the same range?","prediction":"30° and 60° will tie.","values":[30,45,60],"baseline":30,"preview":true}}
```

Preview returns the plan without writing runs. Omit preview to run. The baseline must
be a selected value. Results include signed changes from that run, the chart, source
references, stash and cooked finding. The runner replays every recipe before publishing.
The three existing domain-specific notebook builders use this same runner.
Projectiles use equal launch and landing heights, speed 18 m/s, gravity 9.8 m/s² and no drag.

## Biology Studio

For a connected biology lesson, read `get_exhibit({hall:'life',detail:true})` or `run_experiment_sweep({design:{lab:'biology'}})`. Read the question and the types of evidence before choosing a route. For a new question, follow each study's next list and select 2–6 distinct steps. Allow 10–120 whole minutes. The audience is secondary biology.

```json
{"design":{"lab":"biology","steps":["plant","leaf","energy"],"question":"When does carbon dioxide leave a leaf?","minutes":25,"preview":true}}
```

Check the preview and the model limits. Submit the returned call object to publish. Share student.html for offline exploration, handout.html for printing and studio.html for editing. The teacher index contains answers. Keep recipe.json for replay. An authored illustration supplies context, not measured evidence.

## Teach a class

Translate the audience, time budget and learning objective into `design.lesson`. Choose 2–8 settings and a question the model can answer. Preview with `design.preview: true` before running if the teacher wants to review the plan.

```js
run_experiment_sweep({design:{lab:'projectile', values:[30,45,60], baseline:30,
  lesson:{band:'secondary', className:'Grade 11 Physics', minutes:30,
    objective:'Compare the flight times of two launches with equal range.'}}})
```

Keep the full lesson folder for the teacher. Open index.html to teach from the timed plan and switch between exhibit settings. Share only student.html with learners. It includes an offline notebook and a way to download responses. Use the notebook for quantitative readings.

## Double-slit interference

Use the quantum plane for a question about the distance between slits and the gap between
bright peaks. The science/quantum hydrogen starter models a different system.

```json
{"base":{"kind":"quantum-view","scenario":"double-slit"},"param":"separation","values":[3,3.75,4.5,5.25,6,6.75],"outcome":"fringeSpacing"}
```

Use 2–12 distinct center separations in the range 3–6.75 nm. Keep the same 2 eV
electron packet, 1 nm apertures and seed. Read get_exhibit({ref}).observed.fringes.spacing
and check held. The gap is dimensionless in sin θ. Compare 3 and 6 nm with the ideal
λ/d prediction. The solver measures peaks on its far-field curve. The detections are
seeded samples from that curve and carry no independent evidence.

## Two images of a distant source

For a question about lens mass and the angular gap between images, gather each run and
the chart as below. Use this sweep for the controlled light world.

```json
{"base":{"kind":"relativistic-view","scenario":"lens-pair"},"param":"mass","values":[5,8,11,14,17,20],"outcome":"imageSeparation"}
```

Use 2–12 distinct masses from 5 to 20 solar masses. The static observer stays at a
Schwarzschild coordinate radius of 900 km. The distant source is 6° off axis. There
is no disk or spin. Read get_exhibit({ref}).observed.imageSeparation.value in degrees
and check held before citing it. The gap between the two direct images differs from the
single-ray sky separation. Holding radius fixed in Rs instead would rescale the observer
distance with mass. Never infer observed flux or a real object's mass from this scene.

## Observer geometry

For “Which observer gets the closest alignment with a pulsar pole?”, use the same notebook steps
below. Run this sweep in step 2 and gather each table ref and the chart.sketch_ref.

```json
{"base":{"kind":"pulsar-view","scenario":"oblique"},"param":"inclination","values":[0,15,35,55,74,88],"outcome":"peakAlignment"}
```

Choose 2–12 distinct angles from 0 to 88 degrees. Keep one scenario throughout.
Read each ref with get_exhibit. At tier geometry the series uses rotation phase in degrees,
and peakAlignment is the maximum absolute axis dot product over one turn, independent of
sample stride. Compare the best sampled observer with the model obliquity. A peak alone
cannot establish variability. Inspect the phase curve too. Do not infer observed flux,
detectability, period in seconds or instrument sensitivity.

## The honesty boundary (read before promising anything)

The instruments are the **science worlds** composed from laws: `classical`, `microscopic`, `quantum` and
`relativistic` (`get_exhibit({ id: 'science/classical' })` and its siblings). Every model is in SI with its units checked,
every run carries its gates (conservation, the textbook answer, the regime it holds in), and `get_exhibit({ ref })` reads each
at tier `si`. A projectile, a pendulum, an orbit, a wave packet, the double slit, a liquid setting, a protein
assembling: each is a model there, its starting conditions written into its recipe. The older `mechanics-view`
dynamics scenarios are instruments too, and the one-call experiment form below still sweeps them. The ready-made
depictors (a ripple tank, gravity waves, machines and engines, a spinning black hole) are pictures, not instruments:
`get_exhibit({ ref })` refuses them by design. If the question needs one of them for a *quantitative* answer, say so and
stop — do not dress a depictor up as an instrument.

Also scope-check the question itself: a law the table lacks comes back as a **gap** naming the scale that owns it,
and a regime gate says when the model has left its ground. A question outside the posable surface is a finding too —
report it rather than approximating.

## The workflow

1. **Pose.** `mint_stash({ title: <the question> })`. Gather the question and the sweep design
   (varied parameter, range, held-constant values) as a `markdown` item — the notebook's first
   item is the hypothesis, so it records what was asked before what was found.

2. **Sweep.** Mint the science world once (`create_exhibit` with `science/classical`, …), then vary
   it: `run_experiment_sweep({ ref, path, values })` mints one variant per value at a JSON Pointer
   into its recipe (`/model/frame/g`, `/model/bodies/0/v/0`), varying ONLY the swept parameter,
   all in one folder (for the older mechanics-view dynamics, the one-call
   `run_experiment_sweep({ base, param, values, outcome })` mints the runs, derives their SI
   outcomes and plots them in one step). Gather each variant as its own experiment:

   ```
   gather({
     stash_ref, type: 'sketch',
     title: '<scenario>, <param>=<value>',
     metadata: { sketch_ref: <the variant's ref>, label: '<param>=<value>' }
   })
   ```

   The item is a pointer, not a copy: the variant's recipe stays the one source of its
   conditions, so the notebook cannot drift from the run it cites. Do not `update_sketch` a
   variant after gathering it; a changed question is a new variant.

3. **Measure.** Call `get_exhibit({ ref })` on each variant and use the returned time-series —
   every value in declared real units, recomputed from the stored recipe on this read. Take the
   numbers for the next step from this read-back, never from memory of the mint.

4. **Analyze.** Gather the comparative analysis as a `markdown` item: the trend across the
   sweep, the numbers behind it (with the ref each came from), and any closed-form check you can
   make (e.g. range ∝ 1/g at fixed v₀ and angle). The analysis is an item too — the notebook
   remembers what it concluded, not just what it collected.

5. **Verify, then publish.** Before writing the finding, re-read every cited run with
   `get_exhibit({ ref })` and compare it with the number in your analysis: a run whose ref no
   longer resolves, or whose read-back differs from what the analysis says, is a stale citation —
   re-run that point and correct the analysis item (`get_stash` lists what the notebook holds).
   Then `cook({ slices: [{ stash_ref }], aim: <the question>, report_md })`: the finding as one
   outcome, each number traceable to a recipe that reproduces it. Say in the report that the
   check was this re-read; it is yours to run, nothing runs it for you.

6. **Stop at the finding.** Most experiments end at the cooked report — that is a complete
   outcome, not an unfinished one. If the finding suggests work worth doing, say so to the
   operator; a plan is theirs to ask for.

## Worked example — range vs gravity

Question: how does projectile range fall as g rises, at v₀ = 18 m/s, angle = 45°?

- Mint the projectile once as a classical world: `frame: { g: 9.8 }`, a body at the origin with
  `v: [12.73, 0, 12.73]` (18 m/s at 45°), `gravity-uniform`, `observe: [{ quantity: 'range', of: 'ball' }]`, and a duration long enough to land. Then
  sweep g ∈ {1.62 (Moon), 3.71 (Mars), 9.8 (Earth), 24.79 (Jupiter)}:
  `run_experiment_sweep({ ref, path: '/model/frame/g', values: [1.62, 3.71, 9.8, 24.79] })`, each variant gathered
  as an experiment.
- The closed form predicts range = v₀²·sin(2θ)/g, and each run already checks it (its `closed-form:ballistic` gate):
  gather a `markdown` analysis comparing the measured ranges (each mint's `observed`, or `get_exhibit({ ref })`) to the prediction; the
  ratio test (range × g = const) is the analysis.
- Re-read the four runs, then cook: "range is inversely proportional to g across two orders
  of magnitude of surface gravity; measured ranges match v₀²sin2θ/g to within sampling
  tolerance" — with all four recipes reproducibly behind it.
