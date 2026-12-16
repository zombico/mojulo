### Waist panels, split coat tails and ribbons

Add any of these pieces to a layered hero outfit. Each attaches to the pelvis independently of a shirt or coat.

```json
{
  "type": "outfit",
  "style": "casual",
  "pieces": [
    { "kind": "hipPanel", "side": "R", "len": 0.38 },
    { "kind": "coatTails", "len": 0.58 },
    { "kind": "waistRibbon", "side": "R", "len": 0.49 }
  ]
}
```

The panel and ribbon accept a side or `pair: true`. The tails always come as a pair. Lengths are metres before body scaling, from 0.15 to 0.85. The Mugen profile releases the fabric below the clasp. The lining and hem share the mesh, including the ribbon's fork.

Each hanging piece declares a root and rigidity for the existing flow solver. Override `rigidity` with a number from 0 to 1 or a cloth word such as `soft` or `crisp`. A static export keeps the authored silhouette. Use flow for secondary motion.
