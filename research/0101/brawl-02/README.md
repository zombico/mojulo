# 0101 × B02 · The Inheritance of Intelligence

Market Street now lets a crowd choose positions together while each enemy keeps its own way of fighting. Start with **Ash · Closing triangle** and **Oak · Darya Breakwater**. Jump to the first knockout on frame 58. Step right one frame to see the pincer start. Go to frame 386 to see the heavy catch Darya for 79 HP. Switch to **First draft** at the same time. The heavy missed its chance in that version. Ash changed one number, the radius of the pincer from 1.45 m to 1.15 m.

**Play from here** continues from the current fight. WASD moves along and across the belt, J jumps, K attacks, I strikes hard and L uses a special. Use the arrow keys to step a paused recording. The gold strip shows melee depth. Circles indicate resolved contact points. “May approach” lists enemies eligible to seek an attack. A move already underway can continue when eligibility changes. The result panel summarizes the recording at 12 seconds. Health bars show the current frame. Live play continues beyond the recording window.

## What the rails already knew

| Existing source under control/lib/graph | Used here |
| --- | --- |
| brawl/brawl-crowd.js | Attack tokens, flanking, courtesy, approach timeouts, depth alignment, recovery and each enemy's move selection. The unmodified decision path runs when no plan is supplied. |
| mind/resolve.js | Resolve an actual melee body against Mind Gem situations. Require brawl and melee-commit. Use notice, return-to-post and temperament's standoff multiplier. |
| worlds/controllable/group.js | Run the existing Group pre-step with the player as its known focus. Keep assignments, stage clock, approach bearing and nearest-member token rotation. |
| worlds/controllable/mind.js | Its duelist adaptation compares melee and ranged exchanges. This melee encounter has no ranged enemy alternative. That algorithm stays with the duelist. |
| brawl/brawl-contact.js and the B01 yard | Rehearse controllers, serialize their buttons, solve contact again in the browser and take over in the same 3D view. |

The new adapter converts millimetres and 60 Hz frames to metres and seconds. It constrains waiting positions to the belt, gates new approaches through both token systems and returns a fallen member's group token. A plan can make one extra transition after a knockout, two distinct enemies struck in one frame or a two-second window of greater enemy HP loss. The next simulation decision sees the completed event. Self-paid HP counts. No controller sees future inputs. This is an authored response to state. Nothing trains between fights.

## Three independent authors

The three B01 authors separately designed one crowd each against all three original player strategies. They chose a goal, submitted a draft before testing and each tried six revisions. The shared brief asked for a visible player choice and at least one viable solution. Each author used the same positions, abilities, stats, movement, attack timing, 720 frames and access to structured observations. The three Serein strategies from B01 were replayed after the revisions. They were excluded from the tuning loop. The authors had worked on Serein previously.

- **Oak** starts still, fans out earlier in the revision and closes before circling after a knockout. Elm's Vesper left the heavy at 155 HP in the draft. She cleared on frame 684 in the revision, losing 196 HP.
- **Elm** leaves an escape route and spreads after a double hit. The revision narrows the late pincer. Ash's Darya gets through in 699 frames. Oak's Darya hits two enemies on frame 58 and triggers the response on 59.
- **Ash** rotates one eligible attacker inside a shrinking triangle. The tighter pincer makes Oak's rush cost health. Ash's own route still clears untouched.

## Results

Each column counts clears within 12 seconds across three crowds and three player strategies. The uncoordinated B01 baseline repeats once per crowd for comparison. A timeout can leave the player unharmed.

| Mode | Original players / 9 | Serein / 9 | What changes |
| --- | ---: | ---: | --- |
| B01 crowd | 9 | 6 | B01 street decisions |
| First draft | 5 | 6 | First crowd submission |
| Revised crowd | 7 | 6 | Selected crowd and reactive player |
| B01 inputs | 1 | 0 | Selected crowd and exact B01 buttons |
| No response | 5 | 6 | Selected crowd without its event transition |
| Uniform minds | 7 | 5 | Everyone uses opportunist temperament with the same group rules |

[All 18 matchups](results.csv) use clear frame / player HP lost. A dash means the street remained uncleared. The last column gives the event frame in the revised crowd. The switch takes effect one frame later.

Changing the temperaments flipped five results. Relative to uniform, the authored temperaments enabled three clears and prevented two. Against Elm's crowd, Elm's Vesper cleared in 647 frames with uniform minds and lost 135 HP. With authored temperaments she took no damage and left the heavy at 25 HP. Removing the event response cost the player two clears. The same response that makes a heavy dangerous can also create an opening. The records describe six scripted strategies on one street. They do not establish balance, learning or human difficulty.

## Exercise it

Use Node 24 and the matching control checkout. BOARD_CONTROL can point to another copy. The local isolated run disabled the database and scheduler. The offline page uses WebGL2. For an existing B01 build set CAST to its measured characters and B01 to the folder of enemy bodies. Otherwise build both as below.

```sh
d=research/0101/brawl-02
export CAST=/tmp/b01/cast B01=/tmp/b01
mkdir -p "$CAST" /tmp/b02
node research/0101/fighter-02/cast.mjs "$CAST"
node research/0101/brawl-01/crowd.mjs "$B01"
node "$d/trial.mjs" base "$d/ash-first.json" "$d/ash-final.json"
node "$d/check.mjs" /tmp/b02
node "$d/emit.mjs" /tmp/b02
python3 "$d/browser.py" /tmp/b02 /path/to/chromium
```

For another author, copy one draft JSON, change one decision and give its path to trial.mjs. The output includes incoming hits, double hits, HP, clear frame and group transitions. A transition row contains the first affected frame, formation name and any triggering frame. A repeated name can indicate a change in radius. Compare the same three players before revising.

For a different street use `withStreetGroups(yard, {marks,players,crowds,frames})` from brawl/brawl-plan.js. Supply a solo melee yard with one opening wave. Pass player entries `{name,fighter,play}` as in B01 and crowd entries `{name,first,final}` containing the two JSON plans. Feed the returned yard through the B01 export path. A single live plan also works via `directStreet(opening,compileStreetPlan(opening,spec))` followed by ordinary `stepStreet` calls. These are source functions and a local rehearsal script. No new MCP operation is required or registered.

- Use one member per enemy in spawn order. Hunt follows the player. Guard has a post radius of 1–6 m. Defensive waits for injury before pressing. Wary, bold, opportunist and relentless affect waiting distance in radial formations. All submitted crowds chose hunt.
- Select one or two eligible attackers. Group reassigns them at intervals of 0.25–2 s. The brawler still checks reach, recovery, facing and whether another foe has claimed the attack.
- Compose up to four stages from hold, column, line, wedge, fan-out, encircle, pincer and close. Later stages use a when object with t in seconds, dist in metres or arrived as a fraction. Optional respond uses on with down, double or loss. See the six plans for examples.
- check.mjs checks original fingerprints, exact input reproduction, replay equality, token bounds, counterfactuals, invalid plans and the saved results. browser.py checks the 108 selectable results against the native simulation, inspects the double hit and next-frame response, and exercises playback, keyboard takeover and narrow layout.

The trial uses structured game state. The agents did not play by watching pixels in real time. The browser renders the same skinned bodies and camera as B01. Bodies can overlap. The four visible fighters are one selected hero plus three enemies. The adapter assumes a known player on a held screen. It does not simulate perception, boss phases, mounts or gun crews.
