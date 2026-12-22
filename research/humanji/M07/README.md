# Midgard 07
Read Midgard-07.md for the portrait. Iva.json contains the sheet in the sheet property and the inherited fictional provenance declaration alongside it. Give a new reader only Iva.json for a premise-free input. The private point is available to that reader, so use pickPoints for a scene that should withhold it.

To rerun the selection check, use a Mojulo checkout at 4d6e0e449013ac8aaa760c5f81f0709770afc7d5 (PR 255). From this directory run

    node check.mjs /path/to/mojulo/control/lib/graph/scenario/sheet.js

This reads points.txt, rewrites Iva.json and audit.json, and checks deterministic replay and secret handling. The two imported Mojulo source files are external. The test uses keys solo-0 through solo-999. It generates no performances.
