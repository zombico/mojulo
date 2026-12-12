# Vary a phrase in time

Define the notes once in a beats-composition score. Each placement in a part's form can change the rhythm independently. See [Tides](examples/tides.json) for a complete score.

```json
[
  { "phrase": "tide", "at": 0 },
  { "phrase": "tide", "at": 4, "stretch": 2, "gate": 1.04 },
  { "phrase": "tide", "at": 12, "stretch": 0.5, "gate": 0.48, "transpose": 12 }
]
```

- **stretch** multiplies the relative starts and lengths of notes. A four-beat line takes eight beats at 2 and two beats at 0.5. The placement stays fixed. Valid values run from 1/16 to 16.
- **gate** multiplies only note lengths after stretching. Use values below 1 for space and above 1 for overlap. Valid values run from 0.01 to 4.
- Both default to 1. Other placements keep their own start times, even if the notes overlap.

Retrograde reverses the original phrase before either multiplier applies. The score clock converts the result to seconds, including any tempo changes. The placement's vel multiplier also scales written dynamics such as mf. This corrects earlier playback that ignored vel on marked notes.

At 96 BPM the Tides piano states the motif for 2.5 seconds, stretches it for 5 seconds, then plays two fast versions. At 10 seconds, the harp plays four statements against one slow piano statement. The violin takes the last statement.
