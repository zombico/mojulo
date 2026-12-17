### Compare wave interference across six slit separations

Use run_experiment_sweep with quantum-view, scenario double-slit, parameter separation (3–6.75 nm) and outcome fringeSpacing. Read observed.fringes.spacing from each saved run. The measurement uses the central peaks in sin θ.

Run `node scripts/webgpu-geocube/interference-notebook.mjs /tmp/slits` from control. The notebook compares the simulated spectrum with the 3 nm reference and exports CSV. The exhibit plays the solver frames in WebGPU or Canvas and lets the learner accumulate simulated detection angles separately.
