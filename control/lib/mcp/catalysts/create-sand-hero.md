---
{
  "id": "create-sand-hero",
  "name": "Rehearse a Sand portrait on a character performance",
  "summary": "Start with get_catalyst({id:'create-sand-hero',stage:'start'}). Choose a saved surface or fixed portrait and review a timed take.",
  "valueHook": "Compare the same facial performance and camera across edits, then test body and head timing in the checkout.",
  "version": 2,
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

For a new adult character read fit-sand-surface at start. For a fixed portrait read take. For a clothed scene read rehearse. For an object or assembled model read create-sand-asset.

## @take

Use a saved persona read, hero performance or emote. Pass its ref to export_model with format "html" and sand {portrait,take}. Check the take name is unique. Only the chosen performance travels. Playback is silent. Continue to "review".

## @fit

Use fit-sand-surface for a saved sandSurface. Read bake-sand-surface for map and quality controls. The six registered plates are available through portrait fitted.

## @review

Match time, light and camera. Check lid contact, temples, cheek projection, chin and lip closure from front, three-quarter and profile. Preserve the approved groom. Change one variable and repeat. For a moving body read "rehearse".

## @rehearse

Read direct-sand-performance for the fitted body path. In a source checkout the original Lin comparison is scripts/sand-fit/rehearse.mjs. Inspect the walk, neckline and captions. Continue to handoff.

## @handoff

Keep script, cast, seed, marks, take, build command and baseline frames. Record which edit changed which frame and any remaining defects. Rebuild from the recipe in a fresh process. Keep the creator's appearance choices explicit.
