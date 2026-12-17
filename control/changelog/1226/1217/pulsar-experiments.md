### Run pulsar inclination experiments

Sweep 2–12 observer angles with run_experiment_sweep and read the alignment curve back through get_exhibit. The geometry tier reports phase in degrees and dimensionless alignment. The notebook example gathers the runs and their chart, verifies the saved readings and writes a finding.

From control, run `node scripts/webgpu-geocube/pulsar-notebook.mjs /tmp/pulsar` to build the offline comparison, exported WebGPU exhibit and notebook data.
