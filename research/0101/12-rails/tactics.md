# The Last Toll

Get both couriers east to column 8 by the last beat. Each key costs one beat, even a blocked move. Read each trace row before choosing the next key.

- A uses `W/S` north/south and `D` east. B uses `I/K` north/south and `L` east. Their columns are `ax,bx`. Rows `ay,by` run from 0 north through 1 middle to 2 south. They may share a tile.
- Press `P` to stride east together from the same column in adjacent rows. Each crosses only if their own edge is intact. Otherwise that courier stays. If the pair starts stacked or out of formation, neither moves.
- The numbers `north,middle,south` mark each row’s missing eastbound edge by **departure** column. You can stand there and sidestep.
- `first` is the westernmost standing column. It falls after `ticks` more moves, then one column falls every two moves. Anyone left behind loses the game. `bell` counts moves until the arch falls. Arriving on its final beat wins.

## Replays in the final request

At `gate`, A starts at (0,0), B at (0,1). The gaps are 2,6,4 from north to south. The arch lasts 16 beats and column 0 falls on beat 5.

- `PPPPPPPPP` loses on beat 9. The third stride leaves A at (2,0) and B at (3,1). The fourth wastes a beat. Staying split costs A the ground underfoot.
- `PPPPSDWPPPPKLIP` wins on beat 15 from the same mistake. Use `SDW` to step A south, catch B, then stand abreast again. At the middle gap B takes the southern detour with `KLI`.
- `PPSKPPWIPPPKLIP` shifts the pair around the first two gaps and wins in 15. Deliberately splitting with `PPPSDWPPPPKLIP` wins in 14. Solo moves alone need all 16 beats just for eastward travel, leaving no time to change rows.

At `dusk` only the arch clock changes to 14. Both 15-beat routes lose at column 7. The 14-beat route wins. Its penultimate state is `last`, A (7,0), B (7,1), first 5, ticks 2, bell 1. `D` loses with B still exposed. `P` saves both.

At `aftershock` only the north gap moves to 3. The old `PPPSDWPPPPKLIP` loses on beat 11. Delay the split by one column with `PPPPSDWPPPKLIP` to win in 14.

The guidance suggested room to walk abreast and places to regroup. That led to three lanes, shared landings, and the paired stride. Comparing the same route under one changed condition exposed the value of splitting early. This is a deterministic key-sequence prototype with 12 tested trials, no graphics or live input loop. Readability and enjoyment still need human playtesting.
