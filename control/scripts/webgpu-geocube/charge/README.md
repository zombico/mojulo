# Power & Presence

Run `node control/scripts/webgpu-geocube/charge/bake.mjs` and open the generated Power-Wake.html. Run the adjacent check.mjs with Node for the response checks.

This standalone experiment extends the December Wake Lab's emitter in the lab itself. The three-argument call keeps its original response. An optional fourth argument chooses a power profile.

```js
field.emit(position, strength, seconds, {mode:'spiral', spin:-1, pair:true, hold:2.2})
```

* burst holds the scenery steady during charge and sends one delayed outward impulse.
* spiral uses the Vāyo radial turn law. The pair option places a counter-rotating core on each side. Sampled Taiji strands draw the luminous guides. Hiding them leaves the receiver motion intact.
* gather pulls inward and then releases outward. Timing depends on distance and medium, and gain depends on distance and receiver mass.

The same five receiver types, arrangement and timeline are used in each view. The barrier blocks the line from source to receiver at emission. It is not a collision solver for spinning objects. The scene uses Canvas 2D and prescribed animation curves. Props reset between takes. The profiles have not been wired into game defaults.
