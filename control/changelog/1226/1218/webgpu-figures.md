### Skinned figures in WebGPU scenes

WebGPU level exports now include rigged figures at the scene's opening pose. Bodies use their idle clip and walkers use their walking clip when the handoff selects one. Other figures keep their rest pose. The export reports each figure and clip in `stats.figures`. The viewer animates supported level joint tracks and holds opening morph weights. Solstice Pass pairs a shield-bearing hero with a procedural Jigsaw Guard on one clock, with shared lighting and shadows. See `scripts/webgpu-geocube/figures.md` for the catalogue and build steps.

The GLB handoff now preserves indexed crowd geometry with floating point
positions and restores normalized skin weights from the crowd's byte format.
Run `node scripts/webgpu-geocube/check-figures.mjs` from control to check
a mixed cast in one WebGPU pack.

Casting Room adds portrait views, a turntable and timeline cues for realistic,
anime and Jigsaw figures. WebGPU can use retained relief maps when the hero
has no exported tangent stream. Optional smoothing joins split shading normals
at painted seams. Reed Keeper reuses the Solstice rig with a procedural hat,
stepped shoulders and a staff.

The casting room now creates its Modern Anime heroine with the current
head and body defaults, fitted hair and authored surface normals. The
verify-modern script checks the resolved construction and rig.
