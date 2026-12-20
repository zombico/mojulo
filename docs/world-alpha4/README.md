# Alpha 4 · First mist

Can a fresh intelligence turn a conceptual commission into a working behavior
without a task solver? This first pilot tests an escort through Bellwater.
One independent submission produced a functioning guide. Its success on
navigation does not establish a preference for the three-character treatment.

## Division of work

The study author chose the [brief](brief.txt), a five-point medium and a
[frame interface](interface.txt), exposed the existing S19 walk and physical
surfaces, and set the [audit protocol](protocol.md) before generation.
The visitor route was supplied. The director did not have to find a path.
The session started without parent conversation, under instructions restricting
file access in a shared workspace. The protocol was withheld by instruction,
without a filesystem sandbox. The session could run its own tests and revise
before delivering one submission. No audit feedback was given.

The fresh director submitted [the behavior](director.mjs), [design notes](direction.md)
and [self-tests](selftest.mjs). All three files are preserved as returned.
It chose its own characters, the number of lights, color, spacing, motion,
occlusion tests, local surface index, sampling and fades. It compiled tracks
at roughly 6.5 cm intervals and used distance for forward progress and time
for flutter. The farther scout brightens at bends. This separates movement
from ongoing animation without an LLM call per frame.

It did not choose the optional generic workgroup, memory or GPU modules.
This is evidence for independent decomposition and custom solver construction
on an existing world. Autonomous mapping to the Alpha 3 execution stack
remains untested. No claim of generality from a single run.

The study author supplied the independent evaluator and the WebGL playback,
including the camera, fog, palette, point lighting and controls. The viewer
plays interpolated recordings. Changing guide preserves time. Jump to stop
and press Play to see the six-second wait. Map view shows the spatial layout.
The visual mesh includes details outside the physical model. Live controls
for free navigation and head orientation are outside this pilot.

## Independent observations

The [audit](audit.mjs) uses its own 2 m spatial grid and triangle intersections.
A sample needs at least one unobstructed bright point in range, in the forward
cone. Turns count samples, not unique corners. All comparisons use identical
walking inputs. The single moving light was added as a supplementary control
after the protocol was written. It sits two metres ahead at eye height.

| Journey | Five fixed | Single moving | Three embers | Embers at turns |
|---|---:|---:|---:|---:|
| Outward, 9 m | 279/525 | 525/525 | 525/525 | 78/78 |
| Reversed, 6 m | 195/525 | 525/525 | 525/525 | 77/77 |
| Coarser path, 5 m | 163/524 | 524/524 | 524/524 | 75/75 |

Fixed lights left gaps of 9.3, 11.6 and 12.2 seconds respectively.
Neither moving treatment left a scored gap. The final two metres are
excluded and pause frames are included. Frames are highly correlated.
Mean active embers across the full journeys were 2.94, 2.95 and 2.94.
Maximum movement per 0.1 s sample was 0.357, 0.304 and 0.377 m respectively.
All three IDs persisted through the pause with at most 7.4 cm of displacement
between its endpoints. The director independently tested 5 m mist, so the
unseen change in the third journey is the coarser sampling.

The early-arrival check flagged 43, 0 and 35 visible light-samples within
three horizontal metres of the endpoint before the final 12 m of travel.
The single moving point produced 12, 0 and 12. These counts include multiple
lights per frame and the path folds near the stairs. Proximity alone cannot
tell us if the tower was revealed too soon. The director used local reach
and no landmark visibility trigger. Darkness outside the path and the feeling
of companionship remain qualitative judgments.

## Replay

From the repository root with Node 24, write the generated files in scratch.

```sh
src="$PWD/docs/world-alpha4"
cd "$(mktemp -d)"
node "$src/selftest.mjs"
node "$src/audit.mjs"
node "$src/export.mjs"
```

Open Bellwater-Night.html locally. No package install or network is needed.
The portable viewer falls back to the route map if WebGL 2 is unavailable.
