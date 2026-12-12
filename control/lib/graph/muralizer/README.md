# Muralizer

Generate layered street art from JSON with Node 22+ and no dependencies. Run from this directory or pipe one mural on stdin.

```sh
node render.mjs '{"subject":"heron","palette":"tide","seed":17}' > flight.svg
node render.mjs '{"subject":"fox","scenery":false,"mirror":true}' > stencil.svg
```

Use `muralSvg(spec)` for editable SVG or `paintMural(spec)` for the same filled polygons in painter's order. The design space runs from (0,0) at top left to (1200,500) at bottom right.

- Pick heron (default), fox, lotus or none. Set scenery to false to isolate the subject. A seed changes clouds, stars, ridges, water and foliage. Mirror flips everything horizontally.
- Use tide (default), dusk, ink or seven #RRGGBB colours in order of sky, haze, hot accent, gold, light, shadow and foliage.
- Add up to 128 filled convex polygons with 3–32 unique integer vertices each in perimeter order. Split concave designs into overlapping convex pieces. Custom shapes appear last. An example of a standalone stencil follows.

```json
{"subject":"none","scenery":false,"shapes":[
  {"fill":"#ff5533","points":[[340,250],[600,20],[860,250],[600,480]]},
  {"fill":"#202238","points":[[450,250],[600,170],[750,250],[600,330]]}
]}
```

In Mojulo use gallery.json as a workbench manifest or add its murals array to a mesh world. The workbench spec accepts up to 24 murals. Use distinct string IDs for later edits. Width defaults to 12 world units. Height is 5/12 of width. The at vector anchors the bottom centre and yaw is in degrees about Z. Zero faces −Y. Paint is a stack of open triangles extending outward by up to 0.1% of width. Keep lettering slightly ahead of it, for example at [0,-0.02,1] over a default mural. Placement is manual on flat surfaces. The SVG ignores world placement.
