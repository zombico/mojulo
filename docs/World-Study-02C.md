# North Reach · Support and construction

19 December 2026 · [Engine plan](Engine-4.md) · [Baseline probes](World-Study-02.md)

## The rule

A place can have several walkable surfaces above the same point. The body keeps its current support until it reaches an adjacent, usable edge. A camera or drawing change cannot select a different floor.

North Reach tests one straight staircase, a broad landing and an apron beneath it. At (0, −1.05) there are two valid contacts. Ash can walk under Reed. Reed cannot step off the front of the landing over Ash. Both can turn and leave. A single highest-point query fails the first case and a fixed ground plane fails the second.

### What the compiler knows

The controllable manifest still names a floor, a shutter, a proxy and participants. The optional flight supplies an ordered list of load-bearing group names, including the final landing, and a signed ascending axis. Every tread is built once. The packer reads each group's actual post-transform bounds. There is no second list of collision heights.

In ascending coordinate u and transverse coordinate v each tread has a start, end, left limit, right limit and top height. Adjacent ends must meet within 0.1 mm. Each rise is positive and at most 0.22 m by default. The landing may be level with the last step. The width must admit the body diameter. The placement check rejects an unsupported starting height.

- A person on the apron enters the first tread at its low end. The sides of this flight are closed. A person walking towards the underside of the landing stays on the apron if there is headroom.
- A person on the stairs can ascend or descend. At the top the traversable width expands to the deck. The only way back down is the shared edge with the last tread.
- Accept a movement after checking the body radius against edges and other bodies at overlapping heights. Move the rig, its proxy and its Rupa contact together. Keep the same identity.
- The gate starts at the specified clear height and holds it until operated. Its closed group still defines the shape. Visible height and collision use the same displacement. Closure cannot start across an occupant.
- Cast local shadows from the visible representation. The wet strip and pilot mark are height-sensitive. Wet soles can leave marks at different elevations. The contact system retains its existing time limits.

The flight encodes connectivity and its physical pieces supply dimensions. A decorative slab alone does not declare a navigable route. This is the distinction between a visible landing and a usable one.

## Two representations, one route

The generator produces an intermediate graybox and a more detailed construction. Both use the same origins, 26 treads, 5 m rise, width, rail limits, shutter, two figure placements, four lamps, camera positions and wet rectangle. The graybox retains safety colour and working lights so its spatial relationships are easy to inspect.

| Stock export | Triangles in pack | Indexed draws in pack | Standalone bytes |
| --- | ---: | ---: | ---: |
| Graybox | 4,874 | 34 | 1,832,261 |
| Construction | 19,166 | 35 | 2,600,449 |

Pack counts exclude repeated shadow, reflection and presentation passes. They are not frame-rate measurements.

The construction adds the exterior panel grid, roller slats, drain and lane marks, housings, railings, pipe runs, inlet rings, crane, headland and sea. Paint and concrete have different roughness responses. Appearance changes remain opt-in on named groups. A separate flat top face qualifies for the existing planar mirror pass. Its visible underside remains a different mesh. The damp apron can reflect a fixture without wetting the person everywhere. Rupa's shallow contact rectangle is the source of the transferable moisture.

## Test the relationship

The test decodes both exported pages and runs their packed rows through the same participant and material memory code used by the viewer. It compares seven recorded states including mark positions. It checks every tread, protected edge, control and form change, ascent, descent, blocking during gate occupation and closure after exit. Both runs matched. The two-level demonstration is an extra export initialized at the measured positions for easy inspection. It does not restore the runtime clock or marks.

With the patch applied on b70f62d, run from control with dependencies installed.

```sh
work=$(mktemp -d)
export MOJULO_HOME="$work" SQLITE_PATH="$work/engine.db" MOJULO_OUTCOMES_DIR="$work/out"
export MOJULO_SEMANTIC_INDEX_DISABLED=1
mkdir "$work/recipes"
node scripts/north-reach.mjs "$work/recipes/gray02.json" gray
node scripts/north-reach.mjs "$work/recipes/reach02.json"
node scripts/recipes.mjs --in "$work/recipes"
node scripts/mcp-stdio.mjs call export_model --json '{"ref":"gray02","format":"webgpu","write":true}'
node scripts/mcp-stdio.mjs call export_model --json '{"ref":"reach02","format":"webgpu","write":true}'
node scripts/check-north-reach.mjs "$work/out/gray02/world.webgpu.html" "$work/out/reach02/world.webgpu.html"
```

## What still needs work

This is one axis-aligned run with closed sides, a rectangular continuous apron and a protected landing. Treads are discrete contacts at the body centre, with no articulated foot planting. It does not solve arbitrary meshes, branched stairs, elevators, falling, full-body clearance against all decoration or a traversable room behind the upper door. Static blockers remain authored rectangles. The machinery is built procedurally from faces. The separate 03A assembly format has not been merged with the participant path.

The headland and sea are scenic geometry. The wet strip has existing explicit Rupa contact and stamp rules. There is no fluid transfer between sea and hall, no simulated flooding, no emergent footprint claim and no measured hardware performance. Surface variation, fixture spill and reflections are a first look. The level still lacks the coastal depth, wet break-up, machinery complexity, worker animation and weathered material fidelity of the generated references.

The next question for matter is whether one change in water elevation can update the visible boundary, the set of immersed contacts and the dry-out history, while the upper landing remains unaffected.
