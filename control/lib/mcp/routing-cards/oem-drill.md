---
{
  "id": "oem-drill",
  "name": "Design a cordless drill",
  "summary": "Yongkang power tools. Study battery, motor, gearbox, clutch and cutting load.",
  "when": "\"cordless drill design\", \"D18\", \"drill gearbox\", \"power tool clutch\", \"motor stall in wood\", \"充电钻\"",
  "entry": "fabricate_solid",
  "form": "object"
}
---
Open `get_creative_toolset({ form: 'object' })` for related tools.
Start with `fabricate_solid({oem:{product:"cordless-drill",topics:["assembly","power"]}})`.
Compare `fabricate_solid({operate:{product:"cordless-drill",settings:{wood:"oak",gear:2}}})` with low gear.
The D18 is a simulated reference concept. Verify component data and test independently.
