# Mojulo · Game Payload 01–25
## Consolidation ledger · 23 December 2026

The baseline is the 14 named templates in the saved 1223-consolidated action lab. A direct probe runs a named card through the kernel. A study using a new body or ruleset supports a design principle. Neither establishes that the corresponding full game, room, controller and export work together. Other project branches are outside this count.

**4 repeated + 3 narrow + 7 inventory only.** No end-to-end title certification in this series. Grande Trash Panda is a separate application target.

## Per-game handoff

The rightmost column proposes new work. The middle column records what the series supports.

| Rail | Evidence to keep | Smallest useful next scene |
|---|---|---|
| Fallen Angel | Lock / facing, jumps, reversal, stopping, groundfall and action timing. Turns to face in 3 ticks, clears forward motion in 9. | Launch a target, vary the second air hit by a beat, then land. Check pursuit, cancel and first legal ground action. |
| Fable of Artesia | Same movement and facing family. Faces in 5 ticks, clears forward motion in 16. | Lock across a ledge, side-hop, drop and reorient. Check the shield and the first visible threat after the camera turns. |
| Ebon Spirits | Same movement and facing family. Faces in 8 ticks, clears forward motion in 40. | A heavy swing into a delayed second threat. Branch to guard, roll or commit. Verify stamina and recovery against actual contact. |
| Mech Battle Kai | Jump, boost, reversal, braking, gait phase, landing. Faces in 27 ticks, clears forward motion in 48. Generic melee probe found no paired result. | Boost across a firing line, intercept, then land under pressure. Vary reserve and bearing. Test its native weapons and camera. |
| Vigilante Justice | Lock / guard result in 01. No equivalent full body comparison in 11. | Rooftop glide, landing and immediate target change. Repeat the 11 measurements for comparison. |
| Galaxy Boy | Dash carry, jump cut, landing bands and shifted course probes. Removing carry eliminates the far option. Disabling early release eliminates the short option on the baseline layout. | Chain wall contact, dash-jump, directional fire and landing. Keep a dedicated side-view rail. |
| Jumping Giuseppe | Jump height, release and landing-distance samples. | Test a wall rebound, stomp and ground pound across two platform heights. |
| Cogs of Combat | Inventory only | Shoulder view at a cover corner. Separate camera clearance from muzzle clearance. |
| Infinity Crisis | Inventory only | Jet above a target and reacquire while falling. Separate aim from travel. |
| Conscription · Contemporary Combat | Inventory only | Sprint around a corner into a reload decision. Test exposure, sight recovery and ammunition. |
| Steel Serpents | Inventory only | Move behind a patrol under overhead occlusion. Compare being seen, being heard and losing pursuit. |
| Isekai Party | Inventory only | Retarget while crossing an ally in isometric view. Preserve the intended party action. |
| Mojulo Fighter | Inventory only | Cross sides during an attack. Check facing, buffered inputs, block direction and recovery. |
| Commuter Rail Runner | Inventory only | Present two successive lane hazards. Move the first cue and identify the last viable lane change. |
| Grande Trash Panda · outside 14 | Recurring design example. No native Panda run established here. | Fence to bin with a bag, a porch light and a dog. Move the bin to separate learned braking from memorized timing. |

## What to consolidate together

| Studies | Reusable evidence | Keep separate |
|---|---|---|
| 01 and preliminary jumps | Named-card fixtures, duplicate inputs, facing controls, failed searches, jump trajectories | Synthetic yaw and the generic dummy are lab assumptions. |
| 02–05 | Input allocation, constrained sight, tracking, attention and switching | Independent prototypes. No universal lock or mandatory camera behavior. |
| 06–10 | Rail decomposition, fresh composition, selective inheritance, interruption and repair | Keep the design brief separate from examples and the evaluator. Recovery remains the player’s decision. |
| 11–15 | Body measurements, pose support, currents and collapsing ground | 11 uses the four named cards. 12–15 explore new bodies. The visual foot solver does not constrain gameplay. |
| 16–21 | Shared opponent, input delay, distance, guard, stored movement, replay and branching | Hawser, Shorebird and Split Cane are invented bodies. Pilot success cannot certify a rail or player enjoyment. |
| 22 | Silent environments, marker placement and transfer | The search agents cannot interpret paint. Human learning remains unmeasured. |
| 23–25 | World Tree lineage, elapsed practice, withheld rules, replay from shared states | Small turn-based worlds. Preserve history and alternative outcomes independently from renderer and controller code. |

## Recommended merge order

1. Pin the named card source, clock, action vocabulary, recorded inputs, state traces and failed probes. Keep 01, 06 and 11 as the comparison baseline. Retain the initial jump probes separately.
2. Add one native encounter per repeatedly sampled game before extending a shared combat abstraction. Start with the mech as the strongest boundary case. Bring Vigilante Justice through the movement comparison before assigning it to the same family.
3. Keep side-view movement, automatic-facing fighters, shoulder shooting, first-person aim, overhead stealth, isometric party control and lane running as distinct adapters. Reuse the replay contract where it fits.
4. Carry 23–25 as world-generation research. Store a real decision fork for each critical mechanic. In 25 four games matched the observed passage and only one reproduced the extra step. Keep the unseen branch in the evaluator.
5. Use a real room, actual controller, moving camera, visible cue, first legal response, and exported replay as the proposed integration check. Record human feedback separately.

## Evidence index

- The repository’s control/lib/graph/gameworld/feel cards.js and kernel.js contain the source inventory. In study01, probe.mjs and launch.mjs produce results.json and recast.json. payload.mjs produces plays.json, facing.json and angles.json. All five outputs matched byte for byte on the coverage rerun.
- Game-Payload-01.md records the stationary hook, tested angles, lock controls and the mech exception. The four matching cards here include Vigilante Justice. The four compared in 06 and 11 include Mech Battle Kai in its place.
- study06/rails.mjs and transfer.mjs separate direct movement from parameter substitutions in Bell Diver. study11/measure.mjs and measurements.json record the shared 60 Hz body comparison.
- The suite regenerates experimental data in temporary directories. Presentation files and browser trials are outside this package. Game Payload 26 was proposed and is outside this ledger.
