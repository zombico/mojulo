# Hard-surface polish

Keep the visual language angular. Flat panels and real parting lines should
stay crisp. Where an edge is meant to be rounded, a small physical bevel
should carry an uninterrupted highlight, instead of reading as another
full-sized polygon face.

## Authoring order

1. **Structure.** Build the enclosure, panel, lid, and hardware as separate
   named parts. Use a radius only on the edges that should carry a highlight.
   Keep fasteners and seams separate. Give the curvature 3–5 segments per
   quarter for a hero close-up; use fewer at distance.
2. **Normals and finish.** Use the analytic normals the bevel helper emits.
   Paint, matte plastic, a dial cover, and exposed hardware should not all
   share the same reflection response. Set finish by render group, leaving
   explicit materials in control unless replacing them intentionally.
3. **Shot.** Choose one key direction that actually grazes the bevel. Fill
   enough to read the front plane, and ground the feet with contact shading.
   Check the silhouette and the top-edge highlight from two angles; do not
   hide geometric artifacts by making the whole object shinier.

## On this branch

The `mint_solid` code workbench can call
`ctx.solids.bevelBoxFaces({ center, size, radius, segments, face })`; see the
[code card](../control/lib/graph/solid-vocab/code.md#angular-casing-with-rounded-edges).
Set `hardSurface: { shot: 'studio', finishes: { shell: 'enamel' } }` in the
same spec. Regular workbenches can set the same shot/finish options on
existing named groups. The finish uses the existing material channels, and
the live highlight respects authored per-corner normals only on explicitly
opted-in untextured surfaces. It is not global smoothing or a physically
based rewrite of the browser renderer.

The first slice is static workbench objects. Existing scenes are unchanged
when the new options are absent. Window light, terrain camera staging, and
character materials are separate follow-ups; don't claim those upgraded from
an object proof.

## Re-run the proof

From `control` after `npm ci`:

```sh
node --loader ./scripts/mcp-stdio-loader.mjs scripts/hard-surface-proof.mjs /tmp/receiver-proof
```

Open `faceted.html`, `rounded.html`, and `finished.html` offline. Use the
Studio and Bevel close buttons. The first change is edge segments and
normals, not more shine. The second keeps positions identical and changes
surface assignments and contact shading. `manifest.json` records both
camera definitions and the position hashes. Add `--capture` to drive the
same views via the standard deterministic capture API instead of the UI.
