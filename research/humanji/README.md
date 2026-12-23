# Humanji consolidation handoff

This branch preserves a line of Mojulo research from Midgard through Humanji 18. Start with [the current executor](H18/executor.js), [Iva’s trait card](H18/iva.json) and [the fitting notes](H18/README.md). The studies live here in isolation. No runtime registration, change to the main control tree or installation is required.

## Replay from a checkout

Use Node 24 (tested with 24.24.0) and a POSIX shell. Run from the repository root in a clean working copy. The replay regenerates local fixtures, including H18/iva.json. Keep custom cards elsewhere.

    sh research/humanji/replay.sh

Open research/humanji/H18/Humanji-18.html in a WebGL 2 browser. Compare episodes 09 and 13 at full reach and watch the rebuild counter. The same run writes H18/Iva-18.glb. For the optional studio still, run Blender 4.3 from H18 with blender -b -P studio.py. The PNG, GLB, viewers, profile and head caches are generated locally. Run each historical study from its own directory. The early Python builds now write locally. Build H3 before H4. Run H16/verify.mjs before the H17 or H18 inheritance scripts. The H18 replay covers the current dependency chain and uses the preserved H11 Vajra module. Historical directories are snapshots with deliberate duplication.

## What to preserve

- **World and person.** mid and M02–M08 move from a shared encounter to present conditions, choice, disposition and Iva outside a premise. Start with M08/Iva.json. Carry [fiction/1](H18/Mojulo-Fiction.md) through every export. All generated people are fictional. Any resemblance is incidental.
- **Performance.** M09 is also Humanji 01. H2–H4 carry one scene across media and continue it from changed obligations. Let the next depiction choose gestures and props. Keep the consequences of a character's actions.
- **Embodiment.** H5–H8 map conditions to physical traits. H7 supplies the face description and hand measurements. H8 supplies the fiction record. H9–H11 explore transfer, feasibility, Vajra and Groundfall. H18 takes H11's first rest frame and uses a stationary Groundfall fit.
- **Practice.** H12–H16 explore tension, breathing, fatigue, sensing and prediction. H16/practice.mjs owns the history update. H18/inherit.mjs extracts episodes 9, 13 and 18 from the shell policy with the exception enabled. H18 uses those saved histories. It does not learn from viewer playback.
- **Depiction.** H17 is the clay baseline. H18 samples Shalla profiles and a relational head, builds a dressed skinned mesh, applies Ensoul channels and exports an animated GLB. The sampled shape is separate from the arm lengths. A fuller body has no automatic strength or personality bonus.

## Evidence and limits

The staged source replay reproduced the supplied H18 HTML and reference GLB byte for byte. The 37-bone GLB was imported in Blender. The viewer test substitutes a DOM and renderer. Live browser layout, GPU rendering and timing still need a browser pass.

H18/checks.json covers 9,801 samples on the athletic build across lengths, widths, histories, targets and phases. It measures bone lengths, wrist anchors, planted feet and loop closure before export. H18/reuse.json covers a separate experiment. On each of four profiles, changing episode 09 to 13 in place produced identical GLB bytes to compiling 13 afresh. At fixed lengths, a 660 mm request reached 660 mm then about 632 mm. The mapping from surprise to reserve and tuck is authored. These are kinematic checks. They establish neither dynamic balance nor grip force, collision freedom, perceptual identity or general acting ability.

## Recommended consolidation order

1. Compare H18/control/lib and the historical vendor copies against the target branch. Treat them as pinned research dependencies. Reuse the canonical modules where equivalent. Keep the licenses and avoid introducing parallel production copies of Three.js, Groundfall or Ensoul.
2. Keep compile, sample and export as a small functional interface. Each executor owns one mutable actor. Split static fit inputs from live guidance. Preserve explicit zero overrides, provenance and the fixture comparison before optimizing. Material changes currently rebuild the mesh. Profile and face caches are generated offline from Iva, so arbitrary new faces require a new bake.
3. Test a second fictional adult and a different two-hand task before generalizing. Hold geometry fixed while changing experience, then hold experience fixed while changing reach. Check that no actor shares mutable memory or pose state. Compare cached and fresh exports, and inspect extreme fits from multiple angles.
4. Resolve visible sleeve and hand intersections, foot support under load and browser performance before promising production use. Keep the fictional scene and measured outcomes as regression fixtures. Promote only the pieces that transfer.

The H18 adapter does not execute every prior model. For example, H16's effort planner is upstream evidence for the histories. The offer itself uses a constrained target, posed fingers and stationary legs. No MCP or PCB integration is implied by this snapshot.
