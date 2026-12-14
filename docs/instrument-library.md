# The local band

Run these commands from the repository root with Mojulo and FFmpeg installed. Use a trusted unpacked v24 source with library.json and takes. If a conditioned library already exists, skip prepare. Choose new output paths. Keep the source and masters outside Git.

```sh
mojulo sounds prepare "$HOME/sounds-v24" "$HOME/mojulo-instruments"
export MOJULO_SOUNDS_DIR="$HOME/mojulo-instruments"
mojulo sounds coverage
mojulo sounds develop docs/examples/lantern.json lantern-score.json
mojulo sounds cast lantern-score.json natural lantern-band.json
mojulo sounds render lantern-band.json lantern.wav
```

From a checkout, replace mojulo with node control/scripts/mcp-stdio.mjs. Preparation is a one-time local conversion. It checks source hashes and verifies the decoded, gain-adjusted WAV against the catalog ID. Different FFmpeg builds may produce different bytes. Review the failures array for skipped takes. The new directory is render-only. Only mapped instruments are prepared. The set-aside violin batch and the erhu drone are excluded. No network key is needed.

Coverage counts local attack takes with usable pitch metadata, releases and kit pieces separately. It checks file presence, not decoder success. Pitch ranges are measured extremes, not a promise that every intervening note has a matching recording. A library marked synth stays disabled.

## Choose players

Cast reads a beats-composition and writes an editable score. It lists each decision. Existing per-part recorded choices and explicit sample patches are respected. Recast from the original score to switch intent. The original chart and performance rules stay intact.

| Intent | Choices |
| --- | --- |
| natural | Prefer mapped recordings and the recorded rock kit. Allow up to seven semitones of pitch shift. |
| hybrid | Keep drum attacks synthetic. Add a quieter synth under selected guitar, bass, horn, trumpet and string samples. Fall back above three semitones. |
| electronic | Keep ordinary synth patches. |

These are deterministic rules. The rock kit retains synthetic pieces where no corresponding take exists. The muted guitar approximates a damped pick using clean electric samples. Cast keeps source availability separate from what the sampler ultimately plays.

On a recorded patch, patchParams.sampleTouch accepts wind, bow, keys, pluck or mute. Velocity, register and duration shape the attack and release. A part's performance setting still governs phrasing. Optional maxSampleShift sets a limit in semitones. synthLayerDb adds the underlying synth at a relative level from -60 to 0 dB only when the recording plays. A fallback plays the original synth once.

## Read the report

The render command returns playback for scheduled instrumental notes. For direct calls pass { reportPlayback: true } to renderBeatsOffline and read meta.playback. The sampler reports its decision after loading and zone selection. Counts include individual notes of chords. They exclude separate key-release noises, sung syllables and effects. A layer counts once.

- recorded, synthesized, layered, fallback and missing describe the selected sources. A synthesized note was deliberately scheduled on a synth patch. A fallback attempted a sample first.
- libraries counts sample requests. reasons explains fallbacks and missing notes. maxShift is the largest absolute pitch adjustment in semitones among played samples.
- loadedTakes describes the supplied sample slice. It can include unused alternatives. Decode errors can fail the render.

## Develop a theme

Develop accepts six one-based natural-minor degrees in 1..12, a tonic using sharps, optional bpm and seed. The default tempo is 96 BPM. It produces one 24-bar chamber form. Flute and violin exchange the theme over eight bars. In the middle eight, short sequences and a faster answer run above a harp pattern. The final eight bring the melody back an octave higher in the violin and end on the tonic. Edit the resulting phrases and parts before casting.
