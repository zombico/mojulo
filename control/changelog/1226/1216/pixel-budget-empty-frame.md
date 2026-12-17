### A game page no longer shows an empty frame when its pixel density steps

A page played live holds its pixel density to the frame's time: a second of slow frames takes it down a quarter, a few seconds of quick ones give it back. The change was made after the frame had been drawn. Changing the density resizes the canvas, which empties it, so the page showed one empty frame (its background, nothing of the world) each time the density moved. The budget's verdict is now taken at a frame's start, before the draw, and the frame the density changes on is drawn at the new density.

Seen first as a test that failed now and then on a slow runner: the side map's explosion read from a screenshot, which sometimes caught the empty frame and read no round in it. Checked in headless Chrome with slow frames forced: before, the canvas was empty on the frame the density stepped; after, it is drawn.

**Changed**

- `scene-three.js`: `__budget(t)` is called before the frame's render in the page's loop, not after it.
- `pixel-budget.test.js`: the budget's call comes before the draw, and there is one call.
- `shot-light.live.test.js`: a frame with no round in it fails saying so, where it threw on a missing law.
- `emit-channels.char.test.js`: the fixtures played live that carry the budget re-pinned; the call moved in each, and its comment.
- `hijack-city.test.js`: the test that reads the district's stage manifest (two whole stages built) has a 240 s ceiling, up from 90 s. It took about 40 s on a CI shard and 93 s on a loaded one, and timed out there twice.
