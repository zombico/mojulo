---
{
  "owner":"run_experiment_sweep",
  "field":"work",
  "subject":["model","simulation","queue","trace","experiment","backlog","conveyor","trajectory"],
  "goal":["parameter","constant","capacity","input","adjust","change","changing","revise","increase","decrease","compare","cost","expense","difference","diverge","waiting","output","step","rule","timing","throughput"],
  "weak":["model","compare","adjust","change","changing","revise","increase","decrease","cost","difference","timing"],
  "keep":["rules","sampling","horizon"],
  "check":["effects","checkedSteps"]
}
---
Try seek:{target:OUTPUT,eq:N,keep:[OTHER],using:[INPUT]}. Review before applying. Edit with set:{INPUT:N}, add watch:{keep:[OUTPUT]} to protect every step. Only for explicit approval add once:{name,before,after} to one edit. Spent exceptions never transfer. Verify via ask:{need:"check"}. Compare first change with earliest effect. For costs use review.
