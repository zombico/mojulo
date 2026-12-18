---
{
  "id": "effect",
  "name": "Game VFX shelf and carved-solid transitions",
  "family": "motion",
  "entry": "forge_motion",
  "summary": "Find seeded game effects and play cues with vfx. Add TIME to a carved solid — a phase 0→1 that brings it into being (materialize) or turns it into another (transfigure). The temporal peers of the carved-solid mint.",
  "when": "Reach for this on 'make it appear / boot it up / materialize / dissolve / 3D-print the logo / beam it in / transporter effect' (materialize), or 'morph A into B / a rebrand reveal / before→after / liquid chrome / T1000' (transfigure)."
}
---

For game visuals choose by placement and lifetime. Use get_game_vocab({id:"sfx-ward"}) for a placed sprite effect, get_play_vocab({id:"play-elements"}) for a moving shield or a single impact, and the VFX shelf below for composed cues. A standalone vfx.swirl named ward draws a stationary ribbon. It grants no shield. Use get_beats_vocab({id:"beats-sfx"}) for audio.

EFFECT motions add TIME to a CARVED SOLID (the temporal peers of the carved-solid mint): a phase 0→1 that brings it into being or turns it into something else.

## Subject

- `materialize` — `subject.carved_solid`: a carved-solid ref (`sk_…`) or an inline `{ shape, style?, material? }` — the subject that comes into being.
- `transfigure` — `subject.from` + `subject.to`: the start + end carved solids (the `to` lends the morph its material; liquid-metal uses a smooth carrier and does not require metal endpoints).

## Shot

`shot.motion`: `materialize` or `transfigure`. `shot.params.class` is the STYLE:
- materialize → `hologram` (wireframe boot-up, then skin), `doom` (a glowing scan plane prints the solid upward), or `transporter` (particles converge into the solid).
- transfigure → `galvatron` (de-skin to wireframe → morph the outline → re-skin) or `liquid-metal` (a smooth liquid carrier morphs outside the beveled renderer, T1000-style; loops ping-pong).

