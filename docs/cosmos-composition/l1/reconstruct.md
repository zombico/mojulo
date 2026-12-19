# Reconstruct Mojulo 4.0 · World authoring

Give a person an editable world they can describe, change, inspect and take away. Any capable agent should be able to continue the work from the saved project alone. Choose your own implementation and module boundaries. Preserve the following relationships.

## The first job

“Build a rainy coastal approach at dawn leading into a dry inspection room. Both belong to the same place.”

The previous attempt produced two matching descriptions. A second agent changed dawn to dusk without altering the room or the rain. Nobody demonstrated a traversable doorway or a shared saved world. Start at that gap.

## What must work together

1. **Interpret the request.** Translate ordinary words into a proposed change to identifiable things. Separate explicit instructions from guesses. Retrieve specialist advice only when needed. Tell the author when an instruction has no effect.
2. **Keep one editable world.** Preserve identity, placement, connections, units, time, shared choices and local exceptions across edits. Record the agreed change so a different agent can inspect, replay and undo it. The project must survive the conversation.
3. **Compose a connected place.** Give the path and room one physical threshold. Share the finish across the building while allowing an individual surface to differ. Keep the route clear. Scale, openings and connections must agree from both sides.
4. **Propagate physical consequences.** Resolve exposure, material and elapsed time together. Rain reaches exposed soil. Shelter blocks direct rain. A wet boot can still leave a mark inside. Preserve the difference between moisture and deformation. A downpour previously failed to wet the soil in a direct adapter test.
5. **Show what changed.** Derive light, appearance and interaction from the same accepted state. Render matching views, identify what produced a visible result and compare measured state before and after. Keep human visual judgment separate from automated checks.
6. **Deliver an independent experience.** Package the required rendering, behaviour, controls and assets for WebGPU. Keep the editable source separately. Prove that a supported browser can start offline, cross the threshold, save and resume without the authoring tools or an agent.

## How to demonstrate it

Give a second agent only the project and this request.

“Make the exposed soil softer, leave the stone alone and change the shared wall finish. Keep the hand-painted door. Turn the rain into a downpour, then stop it.”

Check both sides of the doorway, compare footprints on soil and stone and distinguish tracked water from direct rainfall. Record the clock units. Undo, reopen and replay. A blocked edit must leave the last accepted state intact.

Return the smallest working design, an inspectable change record, observations and unresolved gaps. Explicitly label what was proposed, what ran and what a person actually reviewed. The same task must remain possible without a particular provider, private model memory or native image generation.
