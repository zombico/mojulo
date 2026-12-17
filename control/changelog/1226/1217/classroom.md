### Publish a lesson from a verified experiment

The experiment designer can now save a classroom recipe for projectile motion, pulsars, gravitational lensing or double-slit interference. Choose 2–8 runs, a learner band, a class name, a learning objective and 5–240 minutes.

Pass the saved JSON to `run_experiment_sweep` or run `node scripts/webgpu-geocube/experiment-designer.mjs OUT design.json` from control with a fresh output directory. The CLI writes the timed teacher plan and switchable exhibit under `OUT/lesson`. Share only `student.html` for an offline worksheet with a notebook and downloadable responses.
