# Rain Market atmosphere

Use the existing distance/visibility controls rather than a fullscreen fog
overlay. Reserve the first few metres for readable foreground materials.
Softening the far stalls and skyline is more useful than making every
depth look equally misty. Rain should be easiest to read where a nearby
lamp catches it, not as a bright, uniform layer across the camera.

## Reuse

The native Gen-7 `air` profile already has clear distance and visibility
in metres. The older `haze` still supplies the scene's initial color.
The controlled dusk scene used
`atmosphereInput(readAtmosphere({kind:'haze', visibility:180, clear:4, height:false, blur:false, glow:0}), {unit:1, keepSky:true})`.
The weather still owns its density multiplier: 180 m is the clear-weather
profile, not the effective visibility under the active rain. At this seed
the native rain multiplier is 2.6, so the 2% contrast distance is about 72 m
(4 + (180 − 4) / 2.6). A 115 m profile was too heavy for this alley.

The weather input consumed by `readWeather` can optionally name static
light pools. The positions and radius use world units, z up, and the
color is RGB bytes:

```js
readWeather({
  climate: { rain: 1 },
  rainLights: [
    { at: [1.5, 6, 2.2], color: [255, 166, 70], radius: 3.2, strength: 1.4 }
  ]
})
```

At most eight pools. The falloff stays inside the radius. With active pools
unlit drops dim, lit drops can brighten and take the local hue. This
changes only rain streak color/opacity, not the seed, positions, impact
sampling, or roof masks. Leave `rainLights` absent for the old behavior.
Puddle-specific impact placement is not part of this comparison.

With altitude-tuned legacy haze, the main camera calculates the frame's
density. A wet-road mirror pass reuses it rather than treating the
virtual camera under the ground as another viewer and overwriting the
main fog.

## Fine rain

Set `rainStyle: 'fine'` on the same `readWeather` input for a quieter
rain treatment. It keeps the particles and their trajectories, draws
each wet streak at 65% of its original length and 56% of its original
opacity, and eases out streaks closest to the camera (0.65 to 2.5 scene
units). Local lantern warmth still applies, but at the lower opacity.
Fall speed, roofs, impact rings, haze, and the puddle
surface are unaffected. Non-rain particles and recipes that omit the
style keep their original rendering.

## Controlled check

Compare stock, Gen-7 air only, and air plus local rain lights at the same
two dusk cameras and time. Keep geometry, puddles, wind, and rain seed
fixed. In a separate instrumented browser test at eye height 3, the wet
mirror camera was below the road (z −2.96); the density stayed 0.008
before and after both the main and mirrored renders, matching dry
main-view density. No full-image volumetric pass was added.

## Ground-locked rain impacts

The falling weather slots already live on a world-space lattice; the
camera only selects which nearby drops to draw. The ring/crown pass used
to add the camera's X/Y to every landing, so even an active ripple moved
when the viewer walked. Wet impacts now choose a nearby copy of a seeded,
world-space slot. Copies wrap only in a zero-opacity fringe. The Z is
resolved from the ground sampler, an authored ground level, or a fixed
first estimate if neither is supplied. The puddle boundaries already use
world coordinates; their mirror images still change with the viewing
angle as expected. This does not change separate material-owned impact
effects or other weather families.
