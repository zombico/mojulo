# Alpha 3E.2 · Independent Bellwater direction

Can a fresh director assign different treatments to different surfaces given a
commission and general controls? The pilot produced five independently authored
plans. Relative artistic quality is open for blind review. This report includes
the key, so review the HTML first.

## Trial

Five fresh sessions received [the same brief](brief.txt), no parent conversation
and no 3E.1 treatment images or distribution code. They used separate working
directories by instruction on a shared machine. Each wrote a draft, then a
revision. Sessions had one shared plan per round across all three views,
16 keys, 1,500 bytes per plan and a 50-word decision note. A common soft target
of 1,200 generated tokens was requested. Exact token usage was neither metered
nor enforced. Feedback inputs differ in size. One brief-only plan exceeded the
key limit by one and was corrected by dropping one assignment without feedback.

Visual sessions received a 640 × 360 image per view before and after the draft.
Numerical reports gave area, centroid, luma, channel spread and mean absolute
high-frequency luma by visible group. The catalyst session also received this
instruction.

> Consider the relationship between what the viewer discovers immediately and what becomes apparent through prolonged observation. Investigate whether the distribution of visual information serves the intended experience.

The neutral scene and available marks came from Alpha 3E.1. Their distribution
masks were excluded. Existing render buffers were reused. The directors chose
where and how strongly to apply each control. Geometry, camera positions,
lighting, semantic groups and available material patterns were supplied.
This tests assignment within that vocabulary. It does not test creating new
materials, selecting cameras, independent scene construction or continuous motion.

## Observations and blind key

| Label | Session | Feedback | Groups revised out of 23 | Mean awning pattern, draft → final |
|---|---|---|---:|---:|
| A | m | Measurements | 5 | .393 → .160 |
| B | q | Images | 11 | .753 → .437 |
| C | t | Both | 16 | .950 → .443 |
| D | h | Both plus catalyst | 9 | .680 → .363 |
| E | x | Permuted C | — | — |
| F | j | Brief alone | 7 | .243 → .243 |

The response in A is particularly useful for a text-only driver. It lowered
pattern strength with a numerical report alone. All five final plans used
positive warmth on the belfry and negative warmth on the karst. Both decisions
were left open by the commission. Shared model priors and a common underlying
palette may explain agreement. With one session per condition there is no
estimate of a catalyst effect or evidence of a winning feedback channel.

The control permutes intact six-channel vectors, preserving the multiset
of group settings. Visible surface areas differ, so the pixel-weighted totals
can change. Review order is fixed across cameras. Judge invitation, calm,
discovery, coherence and restraint before revealing the names. Drafts in
the viewer are downsampled for inspection. Use the numerical plans for exact
changes. Notes record intent and can include mistaken interpretations.

## Replay

Use Node 24, Python 3, NumPy, SciPy and Pillow with WebP. The optional contact
sheet expects DejaVu Sans at its Linux installation path. From the repo root
run the following in a fresh output directory.

```sh
src="$PWD/docs/world-alpha3e2"
prev="$PWD/docs/world-alpha3e1"
cd "$(mktemp -d)"
node "$prev/scene.mjs"
node "$prev/raster.mjs"
python "$prev/render.py"
python "$src/layers.py"
python "$src/replay.py"
python "$src/review.py"
python "$src/sheet.py"
```

Replay reads [the recorded decisions](decisions.json). It does not call a
model. To generate feedback for a new session, place a plan in draft.json
and run `python "$src/direct.py" . both draft` after layers.py. Replace
both with visual or numbers to restrict the output. Use an empty JSON object
for the neutral starting state. Never show a fresh participant the decision
archive, the review key or another director's outputs.
