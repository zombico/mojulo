# Kurotani · The Keeper at the Inn

An experimental Mojulo 4.0 handoff. Light the inn yourself, take away the carried flame, or watch the keeper finish the watch. Save at any point. A trusted recipient can open the single downloaded page offline, change the next wick inspection and pass the world on.

To give a courier a consequential choice in this same patrol, see [The Lantern Crossing](gauntlet/README.md). It also tests this authoring approach in a native Tandem world and a separate turn-based game.

## Play

From the repository root, with Python 3 and a modern browser, build either village.

```sh
python3 -B research/1228a/build.py Kurotani-1228a.html
python3 -B research/1228a/build.py Cedar.html Cedar
```

Open the file locally. It starts paused at 1.50 s, during an approach. Choose **Street + map** for simultaneous views. **Directed** adds a local vignette around the current subject. Drag to override the camera, scroll to move closer, and switch to Reed or Flint for a portrait. **Reset view** clears the display and rebuilds it. The overhead plan also works without WebGL 2. Its cone indicates viewing direction and range. The text under the controls reports actual local observations, including occlusion.

Try these three runs from the opening.

- Resume without intervening. Look for a verified lamp, a return and a rejoined patrol.
- Light the inn before the keeper arrives. Expect an early return with no second ignition. Alternatively, douse the carried flame. The post stays dark until someone supplies light.
- Choose **Jump to check** to start a fresh run at tick 240. Set **Next check** to 1.2 seconds, save and close. Open the download. The current check has 18 ticks left on its original schedule. After 30 steps, douse the bridge lamp. At tick 990 the second inspection ends, 72 ticks after ignition.

A downloaded HTML page runs code. Open files from trusted authors. [Visit](../../packages/visit) carries the game's own editable HTML and JSON. This path is independent of the native Studio archive. The branch retains the native recovery changes in a separate commit. It changes no registry version.

## What the example shares

The lamp positions, reach test, local perception, walkable path and keeper come from [03G](../pixel-to-play-03g). The two villages come from [03B](../pixel-to-play-03b). The direct path in [04C](../pixel-to-play-04c/gpu.mjs) and the [04D](../pixel-to-play-04d) scarf studies use the repository's vendored Three.js. The output embeds its license, the repository license and notices. Portraits are separate appearance controls. They never stand in for a second keeper. Flint's brim has a fixed physical adjustment at all distances.

- **One clock.** A tick is 1/60 simulated second. Inputs occur at tick boundaries. A live frame contributes up to 250 ms. Slow rendering can slow real-time play. The explicit advance command works without drawing. Hidden tabs pause. There is no always-running background process.
- **One commitment.** The patrol latches the delay at ignition. Its optional delay callback defaults to the old 0.6 s rule. The snapshot retains the approach, trail, sight times, pose inputs, checking progress, scheduled outage and a bounded event record. View choices, shader programs and screen buffers are rebuilt. This is sufficient state for these cases, with no claim of minimality.
- **Several views.** The 3D street and a separately drawn overhead map read the same state. Two perspective camera preparations are also exercised headlessly. The actual browser pair is a map and a perspective. The GPU studies remain opt-in. There is no measured hardware frame-rate claim. The attention effect is a local adaptation of the Director principle. The World Tree and Director benchmark scenes remain separate.

## Check a change

Node 24 runs the controller, real geometry and reach calculation. The Node fixture substitutes only a canvas for the unused halo texture. The browser test requires Python Playwright plus Chromium and a WebGL 2 implementation. Set CHROMIUM to an existing binary if needed. SERIAL_BROWSER=1 selects the single-process option used by the constrained test host.

```sh
node research/1228a/verify.mjs
python3 -B research/1228a/browser.py
node research/virtual-gpu-1228/check.mjs
node research/virtual-gpu-1228/merit-check.mjs
```

The controller check covers 20 interruption points per village, healthy patrol, hidden outage, early lighting, a missing flame, blocked sight, reach and two transfers. The browser checks compare event sequences before comparing complete JSON. They reverse observer order, test a late camera, reset the draw path, play through controls, and actually download and reopen two generations in new offline browsers. Time, gameplay outcomes and rendering quality need separate measurements.

For an editable example, inspect game.tpl for controls and the Visit adapter, simulation.mjs for input and time, and display.mjs for the observers. Build again after editing a source module. The inline module map in a saved visit preserves its original code. Intentional incompatible changes should use a new version or explicit migration.

## Experiment record

See [Ω 10 × The Witness](OMEGA-10.md) for the two independent handoffs, the six-game replay and the limits of a runnable example.
