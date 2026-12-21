# Stonework · Earth masonry study

A wall-local representation for the Last Train station. The JSON layouts are the editable state. The elevation and the Earth adapter use the same clipped polygons. This is a study on the 6E wider-light variant. The integration is local to this scene.

## Contract

Each mojulo.masonry/1 row stores top and bottom, ascending shared joints, and one source block per interval. Coordinates are millimetres from the top left of a 6,000 × 4,350 mm face. Projection is an offset along the east axis inherited from the station. The horizontal coordinate follows the inclined wall in plan. A unit has a stable ID, tone and depth. The station owns the arched opening, sill, jambs and panel boundaries. Eighteen arch units follow the curve. Mortar reduces usable width and height. The layout retains blanks behind the aperture so changes of joints are reversible. Only the clipped faces enter the model.

The elevation exports polygons with IDs, kind and depth, plus the entire JSON state inside the SVG metadata element with ID earth. Import uses only this metadata or a JSON file. A path-only SVG is not supported. The model does not consume a raster, an SVG texture or arbitrary SVG scripts.

The Earth adapter places each profile on the original façade and triangulates the cap, bevel, sides and back. It replaces the near masonry and surround and retains the opening, timber, glazing, window dressing and shadow maps. The wall is facing stone over the original solid backing. The projections, fixed trims and mortar are visual construction choices. No structural certification or physical load calculation is implied.

## Verification and replay

Use the Alpha 6C dependencies, ImageMagick, Chromium and Node, with the same THREE_BUILD and MOJULO_CHROMIUM overrides if needed. From an empty output directory set src to the absolute path of docs/world-masonry and run

```sh
node "$src/layout.test.mjs"
node "$src/check.mjs"
convert field1.png -resize 1104 -quality 91 preview.jpg
node "$src/build.mjs"
```

The deterministic test covers 144 variants. The browser test verifies each outline in world coordinates after transforming it back to millimetres. At seed 17, moving joint 2 of course 9 from 1,307 to 1,387 mm changed only r9s2 and r9s3. The irregular, ashlar and running layouts produced 198, 157 and 212 stones respectively, including trim. All three and the joint variant passed 2,230 vertical probes apiece on the two 6C routes. See checked.json. These checks apply to the tested states. Custom layouts are validated for dimensions and order but not automatically walk-tested.

In the offline viewer, select a polygon, move the shared joint or change projection, then build in 3D. Use Elevation and Locate stone to follow its ID into the scene. Amber in the editor shows the opening or selection and is excluded from the SVG geometry.
