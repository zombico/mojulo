# Kurotani · One village, two playable versions

[1228d](../../../docs/4.0/1228d.md) · [Research index](../README.md) · [Game Studio 01](../game-studio-01/README.md)

Which decisions can we add to an existing journey while preserving the player's earlier routes and staying within its measured scene submission budget?

## Play both versions

Run from the repository root with Node 24 and LF line endings. Choose a new output directory. The builder uses the repository's Three.js modules and refuses to overwrite an existing game.

```sh
node research/1228d/kurotani/build.mjs ./kurotani-play
```

Open either HTML file in a desktop browser with WebGL 2. Begin a new journey in each game. Keep saved visits with the version that made them.

- **Game Studio 02 · Kurotani-The-Last-Bell.html**. From the south road, pass the toll and visit Nao at the inn. Learn Echo. Take the garden and river chimes in either order, climb the shrine steps, ring the bell and return home.
- **Game Studio 03 · Kurotani-Village-Beyond-the-Gate.html**. At the river chime, continue east to Lantern Ward. Find Mika in the south. Bring the coil northwest to Toma's winch to open the upper crossing and watch the porters leave. Or head east to Sumi's forge for protection against the Heron. The ward absorbs the first damaging hit and opens a counter. You can also walk away. Both original paths still work.

Use WASD to walk, drag or use arrows to turn, E to interact, F for Echo, Shift for quiet movement and H for tea. Tap K to parry, hold K to guard, Space to step and J to cut. G points along the current route. In Lantern Ward it follows the local errand. Cross back to resume the main journey. M opens the map and Save Visit.

## What survives the turn

The winch changes collision and records the departure tick. Each of three porters can be placed from that tick and the current clock after reopening a visit. The forge leaves the crossing closed and changes combat instead. Both spend the same coil. The old chimes remain useful whichever way the player comes home.

The [crowd](ward/ward.js) has 27 scheduled residents. Visible instances share two bodies and a shadow layer. Walkers are passable and may overlap. Their schedules do not model autonomous decisions. [Scene construction](ward/slate.js), [quest state](ward/chapter.js) and [combat](ward/fight.js) own different consequences of the same choice.

[Rendering](ward/gas.js) batches fixed parts within movable groups. Seventy lights are baked into two channels of a single 160 × 160 texture. An optional WebGPU compute dispatch and one startup readback feed the WebGL 2 renderer. With no adapter, the CPU computes the field. Ringing the bell selects the other channel. The Virtual GPU question here is which work needs to wake when the world changes.

## Evidence

| Measure | Last Bell | Village Beyond the Gate |
| --- | ---: | ---: |
| Reachable 10 cm grid samples with the upper crossing closed | 59,591 | 79,106 |
| Reachable samples after opening the upper crossing | unavailable | 79,648 |
| Offline HTML bytes | 1,167,910 | 1,198,449 |
| Scene draws across five matched poses | 1,462 | 861 |
| Triangles submitted across those poses | 1,719,830 | 1,556,200 |

Reachability is a four-neighbour flood from the origin using each game's wall test. These point counts measure connected ground in the sampled states. They say little about whether a player will find a destination. The input replay separately walks the routes.

[Recorded poses](measurements.json) cover the south road, river crossing, final duel, inn and steps. Each pair is one first draw at 848 × 477, with 477 of 1,590 contact tiles active. Each entry gives scene draws and triangles before full-screen post-processing. The recorded comparison used CPU lighting for the expanded build. The market and upper crossing lack an equivalent original camera and are excluded. Some geometry was simplified. Evaluate visual quality separately.

The expanded release costs 2.6% more bytes. The matched sums fell 41.1% and 9.5% respectively. These observations leave startup cost, memory, frame time, energy, authoring cost and quality on a player's device open.

## Repeat the checks

```sh
node research/1228d/kurotani/verify.mjs
# Optional, with Python Playwright and Chromium installed
python3 research/1228d/kurotani/browser.py
```

The focused 1228d check runs the Node test. It hashes both offline builds against the original releases, constructs the levels with a stub canvas for glow, exercises the CPU lighting path, compares selected poses and decisions, and checks both endings of the errand. It samples each porter's route for 1,601 ticks after restoring serialized state. It checks the totals in the saved record. No new pixels are drawn by Node.

The optional browser check drives the same [inputs](replay.mjs), prints live counts beside each reference, checks that neither five-view total rises over the original, then exports and reopens a visit during the crossing. Use WEBGPU=1 to request Chromium's software adapter. Check the printed lighting path for the result. LOCAL_CHROME can point to an existing Chromium executable. Browser and driver versions can affect the counts.

Only source is tracked. The two releases share unchanged modules in [shared](shared/). The remaining differences stay alongside each release so that both measurements refer to recoverable games.
