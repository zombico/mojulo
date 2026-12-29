# A ruler that travels

A change can leave the answer intact while moving every point in the picture. This study asks what a second observer can recover from the marks in a drawing. The source record, the visible trace and the instrument reading have separate checks.

Build the offline page from the repository root with Node 24. No installation is required.

```sh
node research/1228d1/science/rulers/build.mjs Science-Rulers.html
node docs/4.0/check.mjs --1228d1
```

Open the generated page. Select **Reservoir** and the 40 m³/s turbine. Read the change in storage and the estimate **From pixels**. Press **Shift trace 8 px**. Why did the estimate survive a failed display check? Restore the trace and repeat with **Vertical flight** at Earth gravity. Change the raster scale. Try moving A or B past an edge of the black hole.

The upper drawings illustrate the source samples. The scope below them exposes the quantity being measured. The playback cursor moves independently of the two measurement markers. Each run loops in about nine seconds of presentation time. The source axis supplies the measurement units.

## Four tools, eight studies

| Tool | First setting → second | Interpretation |
|---|---|---|
| Rising crossings · pendulum | 1 → 2 m rod gives 2.035 → 2.878 s | The interval ratio agrees with √2 at a common release angle. |
| Rising crossings · pulsar | 35° → 88° inclination gives 360° → 180.984° mean separation | The second trace has alternating 173.113° and 186.887° gaps. Four repeats of one turn provide the window. At 0° inclination the signal is flat. |
| Signed area · flight | Standard → half gravity gives 0 → 9.81 m | Integrate vertical velocity for 2 s and compare with the change in height. |
| Signed area · calculus | Linear → quadratic gives 2 → 2.66684 | Reconstruct both curves from separate scene ribbons. Compare trapezoids against the change in the primitive and retain the interpolation residual. |
| Balance · reservoir | 20 → 40 m³/s through the turbine gives 0 → −1,200 m³ | Hold inflow, spill and head fixed. The same shift at both endpoints cancels. |
| Balance · gas exchange | 1× → 2× area gives +2.006 → +3.253 model units | Blood and tissue share a boundary. Internal transfers cancel. The model has no clinical calibration. |
| Width · capture cone | Observer radius 20 → 40 Schwarzschild radii gives 14.55° → 7.35° | Bracket transitions from capture to escape in angular steps of 0.05°. The separate critical impact parameter formula falls in both brackets. |
| Width · interference | Slit separation 14 → 26 gives 7.54 → 4.44 scene units | Measure the central stripe at half the red code range of the drawn screen. Each screen is individually normalized. Absolute intensities are unavailable. |

The catalogue uses existing classical, stellar, relativistic, transport, hydro and scene-planner sources. These are controlled examples with discretization and model assumptions. The bounds on a stripe describe the bracketing sample intervals under a single-edge assumption. They are not confidence intervals.

## The picture as a second observation

The browser draws a trace with green sample marks and a lower-contrast connecting line. The second reader gets a raster, known scan columns and the vertical scale. It finds a single connected green run per column and converts its centre back to a signal value. A missing or ambiguous run fails the check. The same ruler then reads the recovered ordinates using the source x positions and the declared measurement rule.

**Fine** uses 288 vertical raster cells and **Coarse** uses 72. An error over one cell anywhere fails the check. CSS scaling, overlaid guides, axis typography, the upper illustration and the final composited screen are outside this measurement. This is an instrumented chart. It needs known coordinates and marks. Agreement establishes rendering consistency within its scope. An incorrect source law could still pass.

| Fine raster in Chromium | Source | Image | Image shifted down 8 cells |
|---|---:|---:|---:|
| Storage change | −1,200 m³ | −1,204.5 m³ | −1,204.5 m³ |
| Flight under standard gravity | 0 m | 0 m | −1.439 m |
| Capture diameter at 40 Rₛ | 7.35° | 7.35° | 7.346° |

The flight experiment exposes the cost of vertical resolution. The same eight-cell error on the coarse grid produced −5.757 m. A normalized pixel error alone says little about the error in an integral. Choose raster resolution against the required tolerance of the resulting measurement.

## The standard interface

[tools.mjs](tools.mjs) exports functions for model authors and agents. [studies.mjs](studies.mjs) shows the eight adapters. Source modules run at build or command time. The HTML embeds the resulting traces, so selecting a setting remeasures those samples without needing a server.

- Supply a trace with `id`, `source`, `frame`, `evidence`, `limit`, `tool`, `xu`, `yu`, `unit`, ordered `x` and matching `y`. The explicit unit triples in the module cover these lessons. Extend them with tests before adding new physical quantities.
- `read(trace,start,end)` takes inclusive sample indices. The tape records endpoints, axis span, change, count and maximum spacing. A null reading carries its reason. A malformed frame throws.
- `spacing` finds rising crossings of the selected midrange. `area` requires a separate cumulative `total` trace. `balance` uses cumulative `entered` and `left` channels. `width` requires a `center` index and `level`.
- `compare` checks identity, source, units, frame, evidence and interval. `report` exports a `science-rulers/1` reference and trial pair. The local pixel test is separate. Replay recomputes the pair against the current catalogue and rejects changed readings. Keep the source commit for long-term reproducibility.

From this folder, use the same tools on the command line. The trace command exposes the ordinary JSON input consumed by measure. A new producer can supply its own compatible trace without importing the catalogue.

```sh
node rulers.mjs list
node rulers.mjs read star 1 0 1439
node rulers.mjs trace hydro 1 10 40 | node rulers.mjs measure
node rulers.mjs read shadow 1 | node rulers.mjs replay
node rulers.mjs replay Ruler-shadow.json
```

[Node checks](check.mjs) include every subinterval of the four balance traces, independent geometric and numerical checks, incomplete windows, incompatible frames, ambiguous pixels, altered records and bundle syntax. The optional [browser check](browser.py) uses Python Playwright and Chromium. It runs both resolutions with the shift on and off across all 17 settings, checks mobile width and replays an actual download. The final JPEG argument is optional.

```sh
python browser.py ../../../../Science-Rulers.html "$CHROMIUM" Science-Rulers.jpg
```

## How much detail does a reading require?

[The Price of Precision](../precision/README.md) allocates one budget across these eight studies. A second set of grid positions checks which tolerances survive and how much calibration costs.
