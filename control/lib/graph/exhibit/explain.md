# Interactive field studies

Call `create_exhibit` with this standalone input.

```json
{"explain":{"topic":"all","modelSeed":91,"directionSeed":12,"presentationSeed":42}}
```

Open the returned `explain.path` in a browser. Save `recipe` to regenerate it. For a fresh treatment choose new direction and presentation seeds per creation, then keep them during revisions. Omitted seeds default to 91. Each accepts a 32-bit unsigned integer. The model seed controls only sampled detections. Direction shifts framing and label preferences. Presentation selects a palette and drawing conventions per study.

| topic | paired input | common progress | observation |
| --- | --- | --- | --- |
| pendulum | 1 and 1.6 m | time in seconds | first sampled kinetic energy peak |
| orbit | 25.5 and 29.5 km/s | time in days | first sampled relative speed peak |
| derivative | x² at 0 and 1 | h from 2 to 0 | halfway checkpoint, then analytic limit |
| double-slit | 3 and 5 nm | cumulative detections | 100 hits, then 400 |

Play pauses at the selected run's observation. Play again to finish. Inspect reveals annotations and plays through. Focus follows the pair of points in one plot. Compare locks both scales. The player compresses each run to ten seconds of playback, with no physical time assigned to h or detection count. Peak times are estimates at the displayed sampling resolution. Both slit runs reuse the same random stream and report model spacing separately from the histogram.

The study builder precomputes two cases per topic. For new subjects supply frames, units, event selection and the prediction criterion from the relevant model. Keep analytical axis scales equal for spatial diagrams. The embedded player has no runtime solver or external assets.
