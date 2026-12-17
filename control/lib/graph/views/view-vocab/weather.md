---
{
  "id": "weather",
  "name": "World weather (a sky that changes)",
  "family": "world",
  "entry": "compose_world",
  "summary": "Weather for ANY /world: a climate (what the sky does here and how often), played as moving fog, rain, snow, dust or petals round the camera, storms with lightning, drawn in the art style's own air. Rolled on a dice from the seed: the same sky at every moment.",
  "when": "Reach for this on framing like 'make it rain / a snowstorm / fog rolling in / a dust storm / a thunderstorm / a misty morning / a monsoon / petals drifting / weather that changes / a stormy highland / the sky should do something', for local currents (swirling dust, fluttering banners, deflected fountain jets or ripples), and for how it sounds ('rain on a tin roof', 'thunder')."
}
---

Weather is a kind-generic channel: pass it to `compose_world` as `overrides.weather` (any base), or set `weather` on a stored world's recipe. Nothing here is a render or a recording: the recipe names a climate and a seed, and every moment of the sky is a pure function of the world clock.

## Spec shape

```
weather: '<climate>' | '<state>' | {
  climate:  '<climate>' | { <state>: weight, … },   // what the sky does here, and how often
  dwell?:   [lo, hi],      // seconds one state holds (each slot rolls its own); default 90–240, 5 or more
  blend?:   seconds,       // how long a change takes (0 to the shortest dwell)
  start?:   '<state>',     // what the world opens in (else the dice)
  surface?: 'leaf' | 'stone' | 'tin' | 'water' | 'sand' | 'snow',   // what the fall lands on (impacts and sound)
  rainStyle?: 'fine',    // shorter, softer rain near the eye; omit for stock rain
  rainLights?: [{ at: [x,y,z], color: [r,g,b], radius, strength? }], // up to 8 local light pools
  air?:     { hue?, shade?, depth?, cast?, body?, steps?, skyFollow?, states? }   // tune the style's air (below)
}
```

- **States** (designed in values, never hue): clear, haze, overcast, mist, fog, drizzle, rain, downpour, thunderstorm, snow, blizzard, dust, duststorm, petals, leaves.
- **Climates** (presets): temperate, monsoon, alpine, desert, spring-blossom, autumn, storm-coast. A bare state name is a climate of that one state.
- The same `seed` gives the same sky at every moment; a world's `seed` (else its ref) seeds it.

## The air is the style's

Colour is never in the weather. The style guide owns an air card per kit (`airOfKit`, era/air.js): the fog's hue, the world's SHADE (the style's ambient, never black), how the fog is drawn (smooth, banded in flat planes for a cel look, dithered for a pixel look), what a dust storm or a blizzard is in that style, and how strong cast shadows are. A kit comes from the recipe's `kit` (a stage kit) or `look` (a sixth-gen look); with neither the air is made of the world's haze. `weather.air` tunes any of it: `shade` and `depth` (the world's shadow tone), `cast` (shadow strength, 0 to 1), `body` and `steps` (how the fog is drawn), `skyFollow` (how far the sky gives way to the fog), `states: { dust: { hue: '#c8a060' } }`.

## Cues, sound

- A cue forces the sky: `play.cues: [{ id, when: { enter: … }, then: { weather: { is: 'blizzard', for: 90, blend: 6 } }, until: { leave: … } }]`; `when: { every: 300 }` is a heartbeat ("every five minutes the fog rolls in"). One weather a cue; the sky eases back to its schedule when it ends.
- Sound: `overrides.audio = { weather: true }` (or `{ level, surface }`): a bed, drops and thunder rolled from the sky, nothing sampled. Manual: `get_beats_vocab({ id: 'beats-weather' })`.

## Gates

Machine: the schedule is deterministic per seed; the page's fog, fall and lightning run from it; an absent weather adds not a byte. Eyes and ears: yours, never claimed.

### Close rain

Use e.g. `overrides.weather: { climate: { rain: 1 }, surface: 'stone', rainStyle: 'fine',
rainLights: [{ at: [2, 4, 2.2], color: [255, 166, 70], radius: 3.2, strength: 1.4 }] }`.
Positions use world units, Z up, and colors are byte RGB. Strength is 0–2, default 1. Use existing
lantern or shop-light positions; these pools brighten rain, not scenery. Drops can follow the view
volume; their impact rings stay on the ground. Rain does not by itself mark reflective pavement.

## Place a puddle (flat paved worlds)

Add `overrides.puddles` beside `overrides.weather` in `compose_world` (e.g.
city base with `overrides.plan`); or use `manifest.puddles` on a supported
mesh scene in `create_sketch`. Example:

```json
{"puddles":{"patches":{"by-stall":{"at":[12,8],"size":[2.2,1.3]}},"reflection":"mirror"}}
```

The keyed patches are stable IDs. Positions and full width/length are in
native world units, X/Y. For a city plan, divide board metres by 3.66. Place the centre on a flat section of rendered road,
sidewalk or paved plaza. The patch clips against the visible paving and
does not spill onto another elevation. Supported surfaces include the city
plan, level areas of GeoCity or street stages, and existing wet pavement.
Ramps, unmarked ground and oceans are not supported. Switch to `sky` to skip
the extra scene render. This is a World-page effect, not a mesh material or
collision change. Rain plays independently.

Move one with `update_sketch`, patch path `/puddles/patches/by-stall/at`;
remove it at `/puddles/patches/by-stall`. Omit the whole channel to keep
the recipe's old wet-road behavior; `patches:{ }` turns the wet-road film off.

## Independent Taiji currents

