### Sun through the oaks

Requires the Grass Trail study. From control run
`node scripts/field-observatory/sun-study/bake.mjs Sun-Grove.html`.
Open normally for playback, ?still for the fixed starting pose or ?still&gl=1 to compare WebGL 2.
Run `node --test scripts/field-observatory/sun-study/grove.test.mjs scripts/field-observatory/grass-study/field.test.mjs`.

This experiment shares three light-space depth layers across four synchronized views.
Each layer reuses the moving geometry and cutout masks. Grass and tree shadows can be isolated in B–D and walker shadows in D. The first view is an unshadowed reference with contact shading.
WebGPU uses 1536 square layers, WebGL 2 uses 1024. Coverage spans 22 metres across the light projection. The fixed bias, stylized transmission and two-triangle grass cards can lose fine detail near grazing angles. The tree instances use a single seeded oak with raised forks and SVG leaf clusters.
No production renderer changes.

The oak preset now uses steeper first limbs, shorter lateral internodes and native horizontal coordinates. Crown width, woody reach and height are checked on the seed 41 template.
