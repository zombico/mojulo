# Planning a chord progression

Use the lead field on a beats-composition chart part. Listen for the upper voices when the harmony returns to the beginning. See [After Hours](examples/after-hours.json) for a complete eight-bar score.

```json
{
  "name": "keys",
  "patch": "pianoGrand3",
  "chordVoice": "block",
  "rhythm": "whole",
  "octave": 4,
  "lead": "loop"
}
```

| lead | Behaviour |
| --- | --- |
| false or omitted | Use the requested chord positions. |
| true | Choose each inversion from the preceding chord. |
| "phrase" | Plan the entire active chart for this part. |
| "loop" | Include the last-to-first change in that plan. |

The two planned modes support close voicing with chord, block, strum and arp. Set loop on the composition separately to repeat playback. Use a separate root or walking bass part for an independent bass line.

The first audible chord sets the register. Each later chord offers its original position and close inversions whose lowest note sits within an octave of the anchor. Slash chords retain their written voicing. The planner ignores masked bars and chords with no rhythmic attacks. It minimizes total semitone movement within those choices. For unequal chord sizes it averages nearest-note distances in both directions. Ties favour staying near the opening register.

In After Hours, the final G7 becomes D4 F4 G4 B4. Two notes stay put on the return to C4 E4 G4 B4. In the piano comparison, total movement around the full cycle falls from 42 to 30 semitones. The measure describes motion, not musical quality.

The authoring pass expands chart parts into ordinary note events. Use expandBeatsManifest before normalizeBeatsManifest when calling the renderer directly. The exported MIDI and audio use the same notes.
