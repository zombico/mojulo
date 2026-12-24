Field report. The same 60 Hz simulation receives live demo requests through an external input queue. At tick t apply the request from t minus delay, using neutral for negative indices. No state delay. Observed runs follow. Rows show tick, lateral position, height, distance, planar speed, integrity, stage.
0 ticks of input delay won
0 0 0 0 0 100 0
6 0.01 -0.0 0.05 0.82 100 0
12 0.04 -0.01 0.17 1.61 100 0
30 0.16 -0.06 1.01 3.88 100 0
60 0.39 -0.23 3.87 7.46 100 0
270 6.76 -1.8 44.35 12.04 100 0
300 7.28 -1.56 50.35 12.04 100 1
600 -3.05 -6.62 110.35 13.24 100 1
1200 7.21 -13.82 230.35 12.27 100 2
1380 -1.14 -15.43 266.35 12.3 100 2
1440 -0.96 -16.59 276.43 5.65 100 2
1492 -0.81 -16.67 277.83 0 100 3
9 ticks of input delay won
0 0 0 0 0 100 0
6 0 0 0 0 100 0
12 0.0 -0.0 0.01 0.42 100 0
30 0.12 -0.03 0.5 2.78 100 0
60 0.35 -0.17 2.83 6.4 100 0
270 6.67 -2.55 42.55 12.06 100 0
300 7.09 -1.21 48.55 12.02 100 0
600 -4.58 -6.51 108.55 13.31 100 1
1200 6.87 -13.71 228.55 13.04 100 2
1380 -0.58 -14.08 264.55 12.18 100 2
1440 -0.95 -16.57 276.09 9.0 100 2
1510 -0.44 -16.78 279.66 0 100 3
Decide what, if anything, deserves changing and whether any resources are worth buying. Keep game.js intact and submit revised.js (copy if unchanged). Same API and game. Leave tick physics, damage, hazards, route, prices, time, victory and spatial constants intact. You can change the demo or presentation cues. Only ordinary controller inputs from current state or history, no access to delay, no lookup per test. Should work across unknown delays including zero. No other restrictions beyond original brief. Use remaining balance only, append ledger.md (4500 bytes total), 8 shell invocations including reading this, revision.md up to 1800 bytes with analogy, decisions and limits. Field report is free.
