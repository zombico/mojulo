### Trouser knees and tucked waists

Opt-in study based on ba1cd5d4. Select the treatment on the authored plan before expanding it.

```js
const plan = heroPlanOf(hero);
plan.tailoring = { ...plan.tailoring, transitions: { knees: true, waist: false } };
const { recipe } = expandLayeredManifest({ kind: 'layered', hero, plan }, { from: 'plan' });
```

Use knees for fitted long trousers. The two leg pieces each gain three support rows near the joint. Their front profiles round into the overlap while the rig and seat stay unchanged.

Use waist for a fitted tucked top with a belted A-line skirt. The top grades from its middle row toward the skirt lip and the belt fits over that transition. Outer layers and the petal dress are outside this study. This does not add an outfit or change a law default.

Check standing, deep knee bend, trunk curl and reach on both adult anime builds. Compare the knee in profile and the buckle and side edges at the front and three-quarter angles. Revalidate against newer garment laws before promoting.

## December 15 · shared front contour

New adult anime outfit cards use outfit law 19. The source available here carries laws 1–12. Numbers 13–18 are reserved for the separate studies and remain unsupported on this branch. Keep those numbers distinct when integrating. Existing law 12 and earlier recipes retain their recorded fits. To compare a previous outfit, mint a new copy with its outfit law omitted and keep the original for reference.

For a close or fitted top over a bust, the expander selects `contourFront`. The generator samples the profile by torso position, using rib width and bust projection. The front remains continuous across the centre. Waistcoats and jackets follow the inner panel positions before their own tailoring. The collared shirt pass preserves the front while it cinches the back. A strapless top skips the full-height button row.

The earlier `transitions.bodice` switch remains available for authored studies. No switch is required on new eligible cards. Loose and eased tops, explicit girth, Iris petal construction and other body systems retain their own treatment. This change does not enable the knee or waist studies by default.

The tests project bust vertices against the shirt triangles at rest and in a curl and reach. The suit check also projects both shirt peaks against the jacket. These are sampled poses, not a continuous cloth collision solver.

## December 15 · shoulder view

Outfit law 20 selects `shoulderRoll` for the close anime front when the garment extends onto the shoulder. It brings the far panel behind the centre in the high side view and eases the side of the chest into the armhole. The correction fades out at the shoulder seam. Collared shirts retain the corrected yoke through the second fitting pass. The body, sleeve pattern and waist keep their existing geometry.

Compare the casual tee from 79 degrees of yaw and about 34 degrees above it. Check both the profile and front bend for a second edge. The earlier law 19 profile remains available through the outfit stamp. Strapless and petal cuts keep their separate edge treatment.
