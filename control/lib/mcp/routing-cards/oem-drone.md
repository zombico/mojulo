---
{
  "id": "oem-drone",
  "name": "Design a physical multirotor",
  "summary": "Shenzhen drones. Scope component selection, manufacturing and service checks for a quadcopter.",
  "when": "\"engineer a commercial camera drone\", \"D4 Pro power distribution board\", \"replace a quadcopter battery\", \"drone harness routing\", \"mould the drone shell\", \"无人机\"",
  "entry": "fabricate_solid",
  "form": "object"
}
---
Open `get_creative_toolset({ form: 'object' })` for related tools.
For a physical multirotor, first call `fabricate_solid({oem:{product:"drone",topics:["power","service"]}})` for battery integration. Choose one to three topics for the actual question. Use assembly for a general design, sourcing for component selection, materials and tooling for the shell, validation for bench tests. Use the returned parts, failure cases and checks. Identify the D4 Pro as a reference concept and verify which supplier candidates apply. For purely visual craft use the craft shelf instead.
