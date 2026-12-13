# Direct a composition

From a checkout, run the following with a new output directory.

```sh
node control/scripts/direct-score.mjs docs/examples/side-street.json docs/examples/side-street-direction.json street combat
node control/scripts/mcp-stdio.mjs sounds render street/score.json street.wav
node control/scripts/direct-score.mjs docs/examples/side-street.json docs/examples/side-street-direction.json world adaptive
```

Use the same score and change the plan to compare treatments. The script writes an expanded, editable score and a report with quarter positions. Always start from the original when revising a plan. Running a second pass on its output can attenuate supporting parts again. Existing scores opt in only by running this step.

Choose acid, ambient, orchestral, jazz, rock or cinematic for spacing and pitch proximity defaults. Assign roles by exact part name. Omitted parts keep their written material. Use these as musical decisions independent of patch selection and expression roles.

- Foundation can follow an explicit list of [quarter, pitch] anchors starting at zero. One entry gives a pedal. Each onset uses the current pitch, replacing chords too. Leave anchors out for a moving bass.
- Pulse protects authored timing and accents.
- Melody keeps its notes. Review warnings indicate fast phrases or competing leads.
- Harmony and texture soften near the melody in pitch and time.
- Response recedes when it overlaps the melody in any register.

An object such as `{"role":"texture","gapMs":220}` sets an absolute minimum onset spacing target. Use zero to disable thinning. Otherwise the target depends on the style, patch envelope and state. It estimates articulation time from the score before swing, performance, effects and sample playback. Listen to the render to judge actual masking. Legato notes, anchor changes, simultaneous attacks and the score's final boundary have priority. Edited phrase parts become literal events. The original phrase definitions stay in the source.

Use soundtrack for wider spacing, combat for baseline spacing and boss for tighter spacing. Adaptive writes audio.json with those three loop recipes and reports.json. The compiler checks that the three planned durations match. Variants may coincide when all events fit. Supply the recipes to an existing world audio configuration for playback. The script does not change game triggers or audition transitions.

The module exports directScore(source, plan, state) and directAdaptive(source, plan). The report lists anchor substitutions, spacing rests, attenuation factors and review flags. These are deterministic editing decisions, not a quality score.
