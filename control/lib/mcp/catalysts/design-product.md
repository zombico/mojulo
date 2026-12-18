---
{
  "id": "design-product",
  "name": "Design and exercise a physical product",
  "summary": "Select a specialist OEM shelf, examine interfaces and simulate a reference duty cycle for a cordless drill, vented rice cooker or multirotor.",
  "valueHook": "See how a change in a physical design affects its intended job before committing to tooling.",
  "version": 1,
  "category": "substrate",
  "tier": "judge",
  "requires": { "protocols": [], "writeTarget": "none" },
  "parameters": [{ "name": "intent", "description": "Product, job, constraints and evidence the designer needs." }],
  "mcpTools": { "mojulo": ["fabricate_solid", "get_solid_vocab"] }
}
---

# Design a physical product

1. Identify the job and choose one family, cordless-drill, rice-cooker or drone. If none fits, report the gap. Keep other shelves out of context.
2. Request `fabricate_solid({oem:{product:"cordless-drill",topics:["assembly","power"]}})` with the selected family. Preserve part IDs. Separate make/buy hypotheses, supplier evidence and measured inputs.
3. Call `fabricate_solid({operate:{product:"cordless-drill"}})` with the same family. Compare another run with settings such as {"gear":2} for the drill or {"keepWarm":false} for the cooker. Compare the drone's fixed electrical stages internally. Reference runs use their own assumptions. Never attribute them to custom geometry.
4. Report the changed input, outcome with units, loss or failure and a physical validation question. Use service, tooling and validation briefs for unresolved interfaces. Only plan fabrication separately with actual dimensions and joinery. Label estimates as simulations and leave hardware release to qualified review.
