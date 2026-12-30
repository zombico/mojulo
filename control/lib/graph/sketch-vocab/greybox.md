---
{ "id": "greybox", "name": "Build and frame a miniature", "summary": "Place painted boxes at precise coordinates, check the opening and revise the same layout.", "when": "a blockout, miniature, layout or cutaway made of measured boxes", "tier": "recipe" }
---

Use create_sketch with a title and a manifest. A block starts at the centre of its base in metres. Size is width, depth, height. Turn is in degrees around vertical. Choose 1–400 blocks. Tone is floor, wall, prop or edge. Paint is optional.

```json
{"title":"Landing","manifest":{"kind":"greybox","walk":true,"blocks":[{"tone":"floor","at":[0,0,-0.2],"size":[8,6,0.2],"paint":"#af8563"},{"tone":"prop","at":[0,1,0],"size":[1.8,0.6,0.5],"paint":"#583738"}]}}
```

The opening camera looks down from the south-west. For a cutaway leave the roof and near walls open. Leave the walking start clear at mid-x, min-y + 1. Call export_model with the ref, format "html" and observe true. Inspect the opening. To lower the prop, send update_sketch the same ref and patch [{"op":"set","path":"/blocks/1/size","value":[1.8,0.6,0.35]}]. Export and look again.

One fixed sun shades the faces. Painted glints and shadows stay on the geometry. Blocks have no roughness or metalness control. The manifest rejects lights. If the creative requirement is a textured room lit by placed lights, open get_sketch_vocab({id:"stage"}) before building.
