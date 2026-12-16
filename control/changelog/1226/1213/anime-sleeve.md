### A detached upper sleeve and a local Mugen fit

Use a sleeveless top and add the sleeve as a piece in a layered hero outfit.

```json
{
  "type": "outfit",
  "style": "casual",
  "language": { "top": { "sleeve": "none" } },
  "pieces": [{ "kind": "detachedSleeve", "gap": 0.024, "hold": 1, "thick": 0.003, "pair": true }]
}
```

Choose `side` of `R` or `L` for a single sleeve. Otherwise the outfit symmetry applies. The opening uses trim, the lining uses shade and the cloth defaults to secondary. The piece clears the default Top paint on the selected arms. It leaves physical shirt sleeves in place.

Dimensions are metres before body scaling. Gap (0–0.05) allows extra room at the opening. Hold (0–1) pulls the binding and cuff toward their minimum clearance. Thick (0.001–0.008) sets the fabric gauge. These control the fitted mesh and the arm rig carries it through poses.

For rolled wrap shells, `mugenProfile` accepts 2–16 ordered stops from 0 to 1. Each stop sets `at`, `gap`, `hold` and optional `wall`. The effective gap adds the unheld portion to the shell's minimum Mugen clearance. Optional innerDrop and innerTaper lower and narrow the inside of the opening. Shells without a profile keep their prior fit.