Optional liquid-metal tuning at `shot.params.liquid`: `{ carrier }` (material name / #hex / material object; default chrome), `{ blobRandomness }` 0..1, `{ highlightBias }` -1..1.

## Limits

Transfigure currently morphs a single outer contour, so shapes with different hole counts can swim. Effect shots use the fixed carved-solid hero framing (no camera override yet).

## Worked example

```
{ subject: { carved_solid: 'sk_logo' }, shot: { motion: 'materialize', params: { class: 'hologram' } } }
```

## Game effects and the VFX shelf

This read-only route prepares cue fragments for a game's play.cues. It does not mint a motion or edit the game.

- List recipes with get_motion_vocab({id:"effect",vfx:{}}). Filter by family, element, tier, anchor, kind or cue inside vfx.filter. For example use {"family":"summon","element":"light"}.
- Inspect a recipe with vfx:{recipe:"solar-invocation"}. The result includes the native parts, a style preview, suggested sound words and isolated seeds. Use replace:{after:"twinkle"} to swap a compatible look. Beam and explosion snapshots already include preview styling. Do not feed snapshots back to the game.
- Bind a character by adding who. For a beam also supply to. Attach each returned then to a separate trigger at the named beat. The host sets hit rules, timing and cancellation. The world applies its own juice once. Keep the vfx- prefix free for these timed looks. Duration sets status seconds. A wake starts at the feet. Character anchors for props and engines are approximations.

Example CLI call

    mojulo call get_motion_vocab --json '{"id":"effect","vfx":{"recipe":"azure-helix","world":17,"who":"hero","event":2,"to":"foe"}}'

Keep world, actor (defaults to who), event and recipe stable for repeatable accents. The braid's visualSeed also uses the simulation start time so repeated firings can vary. It rotates both twisted strands together. Wake strength varies by event and spin by identity. Other preset layers retain ordinary playback. Sound words are suggestions. Beam impact belongs to the beam. Solar Invocation also returns spectacle.then when bound. Use it on a single trigger for the seven-second seal at the original feet. Its solarSeed and world start time vary the orbit and flecks. Spawn a unit separately at 2.68 seconds if needed. Replacement layers and duration only affect the separate bindings.

For Solar Invocation, fineness runs from 0 (crisp) to 1 (diffuse), inherited from the world with a fallback of 0.8. It widens the four overlapping light profiles, softens the rise and reduces peak opacity. It leaves seed, reveal and duration unchanged. Only the full spectacle uses it.

### Swirls

A swirl is a standalone stroke or a sequence of overlapping strokes. List swirls with vfx:{} and inspect with vfx:{swirl:"ward"}. Choose flick (one stroke), ward (three) or ascent (six). Pass who to get one play cue starting the whole sequence at the actor's feet. It remains there as the actor moves. Set seed to an unsigned 32-bit integer to vary curvature on the simulation clock. No impact, character motion or unit spawn is implied.

Edit the returned plan.swirl.layers and pass the complete array as vfx.layers to replace the preset. Omitted fields on each layer use neutral defaults. Each layer starts at delay, takes draw seconds to trace its path, stays for hold, then retracts from its tail over fade seconds. Layer times are relative to the common trigger. Use radius, width, z, rise and wave in metres, signed turns for direction, phase and bank in radians, twist for bank motion, spin in radians per second, color as #rrggbb and opacity from 0 to 1. Up to 12 layers and 60 seconds.

    mojulo call get_motion_vocab --json '{"id":"effect","vfx":{"swirl":"ward","seed":17,"who":"hero"}}'

For a moving actor, use a status look such as `{swirl:'charge'}` (cool inward spiral),
`{swirl:'power'}` (gold counter-rotating floor and lift), or `{swirl:'lift'}` (two rising accents).
Each follows the feet, renews its strokes independently for the status lifetime and fades on removal.
The full looks `spiral`, `power-up` and `rise` include these respectively. The reveal of `ascend`
uses `power-up`. Use `{aura:'power-up'}` for the silk shells alone. Ground puffs keep their cast position.
The power-up aura defaults to translucent silk. Custom auras accept finish "silk" or "cel" and default to cel. Burst keeps its original timing.

The status looks ward, rise, shock and burst carry a vector detail layer. Custom looks
accept `print: "heal"`, `"shock"`, `"burst"` or `"ward"` (requires a shield).
Ward uses the existing beam ripple to light its engraving. The other prints follow the
actor's feet. These accents are skipped under reduced motion or without Path2D.

Each active motif uses one shared 768 × 768 Canvas atlas with 36 samples of the
stroke sequence. Burst divides those between the leading rays and the following
ground wave. The GPU interpolates adjacent samples. Ward advances by dome
height while the other prints use individual instance clocks.

### Discovery and timing

Start with `get_motion_vocab({id:"effect",vfx:{oem:{}}})` for ranked defaults.
Rank is an editorial recommendation for reuse across gameplay. It does not measure
visual quality, cost or power. Use `vfx:{oem:{family:"ward"}}` to see the base and
annotated alternatives. Check each member's anchor, route and requirements before
switching. A placed sign and a moving shield can serve related purposes while
requiring different calls. These groups organize discovery only. Recipe family
filters, seeds and timing are unchanged.

Read the live registry through `get_motion_vocab({id:"effect",vfx:{catalog:{}}})`.
Filter inside catalog by kind, level (primitive, preset, recipe), anchor or name.
For example `catalog:{name:"ward"}` distinguishes the translucent hexagonal shield
(look.ward), its vector detail (print.ward), moving lines (filaments.ward),
a stationary ribbon (swirl.ward) and a placed sprite (sprite.ward). Pick the
full look unless the request specifically calls for a component. A visual
shield alone does not block damage. Field patterns use `field:{type:"taiji",pattern:name}`.

Recipe timing and bindings[].at use seconds from a shared trigger. Put only
`then` in the action. The caller schedules the beats and cancels them on interruption.
Native status lifetimes now follow their individual beats. Supplying duration
overrides those lifetimes without shifting any beat. A wake can settle after
its status ends. Beam contact still comes from strand speed and distance.
A standalone Solar seal and the separate Solar bindings are two alternatives.

WebGPU exhibit exports for lenses around a black hole, galaxies, star birth
and plasma globes are scene studies. Keep them in create_exhibit and export_model
where supported. For a short in-game spiral use a swirl, field or beam.

### Studio art direction

Keep the composed game's `juice: 'auto'`. Choose the recipe and the story beat.
The character direction or kit supplies the register. The game's feel or genre
sets the pace. The rendering era determines the default particle budget.
Standalone levels can supply the same settings through `fxStyle`.

Pin only an exception. For example, `juice: { density: 0.6 }` thins the ambient
dust and stars while retaining the game's spark count, light detail and pace.
Use `fineness` (0–1) for detail, `density` (0–2) for ambient population,
`sparks` (0–4) for secondary sparks and `rate` (0.25–4) for effect speed.
Solar Invocation caps sparks at 600 and follows rate for secondary drift only.
Its explicit cast fineness takes priority over the world. Keep the reveal at
2.68 seconds. Schedule separate bindings on their authored gameplay triggers.

For preview, `?fineness=0.8` overrides ambient light detail. GeoCube also
accepts `&dust=20` (0–96 per lamp). Both keep soft edges at every setting.

### Stroke width and composition

Leave Studio on auto unless the direction calls for a specific line weight.
Every world can override these through `juice`, or a standalone level through
`fxStyle`. For example, `juice: { strokePx: 1.5, wraps: 2, deform: 0.3 }`
keeps the game's other choices. Each setting is applied at render time.

- `strokePx` (0–8) sets a minimum projected full width in CSS pixels for
  beam strokes and filament cores. Zero keeps world widths. The shader's
  soft profile and the beam's halo can extend beyond this nominal width.
  Thinner geometry spreads its opacity across the wider footprint.
- `strokeGain` (0–2) scales stroke intensity. Heads, flashes and world
  lighting have their own exposure.
- `variation` and `deform` (0–1) control smooth width changes and lateral
  bends. Both preserve the endpoints. Set both to zero to keep the authored
  path. `strokeSeed` is an optional unsigned 32-bit integer, defaulting to
  the level seed when numeric. It does not change gameplay randomness.
- `wraps` (0–3 whole pairs) controls the folded bands and highlights around
  the energy beam shaft. Dropping a pair saves 120 triangles per fully
  drawn strand before the mesh cap. Other beams retain their own passes.

### Lightning and crystal edges

Use `moment.strike` for a descending discharge, `beam.lightning` for an aimed
forked attack, and `look.shock` for a charge on the body. Strike and shock
shade the core and soft return together on one ribbon per discharge. Their
branch roots follow the parent as it bends. Stroke settings leave the target
and the timing of each flash intact.

Use `look.ice` for the enclosing shell and `look.frost` for individual shards.
Ridge lighting is part of the ice surface. The stroke width sets the nominal
edge width with a 0.65 CSS pixel antialiasing floor. Gain scales the reflected
light. Variation changes its width, and deformation bends the glint along the
facet while the crystal itself stays rigid. The shard base stays unoutlined.

Combustion (`look.fire`) anchors at the feet and scales to the actor.
For a custom fire layer use `{ fire: { fullFigure: true, size: 1.5 } }`.
Ice Encase (`look.ice`) surrounds the figure with a shell. Use `look.frost`
for individual crystals.

### Relative timing

Use `vfx.orchestrate` with a supported shelf ID. Each ranked family suggests one in its `orchestrate` field. All 24 recipe IDs work with the `recipe.` prefix. The discovery response lists
`orchestrations`. Inspect without `who` or supply a character ID for cast bindings.

    mojulo call get_motion_vocab --json '{"id":"effect","vfx":{"orchestrate":"look.ice","who":"hero","hold":1.8,"world":17,"event":3,"style":{"flavor":"action"}}}'

- `look.ice` gathers, seals, grows a shell, catches frost and vents mist.
- `moment.strike` draws in, strikes, conducts briefly and sheds sparks and smoke.
- `look.fire` gathers, ignites, carries a full-body flame and leaves cinders.
- `look.power-up` counter-rotates, pauses, releases and disturbs the ground.

Use the returned top-level `then` in play.cues to run the entire score.
A custom host can instead schedule each binding once at `start + at`.
Never run both. Times are simulation seconds.
For a known impact use `start = hitTime - impact`. Keep damage on its existing
event. When no lead time is available, prefer the individual contact effect.
Timing rows annotate the parent, relative offset, relation and source. Moment
lengths are nominal and native tails may continue past a status. Studio
anticipation sets preparation time and rate influences follow-through.
When `adjustable` is true, hold sets the sustained beat in seconds. For
example it sets the ice shell, current, flame, pause, travel or idle interval. Range is 0.25 to 30, with power-up preparation plus suspension
limited to eight seconds. Keep world and actor stable. Change event for
secondary offsets and wake strength. Recasting on one actor refreshes the
same named visual statuses. In play.cues a slot ignores repeat triggers through its last dispatch.
This is a one-shot. Ending the trigger does not interrupt pending beats.
Use manual scheduling for interruptible moves.

```json
[
  {"id":"spell","when":{"on":"cast-ice"},"then":{"vfx":{"orchestrate":"look.ice","who":"hero","attach":{"seal":[3,4,0],"shell":"foe","rime":"foe","mist":"foe"},"links":{"mist":{"parent":"shell.end","offset":0.2}}}}},
  {"id":"pool","when":{"on":"vfx:spell:0:seal"},"then":{"puff":{"at":[3,4,0],"is":"splash","shake":0.1}}}
]
```

Each beat emits `vfx:<cue id>:<zero-based then slot>:<beat>`. Use an
ordinary listener for camera shake, sound or surface response. Only add
the splash at a known water contact. No fluid solver runs automatically.
Studio manifest.fxStyle supplies defaults. Explicit score style wins.
Use the same style at inspection time for matching seconds.
Attach by actor id or use a world point [x,y,z] for moments and explosions.
A link names an earlier authored beat or its .end and an offset in seconds
within ±30. The path to the anchor is locked. Negative end overlaps are
limited to 80% of the parent span.


For example, request a ward with `{"orchestrate":"look.ward","who":"hero","hold":2}`,
or time a dash with `{"orchestrate":"recipe.storm-step","who":"hero","hold":0.6}`.
Motion belongs to the actor. Align the stop with braking. A gather releases
at the anchor. Individual spiral wakes can coast after the status and use
at most eight seconds of active rotation.

When `targeted` is true bind with both who and to. For example use
`{"orchestrate":"beam.braid","who":"hero","to":"foe"}`. Here impact means
launch. The zero-length marker dispatches the native beam which computes its
own flight, volley stagger and hits. Keep damage on the game's hit event.
The three summon recipes keep their authored reveal times even when rate
changes. For Solar's complete single seal use the original recipe spectacle.