For a motion preset use an entry like
`{"id":"forge","preset":"rising-embers","at":[0,0,0],"seed":27,"appearance":{"color":"#ffa855","glow":0.6}}`
in `compose_world` overrides.taijiFields or workbench spec.taijiFields.
Choose `dust-devil`, `rising-embers`, `power-aura`, `portal-spiral`, `falling-petals`,
`energy-stream`, `branching-plume` or `orbital-dust`. Anchor petals above the ground.
The plume uses three of the eight available segments. Explicit controls override
preset values. Use the same seed to compare looks. Edit appearance independently
of motion. Both tracer groups share a single style per field.

| Appearance | Values |
| --- | --- |
| color, shape | #rrggbb and dot, mist, spark, diamond or petal |
| size, opacity | 0.005–2 world units and 0–1 |
| glow | 0–1 soft halo around the sprite |
| streak, taper | 1–8 length multiplier and 0–1 narrowing |
| angle | −360 to 360 clockwise degrees on screen |

HTML and WebGPU draw the sprite as a camera-facing stamp. WebGPU exports support
fixed and path anchors. See stats.taiji for skipped followers and material effects.

In a Three.js World, give `compose_world` up to eight uniquely named currents.
For example, to stir dust near a doorway and send leaf particles across a courtyard,
include this in the request.

```json
{
  "overrides": {
    "taijiFields": [
      {"id":"door","at":[2,0,0],"chirality":"left","radius":1.5,"height":3,"turns":0.3,"shear":0.7},
      {"id":"court","path":[[-4,1,0],[4,1,0]],"period":10,"dust":0,"leaves":24}
    ]
  }
}
```

Choose one anchor per current. Use `at` for a fixed base, `path` for 2–32 points
with a round trip in `period` seconds, or `follow` for a body ID with optional
world-space `offset`. Positions are [x,y,z] with Z up. Missing bodies hide the
current. The default `axis` is [0,0,1]. Set `chirality` to left or right,
`turns` in revolutions per second, `shear` from 0 to 1 for different speeds
across the radius, and `lift` for upward speed. Set `seed` for repeatable variation.
Use `start` and `duration` in seconds. Defaults are 0 and "continuous".

Each current draws its own particles (128 dust, 0 leaves by default, maximum
512 and 80). It leaves existing scenery and physics alone. To clear the currents,
set `taijiFields` to [] in the stored recipe with `update_sketch`.

### Move existing scenery

Set a current's `influence` to a map of gains from 0 to 1. Each omitted material
stays independent. For a breeze that turns a stage's banners and stirs existing
terrain dust while leaving fallen leaves alone, try this field in `taijiFields`.

```json
{"id":"gate","path":[[-3,-0.55,0],[3,-0.55,0]],"period":10,"radius":2.4,"height":5,"turns":0.59,"shear":0.54,"lift":0.66,"dust":0,"leaves":0,"influence":{"cloth":0.86,"dust":0.88}}
```

The top-level counts add tracers. Setting both to zero requires at least one
positive influence. The base world must already provide the receiving channel.

| Gain | Existing receiver |
| --- | --- |
| dust, leaves | Terrain wind debris, subject to lift thresholds, drag and settling |
| grass | Wind-enabled plants, crowns and grass with wake support |
| cloth | Sway groups such as banners or washing, with their pinned edge held |
| water | Wake-enabled water surface shading |
| fire | Local air for fire sources, including embers and smoke |
| fountain | Round jet deflection and hydraulic mist |
| debris | Launch impulse for loose fragments in status effects |

The moving region is a cylinder along the field axis. Force fades towards the
rim and top. Each direction uses the closest sampled Vayo wall when world
colliders are available, so openings may be overshielded. Loose terrain debris
retains its simulation history, while the field itself follows world time.
The water gain leaves fountain trajectories alone. Add fountain separately to
bend a jet between its outlet and its original impact point. The shader keeps
its original vertical arc, flow rate and basin volume. Sheets and drips are
unaffected. Fire also respects each source’s wind response (phi). Debris samples
the current once at launch, then the regular material, gravity and collision
solver takes over. It does not push gameplay bodies or buildings.

To affect all three where their receivers already exist, set
`"influence":{"fire":0.87,"fountain":0.93,"debris":1}`. The field does not
create the fire, jets or status look. Set both particle counts to zero
for an invisible current.

### Split a current

Add `branches` to send particles along different paths from a current's tip.
The limit of eight segments includes every root and child in the world.
For example, place this field in `overrides.taijiFields` to fork a rising column
into two arms with opposite rotations.

```json
{
  "id":"fork","at":[0,0,0],"height":2.4,"radius":0.78,
  "dust":260,"turns":0.46,"lift":1.28,"shear":0,
  "branches":[
    {"axis":[-0.47,0,1],"height":3.6,"radius":0.61,"shear":0.8},
    {"axis":[0.47,0,1],"height":3.6,"radius":0.61,"shear":0.8,"chirality":"left"}
  ]
}
```

Give each child an `axis` in world coordinates. It inherits radius, height, turns,
chirality, shear, band and width unless overridden. A child may branch again.
The root controls timing, anchor, lift, seed, particle counts and material influence.
Particles divide evenly by index at each junction. A single child bends the path.
With zero lift the particles stay at their assigned distance along the route.

With `shear:0`, every radius turns at the same angular speed. At `shear:0.8`
the core can turn at 1.8 times the base speed and the outside at 0.2 times.
`band` sets the transition centre as a fraction of radius (0–1, default 0.54)
and `width` its half-width (0.01–1, default 0.29). Tracers blend across the
junction. Scenery samples the overlapping cylinders and adds their contributions.
