# Sky · Who gets to see it first?

A creator should be able to reverse the motion of a screen, keep a reveal on cue for the audience and leave another director enough evidence to change the timing tomorrow. I would give the creator two things to edit side by side. An audience score describes how attention should move through the work. A list of allowed changes describes which causes the director may alter to achieve it. Either can change while the other stays fixed.

## How to read the board

Start at the brief. The score guides both staging and the choice of where to look. Those two paths meet again at review. One comparison asks whether the intended subject wins attention at the right moment. The other asks what else changed. A convincing picture can fail the second test. A technically clean edit can fail the first. The creator can ask for another view or reject the staging. A publication decision belongs to a specific combined rehearsal, so changing even one input may invalidate the decision.

The longer loop runs through delivery. A successor should be able to name the reason for a protection, distinguish a preference from a prohibition and discover what nobody judged. A standalone work can carry the score, controls and editable choices in its source. The revision machinery on this board describes the managed route. The two routes need no common project format.

These are dependencies, some across successive edits. The board concentrates on composition and leaves scheduling, storage and execution placement open. The observed active rules and revision owner come from separate implementations. Connecting them to artistic judgment is a proposal.

## A two-seat rehearsal

In this invented miniature, the subject is a point at (0, 2). Two spectators sit at (0, 0) and (2, 0). Their sightlines cross the screen plane at horizontal positions 0 and 1. A screen of half-width 1.2 slides from the origin to the right by three units over 100 ticks. Its edge counts as opaque. Keep the subject hidden through tick 40 and visible from tick 80 onward in both seats. Reverse the slide. Keep the audience, subject and screen width fixed.

| Rehearsal | First visible from center | First visible from side | Outcome |
| --- | ---: | ---: | --- |
| Original | 41 | 74 | Within window |
| Reverse only | 41 | 7 | Rejected |
| Reverse and start at 40, still finish at 100 | 65 | 45 | Within window |

The original and failed versions agree from the center for every tick. Even from the side, opening and closing frames agree on visibility. A second view alone would be inadequate without the intermediate beats.

The correction costs a faster slide and gives the side seat the first glimpse. If the center must lead, changing speed alone cannot solve this with a monotone leftward slide. The side ray clears after 0.2 units of travel and the center after 1.2. The director must decide whether to relax the order or reopen the staging. No instruction here protects the order. I would flag that difference without silently inventing a prohibition. The passing revision in the probe records a mechanical decision only.

## What I checked

Run the following beside this file with Node 24 and Python 3. No install is needed.

~~~sh
node sightline.mjs
python -B probe.py
python -B source/docs/world-alpha4m/test_store.py
~~~

The first probe uses the checkout’s actual world owner with my own sightline validator. It checked rejection without state change, combined publication at revision 1 and rejection of a stale writer. The validator samples 101 instants. It models neither visual salience nor continuous performance, finite subjects, acceleration or human response.

The Python probe compared all twelve Bellwater updates in memory against full replay. At revision 7 the escort expired while the welcome and mist remained. Twelve outputs changed with twelve cache hits. At revision 8 the welcome expired under mist and fifteen evaluations were needed. Restoring a saved look would risk undoing the weather. At revision 10 a new welcome reused eighty results. The final state matched replay with 34 choices still open. All five upstream persistence tests passed. The reference shares ranking code, so agreement tests selective execution within this fixture.

The archived Last Orange report inspired the separation of mechanism and protected causes. Both reversals changed fully open lighting. The brief left pixel equality unspecified, and moving hardware may justify some differences. I read the report without rerendering it. A useful successor test would give only the editable rehearsal and notes to a fresh director, ask for a slower reveal and see whether they recover the two seats, the window and the undecided order. That handoff remains untested.
