# Three Bells

Stand between the pursuer and a silent pillar. When the dotted line appears, the pursuer has committed. Step across the line and let momentum do the striking. While it recovers, line up the next pillar. A wall will buy recovery time, but only a new pillar counts. Three touches end the round. Race your best time.

Left stick runs. Right stick aims a quick step. Tap A to step 2.2 m in 0.2 s, with 1.4 s between starts. Without aim, step along your movement or facing. A step gives no immunity. B, X and Y are free. Seed is intentionally ignored for repeatable races.

Try standing still until the first dotted line, then aim either sideways direction and tap A. In zero-based 60 Hz frames, the line appears after tick 51. A sideways step at tick 89 still works, one at 90 loses a life and prevents the first bell. Staying still loses at tick 259. Demo steps after the rush starts and rings the top, lower left and lower right at ticks 100, 242 and 392 without losing a life. The last alignment is forgiving enough to allow an angled shot.

Render hero radius .35, other .43. Marks with empty labels are small trajectory dots. Flash a struck pillar using pulse (1 down to 0), sustain a gold center for lit. Optional sound on pulse jumping to 1, distinct C, E and G for the three positions. Show other.mode brace as a crouch, rush as a streak, stun as a dim body. Hero.step and hero.inv are booleans. view.done means restart with init().
