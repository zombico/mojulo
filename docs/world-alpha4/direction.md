# The last three embers

I wanted one light to feel like an invitation out of a shop door, with two
smaller lights that seem to have followed it outside. Hearth, the honey
coloured one, normally holds attention. Pip flies low beside it. Reed has
the colour of mist and ventures out first. On a turn, Hearth yields some
of its brightness to Reed. You can see the bend between them. When the
walk ends the two little ones go out and Hearth keeps a small glow.

## How I split the work

* **Footsteps.** Measure horizontal distance along the ordered walk.
  Climbing a single riser should lift the family without also jerking it
  forward. Look up points by this distance, so irregular sampling and
  revisiting the same place work. Absolute time controls only a small
  vertical flutter and breathing light. The family waits even if the
  viewer pauses indefinitely.
* **Blocking.** Give each sibling a different lead, height, sway and
  pace. The two warm lights sit on opposite sides of the route. The
  scout seldom gets more than five metres ahead, even in clear air.
  Shorter sight distances draw all three in. Follow the deck and steps
  underfoot rather than spanning distant points with a straight chord.
  This assumes the supplied walk stays out of the gorge.
* **Stone and timber.** Index nearby triangles in horizontal cells.
  Test short rays from the walk out to each proposed perch and pull
  obstructed perches inward. Separately probe the visitor's view at
  three heights. Feather obstruction and motion over neighbouring
  distances, so the points can disappear behind posts without snapping
  to new places. Compile this work once on a roughly 6.5 cm lattice.
* **Attention.** Compare the incoming and outgoing horizontal headings
  ahead of the visitor to conduct the change of brightness. Using the
  vertical component here made individual stair edges flicker in my
  first test. The last fade and mist falloff are continuous too.

## Checks and limits

Run `node selftest.mjs`. On 1,958 live samples at 1.8 horizontal m/s,
at least one point above intensity 0.12 was in range and unobstructed at
every sample. All three passed at 1,873 samples with 9 m mist and 1,860
with 5 m mist. Peak individual speeds were 3.70 and 3.50 m/s respectively.
At fixed progress displacement is bounded by 12.6 cm at any two times.
The test also checks record shape, replay, identity and a synthetic wall.

These are point visibility checks using the same intersection routine,
without camera heading or a rendered view. Smoothing and flutter can
carry a lit point behind an edge (9 individual instances at 9 m, 21 at
5 m). The scene still needs normal depth testing. I assume walkable head
clearance and a continuous, densely sampled route. No separate tower
trigger or gorge polygon is assumed. Restraint comes from the small
local reach and the path itself. A route that doubles back tightly can
show the scout across the bend if no surface stands between them.
