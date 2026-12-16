---
{
  "id": "create-sand-hero",
  "name": "Rehearse a Sand portrait on a character performance",
  "summary": "Start with get_catalyst({id:'create-sand-hero',stage:'start'}). Choose a supported portrait and review a timed take.",
  "valueHook": "Compare the same facial performance and camera across edits, then test body and head timing in the checkout.",
  "version": 1,
  "category": "substrate",
  "tier": "judge",
  "requires": { "protocols": [], "writeTarget": "none" },
  "parameters": [{ "name": "intent", "description": "Adult character, performance and framing." }],
  "mcpTools": { "mojulo": ["create_character", "export_model", "get_catalyst"] }
}
---

# Create a Sand hero

Read one stage at a time. Keep the recipe, selected take and approved appearance together.

## @start

For the underlying rig read create-hero by ID. Choose a portrait (jonah, lin or mira) and a take. For an offline portrait read "take". For the checkout's clothed Lin study read "rehearse". For fitted research heads read "fit".

## @take

Use a saved persona read, hero performance or emote. Pass its ref to export_model with format "html" and sand {portrait,take}. Check the take name is unique. Only the chosen performance travels. Playback is silent. Continue to "review".

## @fit

From control/scripts/sand-fit follow README.md with the registered casting sheet. Keep the same seed, jaw and eye landmarks. Fit lips and skin before hair. These six study heads are separate from export_model. Continue to "review".

## @review

Match time, light and camera. Check lid contact, temples, cheek projection, chin and lip closure from front, three-quarter and profile. Preserve the approved groom. Change one variable and repeat. For a moving body read "rehearse".

## @rehearse

In a source checkout run node scripts/sand-fit/rehearse.mjs Lin.html from control. Scrub the cross, turn and first spoken beat. Check the neck seam, planted foot and caption timing. This fixed study requires WebGL 2. Continue to "handoff".

## @handoff

Keep script, cast, seed, marks, take, build command and baseline frames. Record which edit changed which frame and any remaining defects. Rebuild from the recipe in a fresh process. Keep the creator's appearance choices explicit.
