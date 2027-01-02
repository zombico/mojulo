---
{
  "owner":"design_game",
  "field":"work",
  "subject":["journey","adventure","checkpoint","bandit","bridge","crossing","swordsman","quest"],
  "goal":["winter","season","snow","rain","discovery","progress","opponent","guard","combat","hit","recording","replay","play","damage","hp"],
  "weak":["bridge","hit","crossing","guard","recording"],
  "keep":["world","checkpoint","rules"],
  "check":["recordingUnchanged","firstLoss"]
}
---
For a retained journey, change season on the original. Compare identical controller runs from each pre-trial reference. Keep the unplayed revision. Recheck up to 8 edits via work:{from,ask:{need:"impact",base:REF}}. Check saved facts with ask:{need:"check",keep:["state.hp"]}. See watch in read:"guide". For observed changes, need:"review" picks by cost.
