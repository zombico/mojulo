# Arranging a band

Use arrangement on a beats-composition to coordinate the parts already in a score. [Side Street](examples/side-street.json) and its [arranged version](examples/side-street-arranged.json) differ only in this field.

```json
{
  "arrangement": [
    { "bars": [0, 1], "rest": ["piano", "guitar"] },
    { "bars": [1, 2], "rest": ["guitar"] },
    { "bars": [3, 4], "rest": ["bass", "guitar", "piano"] },
    { "bars": [4, 8], "solo": "horn", "space": ["piano"], "reply": "guitar" },
    { "bars": [0, 8], "fill": "drums", "simplify": ["bass"] }
  ]
}
```

Bar numbers start at zero. The second number is the first bar outside the rule. Order matters. Each rule reads the previous rule's result. Names refer to instrumental parts. Set one action per rule.

- **rest** removes attacks in the window and trims notes held across its start. The written line resumes at the next attack outside the window.
- **solo** reads the soloist's notes, grouping them into phrases separated by at least half a quarter note of silence. **space** removes accompaniment under those phrases. **reply** replaces the responding part inside the window with two or three pitches from each phrase ending when the gap permits. On chord events the last listed pitch supplies the response. If the soloist plays nothing in the window, both actions leave the score alone.
- **fill** looks for at least three distinct General MIDI snare, side-stick or tom onsets within the last two quarter notes of each bar. **simplify** keeps only the first sounding attack in that span on each named part. Busy backbeats can trigger this heuristic. Other fill types can pass undetected.

The arrangement works in quarter notes after phrase expansion and before swing, performance and pocket timing. It preserves the original score duration. Release tails and later performance offsets can extend into a rest. Review the result in the mix. MIDI, browser playback and WAV rendering share the arranged events. Remove arrangement to recover the original parts.
