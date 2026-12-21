# Alpha 6F · The railway cutting

The Last Train masonry station meets a 20 m rock face. Start at the bend with A on the left and E on the right. Switch the left to D and watch the ironstone band where it turns away. At the seam, compare C with E. In live mode scrub the route, turn the camera and probe the elevation below the scene. The JSON download records the bed and joint parameters. Reproducing them requires the field function in cliff.js.

## One surface

Earth owns one deterministic field in track distance and elevation. Twenty strata reference four material records. Thirteen inclined joints, band resistance, a dampness proxy and multiscale variation determine tone, roughness and recession. The alternating bands are art-directed, without a geologic time simulation. The contact query interpolates the full triangulated surface independently of visible detail. Fine shader grain is visual only.

Sky's authored intention here is to keep the station quiet and reveal relief on approach. A keeps the original scene. Its station PNG matched the masonry field render byte for byte. B adds the coarse surface and pigment. C adds normals and a roughness response. D displaces the entire grid. E promotes four-metre patches within 3.4 m along the track, fades displacement between 1.7 and 3.4 m and fades normal shading between 8 and 18 m of viewing distance. The thresholds are local choices. The viewer needs no model calls during movement. It does not test autonomous taste or count saved tokens.

B through E also set back interfering spruces by 2.2 m. The old outcrops remain, so comparisons against A include site preparation. The new rock shader approximates light and does not join the station's baked shadow pass. The 2.5D face cannot express caves or detachable pieces. Farther along the bend the original angular outcrops obscure the field. The route ends at 28.7 m.

## Captures

| View | D extra triangles | E extra triangles | C error vs D | E error vs D | E error on changed pixels |
|---|---:|---:|---:|---:|---:|
| Station | 61,440 | 3,840 | 0.014 | 0.021 | 8.047 |
| Platform | 61,440 | 15,360 | 1.423 | 1.348 | 5.004 |
| Bend | 61,440 | 26,880 | 4.166 | 2.160 | 4.006 |
| Raking view | 61,440 | 38,400 | 4.272 | 1.075 | 1.752 |
| At the seam | 36,864 | 36,864 | 7.404 | 0 | 0 |

Errors are mean absolute RGB channel differences on the 0–255 scale before JPEG packaging. The last column restricts the comparison to pixels differing between A and D. A small full-frame error can hide a large local change. The station alone has a GenImg target, measured at 1536 × 1024. A scored 26.513, D 26.543 and E 26.536. The original remains closest. The four other views are 768 × 512. D is a comparison surface, with no claim to aesthetic superiority.

Across five equally weighted stops, E submitted 121,344 extra triangles against D's 282,624, down 57.1%. Whole-scene submissions fell 8.4% from 1,911,536 to 1,750,256. Frustum culling already removed two full patches at the seam. The final close frame was identical. Next, promote the receding edge at the bend using projected silhouette error and check if its improvement justifies the extra work.

The cache built three dense patches on the first E traversal and zero on the second. Five coarse patches plus three dense patches occupy 749,184 bytes in geometry arrays. With all five dense patches resident the total is 1,199,280 bytes. Both use 995,880 bytes of base texture arrays. These figures exclude mipmaps, driver allocations, vegetation, scene and application overhead. Opening D retains its buffers. Colour and normal maps are baked eagerly for all patches, even in this viewer's A mode. Only dense mesh construction is deferred.

Three warmed 768 × 512 WebGL draws with a one-pixel readback per mode gave median D/E times of 1,314/1,301 ms at the station and 1,489/1,592 ms at the raking view under software Chromium. The difference changes sign. No demonstrated frame-time win or hardware GPU benchmark.

## Checks and replay

The extended platform, descent and viewer paths passed 3,825 vertical checks with no holes or steps. A separate 31-height sample along the relevant paths found at least 1.02 m horizontal clearance to the added surface. 120 lateral raycasts on CPU-displaced copies of the dense meshes agreed with contact queries within 0.001 mm. Four shared edges matched within 0.001 mm at full displacement and at coarse handoff. These are sampled geometry checks. Temporal shimmer, swept collision and shader readback of contact remain untested.

Use the Alpha 6B dependencies, NumPy, Pillow and ImageMagick. From a clean output directory with the same Last Train reference.png used in 6C, run bash with the absolute path of replay.sh. MOJULO_CHROMIUM and THREE_BUILD can select a local Chromium executable and Three.js build directory. The script writes the frames, reports and offline Cutting.html. Measured results are tracked in results.json. The gallery is available without WebGL. Live flight requires WebGL 2.
