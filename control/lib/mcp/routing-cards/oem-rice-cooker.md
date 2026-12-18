---
{
  "id": "oem-rice-cooker",
  "name": "Design a vented rice cooker",
  "summary": "Lianjiang cooking appliances. Scope parts and manufacturing checks for a physical rice cooker.",
  "when": "\"design a rice cooker\", \"source an inner pot and heating plate\", \"mould a steam-vented cooker housing\", \"keep the rice pot removable\", \"rice cooker thermostat\", \"电饭煲\", \"电饭锅\"",
  "entry": "fabricate_solid",
  "form": "object"
}
---
Open `get_creative_toolset({ form: 'object' })` for related tools.
For a physical vented rice cooker, first call `fabricate_solid({oem:{product:"rice-cooker",topics:["materials","tooling"]}})` for a housing request. Choose one to three topics for the actual question. Use assembly for the whole product, sourcing for matched pot and heater sets, service for cleaning access, power for heating control and validation for tests. Use the returned parts, failure cases and checks in the design. Identify missing ratings and evidence. This concept excludes pressure cookers. For an in-game cooking action use the simulation tools instead.
