---
{
  "id": "action-direction",
  "name": "Action direction and sakuga",
  "family": "motion",
  "entry": "forge_motion",
  "summary": "Guide framing with poses and time raster accents to a world event.",
  "when": "Use for action direction and sakuga. Guide framing with poses and time raster accents to a world event."
}
---

forge_motion({subject:{world_ref:ref},direct:{intent:"action",subjects:["walker:0"],style:"kinetic",duration:4}})

Action uses anticipation, leap and landing as framing guides. It leaves actor animation untouched. For a different pose set pass shoot.scout.action. Use shoot.scout.pairs for two performers. For variable cadence pass shoot.scout.cinema:{style:"anime",seed:19,sakuga:{intensity:0.7,impactFrames:false},events:[{at:2,point:[0,0,1]}]}. Supply actual event seconds and world coordinates. See shoot for sweeps and rendering limits.
