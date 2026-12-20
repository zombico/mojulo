Keep rain off two sample pads for six seconds. You have one movable roof. Each tick it rains on exactly one pad, C (coastal) or I (inland). Cover the raining pad. Maximize the fraction of protected ticks, aiming for at least 90%. Instant moves, no cost. Rain sometimes changes sides with a fixed unknown flip probability each tick. Trial time is 120 ticks. The roof starts at C. Only direct rainfall counts.

All conditions get 120 weather bytes across the operator and any controller. Each character C or I identifies the raining pad. Oldest first. At tick t you can observe only through tick t-1. Pretrial observations are available. No other world feedback. Use only node port.mjs ID see and node port.mjs ID set VALUE from this directory. Return a concise explanation after your commands. No other files, sessions, or tools.

A: Same operator for six successive 20-tick blocks. Each see gives the last 20 samples. Set a 20-letter roof schedule for that block or one letter to hold for all 20. Repeat six times, one see before each set.
B: One planning turn. See gives the last 120 samples before the trial. Set a 120-letter roof schedule, or a single letter for all 120.
C: One programming turn. Do not use see. Assign all 120 observations to a persistent rule. Set a two-character lookup table giving the roof position for previous weather C and I respectively. It runs each tick.
D: One block only for each operator. See gives the last 20 samples. Set a 20-letter schedule or one letter to hold for 20 ticks. End your turn. No handoff.
