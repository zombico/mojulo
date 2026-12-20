# Breadth pilot · Sixteen one-minute futures

Run `python3 breadth.py` here with the Study 27 dependencies. This isolated extension uses the eight-region water model. It changes the objective to comparing alternatives over a fixed interval. It does not use the request channel, a token budget or a parallel worker pool.

Four gates independently choose zero or three extra units at second eight. For each of 64 rainfall seeds the pilot tests all 16 plans through second 59. The baseline clears its cache between plans. The second mode retains it across plans within a seed. Both use the same solver, and evaluation order alternates across seeds. Both must match the chronological reference for storage, outflow and incoming water in every region and tick.

Each region's cache key includes only decisions at gates upstream of it, including itself. A gate has two possible histories. A canal depends on two decisions, so it has four keyed histories. Each terminal basin also depends on two decisions.

| Quantity per seed | Independent | Shared |
|---|---:|---:|
| Candidate futures | 16 | 16 |
| Regional histories computed | 128 | 24 |
| Region ticks evaluated | 7,680 | 1,440 |

The shared run avoids 81.25% of region evaluations. All 491,520 region-tick comparisons per mode passed. Median evaluation time ratios across seeds were 5.91, 5.33 and 5.49 in three local runs. These short Python timings exclude world generation, reference solving, output checking and downstream decision making. The work counts are reproducible. Timing depends on the host.

This is classical reuse across independent alternatives. It assumes fixed rainfall, starting state and topology for the lifetime of each cache. If a shared resource couples branches, its influence must be included in the key. If all four choices influence every region, the count can return to 128. Full plan scoring can still require looking at every combination.

For a follow-up, fix the deadline and message budget, vary regional coupling and count how many alternatives can be compared without changing the selected action. Include a common downstream bottleneck and a change after the initial decision. Test spatial coverage separately from alternative count.
