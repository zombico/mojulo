---
{ "id": "beats-pattern", "name": "Pattern (step-sequencer groove)", "summary": "A groove loop authored as a step grid: tracks × sixteenth-step velocity masks with optional per-step note contours. Deterministic, no dice — the drum-machine / groovebox kind. A track's instrument is a synth patch OR a foley gesture; for drums, lead with the drum-kit instrument (GM notes) or gesture tracks with per-hit vary.", "when": "make a beat, a drum pattern, a groove, a house/garage/techno/hip-hop loop, program a drum machine, a bassline with a step sequencer feel, four-to-the-floor, a 2-step or breakbeat pattern" }
---

## Shape

```json
{
  "kind": "beats-pattern",
  "title": "Night Bus",
  "bpm": 132,
  "swing": 0.34,
  "steps": 32,
  "tracks": [
    { "name": "kick", "gesture": { "type": "thump", "from": "G2", "to": "G0", "decay": 0.35 },
      "mask": [1,0,0,0, 0.9,0,0,0, 1,0,0,0, 0.9,0,0,0, 1,0,0,0, 0.9,0,0,0, 0,0,0.85,0, 0.9,0,0,0] },
    { "name": "clap", "cue": [
        { "type": "burst", "decay": 0.05, "highpass": 1200 },
        { "type": "burst", "at": 0.013, "decay": 0.05, "highpass": 1200 },
        { "type": "burst", "at": 0.027, "decay": 0.24, "highpass": 1200 } ],
      "mask": [0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0] },
    { "name": "hats", "patch": "hat",
      "mask": [0,0,1,0, 0,0,1,0.45, 0,0,1,0, 0,0,1,0.45] },
    { "name": "bass", "patch": "bassMono",
      "mask":  [1,0,0,0.8, 0,0,0.9,0, 0,0,0.9,0, 0,0,0.8,0],
      "notes": ["F1","F1","F1","F1","F1","F1","Ab1","Ab1","F1","F1","C2","C2","F1","F1","Eb2","Eb2"] },
    { "name": "stab", "patch": "sawStab",
      "chain": [{ "type": "delay", "time": "3/16", "feedback": 0.34, "mix": 0.16 }],
      "mask":  [0,0,0,0, 0,0,0,0.9, 0,0,0,0, 0,0.7,0,0],
      "notes": ["F3","F3","F3","F3","F3","F3","F3","F3","Ab3","Ab3","Ab3","Ab3","Ab3","Ab3","Ab3","Ab3"] }
  ]
}
```

## Semantics

- **steps** — sixteenths per loop, 8–64 (default 32 = two bars of 4/4). The
  pattern loops forever; there is no end and no seed — a pattern is
  deterministic by construction.
- **mask** — one velocity per sixteenth: `0` = rest, `0..1` = hit strength,
  `true` = 0.9. A mask shorter than `steps` **wraps** (a 16-slot mask over 32
  steps repeats each bar), so author only the variation you need. Stored
  manifests are normalized to full length — the manifest IS the grid.
- **notes** — optional per-step note contour, wraps like the mask. An entry is
  one note name OR an array — a chord (`[["F3","Ab3","C4","G4"]]` stabs Fm9 on
  every active step). Only the steps the mask activates sound, but every step
  carries a note, so editing the mask never lands on a note-less cell. Falls
  back to single `note`, then `'C3'`.
- **New work:**
  - Drums: a `drum-kit` track whose `notes` are GM drum notes (`C2` kick,
    `D2` snare, `F#2` hat; chords hit several pieces). Or keep gesture tracks
    and add `vary: true` so repeated hits aren't identical.
  - Melodic tracks: the fidelity instruments (`grand-piano`, `-2` sections).
  - Place tracks with `pan`.
  - `patch: 'hat'`/`'kick'`/`burstSoft` and plain `thump`/`burst` kits are
    legacy, kept for existing recipes.
- **Instrument — exactly one of `patch | instrument | gesture | cue`:**
  - `patch` — a shelf patch name (`sawStab` is the detuned-saw garage/house
    stab with a swept filter); the base patch shelf is listed in the
    beats-ambient card.
  - `instrument` — a named shelf instrument (`clav`, `rhodes`, `muted-guitar`,
    `trumpet`, …) that expands to patch + color + feel. Reach here for the
    funk/soul kit (clav, rhodes, guitars) and the horn/string sections — the
    full shelf is far larger than the eight base patches and lives in the
    beats-instruments card.
  - `gesture` — one foley gesture object (`sweep | flutter | burst | thump`).
    The step's mask velocity scales the gesture's volume.
  - `cue` — a gesture list fired together (the three-burst clap above).
- **feel** — a track can carry a `feel` (preset name or params) to de-quantize
  the groove: strum chord stabs, add per-hit timing/velocity jitter. The
  anti-MIDI layer; see the beats-instruments card.
- **swing** — 0–0.5; odd sixteenths land late by `swing × sixteenth × 2/3`.
  0.3–0.4 is the UK garage pocket.
- **chain** — per-track effects as in beats-ambient. `delay`/`pingpong`
  `time` accepts a note fraction (`"3/16"` = dotted eighth) resolved against
  bpm, so the echo stays in the pocket at any tempo.

## Musical guidance

- Four-to-the-floor house: kick on every 4th sixteenth; UK garage 2-step:
  drop beat 3 and hit its "and" (see the bar-2 kick above). Claps/snares on
  beats 2 and 4 (steps 4 and 12 of each bar).
