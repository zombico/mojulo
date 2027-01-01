# The Last Downbeat

Drum a lost expedition through six cavern forks. Count three even pulses and repeat without a break.

1. **Call** with `D`. The drum sets the rock ringing.
2. **Listen** with `.`. Read the echo before the next stroke. Or use `F` to strike the one spare flare. It adds three units of lamp light but drowns out the echo.
3. **Lead** with the left or right rim. Echo `-1` means `L`, `1` means `R`, and `0` gives no direction. A wrong answer leaves the party at the same fork. Remember its echo so you can light the flare on the retry.

`pulse` is the next count. `ring` must still be true to lead. Skipping the call, playing a rim early or trying a spent flare breaks that bar. `flint` tracks the spare flare, `home` counts forks crossed and `oil` drops by one per pulse. Reach six with light left.

## Tested in run_experiment_sweep

| Start | Keys in the final request | Result | Turn | Forks | Oil left |
|---|---|---|---:|---:|---:|
| `mouth` | `D.LD.RD.RD.LD.RD.L` | win | 18 | 6 | 2 |
| `mirror` | `D.LD.RD.RD.LD.RD.L` | open | 18 | 3 | 2 |
| `mirror` | `D.RD.LD.LD.RD.LD.R` | win | 18 | 6 | 2 |
| `mouth` | `D.LD.RD.RD.LD.RD.RD.L` | loss | 20 | 5 | 0 |
| `mouth` | `D.LD.RD.RD.LD.RD.RDFL` | win | 21 | 6 | 2 |
| `dim` | `D.LD.RD.RD.LD.RD.RDFL` | loss | 19 | 5 | 0 |
| `mouth` | `D.LD.RD.RD.LD.RD.RDFRD.L` | loss | 23 | 5 | 0 |
| `mouth` | `D.RDFLD.RD.RD.LD.RD.L` | win | 21 | 6 | 2 |
| `mouth` | `DLL..LDFLDFR` | open | 12 | 1 | 11 |

At `mouth`, turn 17 gives a left echo. A right stroke on 18 misses. Changing only turn 20 from `.` to `F` keeps the lamps burning through the remembered left stroke on 21. I raised starting oil from 19 (`dim`) to 20 (`mouth`) so even this late mistake can be saved. `mirror` reverses every bearing. Open runs ended with the supplied keys.

The steady-stride suggestion led to retries on the next downbeat. The choice prompt helped me separate hearing a direction from acting on it. The matched trials exposed the fuel cutoff. This prototype tests pulse order with numeric cues. Routes can be memorized, and actual timing, audibility and player reactions remain untested.
