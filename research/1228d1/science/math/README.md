# Science Studio · Math viewer

A standalone mathematical companion to [Lantern Channel](../unasked/README.md) and [A ruler that travels](../rulers/README.md). Each view connects a selected observation window to the formula, substituted quantities, units, numerical result and conditions under which a reading is possible. The source and assumptions are available under the graph.

From this directory run the following with Node 24. The optional browser check uses Python Playwright and Chromium.

```sh
node build.mjs /tmp/Science-Math.html
node check.mjs
python browser.py /tmp/Science-Math.html /path/to/chromium
```

Open Science-Math.html offline. The build embeds the same 17 standard traces, the original reader functions, the locked camera and the three submitted measurement records. It requires no service or network at runtime.

| Ruler | Studies | Try this |
| --- | --- | --- |
| Turns | Lantern Channel | On watch 21, compare the two endpoint shots with the complete A sequence. Switch to B and borrow A’s reading at 10 s. |
| Period | Pendulum, pulsar | Compare one and two metre rods. A pole-on sightline yields no rising crossings in the pulsar trace. |
| Signed area | Vertical flight, calculus | Move B to one second, then two. Under Earth gravity the two signed areas cancel. Compare the sampled quadratic with the change in its primitive. |
| Balance | Reservoir, gas exchange | Compare the two turbine settings. Trace the change in storage back to the integrated flows across the chosen boundary. |
| Width | Black hole, double slit | Move A past the left edge. A central band needs bracketing samples on both sides to establish a width. |

## What a photograph establishes

A measured bearing q has a half-width e in turns. Start with the first measured interval and define its integer shift as zero. Between samples expand each reachable interval by 0.30 turns per second times the elapsed seconds in both directions. Intersect with each integer translate of the next measured interval. Keep separate histories for surviving shifts. Backtracking through those intersections constructs one speed-compatible path per history. The lines between measurements are example motions. Many continuous histories can agree with the same photographs.

For each final shift N, the displayed central estimate is 120 × (q last − q first + N) litres. The sum of endpoint half-widths times 120 bounds measurement error conditional on the correct shift and valid sensor allowances. Intermediate measurements constrain N. Hidden data enter the optional comparison overlay only. A visual gap with no usable endpoint produces no reading.

This is a retrospective calculation on rounded evidence. The original authors never saw the model plots or each other's results. Moving the shot slider uses only the first requests in the recorded order, then sorts those observations by time. Intermediate answers are this viewer's reconstruction. The original decisions remain frozen. Across all 48 numeric decisions the reconstructed estimate differs from the recorded estimate by at most 0.00078 L.

### One extra observation

On watches 21–24, B stopped with the gap from 5 to 7 s already ambiguous. Its nine photographs also leave 8.5 to 12 s open to a reverse turn. The rounded evidence on watch 21 allows about −96, 24 or 144 L. A retrospective combination with A’s bearing at 10 s eliminates the extra reverse turn. The first ambiguity survives. The borrowed bearing is labelled and stored separately. This is a demonstration of combining evidence after scoring and does not affect the trial.

## Evidence

**Save reading** writes JSON. Standard readings use the existing science-rulers/1 format, with setting zero as the reference even when the viewer overlays an alternative. Replay one with `node ../rulers/rulers.mjs replay reading.json`. Turns exports use science-math/turns-1 with watch number, agent, original tick order, any borrowed sample, chronological bearings, gap offsets, feasible histories and endpoint estimates. Recalculate by passing the exported samples to `turns` in turns.mjs. Missing angles are null. The simulator truth is excluded from the export.

The focused tests exercise every available prefix of two or more photos, the speed bound on each witness path, the hidden volume within the final alternatives, missing observations, the loan of a single bearing and standard measurement windows. The browser test also traverses all settings offline at mobile width, switches twins and checks the existing export round trip.