- Shuffled hats: offbeat eighths at full velocity plus ghost sixteenths at
  ~0.45, with swing ≥ 0.3.
- Keep basslines in one octave of a pentatonic/minor scale via `notes`; the
  contour-wraps behavior means an 8-note contour walks the whole loop.
- Use a `"3/16"` delay on stabs/plucks at 0.15–0.2 mix for the dub tail.
- A pattern makes a world soundtrack: `audio: { soundtrack: { beatsRef } }`
  loops it by construction.

## Step fields and the rack (opt-in)

- Beside `mask`, a track takes `accent`, `slide`, `ratchet` and `prob`, all
  wrapping like the mask. That's the acid line: see `beats-synth`.
- A track's `gate` (trance gate) and `duck: { by: '<track>' }` (sidechain
  pump) are in `beats-effects`.
- Kits with chokes and the rock-drummer feel are in `beats-percussion`.

## Mix and export (opt-in)

Rows take `pan` (−1..1). The manifest takes `room` (one shared reverb) with
row `send` (0..1), a `master` limiter, and an `export` block (bit depth,
dither, loudness normalize). See the composition card. Voice-level opt-ins
(`patchParams`, `glide`, the drum kit, `grand-piano`, the `-2` sections) are on
the instruments card.
Gesture/cue tracks take `vary: true`, so each hit is a seeded variant with
its own noise, ±15 cents and ±10 % decay. Use it on drum and foley tracks
retriggered every step.

## Performance macros + revising

Every channel/part/track accepts two performance macros (B5.2): `transpose`
(semitones, [-24, 24], applied at schedule time) and `tone` ([0, 1], a low-pass
at the chain head — 1 = open, 0 = dark; delay/reverb tails darken with their
source). Stored values seed the player's sliders and round-trip through the
manifest. In a world, `audio.bindings` drives these macros from sim state
(depth/height/speed/proximity → tone/level/transpose) — read-only, one
direction, so the soundtrack follows the world without ever writing back.

Revise with the domain tools, never re-mint: `get_beats { ref }` reads the
recipe + revision index + open annotations; `update_beats { ref, manifest,
note, resolveAnnotations }` validates like create and snapshots a revision
(`?rev=` plays any of them); `diff_beats { refA, refB }` (accepts `ref@rev`)
reports what changed musically; `annotate_beats` marks bars/tracks/cues. The
studio at `/beats/<ref>` is the listening + marking surface. Hand off to
musicians with `export_beats { format: 'midi' }` (or `/api/beats/<ref>.mid`):
the score as a Standard MIDI File — swing/feel/velocities travel, timbre
ships in the .wav.

## Note lengths and parameter locks

For patch and instrument tracks the following optional lanes repeat like the
mask. Existing patterns still play one sixteenth per hit.

```json
{
  "name":"pulse", "patch":"acidBass", "note":"D2",
  "mask":[0.8,0,0.65,0.5], "lengths":[1.6,0,0.8,0.45],
  "locks":[{"cutoff":620,"decay":0.21},null,{"cutoff":1800,"resonance":12},null]
}
```

- lengths runs from 0 (rest) to 16 sixteenths. Long notes can overlap. A ratchet
  divides the duration among retriggers inside the original cell. A slide
  uses the first hit's locks and the destination's final length.
- locks accepts a single object or an array with null for unchanged steps.
  Cutoff sets the filter frequency or envelope start in Hz (20–20000).
  Resonance sets filter Q (0–24). Decay sets the amp and filter decay in
  seconds (0.001–4). Use a filtered synth for the clearest response.
- duck.source defaults to grid, including ghost hits. Set it to played to
  follow scheduled triggers that survive the seeded probability pass.
  This doesn't follow mixer mute, gain, or the resulting waveform.
- In the player, hover a cell for its values. Amber identifies a lock and
  an underline identifies a held note.

## Export an editable score

Call `export_beats({ ref, format:'score', loops:2 })` (CLI: `mojulo call export_beats --json …`).
This writes a `.score.json` Beats composition for patch or kit patterns; pass
`write:false` for the download URL without local output. Export accepts 1–8
loops (default 2). Check `warnings` for live effects that need to be recreated;
`gridQuarters` includes trailing rests even when the final MIDI-style note ends
earlier. This is a transcription for editing, not a substitute for a WAV render.
Use the JSON as a new composition, leaving the original pattern untouched.

## Develop a grid (library)

From control/lib/graph/beats/pattern-arranger.js, varyPattern(pattern, edits)
returns a new pattern. For example, a fill can use
`[{track:"rim",step:30,mask:0.34,ratchet:2}]`. Steps are zero-based.
directPattern(pattern, plan, state) applies the composition direction roles
to literal note tracks before swing and retriggers. Omit cue and chord-bus
tracks from the plan. Use an explicit gapMs for tighter control. A pattern
keeps its grid period even when its final hit is removed.

patternToScore(pattern, [[], fill], plan) unfolds two cycles, with the
second using the fill. Each cycle starts from the source. The optional plan
directs the resulting composition. This is an editable transcription of
scheduled pitches, velocities and durations for patch tracks. Check report.warnings
for live effects, articulation and locks that need re-orchestration. The
score ends at the final release boundary of the written notes. Use
report.gridQuarters to recover the original span including trailing rests.
