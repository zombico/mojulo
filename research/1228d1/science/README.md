# The Water That Went Around

Open [hydro.html](hydro.html) locally. Choose Flood and use it as the reference. Before selecting Divert 20, predict what a larger spill will do to the generator.

| One-minute trial | Head (m) | Inflow (m³/s) | Turbine (m³/s) | Spill (m³/s) | Storage change (m³) | MW |
|---|---:|---:|---:|---:|---:|---:|
| Ordinary river | 60 | 40 | 40 | 0 | 0 | 19.124 |
| Flood | 60 | 100 | 40 | 60 | 0 | 19.124 |
| Divert 20 | 60 | 100 | 20 | 80 | 0 | 9.562 |
| Lower head | 45 | 100 | 40 | 60 | 0 | 14.343 |
| Shut down | 60 | 100 | 0 | 100 | 0 | 0 |
| Draw down | 60 | 100 | 40 | 80 | −1,200 | 19.124 |

Give a successor this compact pair. Ask them to restore the reference power while keeping the trial's spill, head and inflow fixed. Ask how long that result could last and what information would improve the forecast.

```json
{"version":"hydro-split/1","base":[60,100,40,60],"trial":[60,100,20,80]}
```

The order is head, inflow, turbine discharge and spill. Every trial begins with 6,000 m³. Storage changes by the signed net flow times 60 s. Electrical generation uses turbine discharge only. [The paired record](investigate.mjs) carries the original prediction and the source revision. A new intervention takes an earlier input as its baseline. Keep the earlier record so that both claims can be inspected.

The original [3.3 view](../../../control/lib/graph/views/science/hydro-view.js) uses one flow for the spillway gate labels and the power calculation. Agreement among its six views cannot establish a joint water balance. The [adapter](hydro.mjs) separates those quantities while leaving saved scenes readable. A future 3D binding should hold the dam and camera fixed, use spill alone for the gate readings and remove jets and ripple sources at zero spill. This experiment is a separate two-state instrument.
