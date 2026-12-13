### Refraction and debris for combat effects

Ward bends the image behind its hex cells. Power up adds heat shimmer and lifts loose stones. Hit (burst) and Kokusen scatter material fragments. Custom status looks accept refraction from 0 to 2 and debris set to lift or burst. Omit either layer to disable it.

Refraction shares the water channel's scene colour and depth pass. A visible lens costs one extra scene render on a dry perspective view. Reduced motion skips both new layers. Debris is visual only. Rupa samples open directions at onset, then integrates gravity, wind drag, bounce and spin against a local floor and nearby static boxes. The result stays in world space and can be scrubbed without advancing the simulation. Each pulse uses one instanced mesh, capped at 30 chips. The chips do not damage actors or fracture level geometry.

Run node control/scripts/element-world.mjs > Rupa.html from the repository root. On Ward, Power up, Hit and Kokusen, Before keeps the previous filaments and After enables the new response. Original shows the earlier look.
