---
{
  "id": "cutscene-direction",
  "name": "Live game cutscenes",
  "family": "motion",
  "entry": "forge_motion",
  "summary": "Direct entrances, discoveries, transformations and victory in design_game.",
  "when": "Use for live game cutscenes. Direct entrances, discoveries, transformations and victory in design_game."
}
---

design_game({ref, rehearse:{study:"cutscene",level:"gate",scene:"arrival"}})

Use world.story moments with cinematic:{event:"boss-entrance",duration:8,seed:42,blocking:true,performance:"restrained"} instead of beats or slides. Supply a second character in who for an entrance. For level scenes choose world.levels[id].scenes[].beats. The live result from forge_motion.direct supplies editable timed shots. Bind the parts to actual level actors. Use handsFree on the scene, exchange for a contested prop, or scaleReveal, reactionChain, visualCallback and destructionTransition. See film-studio for their full recipes.
