---
{
  "id": "cinematography",
  "name": "Camera direction",
  "family": "motion",
  "entry": "forge_motion",
  "summary": "Scout three shots for a moving subject or two performers.",
  "when": "Use for camera direction. Scout three shots for a moving subject or two performers."
}
---

forge_motion({subject:{world_ref:ref}, direct:{intent:"confrontation", subjects:["walker:0","walker:1"], style:"espionage", pace:"suspense", seed:42, preview:true}})

List IDs first with forge_motion({subject:{world_ref:ref},shoot:{}}). Use one ID for classic, pursuit, discovery, architecture, product, action or confrontation. Use two for fight or confrontation. Styles are classic, espionage, kinetic and heroic. Pace accepts measured, suspense or explosive. Set start and duration in seconds and size:{width:1280,height:720} for the delivery frame.
Review comparisons, blocked samples, advice and the preview sheet. Replay direct with its returned seed. To save, edit the returned apply.shoot.plan and pass apply to forge_motion. Add shot:{motion:"plan"} to apply for rendering. For authored keys, manual poses and sakuga read shoot and action-direction.
