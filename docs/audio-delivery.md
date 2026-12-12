# Local music rendering

Run from a checkout with the creative dependencies installed. The example works with synthesis alone. For recorded performance point MOJULO_SOUNDS_DIR at a conditioned directory containing library.json and masters/*.wav. A source tar alone has no conditioned masters.

```sh
export MOJULO_AUDIO_MODE=render-only
node control/scripts/mcp-stdio.mjs sounds status
node control/scripts/mcp-stdio.mjs sounds render docs/examples/night-train.json mix.wav
MOJULO_AUDIO_MODE=synth node control/scripts/mcp-stdio.mjs sounds render docs/examples/night-train.json synth.wav
```

The installed equivalents are `mojulo sounds status` and `mojulo sounds render score.json mix.wav`. Use a new output path each time. Status checks file presence, without decoding or listing individual takes. Render accepts Beats composition, pattern and ambient music recipes. It requests recorded twins by default, respects explicit recorded settings and reports loaded takes and unavailable cards. The example uses piano over synthesized bass and pad. Both versions target −16 LUFS.

## Delivery choices

| MOJULO_AUDIO_MODE | Offline music | Interactive pages |
| --- | --- | --- |
| synth | Synthesized | Synthesized |
| render-only | Local recorded instruments where available | Synthesized fallback, no library bytes |
| integrated | Local recordings where available | Can embed individual recordings |

Unmarked local libraries retain integrated behavior for compatibility. For a managed installation, set the top-level field `"delivery": "render-only"` in the installed library.json after conditioning. Reapply it whenever the index is regenerated. The process can narrow that setting. Unknown mode values select synthesis. Start a fresh process when changing the installed index.

Render-only controls the standard Mojulo export paths. It does not restrict direct filesystem access, enforce rights or inspect whether a particular score is suitable for distribution. Keep source takes and masters private. The CLI produces a mixed WAV and does not automatically insert it into a game. Recorded-only gestures without synthesized equivalents may be silent on interactive pages.

## Offline selection

The offline renderer plans the actual pitches, tuning, transposition and velocities. It keeps all available candidates within the kernel's pitch and velocity tolerance and nearest release zones in stable order. Live playback can change pitch after export, so integrated pages retain the existing selection behavior. No audio download, API key or remote service is required.
