# Fountain study · Taiji × Vāyo

From the repository root run `node control/scripts/webgpu-geocube/bake-fountain.mjs` and open the adjacent Taiji-Fountain.html. The generated page is self-contained. Drag either panel to change the shared viewing angle. High view and Trace currents make it easier to compare the two paths. Reverse changes the right-hand circulation. Twist at zero should make the canvases identical.

## What the comparison holds fixed

Both panels reuse one plazaFountain call with live hydraulics and the default plaza pump. The station geometry, discharge, twelve spill profiles, gravity, flight times, base mist, camera and pseudorandom samples are shared. The renderer and dusk backdrop are specific to this experiment. The left panel shows the unmodified hydraulic trajectories with illustrative spray and foam. It is not a capture from the game renderer.

## What changes

The two strand samples from sampleTaiji displace the riser and spill tracers. turnTable measures the difference in angle between a Vāyo tracer with and without swirl at the same age in a water envelope. The study uses the horizontal component of the smoke tracer rule as a vortex probe, ignoring its vertical rise. Those tables control the winding of the falling sheets, the central jet and the two directions in the pool. Rings and foam sample the earlier landing angle based on their age. The original airborne mist uses vayoPoints directly with an extra signed swirl on the right.

The added horizontal motion is prescribed for visual study. It has no feedback into pump power, no collisions between sheets and no solved momentum transfer in the basin. The colour overlay labels the two local tracer groups at each stage. It does not track individual molecules through the pump. This pass uses Canvas 2D with a software depth buffer. It makes no GPU performance claims.

## Check

Open with ?still and call study.seek(1.25) in the browser console. At Twist 0 compare the two canvas pixel buffers, including in High view with Trace currents enabled. At Twist 100, pressing Reverse twice should restore the frame, with no change to the left panel on either press.
