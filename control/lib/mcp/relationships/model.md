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
Inspect inputs. Use seek:{target:OUTPUT,eq:N,keep:[OTHER]} to try one change. Review before applying. A watch carries protected outputs. Use ask:{need:"check"} to verify. Compare measured first change with earliest possible effect. Sparse samples can miss it. Use impact with base for up to 8 edits. For observed changes, need:"review" picks by cost.
