# House Lights • Studio Bible 04

This source checkout omits generated files. Start with the [branch handoff](../README.md) to rebuild the study in a scratch directory. The instructions below describe the original study package.

Open Studio-Bible-04.html offline. All ten games are embedded. Press 1–4 to choose, or use the buttons. Escape returns to the collection. Selections last until you restart a game or reload. The initial page hides the key. The archive, including this file, contains spoilers.

## Reproduce

Run bash verify.sh at the root using Node 24 and Python 3 with Pillow, librsvg, libcairo and DejaVu Sans. To build just the viewer from the recorded results, run python package.py followed by node smoke.cjs. The host test uses DOM stubs. No browser executable was available to verify live layout. Game logic is tested by recursively visiting each legal action history. Every distinct SVG is parsed for XML correctness. Rasterization uses the original SVG in the opening and after two choices along the first path. Normalized singulars in the earlier host are retained for display only.

## Mapping

See protocol.md and inputs.sha for frozen inputs and reader orders. The folder bay inherits A, elm inherits B, ash inherits C, and oak starts without a bible. Each inherited bible is a verbatim copy from generation one of Studio Bible 03. The prior folder contains both prior games per studio, used to build the reference panels and interactive collection. The common technical instruction to authors was to occupy all studio offices, use the given folder only, read brief.txt and inherit bible.txt if present, produce the game and title and write up to 65 words on what they protected and how the mechanism works. The reader folders contain anonymous evidence and the raw answers. Panel labels are local. scores.py maps them back into public order. Images and texts are generated from state. No externally sourced art is needed.

After the planned readings a fourth reader tested action labels only. See followup.txt and actions.py. This retains the labels’ words, counts and branch menus, and removes story prose, final text and images. The new games use illustrative scores and music as fiction. No actual audio or microphone is involved.
