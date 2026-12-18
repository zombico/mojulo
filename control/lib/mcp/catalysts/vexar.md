---
{
  "id": "vexar",
  "name": "Light and draw a World with Vexar",
  "summary": "Compose GeoCube scenery, automatic house lighting, Afterglow anime and Cels portraits. Refine foreground and background independently while holding the scene and camera fixed.",
  "valueHook": "Keep a character readable against the same town at different hours without hand-placing lights.",
  "version": 1,
  "category": "world-building",
  "tier": "judge",
  "requires": { "protocols": [], "writeTarget": "none" },
  "parameters": [{ "name": "scene", "description": "A place in words or an existing World sketch ref." }],
  "mcpTools": { "mojulo": ["create_sketch", "compose_world", "forge_motion", "update_sketch", "get_catalyst"] }
}
---

# Vexar

## @start

For an ordinary World leave lighting out. Open the live preview. Respect existing lamps, weather, shot and era. For a new place, use create_sketch with the following input.

```json
{"title":"Coast","manifest":{"kind":"geocube","words":"coastal town at sunset in modern anime style","seed":4,"geotown":{"evoke":"metro","grid":[1,1],"margin":12}}}
```

Keep the returned ref. Check the stored cube, hour and brief for missed words. GeoCube owns the hour. The word anime selects Afterglow. Read "draw" to adjust the treatment or "portrait" for facial controls.

## @draw

On compose_world use overrides.vexar. On create_sketch use manifest.vexar. For an existing World use update_sketch with its ref and this patch.

```json
[{"op":"set","path":"/vexar","value":{"depiction":{"all":"afterglow","cast":"cels","props":"sculpt"},"separation":0.75}}]
```

Use a single treatment or mix cast, props, room and vista. Choices are continuous, animation, pigment, sculpt, afterglow and cels. Unspecified roles inherit all or continuous. Leave the cube's colour register alone. Keep the seed and camera fixed. Compare the silhouette, lit cheek and distant roofs. If the scenery competes, increase separation toward 1. Reduce it toward 0 to recover background colour. Remove /vexar to restore normal defaults. False disables automatic house lighting. True requests inherited house light on compatible bakes.

## @studio

In forge_motion use film.write.look or film.order.look. Override with a scene or event look. Try cels for crisp cast against quieter sets, afterglow for softer anime, world to inherit a set's Vexar recipe, or ensemble for animation over pigment scenery. For 2D animation use order.look, event.look or shot.look. Hold lighting and performance fixed. Native film uses baked colour. Blender maps these choices to film or anime.

## @portrait

For a Cels cast in the WebGPU house renderer, use this vexar value.

```json
{"depiction":{"all":"afterglow","cast":"cels"},"portrait":{"eyes":"graphic","nose":"soft","cheekbones":{"blush":0.45},"hair":"faithful","jaw":"soft"}}
```

Each region takes faithful, soft, graphic or partial controls from 0 to 1. Eyes use depth, glow, glint. Nose uses width, length, ink. Cheekbones use plane, height, blush. Hair uses contrast, band, shine. Jaw uses shadow, angle, ink. Compare the same pose at front and three-quarter angles. Keep geometry fixed. The standard World preview approximates colour and separation on baked faces. Facial drawing requires the WebGPU portrait buffers. An unshaded export bypasses drawing.
