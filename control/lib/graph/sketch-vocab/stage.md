---
{ "id": "stage", "name": "Light a room and read its surfaces", "summary": "A walkable kit room with placed lights, material relief and props. Compare light changes on the same surfaces.", "when": "a textured interior, a lit room, masonry, lamps, torches or relief", "tier": "recipe" }
---

Use create_sketch with a room kit. The example uses the gen-7 material renderer. Rooms start at their minimum x and y in metres. For this kit use whole metres for x, y, w and d. Width and depth must each be at least 2 m and height at least 2.5 m. The kit dresses the shell. A light has a 3D position, colour, intensity and radius.

```json
{"title":"The Lantern Chamber","manifest":{"kind":"stage","geocube":{"from":"gothic-night","era":"gen-7"},"rooms":[{"id":"vault","x":0,"y":0,"w":8,"d":8,"h":5}],"links":[],"lights":[{"at":[3,4.6,2.4],"color":"#ff9342","intensity":3,"radius":7}]}}
```

Choose your own room, lamp placement and colours. Place furniture with manifest.props, for example [{"id":"seat","kind":"bench","room":"vault","at":[4,5],"facing":"-y"}]. Each prop has a room id, an x,y pair and a facing of +x, -x, +y or -y. Prop positions may be fractional. Choose a supported kind such as table, crate, chest, shelves, workbench, tool-chest, press or rack. Every prop needs a string id. Only workbench, press and tool-chest accept finish. For a crate keep the id and omit finish. Use dress:false to strip the kit's optional dressing. Verify the opening view before promising a specific finish. Painted boxes from the greybox recipe have a different schema.

For continuity, carry the resolved recipe from the saved stage or HTML export bundle, including geocube.palette.seed when present. A fresh sketch from an unseeded preset can pick different colours. Compare the same view and animation time before claiming a frame match.

Call export_model with the ref, format "html" and observe true. Inspect the light on the wall, the floor and the subject. To move the lamp, use update_sketch with the same ref and patch [{"op":"set","path":"/lights/0/at","value":[5,4.6,2.4]}]. Observe the export again. Compare the surroundings as well as the flame. This toned room can keep the masonry neutral when only the flame colour changes. Look for the light pool on nearby surfaces.

For a furnished resident room use dress false and up to 24 uniquely named workbench, press or tool-chest props. Give each a stable id of letters, digits, underscores or hyphens. Set finish explicitly to "oak", "steel" or "kit". A name alone never changes the material. Keep the whole piece inside the room. Resident preparation checks the bounding boxes including the tools and handles.
