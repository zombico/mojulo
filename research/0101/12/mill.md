# The Last Sun on Mill Bridge

Watch the veteran's rear heel. If it stays flat while he raises his sword, let him show you the rest of the move. When daylight opens beneath it, check your feet before you turn his blade.

You are the miller's youngest apprentice, newly sworn to a mountain village's samurai guard. Before the night watch, the retired captain puts on an indigo sleeve and chalks your practice sword. Leave two white cuts across that sleeve before the valley falls into shadow. His first clean touch ends the test. The first time you score, he crowds you one step downhill if he can. Now he knows you can read his feint and drops it.

## Play a bout

One beat per choice. Take as long as you like to look. Twelve strips of sunlight on the shutter go dark one by one. Your second mark on the final beat still counts. Before **every** choice show the veteran's stance and heel, your footing, wheel and bind, remaining light and sleeve. Offer both visible and spoken or text cues. Teach the rules openly before the first bout.

- `.` holds still. From a quiet guard (blade 0) this draws the high false cut (1, flat heel) before your first mark. Holding through that feint draws the true cut (2, raised heel). After one mark, quiet leads straight to a true cut. Standing still against it loses.
- `P` turns his blade. Only a true cut on secure footing with your blade free earns an open wrist (3). Parry early during quiet or the feint and he traps your sword, pressing your hilt into your chest, then commits. A second parry fails. Step back to break free.
- `B` yields one station downhill. Against a true cut this makes him miss and resets to quiet. From quiet he follows in guard. From a feint he commits. You cannot back into the mill wall.
- `C` scores one chalk stroke only at an open wrist. At all other times he beats you to it. An opening lasts just this beat, then returns to quiet whatever you chose. Letting the wrist go by can change which surface catches the next cut.

The entire path runs from the dry shrine stair (ground 0) across the cedar bridge (1) to the dry mill threshold against the wall (2). The bucket wheel below repeats clear (wheel 0), tipping with a clack (1), then spilling (2). A sheet of spray catches the red sky **only on the bridge** that beat. Parrying there while it shines loses your footing. Retreat is safe if there is room. Resolve choices using the evidence before advancing the wheel.

## After a loss

Show the previous position alongside the fatal choice. Fault 1 means he beat your cut, 2 you let the strike land, 3 your pivot foot slid, 4 he pinned your sword, 5 your heel struck the wall. Zero with no light and fewer than two marks means nightfall. For a proposed rematch aid, rewind to the latest decision that still offered a win and let the player change it. For example, after `..PC.` show rear heel up, your sword free, spray on cedar, one stone step left. “My foot slipped as I turned. I had room behind me.” The tests below compare fresh runs. They do not implement the rematch aid.

## Rehearsal

With this build installed, run `mojulo call run_experiment_sweep --json @mill.json` from this folder. See [the recorded observations](traces.json). The first trace row is the view before turn one. Stair is the standard start. Later changes only the wheel's initial phase. Bridge and wall change only your initial footing.

On the stair, `..PC.PC` slips on beat 6. The same inputs win on 7 with the wheel one beat ahead. On the original stair `..PC.B.PC` yields instead on beat 6 and wins on 9. Alternatively `..P...PC.PC` deliberately passes up the first opening and wins on 11 with room to retreat. `.PP` dies pinned on 3 while `.PBB..PC.PC` survives that early parry and wins on 11. The last two cases isolate the cost of retreating at the wall. No graphics, live interface, human tests or claim about actual player feelings.
