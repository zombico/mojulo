# Salt at the Sill

Watch the tide clock. Can you lift the barley just as the sea comes in to grow the samphire? Feed the mill household five crates of barley and the ferry household five of samphire before frost falls at the end of day 13. Stored food keeps. Surplus stays with its household.

## One key each morning

- `B` cuts all standing barley for `mill`. `S` cuts all samphire for `ferry`. Read `barley` and `samphire` for the crates ready now.
- `G` latches the shared gate through the next high tide, including today's. The latch releases after that tide. It won't drain existing brine.
- `R` empties the one full `cistern` to flush both beds. An unblocked tide that day brings salt straight back. An empty cistern does nothing.
- `.` waits. Every key spends one of the days `left`.

Harvest or tend the water first. When `tide_in` reads zero, the sea enters unless `latched` or you use `G` today. Tides repeat every four days. Water persists between tides. Each evening fresh water adds one barley and costs one samphire. With `brine` true, reverse those changes. Each crop ranges from zero to three, regrowing even after a full cut.

## Tested runs

Each row in the final request starts with empty beds and pantries, an open gate and a full cistern. `calm` starts fresh with a tide on day 3. `gale` moves the first tide to day 2. `flood` changes only the initial water to brine from calm. Read the initial trace, then one row per key until a result.

| Start | Keys | Mill / ferry | Result |
|---|---|---|---|
| calm | `.GB...B..S.S` | 5 / 5 | Win day 12 |
| calm | `..B...B..S.S.` | 2 / 5 | Loss day 13 |
| calm | `..BR..B..S.S` | 5 / 5 | Win day 12 |
| calm | `..B.R.B..S.S.` | 4 / 5 | Loss day 13 |
| calm | `..B..S.R..B.S` | 5 / 5 | Win day 13 |
| calm | `..B..S.R..B..` | 5 / 3 | Loss day 13 |
| calm | `G..BG..BG..B.` | 9 / 0 | Loss day 13 |
| calm | `..GB..B..S.S.` | 6 / 5 | Win day 12 |
| gale | `..GB..B..S.S.` | 0 / 5 | Loss day 13 |
| gale | `.G.B.B...S.S` | 5 / 5 | Win day 12 |
| flood | `...S.SR..BG.B` | 0 / 5 | Loss day 13 |
| flood | `...SGSR..BG.B` | 6 / 5 | Win day 13 |

Miss the day 2 latch on calm and cut two barley on day 3. Seeing brine, flush on day 4 for three fresh evenings before the day 7 cut. Waiting until day 5 leaves the mill one short on that route. A second rescue lets the salt work until the day 6 samphire cut, flushes on day 8 and collects the last two crates on frost day.

## Design notes

The guidance prompted a visible forecast before each choice and comparisons from identical starts. I added advance latching after the first sweep so a tide-day harvest could coincide with gate protection. The two adjacent beds share a ditch. There is no travel, market or graphics. Growth and household needs are game abstractions. These are deterministic machine trials. Human playability and balance remain untested.
