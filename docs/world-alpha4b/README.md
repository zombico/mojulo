# Alpha 4B · A light left on

Can an independent director coordinate three moments across three views with one allowance? Can Paint 2D provide material variation underneath that direction?

Read [the brief](brief.txt), [the controls](interface.txt) and [the director's account](direction.md). The director received the brief, controls and surface statistics with optional access to world primitives. We supplied the fixed Bellwater scene, cameras, surface vocabulary, dusk grade, locks, timeline and costs. We left the choice of algorithm and composition open. The director wrote the gestures, their ceilings, its own judge and search. The director never saw the renders. This is one author and one commission. Seeds repeat the search under that author's judgment.

## What happened

The market cannot see the tower. The director communicated its signal there by withdrawing light instead. The bridge participates in two moments, carrying warmth out of the market, then darkening at the signal. In the final render mean bridge luma in Market rises 21.24 codes in the opening. In Span it falls 10.28 at the signal while the belfry gains 71.50. The river in Cut gains 37.94 at the end, the arcade just 7.26. These are differences from neutral dusk.

The nine gestures form a compact editable plan. Each trial evaluates the entire sequence, including its weakest view. The director starts with two authored plans and usually perturbs the best so far, periodically returning to the second plan. The first plan costs 7.8358, the selected one 7.9999982 at seed 41. A separate run stays within 5. All six locked surface IDs retain exact base RGB in all 45 lossless frames.

### Paired controls

Each variant uses seeds 1 through 24 and 128 proposals per seed. The fixed radius is the mean of the original 126 perturbation radii. Reversal uses the same radii in reverse order. Restart still keeps the best output but proposes every perturbation from the second draft.

| Proposal rule | Mean director score | Original wins |
| --- | ---: | ---: |
| Shrink with feedback | 0.87518 | — |
| Fixed with feedback | 0.87412 | 11/24 |
| Grow with feedback | 0.87099 | 15/24 |
| Shrink and restart | 0.86211 | 24/24 |

Reusing successful edits consistently improved this proxy. Shrinking had no clear advantage over fixed steps. The judge rewards the author's own targets. It cannot establish artistic quality, and no rendered pixels feed back into this search. The director chose serial search without invoking workers or WebGPU. Independent view measurements could run concurrently inside a trial. That remains untested.

### Paint integration

Imported score.js, its test and four dependencies unchanged from [Paint Study 3](https://github.com/zombico/mojulo/tree/fea30c1aa9c03283440a3ec759d3b78bd191fa0c/control/lib/graph/paint-2d). The study learns from four synthetic swatches. Material, projected scale, surrounding patches and coarse evidence guide fine structure. Turning coarse guidance off keeps neighbor information. Across the nine selected views and moments this changes 4.23% of rendered pixels. Removing positive grain changes 4.31%. Negative smoothing remains enabled. Inspect the awnings and river at magnification. The plan is shared across cameras, but the texture is sampled in screen space per camera. Cross-view grain alignment is unresolved.

## Where the diffusion analogy ends

The context work selects evidence to inspect and records what was decided. Here the complementary question is which decisions remain editable after inspecting that evidence. Keep the brief available through every pass. Represent uncertainty as explicit freedom to vary a decision. Preserve accepted regions and expose a reason to reopen them. Judge revisions against the whole commission, even if the edit is small.

[Latent diffusion](https://arxiv.org/abs/2112.10752) operates in a learned representation with conditioning. [DDPM](https://arxiv.org/abs/2006.11239) learns to reverse corruption. These experiments use an explicit parameterization, stochastic search and exemplar patch synthesis. No learned denoising process is involved.

Next, give the director measurements from rendered proposals at spaced thought moments. Ask it to identify one unresolved relation, propose edits to the affected surfaces, then verify across views. Compare against the current loop at equal cost and use a blind review. Keep the scores local to each commission. Test world-space patch anchoring before moving to a travelling camera.

## Replay

Use Node 24, Python with NumPy, SciPy and Pillow with WebP support, and installed control dependencies. Start at repository root. The committed observations also allow the director self-test to run alone.

```sh
set -e
src="$PWD/docs/world-alpha4b"
prev="$PWD/docs/world-alpha3e1"
node "$src/selftest.mjs"
cd "$(mktemp -d)"
node "$prev/scene.mjs"
node "$prev/raster.mjs"
python "$prev/render.py"
python "$src/observe.py"
node "$src/texture.mjs"
node "$src/audit.mjs"
node "$src/experiment.mjs"
OPENBLAS_NUM_THREADS=1 python "$src/render.py"
python "$src/review.py"
pwd
```

Open Bellwater-Vigil.html in the printed directory. Story selects a viewpoint for each panel in the viewer. Choose a fixed view to see what a single observer experiences. The review controls never move the underlying cameras.
