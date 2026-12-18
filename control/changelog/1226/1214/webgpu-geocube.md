### Research: a geocube drawn by WebGPU, with nothing between

- **A spike, not an export.** `scripts/webgpu-geocube/`: `bake-pack.mjs` turns the handoff pack `export_model` writes for
  Unreal into one vertex buffer, its copies as instances and the field's images; `geocube.html` draws it with WebGPU and
  WGSL alone, no three.js and no engine. Not on the tool surface, not in `export_model`, no tests.
- **The page carries maps and rules, not placed things.** Where a pack has its land as a field, a compute pass places
  the grass tufts from the cover map and a second strews the stones from their maps, once; a third culls the tufts each
  frame into an indirect draw. The rule is integer arithmetic on a hash, so JavaScript runs the same rule and the two
  counts are compared on the page.
- **What it reads of a pack.** The field's heights, solved colour and grounds (each ground's tile about its mean), the
  meshes at their copies, a material's base texture, mask and blend, water, point lamps, the level's sun or moon, sky
  and haze, one shadow map of the sun over the whole level, the level's cameras. A pack with no field (a town, a hall)
  is drawn from its meshes.
- **Seen in Chromium on one Mac:** paths on several cubes, a trail with a sea, a town and a hall draw with no console
  or GPU error, the tuft and stone counts equal between the GPU and JavaScript, the render pass a few milliseconds at
  the screen's size with 4x MSAA. The eyes gate is not claimed.
- **Not done.** The figure (a skinned body), normal and roughness maps, the terrain material on cliff meshes, mesh
  culling and levels of detail, shadows from lamps, the cube's own air, weather, the game's rules, Safari. A hall's
  pack carries value maps and no colour, so it draws grey.

The page takes dials by its address for finding where the picture's cost climbs: `per_m2`, `k`, `blades`, `tall`,
`wide` and `reach` for the grass, `trees` to stand each tree and shrub more than once, and `crowns` to draw each
crown more than once about its trunk. A crown drawn several times is a stand-in for a fuller one, not a grown one.

Rock reads as rock. The converter carries each ground's normal map and its occlusion and roughness tile, and marks
the cliff and rock shapes. The page lays a ground's tile from the sides on a steep face, so it no longer streaks
down a cliff, leans the face by the normal map, shades it by the occlusion and glints it by the roughness, on the
field and on the cliff and rock shapes alike (those wear the land's rock tile by their own colours; the blend of
grounds a cliff carries is not read yet). `relief=0` in the address draws the page as it was.

The rest of the rock. Stones, talus, rubble and pavement wear the land's rock tile, finer on the small ones. A cliff
blends the scree and the soil it carries, a share a vertex in the two bytes a vertex had spare. A material's own
normal map and its occlusion and roughness are read, the frame they lie in worked out on the screen, so dressed rock
and bark take theirs. A pack with no field has no rock tile to wear, and its land shapes' own tiles are not read.

The sky and the air. The converter lays mojulo's own cumulus over a pack that has a field, a file a weather, and the
page draws them in sky space, drifting with the wind and lit by the pack's sun: `clouds=` a weather in the address,
fair unless said, `none` for a bare sky. The page's haze thickens by the square of the distance, as mojulo's does,
where it was by the distance; `air=` haze, mist or fog is mojulo's opt-in air, clear near the eye, lying low and
brighter toward the sun (its veil over the sky and its far softening are not drawn). A shadow's edge widens with the
distance from what casts it, and what is brighter than the screen can show glows. `fx=0` draws the page as it was.

The wind and the view. The converter writes mojulo's own wind beside a pack that has a field: the seeded gust
field's noise, the table of a stem's bend under a load, and how a tree and a tuft take it, blowing the way the clouds
drift. The page bends each tree, shrub and tuft of grass as one stem its own height, by the field's past as a damped
spring remembers it: `wind=` its speed in the address, 0 for still air. The sun's shadows are drawn once and do not
sway. Each copy of a shape is tested against the view and only the seen are sent to the card (`cull=0`, all of them);
the stones the card strews are all drawn.

Fuller plants for an engine that draws more. `export_model` to Unreal takes `leaf_budget`, a whole number: the
plants' triangle budget that many times over (the handoff's `budget`). A shrub keeps the clumps, the sprays and the
leaf outlines its budget made it give up; a broadleaf tree's leafy shoots are gathered in finer cells, each bundle
the size it has on the plain tree, so its crown fills. Absent or 1, every plant is as it was.

The far trees. The converter writes a tree's crown twice more, a quarter and a sixteenth of its leaves kept by a
seeded draw and each grown to cover what the dropped ones did, and its wood once more without its twigs; a shrub
has none. The page picks one a tree by how big it stands on the screen and fades between two by a dither
(`far=0`, every tree whole; `far_at=`, the sizes they change at).

A corner's own alpha. A blended shape whose corners carry an alpha (a painted contact shadow, a shaft of light, moss
thinning out at its edge) keeps it: the converter writes it where a cliff's soil share goes, and the page fades the
shape by it. Water's look is for water lying flat; a blended shape that shares its material and stands (a light
shaft) is drawn as painted. The painted jungle stage draws with its shadows soft and its shafts of light clear.

The understory, arranged. Between the grass and the trees the converter now writes ferns and wildflowers
(`understory.mjs`: a fern grown from the rock flora's, mojulo's wildflowers with a rosette at the foot), their greens
one harmony solved from the pack's own leaves and grass, a role a colour. The page stands them on the card in
arrangements after ikebana, not scattered: from one root, three principals of three heights (the tallest near
upright, the second leaning out to one side, the third low and forward), an odd count of fillers round them with
the tall behind, one bloom at the foot, and a side left open; the side turns over from one arrangement to the
next. Under a tree's crown the arrangement is the wood's (ferns), in the open the glade's (a spire, an umbel, a
daisy). JavaScript runs the same rule in integers first and the two counts agree (`under=`, the arrangements
against the pack's own, 0 none; `under_reach=`, metres they are drawn to).
