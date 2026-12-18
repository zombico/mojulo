# Animation Studio narration

Use `forge_motion` from the source checkout or an npm build containing this change. The same input works through `pack_motion` with `{"tool":"forge_motion","args": ...}` on compact MCP servers. Preview is the default and needs no worker. Rendering is an explicit request.

## Configure a trusted local worker

Follow [Local voice worker](local-voice-worker.md) for installation. Set the absolute paths in the CLI environment or in the host launching the MCP server. A request cannot supply an executable, interpreter or shell command.

```sh
export MOJULO_VOICE_WORKER="$HOME/mojulo-voicegen/speak.py"
export MOJULO_VOICE_PYTHON="$HOME/mojulo-voicegen/venv/bin/python"
```

For English alone the worker can be the installed speak.mjs. Use speak.py for multilingual synthesis. The optional film setting `timings: true` needs the Python worker installed with `--timed`. Otherwise the normal recording alignment runs. The Claude plugin distribution excludes this generator. A host with no worker can still bind human WAVs through scene voice and dub fields.

## Give actors voices

In control, create a film and copy its returned ref into subsequent calls.

```sh
node scripts/mcp-stdio.mjs call forge_motion --json '{"film":{"write":{"title":"Last train","cast":{"ana":{},"ben":{}},"scenes":[{"id":"platform","cast":{"ana":{},"ben":{}},"script":"ANA: The last train is gone.\nBEN: Then we walk."}]}}}'
node scripts/mcp-stdio.mjs call forge_motion --json '{"film":{"ref":"REPLACE_ME","narration":{}}}'
```

Save this example with your ref as film.json. Run `node scripts/mcp-stdio.mjs call forge_motion --json @film.json` or use `mojulo call forge_motion --json @film.json` in an updated installation.

```json
{
  "film": {
    "ref": "REPLACE_ME",
    "narration": {
      "mode": "render",
      "voice": "af_heart",
      "cast": {"ben":"am_michael"},
      "dubs": {
        "fr": {"voice":"ff_siwis","lines":{"platform":["Le dernier train est parti.","Alors, marchons."]}},
        "es": {"voice":"ef_dora","cast":{"ben":"em_alex"},"lines":{"platform":["Se fue el último tren.","Caminemos."]}}
      }
    },
    "run": "animatic"
  }
}
```

Use `mode: "preview"` and omit run to inspect translated text, speaker selection and planned changes. Provide one translation per spoken line in every speaking scene. The source track is English. Translations are supplied by the author. Select appropriate stock voices for each language. Speed defaults to 1 with a range of 0.5–2. Saved worker takes are reused when their key matches. Change MOJULO_VOICE_REV after changing the installed weights. Existing human takes are preserved unless replace is true. Review the changed boards before approval. Synthesis is sequential and a failed worker may leave unreferenced audio in the recording store. The film is updated only after synthesis succeeds. A failed subsequent video export can be retried with run alone.

The main speech sets actor timing. Dubbed speech follows that picture. Check the film's overlap advice and shorten long translations. The normal animatic and native cuts carry tagged audio and subtitles. Their tracks field also links to listen.html, transcript.json and chapters.vtt. Keep listen.html beside motion.mp4 and its WAV and caption files. Use a Chromium browser for the offline review. There is no watermark on these animation outputs.

## Narrate fixed footage

Use the timeline form on its own. Times are seconds. Provide optional who values for multiple speakers. The worker follows each cue's window and uses ffmpeg for pitch-preserving compression up to 1.32×. A longer take needs a shorter script, a faster reading or a longer window. Actor timing sidecars are only for the screenplay form.

```json
{"film":{"narration":{"mode":"render","timeline":{"seconds":8,"cues":[{"start":0.5,"end":3.8,"text":"The city is quiet now."},{"start":4.2,"end":7.5,"text":"Above the rooftops, stars appear."}]},"dubs":{"fr":{"voice":"ff_siwis","lines":{"track":["La ville est calme.","Les étoiles apparaissent."]}}}}}}
```

This returns a fresh folder with a full-length mono WAV, SRT and WebVTT per language, timed JSON and a replayable recipe. Lay the WAV at time zero in your editor. The source video, score and effects stay separate. Replaying a standalone timeline synthesizes new takes. Saved films retain their recordings between calls.
