---
{
  "owner":"run_experiment_sweep",
  "field":"work",
  "subject":["model","simulation","queue","trace","experiment","backlog","conveyor","trajectory"],
  "goal":["parameter","constant","capacity","input","adjust","change","increase","decrease","compare","cost","expense","difference","diverge","waiting","output","step","rule","timing","throughput"],
  "weak":["model","compare","adjust","change","increase","decrease","cost","difference","timing"],
  "keep":["rules","sampling","horizon"],
  "check":["effects","checkedSteps"]
}
---
For a retained model, inspect adjustable inputs. Compare the measured first difference with the earliest possible effect. Sparse samples can miss a change. Recheck up to 8 edits via work:{from,ask:{need:"impact",base:REF}}. Check watched facts with ask:{need:"check",keep:[OUTPUT]}. See watch in read:"guide". For observed changes, need:"review" picks by cost.
