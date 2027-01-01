# Last thaw on Switchback Pass

Steer the battered car down 600 metres in **52 seconds or less**. Each key takes one 60 m bend and sets up your next entry. Read ahead before you commit.

- `L` and `R` steer left and right, letting the descent add one speed level. Lowercase `l` and `r` steer while braking one level. Speed starts at 3 and stays within 1–4. A bend takes 8 minus **entry** speed in seconds. Braking in the bend affects only the next entry.
- Read `bend`, `nextBend`, `thenBend`, `threeAheadBend` in order. Negative means left, positive right, zero the finish. Magnitude gives the safe entry speed. A matching ice flag lowers it by one. At 240 m on `refreeze`, the icy +2 hairpin is three bends ahead. Start braking here to reach speed 1.
- A wrong turn or excess speed adds one dent and starts a skid. The car already has one dent. Three end the run. When `skid` is nonzero, countersteer **against its sign** before taking another bend. A negative skid needs right, a positive one left. This costs five seconds, holds position and changes speed as usual. A failed catch adds a dent. Even at 600 m you must straighten up to finish.

## Machine results

All rows are independent trials in the final request. Starts differ only in ice. The summit road has frozen meltwater on bends 4 and 10. Grit clears bend 4. Refreezing adds ice on bend 8 to the summit road.

| Start | Keys | Result |
|---|---|---|
| summit | `RLrLLrlRlR` | Clean win, 48 s |
| summit | `RLRLLrlRlR` | Missed catch, wreck at 240 m, 22 s |
| gritted | `RLRLLrlRlR` | Clean win, 47 s |
| summit | `RLRLRLrlRlR` | Right catch under power, win at 52 s |
| summit | `RLRLrLrlRlR` | Right catch under braking, late at 53 s |
| summit | `RLRLRLrlRLR` | Second skid wrecks car at 600 m, 50 s |
| summit | `rlrllrlrlr` | Out of time at 480 m, 53 s |
| refreeze | `RLrLLrlRlR` | Wreck at 540 m, 48 s |
| refreeze | `RLrLlrlRLR` | Early braking, clean win at 51 s |
| summit | `RLrLLrlRLR` | Still sliding at 600 m, 46 s |
| summit | `RLrLLrlRLRl` | Left catch, win at 51 s |
| summit | `RLrLLrlRLRR` | Failed catch, wreck at 51 s |

The guide suggested spaced checkpoints and matched trials. I used pace notes to reveal the finish and compared identical inputs on grit and ice. A four-second catch let a hairpin skid tie a clean summit time, so I raised it to five. This is a discrete steering and timing prototype with fixed surfaces. It models neither lateral position nor tyre physics. Human readability and difficulty remain untested.
