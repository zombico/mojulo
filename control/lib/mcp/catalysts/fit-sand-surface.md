---
{
  "id": "fit-sand-surface",
  "name": "Fit a registered portrait to a hero",
  "summary": "Start with get_catalyst({id:'fit-sand-surface',stage:'start'}). Vary a seeded adult face independently of its performance.",
  "valueHook": "Vary a seeded adult face independently of its performance.",
  "version": 1,
  "category": "substrate",
  "tier": "judge",
  "requires": {
    "protocols": [],
    "writeTarget": "none"
  },
  "parameters": [
    {
      "name": "intent",
      "description": "Subject, reference views and intended output."
    }
  ],
  "mcpTools": {
    "mojulo": [
      "get_catalyst",
      "create_character",
      "export_model"
    ]
  }
}
---

# Fit a registered portrait to a hero

## @start

Use create_character with as hero and spec {"cast":"female","form":"realistic","sandSurface":{"plate":"leela","seed":287,"age":36,"hair":"bob","tint":"#301f1a"}}. Leave head unset for the relational head. Save the ref. Read portrait for export, costume for clothing, register for a custom plate or fit for plate choices.

## @portrait

For a moving close-up include a named emote in spec, for example "emote":"listening". Call export_model with the saved ref, format "html" and sand {"portrait":"fitted"}. The close-up shows a face. Light and Turn are viewer controls. Check the shot before spending calls on clothing outside the frame.

## @costume

For a clothed rehearsal add "body":true inside sand. Include outfit in spec, for example {"type":"outfit","style":"casual","language":{"head":false}}. Put a role palette on spec. Keep outfit.intent for designed outfit.pieces. For a held item use spec.gear, for example {"right":{"item":"sword"}}. Read gear for details.

## @gear

Call get_solid_vocab with id "layered" and section "hero-core", "hero-outfit" or "hero-gear" for more options.

## @fit

Plates are ama, erik, ren, leela, nora and rafi. They supply registered pigment and a face family. Match the body cast deliberately. Choose coils, bob, long or crop. Hold seed fixed during groom edits. A new seed changes geometry while retaining reference features. Continue to check.

## @check

Use direct-sand-performance for playback. Inspect temples, lids, lip closure and profile. Test both sides of the face at the same time and light. Preserve approved coils. Read bake-sand-surface for quality controls.

## @register

For a new reference, choose one front-facing adult and a square crop. Choose a built-in profile for the underlying proportions. Read coordinates before running `mojulo script sand-build register plate.json` locally. Use the resulting local ID in sandSurface.plate. The hero stores the ID. The local plate file and exported HTML contain the cropped face. Keep these private unless sharing is intended.

## @coordinates

Example plate.json for the original Leela crop

    {"file":"casting.png","crop":[0,512,512,512],"profile":"leela","ref":[262,208,63,289,264,341,53,421,35]}

The crop is left, top, width, height in original pixels. Measure ref on the crop scaled to 512 by 512, from the top left. Supply pupil midpoint x and y, half pupil distance, nostril line y, lip centre x and y, half mouth width, chin y and half nose width. Replace the numbers for each new crop. Continue to fit.
