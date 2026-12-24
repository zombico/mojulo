# Bell Diver integration

Use game.js as a plain script. init(seed=1) creates a state, tick(s,p) advances it by one 60 Hz frame in place. view(s) gives the same state by reference, so use it read-only. demo(s,f) is a feedback controller that returns a fresh input. Feed it the current state before each tick. Seed is recorded, the course and timers are fixed. Call init to restart. Terminal states freeze. No dependencies, renderer or kernel imports.

World metres. Y up, yaw in radians measured from +Z towards +X. Hero feet at x,y,z. The lab's own axes and button mask are deliberately outside the interface. Pass normalized lx,ly in world +X,+Z. Camera wrapper owns rx,ry. Auto-facing tracks the current bell. Buttons a,b,x,y are booleans with edge detection and eight simulation frames of queue. Press again for each new action.

* Sidestep red after it fires. Shots keep the vector to your chest at release.
* B catches gold within 1.95 m of your chest for 12 frames. Press as the shot approaches, about 2.7 m out. A failed catch costs 17 recovery frames. Hold still while the gold note approaches.
* X strikes on frame 5. Tap just before arriving or at the bell. Tap once per cut, around 0.4 seconds apart. Each successful strike arrests falling. Bells take 1, 2 and 3 hits.
* A jumps on deck. Airborne it spends 50/100 for an upward impulse. Jet twice when the third bell climbs after its second hit, then X. Y plunges onto the deck for immediate air recharge with 14 frames of landing lag.

s.status is play, won or lost. s.stage counts silenced bells and indexes the checkpoint deck. s.target indexes bells, clamped after victory. Each deck has x,y,z,r with y at top. Each floating bell has x,y,z at centre, id, hp, wind remaining, cd to wind, next shot colour. Only target fires. Shots carry kind gold/red, world velocity in m/s and life in steps. Hero hp max 5, air max 100, mode, t elapsed, ground, inv remaining and rideLen when riding. fx carry kind, position and remaining life from 24. s.stop freezes motion and effects, input still buffers. Frame counts all steps. s.hint provides brief contextual prompts, with no key labels. Counters hits, damage and catches track cumulative totals.

## Checks from Node

Two seed-17 demo runs matched byte for byte. The seed-21 route won on step 1021, 6 hits, 3 catches, 0 damage. Removing all stick input still won at 1027 but took 2 hits. Suppressing strikes during the first catch won at 1186 with 4 catches. Idle and held B both lost at 849 with no catches. Running forward with a single jump at frame 50 incurred a fall at step 111. Thirty pseudo-random input trials kept hero coordinates finite and air within bounds.

## Boundaries

This is a short timing course. There are no moving enemies, branching routes, persistent upgrades, audio or animation assets. The deck rims are one-way landing surfaces, bells are non-solid and attacks are proximity tests. Air jets can extend traversal and the bell can be struck without a reversal if reached independently. The shot hints check proximity and colour, so a passing red may still prompt a dodge. The assisted return arc, timer-driven contact and authored vertical bell shifts are discrete rules. The demo is a state-aware optimal example for the fixed opening, without general navigation or recovery from arbitrary starting positions.
