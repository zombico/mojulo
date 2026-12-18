---
{
  "id": "direct-vfx",
  "name": "Direct an effect around a gameplay event",
  "summary": "Choose an OEM score, bind its actors and contact, then review the silhouette, timing and release in motion.",
  "valueHook": "Reuse an existing effect across casts while preserving the moment of contact.",
  "version": 1,
  "category": "substrate",
  "tier": "judge",
  "requires": { "protocols": [], "writeTarget": "none" },
  "parameters": [{ "name": "intent", "description": "Action, actor, surface and gameplay marker" }],
  "mcpTools": { "mojulo": ["get_motion_vocab"] }
}
---

# Direct an effect

1. Identify the gameplay marker, available lead time, subjects and ground material. Keep hit detection and damage in gameplay.
2. Call get_motion_vocab with id effect and vfx {}. Pick an existing orchestration. Inspect it without who. Prefer a moment for immediate contact if there is no time to anticipate.
3. Supply who, to for beams, a stable world and an event seed. Match Studio style. Read the anchor. Start preparation that many seconds before the intended beat. A launch marker cannot predict a hit.
4. Reuse the returned then in one play cue. Attach a secondary beat to another actor only when the action crosses between subjects. Use a named beat listener for one justified environmental response. Keep the actor readable at gameplay distance.
5. Review the frame before contact, contact itself, the first response and the last visible tail. Scrub once slowly and replay at speed with another seed. If layers arrive together, adjust one follower link. If highlights merge, reduce coverage before adding light. Preserve the anchor and check that reacquiring the trigger does not double the effect.
6. Return the cue, its dependencies and the observed timing. Flag any motion you could not review.
