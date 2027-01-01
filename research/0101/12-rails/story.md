# The Blank Watch

Last night the lamp went out. In the watchbook, two names have been scratched through. “He left me up there,” says Mara. “She never answered my bell,” says Kit. Now the mail boat is drifting onto the reef. You're the relief keeper. Get Mara back to the lamp and Kit to the bell in time to guide her through.

**Read the water.** `reef` starts at 11 lengths. `fogIn` counts how many lines you can speak before the boat loses sight of the channel marks. Each line costs one length in clear air and three in fog. The crew can slow to one again once they hear Kit's bell, starting the turn after he agrees. At zero the hull strikes rock, even if both just agreed.

**Read the keepers.** Use M or K to ask “What happened on your watch?” Read that keeper's number in the trace. Choose a promise for that keeper.

| Reply | What you hear | Your line |
|---|---|---|
| Mara 1 | “They'll say I never came on duty.” | S — “I'll sign beside your name.” |
| Mara 2 | “I can't see him come up those steps.” | L — “I'll hang a blue lantern at the landing when relief arrives.” |
| Kit 1 | “Feel these blisters. I hauled alone.” | R — “I'll take the other end of the rope.” |
| Kit 2 | “She swears I missed a stroke.” | T — “I'll tally every stroke in the book.” |

At 0 you haven't heard them yet. A premature or mismatched promise gets −1, “You're talking over me.” Ask again with M or K to apologize and hear them out. At 3, “I'll stand watch,” they stay committed.

**Replay.** In the final request, set a trial's `at` to a start below. Enter one key per line of dialogue in `keys` as a single string. Run `run_experiment_sweep`. To choose from each reply, replay the same start with one extra key each time.

| Start | Tested keys | Result |
|---|---|---|
| haze | MSKR | Win with 3 lengths left. |
| bank | MSKR / KRMS | Fog from the outset. Lamp first loses on turn 4. Bell first wins with 3 left. |
| bank | KRMLSMS / KRMLMS | After L offends Mara, pushing S before apologizing loses on turn 7. Asking immediately wins on turn 6 with 1 left. |
| haze / bank | KTKRMS | Mistake with Kit. Win by 1 in haze, loss on turn 4 in fog. |
| winter | KRMS / KTML | Same fog as bank, different grievances. Old promises lose, new ones win by 3. |
| ebb / flood | MLKR / KTMS | Win by 3 and 7 respectively. |
| haze | RSLTR | Neither heard, loss on turn 5. |

The guidance to compare one changed condition led to the paired fog starts. Mapping evidence to choices led to separate replies and an apology turn. Limits include fixed grievances per start and a numeric trace with dialogue supplied here. These 12 runs test the rules. How players interpret the dialogue remains untested.
