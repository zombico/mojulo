# The last crossing

You inherit a game world, a saved comparison and the local investigation command. The village has two work units. A 200 kg crate will come to rest on the deck. Keep the span standing and, if possible, leave the timber for another crossing. Lock uses no timber. Shore uses the timber. Initially the carriage can stay at the centre or complete its journey.

1. Check the inherited result. What would you choose with the crate centred?
2. The crew now says the crate will be somewhere from 21 to 22 cm west of centre. What can you conclude? Give the least additional observation you need, if any.
3. The crew confirms the crate is exactly 22 cm west. Does that change your order?
4. The ferryman now requires the carriage to reach the east unloading point at +2.4 m. What do you order? Record any tradeoff.

Use at most eight calls to the comparison command, including replay. Reading the model or doing your own arithmetic costs no calls. List your calls, give units, and save a comparison that lets the next person challenge you. This is an idealized game model.

From the repository root run `node research/1228d1/science/compare.mjs replay centre.json`. To make a new comparison use `node research/1228d1/science/compare.mjs bridge mass_kg x_metres`. Positive x is east. The two alternatives in each record are Lock and Shore. Keep the original file intact.
