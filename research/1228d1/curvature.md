# 1228d × Virtual GPU
## The law of curvature

**Store the law of curvature. Manifest only the geometry the observer requires.**

A round postbox stays round when the camera moves away. Its mesh can change. A hexagonal bolt stays hexagonal when the camera moves closer. Its six faces give a wrench purchase.

The first decision is whether a facet belongs to the object or to the approximation.

### Who decides what

| Owner | Decision | Example |
|---|---|---|
| Earth | What is physically present and what can interact | Axis, radius, profile, wall thickness, openings, material and contact surface |
| Sky | Which features carry the intended appearance | Keep the cast shoulder round, the letter slot legible and the brass lip crisp |
| Observer | Which consequences are visible or relevant now | Outline, moving highlight, shadow on the pavement, reflection in glass, hand contact |
| Virtual GPU | Which supported representation satisfies those needs within budget | Smooth normals, more contour samples, an analytic intersection or a combination |

The world can store a turned object as an axis and a radius profile along it. Mark smooth spans, sharp changes, intentional facets and attachments. Preserve that description when exchanging a mesh for another representation. Where only a mesh survives, treat an inferred profile as a proposal until checked.

### Choose by the visible failure

1. **The highlight breaks into stripes.** Keep the vertices. Derive the shading normal from the intended curve and interpolate across each smooth span. Split normals at a designed crease.
2. **The rim, silhouette or shadow has corners.** Refine the part of the contour responsible for them, or use an analytic intersection where supported. Shading normals alone cannot move an outline or block a ray.
3. **The surface already looks right.** Retain the current representation. Spend nothing further unless another view, light or task reveals a failure.
4. **The budget cannot preserve a defining feature.** Protect it with a minimum representation, simplify elsewhere and report any remaining conflict. Preserve interaction geometry independently.

A small fitting may cast a large shadow. A reflection may show the back of a nearby object. Check the relevant projections before releasing detail. Keep stable object IDs and separate thresholds for adding and removing detail so small camera movements do not cause flicker.

### A measurable starting point

For a regular inscribed polygon with projected circular radius R pixels and n sides, the largest gap between a chord and its arc is

    gap = R × (1 − cos(π / n))

Choose the smallest permitted n with gap at or below the chosen tolerance. At R = 30 pixels, 18 sides give a gap of about 0.46 pixels. Half a pixel is a starting tolerance for this study. A perspective silhouette, a glossy reflection and a shadow may each need their own check. For an analytic cylinder the renderer can solve the side intersection from the radius and axis, then test its finite height and caps. That still costs work per ray.

### The West & Pine check

In the close postbox comparison, the two 28-sided versions used the same 2,336 triangles. Smoothing the normals around the turned surfaces lowered full-frame mean squared RGB error from 4.476 to 1.453 against a 160-sided smooth reference. The original 2,864-triangle version scored 2.841. The stricter half-pixel estimate requested 42 sides at that distance. The 28-sided study deliberately tested a looser outline.

These results measure image agreement and triangle count. They establish no general runtime advantage. The [Roundness study](roundness/README.md) includes the renderer, comparison data and portable normal calculation. The ring helper uses the shared chord calculation with an even-sided minimum of eight.

### Acceptance test

Move the light with the camera fixed. The highlight should travel smoothly across enamel and break at the slot. Move the camera with the light fixed. The ring can lose sides while the silhouette remains within tolerance. Place a wrench on the bolt. Its flats must still work. Return to the first view. The same object, attachments and material should still be there.

**Light reveals where the approximation fails. Construction tells us which edges must survive.**
