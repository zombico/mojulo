# Power & Presence

Add a wake to a named status in `play.looks`. Apply that status to a character through the usual cast or status operation.

```json
{
  "looks": {
    "awakening": {
      "aura": "power-up",
      "wake": { "mode": "gather", "hold": 1.2, "dust": 144 }
    },
    "gust": { "wake": "burst" },
    "counterturn": { "wake": { "mode": "twin", "spin": -1 } }
  }
}
```

The Three renderer starts one wake at the character's feet on activation. It runs on world time and finishes independently of the status. Its position stays fixed. A new start time triggers it again. The original power-up preset stays unchanged.

* **burst** waits, then pushes outward. Use `hold: 0` for an immediate pulse.
* **spiral** turns around one core during charge and slows after release.
* **twin** turns around two opposing cores.
* **gather** pulls dust in, then throws it outward. Loose stones only respond to release.

The optional settings are `hold` in seconds (0–8, default 1.2), `strength` (0.08–1.5, default 1), `spin` (1 or -1), `dust` (0–240, default 144 for gather and 88 otherwise), and `leaves` (0–80, default 0). Use zero for both counts to move only eligible scenery. Leaves are local particle accents. Trees keep their leaves.

Foliage, hanging cloth and water receive the same profile where the scenery channel is active. The channel supports two simultaneous scenery pulses. Local particle clouds are capped at eight. Cover is sampled at emission. These visual responses do not change collisions or gameplay.

## Preview

Run `node control/scripts/webgpu-geocube/charge/bake.mjs` and open the adjacent Power-Wake.html. The Canvas comparison shares the engine's profile and wake solver. For visibility it uses a 2.2-second hold, 110% initial strength and the same bed of 220 dust particles in each view. Hide the aura to isolate movement or toggle Add leaves to compare. Run the adjacent check.mjs with Node to test the emitted functions.

## Taiji fields

Use `get_play_vocab({id:"play-elements"})` or run the following from the control directory.

```sh
node scripts/mcp-stdio.mjs call get_play_vocab --json '{"id":"play-elements"}'
```

The following entry belongs in `play.looks`. Trigger it with a status whose look is `updraft`.

```json
{
  "updraft": {
    "aura": "power-up",
    "field": {
      "type": "taiji", "pattern": "spiral", "chirality": "left",
      "shear": 0.32, "radius": 5, "lift": 1, "hold": 1.2, "dust": 144
    },
    "influence": { "grass": 0.8, "cloth": 0.7, "water": 0, "dust": 1 }
  }
}
```

Choose either `wake` or `field`. Fields accept the same four patterns and budgets. The default pattern is spiral. Chirality (right by default) and shear (0 to 1, default 0.32) tune spiral and twin. Shear changes the rate inside and outside each core. At zero, the original Vāyo rotation remains. In flow styling the aura's central column and inflow also use the signed rate. Only the environmental twin profile splits into two cores.

Radius (1 to 8 world units) overrides the strength-based reach. Lift (0 to 2, default 1) scales vertical particle motion. Influence weights (0 to 1, default 1) scale the response of grass, cloth, water, dust and loose leaves. Leaves need a positive particle count even when their influence is 1. The power preview's second control row isolates each material. Try the barrier and lower the radius to see the difference between shelter and distance.

The Three status runtime samples JavaScript. The separate shear exhibit uses the same local orbit and rate on Canvas and WebGPU. Rebuild it with `node control/scripts/webgpu-geocube/bake-taiji-shear.mjs` from the repository root, then open taiji-shear.html with `?check` for GPU readback.

Taiji-Play.json is a complete example play block for a world with a hero named `hero`. Its start cue applies the field for one charge. Merge the looks and cues into existing play data to preserve other behaviours.
