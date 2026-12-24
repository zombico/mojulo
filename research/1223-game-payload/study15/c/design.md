# Lockshoe

A dock courier wears a pair of spring steel soles. Think of a speed skater crouching at the line. Squeezing the lever digs in both heels and folds the knees. You can look down the next lane while still bleeding speed from the last one. Let go and the steel opens under the first few steps. You stay on the ground throughout.

## At the controls

* Point the stick to run. Use about half travel to cross a stone landing sideways. Go full tilt along the boards.
* Hold B to brake and wind up. Keep steering as you sink. Release B with the stick pointed where you want to go. From rest the crouch fills in 25 ticks, a little under half a second. Catching a fast run fills it sooner.
* Brake just onto stone and allow about a metre to settle. Shuffle across to line up, squeeze, aim and go. On the last landing brake about a metre short of the disk's forward coordinate, then ease sideways onto the brass and stop.

## Why it feels this way

The same squeeze ends one movement and prepares another. Spent compression buys acceleration for up to 16 ticks, so the reward is leaving a small landing cleanly. A neutral release slowly unwinds and never propels you. A start without squeezing works with enough space. The full-stick target is always 6.78 m/s. A bounded fraction of velocity error is closed on each tick, keeping the speed within that circle even through a reversal.

The runner gathers the feet faster under braking. Each half cycle trades support. The knees dip through midstance, then traction peaks late in the step. Spring compression accounts for most of the visible crouch. The simulated spring approximates leg effort and recovered momentum, without modelling energy conservation. Weight stays constant and the surface never changes steering.

## What to expect

New players may brake too late, then try to save time by cutting diagonally across an entrance. The final span punishes that most. Sustaining 60/11 m/s forward or better keeps a complete metre within eleven occupied ticks at constant speed. A strong straight launch should leave roughly two spare safe ticks per panel. A soft stick or a second squeeze on the boards can eat that margin. The demo uses the supplied geometry and known disk position. It expects frequent input updates and ordinary landing lengths. Its corrections belong entirely to the driver.
