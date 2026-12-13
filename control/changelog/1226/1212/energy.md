### Animated streams for 3D energy attacks

The 3D orb, nova, ray, serpent and braid presets use a sampled energy volume and animated streams on their existing paths. Custom beams can opt in with `energy: true`. Fire strands, jagged arcs and multi-copy volleys retain their dedicated presentation. With an active scenery wake, release and landing emit visual impulses. Cast timing, damage and targeting stay unchanged.

Run `node control/scripts/element-world.mjs > Ki.html` to compare the two renderers. Orb and Ray use the same colour, width and speed on both sides of each comparison. Clash uses two rays with a scripted moving endpoint, independent of game logic. The demonstration figures use scripted torso motion and the dust uses Rupa's wake sampler.
