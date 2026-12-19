---
{
  "id": "character-closeup",
  "name": "See a realistic character up close: skin, eyes and hair that hold at the camera, and a face that acts",
  "summary": "An adult realistic hero given a fitted skin and face surface (mojulo calls it Sand), then played as a close-up: a line read, an emote or a clothed rehearsal on one offline page.",
  "when": "\"a close-up of my character's face that holds up\", \"her skin looks flat near the camera\", \"show his eyes and hair in detail\", \"watch her deliver the line in close-up\", \"a screen test of my lead\", \"pores, lashes and strands on my realistic hero\", \"the same face on a different actor\"",
  "entry": "create_character",
  "form": "character"
}
---
→ `create_character({ as: 'hero', spec: { form: 'realistic', …, sandSurface: { plate, seed, age, hair } } })`: adults on the realistic body only; the plates and the fit are the `fit-sand-surface` catalyst's. Then `export_model({ ref, format: 'html', sand: { portrait: 'fitted', take } })` plays a persona read, a performance or an emote as a silent close-up (`body: true` for the clothed rehearsal), and `format: 'webgpu'` on the same ref is the skin study. Read one stage at a time, starting at `get_catalyst({ id: 'create-sand-hero', stage: 'start' })`. A person's own reference face stays on their machine. (Contrast: a painted picture of someone → the image-render card; a stylised or low-poly hero → the hero card; the lines and voice → the persona card; armor or a prop built from reference sheets → `get_catalyst({ id: 'create-sand-asset', stage: 'start' })`.) Tools → `get_creative_toolset({ form: 'character' })`.
