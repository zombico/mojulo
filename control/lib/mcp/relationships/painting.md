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
Inspect flat layer IDs. Move by pixels. Use seek:{} for counts. Try seek:{target:"visible.ID",atLeast:N,keep:["visible.OTHER"]}. Apply only after review. A watch carries counts. Use ask:{need:"check"} or check exact pixels with box:[x,y,w,h]. Verify both crops. For up to 8 edits use impact with base. For observed changes, need:"review" picks by cost.
