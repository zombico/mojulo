---
{
  "id": "world-page",
  "name": "Take a world, a room or an object away as one page (walked offline, or drawn sharp by WebGPU)",
  "summary": "A saved world, level, room, object or science view written as a single HTML file the person opens with no server and no mojulo.",
  "when": "\"a page of my world I can open without mojulo\", \"send the room to a friend as one file\", \"something I can double-click and walk around\", \"a sharper version of the scene for my 4K monitor\", \"can it be drawn with WebGPU\", \"zip the page, the model and the recipe together\", \"put the world on my own site\"",
  "entry": "export_model",
  "form": "world"
}
---
→ `export_model({ ref, format })` on the saved ref; nothing is minted again. `'html'` writes `world.html`: the live page with three.js inline, opened straight from the filesystem, the widest reach (`cdn: true` for an artifact host). `'webgpu'` writes `world.webgpu.html`: the same recipe drawn by WebGPU alone at the screen's own pixel density, for a level, a stage room, a GeoCube path, a workbench object or a science sky view, its rigged figures included. It needs a WebGPU browser, so offer it beside `'html'`, never in its place. `'bundle'` zips the page, the mesh and the recipe. The result's `handoff` names this host's door and `fits` its byte limit. (Contrast: a finished game → the share-game card; a mesh for Blender or a slicer → `export_model`'s `glb` / `stl` / `3mf`.) Tools → `get_creative_toolset({ form: 'world' })`.
