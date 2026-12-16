---
{
  "id": "gameplay-camera",
  "name": "Gameplay camera",
  "family": "motion",
  "entry": "forge_motion",
  "summary": "Select a tactical follow camera for infiltration levels.",
  "when": "Use for gameplay camera. Select a tactical follow camera for infiltration levels."
}
---

design_game({ref,patch:[{op:"set",path:"/player",value:{camera:"tactical-follow"}}]})

Set the whole player object only if it is absent. For an existing profile edit /player/camera. The follow rig adjusts its distance and elevation against cover. Recenter with Home, middle click or R3. Try design_game({rehearse:{study:"camera"}}) and B to compare.
