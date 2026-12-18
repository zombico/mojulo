### Fit assemblies to a printer bed and check their moving parts

- Added `mojulo script print-bed` for opt-in splitting of flat stock with paired drop-in dovetails and reusable multi-plate packing of parts graphs. Exports per-part STL, plate 3MF, assembly and print transforms, and an advisory report. Includes a drawing stencil fixture and geometry tests.
- Added opt-in two-axis decomposition for raised bases, paired puzzle and dovetail joints, vertical assembly order and STL insertion checks.
- Added print-latch for a printable quarter-turn cover fitting with keyed entry, anti-rotation pin, gauge set, STL motion checks and static support analysis.
- Extended fabricator planning and the OEM inventory with a quarter-turn kit, a shared drop pin, cross-pin retention and metric mounting holes. Print-only planning excludes purchases. Manufacturing jobs share diametral fit conversions, component counts and assembly identity across bed and mould layouts.
