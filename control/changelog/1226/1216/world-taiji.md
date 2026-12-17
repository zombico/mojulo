### World Taiji currents
Three.js worlds can carry independent dust and leaf spirals through compose_world overrides.taijiFields. Place one at a point, move it along a path or attach it to a moving actor. The world clock controls start and duration. Existing status wakes are unchanged.

Opt in to environmental response with per-field influence for dust, leaves, grass, cloth and water.
A current can move existing scenery with both particle counts set to zero.

Branch a current at its tip with branches. Child currents inherit the parent's motion and
material gains, can reverse rotation and set the shear band, and share its tracer budget.

Use fire, fountain and debris gains to lean flames, bend water jets and mist, and carry
loose status fragments at launch. Jet outlets and basin impacts stay fixed.

Workbench rbrush generators turn fixed Taiji fields into coils, lantern ribs and branching
blooms. The recipe stores generator controls, and the existing sweep renderer and GLB
exporter receive the same generated parts.

Agents can find RBrush shapes and local Taiji currents from descriptions of the
object or motion through the routing cards and vocabulary indexes.

An optional WebGPU study runs seeded dust and leaf routes in a compute shader,
checks their positions against the CPU and measures both paths in the browser.

The scaling lab measures 1K to 128K dust tracers across eight currents, including
fork depth, dispatch batching and matched offscreen drawing.
