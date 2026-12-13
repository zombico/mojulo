---
{
  "id": "movement-profiles",
  "name": "Player movement profiles",
  "family": "motion",
  "entry": "forge_motion",
  "summary": "Configure operative movement, grounded traversal, paired contact and guard casting.",
  "when": "Use for player movement profiles. Configure operative movement, grounded traversal, paired contact and guard casting."
}
---

design_game({ref,patch:[{op:"set",path:"/player",value:{movement:"stealth-operative",camera:"tactical-follow",traversal:"grounded",performance:"paired-contact"}}]})

This replaces the player object. Use leaf patches for an existing profile. Infiltration levels inherit all three assists from stealth-operative. Override any one with default. Set player.guards to a map from guard wears names to existing hero sketch refs. For a minted actor supply player.clips with vault, roll, climb, toss, crouch:{idle,walk}, prone:{idle,walk} or stunt:true. Name clips the hero actually has. Review with rehearsal-studio before running the game.
