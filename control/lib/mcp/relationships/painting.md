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
Inspect a retained flat painting for layer IDs. A displacement is relative, in pixels. Verify both affected regions. Recheck up to 8 edits via work:{from,ask:{need:"impact",base:REF}}. Optional ask.box [x,y,w,h]. Check exact pixels with ask:{need:"check",box:[x,y,w,h]}. See watch in read:"guide". For observed changes, need:"review" picks by cost.
