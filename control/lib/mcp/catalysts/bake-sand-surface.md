---
{
  "id": "bake-sand-surface",
  "name": "Bake stable surface detail",
  "summary": "Start with get_catalyst({id:'bake-sand-surface',stage:'start'}). Reuse a deterministic grain map while acting and lighting stay live.",
  "valueHook": "Reuse a deterministic grain map while acting and lighting stay live.",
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

# Bake stable surface detail

## @start

Use fitted export on a hero with sandSurface. Choose quality preview or portrait. Grain defaults on. Set grain false for an ablation. The bounded in-process cache keys rest geometry by version, reference, age, seed, resolution and grain setting. Continue to compare.

## @compare

Compare sand.restKey, sand.tattooBytes and total bytes at fixed time and angle. Changing only the groom or take should preserve the rest key. A new process regenerates it. The live grain toggle changes shading only. No performance claim follows from file size alone.
