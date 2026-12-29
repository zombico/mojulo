# Lantern Channel

One complete clockwise circuit of the water carries 120 litres past the section. Uniform velocity and constant cross-section make the net volume 120 times the signed travel of a parcel in turns, including reversals.

I fit the circular outer rim using the extreme grey-blue pixels along rows and columns. From that centre I measure the clockwise angle to the pink fleck minus the angle to the ochre ceramic. Their difference cancels camera roll, and measuring bearings cancels zoom and translation. The display has no stated connection to flow, so I ignore its motion.

Each row of `relativeTurns` gives the tick, wrapped bearing difference and estimated angular half-width, in turns. For each bearing I allow one pixel of error in the vector from the fitted centre to the patch centroid. A vector of length r gives an allowance of asin(1/r) radians. This is an estimate based on compact patches and the clean rim in the previews. Significant clipping, partial masking, colour changes or lookalike features could defeat it.

I start with the endpoints. For each possible winding history, I expand the previous feasible angle interval by 0.15 turns per elapsed tick in both directions and intersect with all integer shifts of the next observation. I probe gaps where the histories differ, favouring three-tick spacing because 0.45 turn is below a half turn. I try nearby ticks after missed observations. No assumption of constant speed or direction is needed.

When one final integer lift survives, the estimate uses only the endpoint difference plus that lift. The two endpoint allowances add, so intermediate errors do not accumulate. I withhold the result for excessive uncertainty, missing endpoints, inconsistent images or unresolved windings. Candidate volumes are approximate centres of alternatives separated by 120 litres. If the budget runs out, a different sampling order might have resolved the ambiguity.

I checked detection on the four previews and tested synthetic watches with camera motion, both speed limits, a reversal and hidden markers. The previews alone do not establish a net volume for that example.
