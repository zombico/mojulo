# Wet pavement: Rain Market puddles

The painted World renderer uses actual scene reflections for `wetRoad`
instead of stretching a synthetic highlight from each lamp. This is the
direct Astra Rain Market technique: a deterministic pool shape in world
space, stronger reflection and less distortion inside the pools, and a
lighter, rougher reflection between them. It replaces the old wet-road film;
it isn't a second reflection painted on top of it.

## Use and compatibility

Supply the same `wetRoad.quads` as before. The polygons bound where the
effect can appear. `metersPerUnit`, if provided to the World emitter, keeps
the puddle frequency consistent across scene units.

Optional `wetRoad.reflection`: `{ color: '#999999', origin: [0, 20] }`.
The color is the reflection's overlay tint, not the road paint; origin
sets mask phase in world X/Y, independent of the camera. Rain Market uses
`[0, 20]` to reproduce the original phase. `reflection: false` leaves the
puddle pattern and a cheap sky sheen but skips the mirrored render.
`zenith` and `horizon` supply that fallback; the old `lamps` array is no
longer needed by the film. Actual lamps, lanterns, signs, and shopfronts
are reflected because their geometry is visible in the scene.

The perspective viewer uses one 640 × 360 target without multisampling
when a wet plane is visible. Coplanar patches share the pass; when several
heights or slopes are visible, the closest visible plane reflects the
scene and other planes use the sky fallback. The renderer hides its wet
film during that pass to prevent feedback. No wet polygons means no
reflection code or render target in the emitted page. This change does
not affect separate ocean, river, or form-renderer water/light channels.

The mirrored camera and clip setup adapts the MIT-licensed
[Three.js Reflector](https://github.com/mrdoob/three.js/blob/r170/examples/jsm/objects/Reflector.js);
see the existing vendored Three.js license.

## Rain Market proof

The after build removes only the old decorative puddle/glint faces and
uses the new renderer in their place. All remaining face attributes,
camera positions, and the walk route match the old native build. Dusk and
dawn were verified in offline Chromium, including the low-cost fallback.
These checks confirm appearance and browser execution, not GPU frame time.
