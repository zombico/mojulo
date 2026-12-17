### Design a verified experiment notebook

Use run_experiment_sweep with `{"design":{}}` to list supported labs. Choose pulsar, lensing, interference or projectile. Supply a question, prediction, values and baseline as needed. Set preview to true inside design to inspect the plan without writing runs. Otherwise the runner creates the comparison chart, gathers the saved recipes, checks each measurement against its sweep outcome and replays the evidence before cooking the report.

Run `node scripts/webgpu-geocube/experiment-designer.mjs /tmp/labs` from control to build the offline collection. Append a downloaded design JSON path to run one design. The offline editor selects previously verified points. Use the runner for new numerical values. Questions and predictions are labels and do not override the physics. The original domain exhibits use separate presentations.
