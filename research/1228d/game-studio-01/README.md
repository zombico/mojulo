# 1228d × Game Studio 01 × The Architecture of Adventure

**Start with a decision the player should get to make. Work out how much of the world has to exist for that decision to be real.** A director can then change the city, move the last train, alter a guard's view or raise one wall. Each move deserves a look at the journey it changes.

This survey compares [Mojulo 3.3.0 source](https://github.com/zombico/mojulo/tree/33bfcca60649096c29784ab57d3e294a92470556) with [1228d before this study](https://github.com/zombico/mojulo/tree/cba31c46d902dec3d18d7b402e7ae0b8d0afacfc). It includes a new, bounded design experiment. No changes to the published CLI, game rules, editor or renderer.

## Last Train North

From the repository root with Node 24, choose a new output filename.

```sh
node research/1228d/game-studio-01/verify.mjs Last-Train-North.html
```

Open the offline page. The player wants to get from the waterfront to the station unseen before the train leaves. Start at seven minutes. Lower the checkpoint wall, then change the deadline. The question is how many approaches can fail independently. Two paths that both rely on the same intermediate district count as one alternative to a route elsewhere.

| Time allowed | 1.05 m cover | 0.75 m cover | 0.45 m or none |
|---|---|---|---|
| 4:30 | Checkpoint | None | None |
| 7:00 | Checkpoint and east | Checkpoint and east | East only |
| 8:10 | All three | All three | East and west |

At 4:30 the wall decides whether the mission can be finished. At 7:00 the same 30 cm change from 1.05 m to 0.75 m changes the player's posture without removing a route. A further 30 cm turns the city into a single viable approach. The skyline, streets and quest graph are identical throughout.

**What ran.** The [3.3 city and quest reader](../../../control/lib/graph/qow/qow.js) generated Lakeshore, seed 2, with 16 regions, 176 blocks and 24 portals. All six open-world checks passed with the station and market quests. The [stealth search](../../../control/lib/graph/gameworld/stealth-routes.js) found the direct approach exposed at 1.25 seconds. The unseen crossing took 10.5 seconds crouching behind the high wall and 16.5 seconds crawling behind the lower one. No hidden way was found with 0.45 m or no cover within the 60-second search. The 1228d replay re-runs the four searches, checks visibility along the returned paths and compares them with 3.3.

**What this study supplied.** [The proposed mission](routes.mjs) uses straight-line distances from region centres through real portal coordinates at 4 m/s. It inserts a separate [guard lane](checkpoint.mjs) on B2–B3 with the guard facing arrivals from either direction. Its crossing time is additional. Other links are safe. Waiting cannot help against this stationary guard. There is no street-level collision, vehicle traffic, stamina or train simulation. The map is a design instrument. The lane and city were never fused into a playable scene.

[The replay](verify.mjs) enumerates all 112 simple paths from B1 to B4. For every whole-second deadline from 240 through 510, [resourceMargin](../../../world/level/motion.mjs) decides which arrive in time, including equality. A search over sets of paths with disjoint interior regions checks whether the three illustrated routes achieve the maximum count. They do in all 1,084 combinations. Three is an upper bound because B1 has three exits. Counts describe independent opportunities under these rules. They cannot tell us if a player will discover or enjoy them.

## What the studio already knew

The first column names an intention. The next two separate executable behaviour from the evidence that supports it. The last column proposes the smallest useful continuation for 4.0. Paths point to the current tree. The source pin above owns the older behaviour.

| Intention | What 3.3 could make | How far the check reaches | What to carry into 4.0 |
|---|---|---|---|
| Give a campaign direction | [Main quest](../../../control/lib/graph/gameworld/main-quest-lay.js) assigns beats to places. [Flow](../../../control/lib/graph/gameworld/game-flow.js) orders screens, scenes and levels. | The [plan](../../../control/lib/graph/gameworld/level-plan.js) catches missing combatants and unwinnable empty clears. It records goals that its walker cannot judge. | Follow the player's task from one place to the next. Keep an untested step visible. |
| Draw the player inward | [Walled-core dungeon](../../../control/lib/graph/wcd/wcd.js) describes nested spaces, gates and a critical path. | Advisory depth, access, layer contrast and transit checks. A two-way shortcut can bypass progression. An unnamed look leaves contrast unread. | Test actual entry with and without the prerequisite, then test the earned exit. |
| Make exploration pay | [Castle](../../../control/lib/graph/gameworld/metroidvania/castle.js) joins regions with powers, bosses and shortcuts. | [Solve](../../../control/lib/graph/gameworld/metroidvania/solve.js) revisits earlier rooms after acquisition and measures the return. It models inventory and graph reach. | Keep the return journey and the order of discoveries when changing geometry. Verify player movement separately. |
| Leave room to wander | [GeoCity](../../../control/lib/graph/geocity/design.js) builds districts and portals. [Quest open world](../../../control/lib/graph/qow/qow.js) connects quests, optional locks and landmarks. | Removing a region tests dependence on a chokepoint. Landmark reach uses distance and height. The stream check counts neighbourhood blocks. Neither proves actual visibility or frame cost. | Check a route under current time, knowledge, sightlines and ability. Ask if the alternate path shares its failure point. |
| Teach the body before testing it | [Reach](../../../control/lib/graph/gameworld/feel/reach.js) steps the movement rules. [Course](../../../control/lib/graph/gameworld/course.js) sizes gaps. [First level](../../../control/lib/graph/gameworld/first-level.js) sequences basic movement, first foe, advanced moves and combined challenge. | Arc measurements and course tests expose a gap the changed body can no longer clear. A bot's success cannot establish that a newcomer learned the move. | Revisit affected landings when feel changes. Preserve which move each gap teaches. |
| Make the next decision visible in time | [Course view](../../../control/lib/graph/gameworld/course-view.js) frames approaching hazards. [Rolling course](../../../control/lib/graph/gameworld/roll-course.js) relates pace, reaction time and recovery to obstacle placement. | Projection and simulated runs exercise specified cameras and reactions. | Combine the [keeper](../../1228a/gauntlet/README.md) cue and commitment windows with a second camera. Allow time to investigate. |
| Give danger more than one answer | [Stealth](../../../control/lib/graph/gameworld/stealth-routes.js) searches posture, exposure and waiting. [Playthrough](../../../control/lib/graph/gameworld/playthrough.js) exercises supported fights. | A safe detour can exist in search yet cost the last train. Scripted combat covers a subset of a human's moves. | Score the whole objective after a local success. Keep the direct failure available for comparison. |
| Let a director revise the whole | [Chapters](../../../control/lib/graph/gameworld/chapters.js) connect changes to departments. [Goalposts](../../../control/lib/graph/gameworld/goalposts.js) surface missing decisions. | Authoring progress and the player's ability to win are separate observations. | Pair the editable plan with a [revision](../../../world/level/README.md) and a way to resume the affected moment. A creator can start with one change. |

## Three revealing edits

1. **A door can undo a fortress.** Pier → yard → vault takes two gated doors. An ungated pier → vault edge triggers the gated warning. Declare the *same two-way door* vault → pier and all seven advisory checks pass, although the reader still finds the direct path in. Its path search respects both directions but its gate test examines the declared inward direction. Marking the return one-way restores the longer route. This is a recipe counterexample, not a claim about a shipped barrier. The separate question for a creator is whether the shortcut should be earned.
2. **An ability determines how large a castle is.** The three-part castle solver reached 64 of 64 rooms, with 141 cells on the way in and 51 on the return. Move the second leap behind its own requirement and only six rooms are reachable. The layout still contains 64. This reproduces the intervention in the existing castle tests.
3. **Changing the hero can redesign the course.** On two measured movement cards with an air jump, running reach was 3.5364 and 7.1229 m. Two basic 120 m plans both passed for their own bodies. Giving the longer course to the shorter jumper failed three of four gaps. In the other direction all passed. Whether the easier course still teaches the intended lesson remains an artistic question.

## How much survived in d?

Fourteen of seventeen sampled modules were byte-identical. [The inventory](sources.tsv) records every comparison. The three changed files deserve separate attention. The dungeon reader can identify one logical level across separately built pages. Chapters recognize more authoring paths including campaign and movement. The Warlords recipe changes the Survey frame and shortens three scans from 15 to 10 seconds. Both campaign sources list Survey, Escort, Bloomquarry and Prospect. Shared code on disk establishes availability. It does not establish that the new Studio calls it.

For example, [The Survey's preparation](../../1228b/src/prepare.mjs) reads the pilot and Cole from the campaign and builds Rhino from the frame library. The [live mission](../../1228b/src/mission.mjs) supplies its own masts, phases and destinations. The [revision tool](../../1228b/README.md) exposes selected timing, combat, text, speed and detail choices. Moving a district in a 3.3 plan does not automatically move a Survey objective. The connection to recover is the director's ability to change a route and observe what else must change.

**Game Studio 02 proposal.** Give the creator a live choice between a short watched crossing and a long clear route. Move the warning until the detour is still physically open but too late to choose. Let a fresh director recover two fair approaches while preserving the destination, the patrol and the ability to resume a saved crossing. They can move the warning, reshape the ground, change the journey or discover another solution. Include an already sufficient version. Check both approaches, an uninformed first arrival, the actual view, a changed body and a resumed Visit. Let the creator judge whether the choice is interesting.

## Evidence and boundaries

[Rebuild the source observations](harvest.mjs) from a separate checkout of the pinned 3.3 revision above, with its control dependencies installed. Run from the 1228d checkout. No network or new model calls are required for the checks. Only use trusted source trees.

```sh
lab=research/1228d/game-studio-01
node "$lab/harvest.mjs" ../mojulo-33
python3 "$lab/audit.py" ../mojulo-33 | diff - "$lab/sources.tsv"
node "$lab/verify.mjs"
node research/1228a/gauntlet/verify.mjs
```

Harvest compares its outputs with [the retained observations](study.json). A second argument writes a separate new file instead. The fast 1228d verification needs no other checkout or package installation. It checks retained results and replays the lane and route searches. It does not regenerate the city or castle. The separate keeper and Tandem check passed on the pinned 1228d source, including 1,516 departures, load and trust changes, and a restored crossing.

**Source checks.** On Node 24.24.0 and Vitest 4.1.6, [225 unique test cases in 20 files](tests.tsv) passed in the pinned 3.3 source. The files are relative to control/lib/graph. They cover selected capabilities and do not represent total coverage. We ran serial batches with the repository setup, native module loading, the control alias resolved and no browser audits. The ordinary combined run exhausted available resources. The additional geocity/play-clear.test.js worker exited before completing. Separate attempts to generate the district for its road-clearance assertions also terminated under memory pressure. We make no claim about the absence of props blocking roads. The successful GeoCity tests concern the plan. Browser checks of the new route instrument used offline Chromium at 1200 and 384 pixels wide.

To repeat the selected tests on a host with the normal 3.3 development dependencies, use the repository's Vitest settings in control and pass the file list below. Split into smaller groups if needed. The independent source probes above are separate from test counts.

```sh
# From 1228d, with a sibling 3.3 checkout
list=$(awk '$1!="total" {print "lib/graph/" $1}' "$lab/tests.tsv")
(cd ../mojulo-33/control && node node_modules/vitest/vitest.mjs run --maxWorkers=1 $list)
```
