# Phrase dynamics and theme arrangements

From a checkout, use the local CLI to write an editable score and render a stereo mix.

```sh
node control/scripts/mcp-stdio.mjs sounds arrange docs/examples/lantern.json journey journey.json
MOJULO_AUDIO_MODE=render-only node control/scripts/mcp-stdio.mjs sounds render journey.json journey.wav
```

The input has a title, a tonic (C through B with optional sharps, using the twelve pitch names C, C#, D, D#, E, F, F#, G, G#, A, A#, B), and six natural minor scale degrees from 1 through 12. Lantern opens with D, F, A, B flat, G and F. The settings use a fixed eight-bar harmonic plan. Changing the degrees can introduce dissonance. Inspect the score and range warnings before finalizing a custom theme.

| Setting | Arrangement |
| --- | --- |
| piano | Broken chords and an answering piano phrase |
| journey | Horn, violin reprise, harp, cello and percussion |
| midnight | Tenor sax, Rhodes, walking upright bass and brushes |
| arcade | Double-time call and response with synthesized bass and drums |
| clearing | Flute, harp and a sustained pad |
| farewell | Low cello and a high music box response |

Each score contains ordinary Beats phrases, form entries and accompaniment events. Edit those directly after arranging. No recordings are needed to write the score. See [local rendering](audio-delivery.md) for the optional conditioned masters and delivery modes.

## Performing an existing composition

Add the following top-level field to [Night Train](examples/night-train.json) before normalization.

```json
"expression": {
  "style": "intimate",
  "bars": [0, 2, 4, 6, 8],
  "roles": { "pulse": "support", "answer": "melody", "ground": "pulse", "haze": "support" }
}
```

The boundaries start at bar zero and include the end. The meter at each boundary determines beat positions. Each phrase rises to a crest and relaxes. The penultimate phrase has the strongest crest. After the last boundary the final level holds. Styles intimate, cinematic, swing and drive adjust the strength and placement of these changes. Swing here describes the shape of the dynamics. Use the score's rhythm or swing field for timing.

Normalization converts expression into conventional dynamics marks. Melody gets the full contour, support and pulse progressively less, fixed none. Explicit part dynamics and cue parts are left alone. Without a role override the part name and patch guide the choice. To revise boundaries, edit the source recipe before normalization. Existing recipes without expression retain their original behavior.
