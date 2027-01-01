# 0101 × B01 · The Inheritance of Contact

Market Street is a 12-second encounter on one 16 m street. Choose a single fighter against three autonomous opponents. The three heroes are the measured Warrior’s Road cast. The knife fighter in teal starts to the right. The heavy in orange stands behind her and the charger in purple starts on the left. All four bodies can move across the street.

## Try it

- Choose **Oak**, then jump to the counter on frame 123. The charger reaches Darya as she turns. Pause, move one frame at a time or play from that position. Try to catch him yourself by stepping back several frames first.
- Choose **Elm**, then jump to the double hit on frame 459. Vesper's kick deals 135 to the knife fighter and 113 to the heavy. One leg, two contacts. Try the alternative from the same time.
- Choose **Ash** for a different use of the same left curb. Darya lands a diving attack and later follows kicks with projectiles. At frame 306 one strong attack catches both enemies.
- Select Serein. Compare **Original inputs** (the first fighter's recorded buttons), **Agent plan** (the original decisions applied afresh to Serein), **Alternative** (the agent's comparison) and **Revised plan** (the same author's second attempt for Serein). Changing plans keeps the current frame. Changing fighter or author restarts the opening.
- **Play from here** carries the current fight, recovery, pending button input and crowd decisions forward. WASD moves, J jumps, K attacks, I strikes hard and L uses a special. Live play continues beyond the recording window. Return to the recording to start again.

The gold strip shows the melee alignment tolerance. A coloured circle marks each resolved contact when paused on its frame. The circle is the simulation's hit location. A visible skin surface may differ from its combat box.

## Method

Three independent authors received the same brief. Choose any hero and control the street for 720 ticks. Define success, supply a contrasting decision and use at most 24 trials. Each wrote a deterministic controller that reads the frame, observed positions, health, facing, action and movement state, plus its own memory. Only player buttons reach the simulation. Each agent chose its own fighter and tactics. They worked from structured observations and replay data. In the second round they inspected the opening and contact images from the actual 3D street, then had up to 10 more trials each to adapt to Serein. The agents were not controlling the game from pixels in real time.

| Author | Reported trials, first + revision | Original | Alternative at 12 s | Revised Serein |
| --- | --- | --- | --- | --- |
| Oak | 18 + 7 | Darya intercepts the charger after the knife fighter. Clear at 534, no HP lost. | Heavy first costs 135 HP and leaves the charger at 104. | Kick before rushing. Clear at 541, no HP lost. |
| Elm | 23 + 10 | Vesper draws the crowd left. Clear at 677, 54 HP lost. | Skip the diagonal. Lose 450 HP, heavy and charger survive. | Move farther across and kick earlier. Lose 108 HP, heavy survives at 79. |
| Ash | 22 + 9 | Darya dives and uses projectiles. Clear at 623, 54 HP lost. | Continue the kick chain. Lose the same 54 HP, heavy survives at 134. | Jump later and follow kicks with a rush. Clear at 546, no HP lost. |

Clear time counts the first tick all three enemies are knocked out at 60 ticks per second. HP lost is capped at the starting health. The 27 recordings comprise nine plan runs, nine alternatives, six exact input transfers and three Serein revisions. All three original pairings cleared. Neither repeating the buttons nor rerunning the original decisions cleared any of the six cross-fighter pairings. Only one street and one initial formation were tested. The authors optimised for that opening. The results cannot establish balance or robustness to other formations.

## What crosses from Fighter

At 700 mm, the three standing strikes across six ordered pairings gave identical defender state, HP and hit damage over 120 frames in Fighter and in Brawl. They still matched at 320 mm across the street. At 321 mm they all missed. These isolated tests intentionally use the same compiled move slots. The live street uses the brawler's chain and special controls.

The body-only comparison holds the hero's kit, moves, HP and recorded buttons fixed and changes the player's measured proportions. Darya and Serein differ in several measurements. Vesper and Serein share the same body measurements. With Serein's measurements, Oak’s Darya still landed on frames 7, 58 and 71. After 720 frames she had 545 HP and two enemies survived. With Darya's measurements she finished untouched. Elm and Ash kept their final HP results in the corresponding swaps. This is a sensitivity check on the body within the simulation. The complete hero swap also changes the move set.

The first 3D review showed the charger concealing Darya and a fallen enemy clipped at the left edge. The review and live camera now follow the centre of the group within a limited offset, keeping the original simulation walls. A P1 marker identifies the controlled fighter. Character overlap can still hide part of a pose. The player models are lightweight skinned characters from Fighter 02. The opponents have new skinned appearances over native crowd archetypes. Market stalls are scenery.

## Reuse

Use `withStreetContacts(yard, { marks, plans, frames })` from control/lib/graph/brawl/brawl-contact.js on a solo melee street from `brawlYardData`. Supply one ordinary held wave at screen zero, an ordered list of positions in millimetres and authored plan functions. Each function receives copies of the visible state fields and returns a direction and buttons. The runner records the buttons, targets, event positions, depth separation, health and final fingerprint. The offline page only needs the recorded data and native street simulation. Ordinary street and practice exports omit the optional review panel.

To reproduce from the repository root, use Node 24, the matching control checkout, Python Playwright and WebGL2 Chromium. BOARD_CONTROL may point at a separate control folder. The local run used an isolated source tree with database and scheduling disabled.

```sh
d=research/0101/brawl-01
out=/tmp/b01
export CAST=/tmp/b01/cast
node research/0101/fighter-02/cast.mjs "$CAST"
node "$d/crowd.mjs" "$out"
node "$d/check.mjs" "$out"
node "$d/contact.mjs" "$out"
node "$d/emit.mjs" "$out"
python3 "$d/browser.py" "$out" /path/to/chromium
```

The independent author harness in street.mjs remains as a cross-check against the reusable runner. check.mjs compares the controller to its recorded inputs, final state fingerprint, health and individual contacts. contact.mjs compares Fighter and Brawl, then swaps the measurements. browser.py checks the rendered contact marks, 27 end states, playback, live handoff and a keyboard strike. It does not measure target hardware performance.
