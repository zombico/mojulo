# Slack Line

From behind a freight stack, cast a guide line and tug it when the beam turns away. Get the stranded dockhand past the rail guard to the next stack, then past the quay guard onto the last ferry. Eight bells remain. Boarding on the last bell counts.

## Play

Each letter spends one bell. Read the current row **before** choosing. The first row is the start. Replay from the same start with an extended key sequence to try another move.

- **W** watches from cover. **H** casts or reroutes the line along the high catwalk (+1). **L** rigs the low steps (−1), even under water. A cast in the beam makes the hook flash (`glint`). That guard holds the beam for one extra beat. The dockhand stays hidden.
- **G** signals the dockhand to cross on the rigged line. No line (0) wastes the beat. Flooded steps stop the dockhand in cover (`flooded`) and leave the line rigged. Otherwise, matching signs on the line and active guard mean detection (`spotted`) and immediate loss. Opposite signs earn one crossing and clear the line.
- At `posts` 0 read `rail`, at 1 read `quay`. At 2 you've boarded. Positive guards watch high, negative watch low. Magnitude counts beats left including this one. Rail watches high for two beats, quay for three. Both watch low for two. Both cycle even while you wait.
- `tide` counts beats from low water and increases by one each turn. Only −1, 0 and +1 allow a low crossing. The water check comes before detection. Check `bells` before waiting.

## Verified runs

| Start and sole change from yard | Keys | Result |
|---|---|---|
| yard | HG / HWGLG | Hook flashes. Caught on 2 / wait through the hold and board on 5. |
| yard | WHGLGWWW | Board on 5. Trailing waits never run. |
| yard | WHGLWGGG / WHGLWGHG | Both miss dry steps on 6. Miss ferry / recast high on 7 and board on 8. |
| yard | WWWLGWHG | Take low first, high second. Board on 8. |
| lateTide, tide −7 instead of −3 | WHGLGWWW / WHGLGWHG | Low blocked on 5. Miss ferry / board on 8. |
| earlyPatrol, rail +2 instead of +1 | WHGLG / WWHGWWHG | Caught on 3 / board on 8. |
| quayShift, quay −1 instead of +1 | WHGLG / WHGWHG | Caught on 5 / board on 6. |

The opening guide suggested timed sweeps, alternate ways past each guard and comparing one changed condition. The catalyst's visible-consequence prompt led to the flashing hook and a recoverable warning. I chose the line, patrol rhythms and tide window. Sight is abstracted into two lanes and safe stacks. The traces verify outcomes, leaving cue readability and tension for human playtesting. Six calls used, one catalyst and five sweeps.
