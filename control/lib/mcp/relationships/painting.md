---
{
  "owner":"design_game",
  "field":"work",
  "subject":["painting","artwork","canvas","illustration","picture","layer"],
  "goal":["move","shift","translate","reposition","offset","displace","pixel","light","layer","crop","displacement"],
  "weak":["layer","picture","move","shift","light"],
  "keep":["other layers","original recipe"],
  "check":["changedPixels","outsideCrops"]
}
---
Inspect layer IDs. Use seek:{} for counts or seek:{target:"visible.ID",atLeast:N,keep:["visible.OTHER"]}. Review then move:{layer,by:[dx,dy]}. Add watch:{keep:["visible.ID"]}. Only for explicit approval add once:{name,before,after} to one edit. Spent exceptions never transfer. Verify both crops. Use ask:{need:"check"} or box for exact pixels.
