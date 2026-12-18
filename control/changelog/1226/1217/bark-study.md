### Oak bark comparison

Build from control with `node scripts/field-observatory/bark-study/bake.mjs /tmp/Oak-Bark.html`. Open in a WebGPU browser or use ?gl=1 for WebGL 2. Run tests with `node --test scripts/field-observatory/bark-study/materials.test.mjs`.

The same 87 cm trunk and lighting compare the High Trail formula, seeded SVG, native oak fracture growth and growth paths drawn as SVG with weathering and relief. This standalone study leaves production defaults unchanged.

Recipe bytes measure separate minified bundles excluding shared renderer and controls. Map bytes count one RGBA8 tile per mapped treatment. Build measures one generation in display order before upload. Benchmark reports median wall time across five synchronized draws after warmup. Software rendering is useful for checking output and should be remeasured on target devices before setting budgets.
