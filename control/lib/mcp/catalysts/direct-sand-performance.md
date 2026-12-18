---
{
  "id": "direct-sand-performance",
  "name": "Direct a fitted Sand actor",
  "summary": "Start with get_catalyst({id:'direct-sand-performance',stage:'start'}). Play a single read or follow a selected actor through a blocked scene.",
  "valueHook": "Play a single read or follow a selected actor through a blocked scene.",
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

# Direct a fitted Sand actor

## @start

Choose the saved hero from fit-sand-surface. Create a persona with spec {"hero":"HERO_REF","register":"speech","reads":{"dawn":{"script":"Look at that sky.","seed":27}}}. Export its ref using export_model with format html and sand {"portrait":"fitted","take":"dawn","body":true}. Continue to scene.

## @scene

Alternatively use the hero ref, format html and sand {"portrait":"fitted","actor":"anika","scene":{"cast":{"anika":{"mark":"door"}},"marks":{"door":[-1,-1],"window":[0,0],"lens":[0,3]},"script":"Anika crosses to window.\nAnika turns to lens.\nANIKA: Look at that sky."}}. Continue to check.

## @check

Review Tracking, Full body and Portrait. Inspect the foot and garment joins. Report unreachable samples. Only the selected actor travels. The scene is silent with normal timing. The illustrative backdrop does not contain the production set.
