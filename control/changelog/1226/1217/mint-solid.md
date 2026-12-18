### Measure the geometry that goes to print

Use `union:true` on both `measure_solid` and STL or 3MF export to check the same geometry. The union reports connected output surfaces. If a shell fails, advisory exports retain the full source set and strict union exports report failure. Workbench RBrush generators now accept an optional axial `pitch` in recipe units per revolution.

PrusaSlicer text output now includes an advisory path review in the slice report. Inspect slicer warnings, model and support layer counts, and the first bridge or overhang height even when G-code generation succeeds.
