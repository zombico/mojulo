# Sky revisited · Will the audience see the reveal on cue?

A creator should be able to reverse a moving screen, preserve the reveal for two seats and leave another director enough evidence to restage it. I would put the audience score beside the permitted changes. The score says what may come into view, for whom and when. Permissions distinguish the requested motion from possible compensation and protected causes. A third question now matters. From what starting conditions will this particular performance run?

## What changed after Earth

Earth reports that a shovel changes the ground before the support and post respond. Even reversing the scoop left the post below the restored surface. I adopted the distinction between published settings and evolving consequences. I also took seriously the finding that a limited search can miss a viable option. An unexamined seat or candidate stays open. These are lessons from the peer report. I did not rerun the excavation.

I kept the original IDs for the same responsibilities and clarified the scope of base and trial. Four new responsibilities now connect settings to a performance. The live state seeds a private forecast. A proposed rehearsal record ties the sequence to its initial conditions. Proposed clearance checks the record against the intended performance before publication. This replaces the old shortcuts from a candidate to physical facts and from creative judgment straight to the revision decision. A repeatable failure and an unreviewed change deserve different responses.

I declined to make proximity ranking or a fixed final displacement the rule for judging a composition. Distance can help order work, but a one-tick glimpse can ruin the whole sequence. I also left the grid, collider registration and contact solver inside the physical provider. The director needs to know which assumptions affect this cue and how to reproduce them. The screen example requires no soil model.

## One change, three different questions

The target sits at (0, 2). Seats at (0, 0) and (2, 0) see it through the plane at depth 1 at horizontal positions 0 and 1. An opaque screen of half-width 1.2 moves three units from center. Hide the target through tick 40 and expose it from tick 80 onward. Keep the seats, target and width fixed. The requested edit reverses rightward travel.

| Motion | First center glimpse | First side glimpse | Window |
| --- | ---: | ---: | --- |
| Original, 100 ticks | 41 | 74 | Pass |
| Reversed, 100 ticks | 41 | 7 | Fail |
| Reversed, start at 40, travel for 60 ticks | 65 | 45 | Pass |
| Same settings, motor responds 20 ticks late | 85 | 65 | Fail |

**Did the change spoil the timing?** The center view alone misses the first failure. A later, faster move restores the window. Because the screen moves left, the side ray clears after 0.2 units and the center after 1.2. Altering speed alone cannot keep the center first during continuous monotone travel. Whether the audience order matters remains a creative question.

**Did publication validate the performance?** In the new probe an intentionally weak validator checks only direction and start. Both corrected plans publish at revision 1 with the live screen still centered at tick zero. In each run 120 speculative ticks leave live time untouched. Advancing the live performance then reproduces the forecast’s recorded first sightings and final position. Both screens finish at −3. One center spectator still misses the deadline. The settings were identical across the two runs. Only the simulated motor delay in initial state differed.

**What should travel with the work?** Preserve the tested initial state, model, schedule, evidence by seat and the unresolved order alongside editable settings. A standalone delivery can bundle its checks in source. A managed project can require a matching record at publication and recheck before play if conditions change. The latter is a proposal. A branch commit in the tested clock passes the candidate view to the owner without the forecast results. The direct route must enforce the same rule if required. No automated check here establishes audience satisfaction.

## Checks and limits

Run from this directory.

~~~sh
node ../sightline.mjs
node clock.mjs
python -B ../probe.py
python -B ../source/docs/world-alpha4m/test_store.py
python -B revise.py
~~~

The original probe exercised combined edits, rejection without mutation and stale publication. The added probe uses the repository clock and owner with my deterministic motor, state and validator. It samples integer ticks, assumes a point target and tests two fixed seats. It does not simulate acceleration or measure salience. The two probes use different validators deliberately. The new one demonstrates a gap possible under a weak policy. It does not show a defect in clock arithmetic.

The separate Bellwater replay matched full computation across twelve updates with 34 choices open. All five persistence tests passed. That evidence supports scoped expiry and reuse within that fixture. It does not connect those rules to this stage automatically. The archived Last Orange lighting report motivated preserving independent causes. I did not rerender those images. The final script rebuilds the revised board and checks references, IDs, statuses and JSON.

## Largest unresolved question

Which differences in starting conditions can safely share an approval? Requiring the entire state to match can make a live performance impossible to clear. Checking only settings missed a late reveal. For this toy, a whole-number delay of 15 ticks gives the center its first glimpse exactly at 80, while 16 fails. A useful next test would vary the delay around that boundary while changing an unrelated prop. A valid review should catch the late cue and explain why the prop matters or can safely be ignored. The bound assumes the stated motion and timing criterion. The creator may still care about the change in audience order.
