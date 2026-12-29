# Lantern Channel

The measurement is signed volume transported across a section fixed to the tank. The uniform flow and constant cross-section imply that one net circuit by the fleck transports the full 120 litres. Reversals cancel.

I fit a circle to the outside of the grey rim in each photograph. I locate the two compact colour patches by their pixel centroids and check their size and radius against the previews. With image y increasing downwards, atan2 increases clockwise. Subtracting the ochre bearing from the pink bearing gives phase in turns modulo one, independent of translation, zoom and camera roll. I use no motion from the display.

Both endpoints are essential. I probe near the middle of the widest unresolved gap, skipping photographs already taken. The bound on travel is 0.15 turn per tick. For each possible cumulative whole-turn offset I propagate an interval of phases through that bound and intersect it with the next measured phase interval plus each admissible integer. Joining intervals by their outer bounds can preserve extra possibilities. I report a number only for a unique final offset and sufficient endpoint precision. The volume is 120 times final minus initial phase including that offset, clipped to the physical range of ±432 litres.

Evidence rows give the tick, relative phase and estimated absolute tolerance in turns. Each bearing allows 1.2 pixels of combined centre and spot error, increased for an undersized patch, converted to an angle by arcsine. These are working tolerances for compact spots like the previews, not guaranteed bounds for arbitrary imaging conditions. Intermediate errors affect the possible windings. Only endpoint errors enter the final precision estimate once the winding is established.

Severe cropping, altered colours, occlusion or duplicate features may prevent registration. Missing markers leave no reliable tank-relative phase at that instant. An unresolved winding after 16 calls warrants withholding the estimate, although different sample choices might have helped. I tested the image readings on the supplied previews and the winding calculation on synthetic watches with changing framing, reversals and gaps.
