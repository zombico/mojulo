# After the runner

Run `node control/scripts/webgpu-geocube/bake-wake.mjs` at the repository root. Open the generated Taiji-Wake.html offline. It starts in Compare mode. The controls switch between matched shots, slow time, display horizontal velocity arrows, and replay the 11-second crossing. Space toggles playback and arrow keys step by a tenth of a second when the controls are unfocused.

## Shared disturbance

The courier follows a winding path and slows from 4.1 to 5.1 seconds, stands for one second, then accelerates again. The wake adds sideways displacement and lift near the runner. Each step interval releases two signed vortices, using the Vāyo turn formula from rupa/vayo.js and the paired strand offsets from sampleTaiji. They drift and fade over 2.5 seconds. Their relative spacing and lift change with age. The field is sampled in world space at 40 Hz. The figure and distant landscape are drawn procedurally for this experiment.

* Grass samples the disturbance at its roots. Two damped springs control deflection over the base wind.
* The vegetation debris kernel samples ambient wind plus the same wake at each leaf. Drag and settling continue after the runner leaves.
* Low mist drifts with the disturbance, then eases back toward the background layer.

Wind only shows the same seeded landscape and route, with ambient gusts, resting leaves and a background drift for the mist. Compare isolates the entire wake, including the initial push. It does not isolate the effect of chirality alone. Show flow draws ground-plane arrows for wind plus the active perturbation. The drawing uses a projected 2D canvas, with no WebGPU requirement. There is no feedback from the materials to the field. This is a standalone motion study, not a change to the default engine.

## Playback checks

Open with ?still. Use study.seek(3.35), then study.stats() for the instantaneous response. Compare against 5.95 when the runner has stopped. The statistic aloft counts simulated leaves more than 0.1 m above ground across the entire seeded field. Rewind to 3.35 to check deterministic playback. The page caches simulation states at whole seconds to speed up revisiting a time.
