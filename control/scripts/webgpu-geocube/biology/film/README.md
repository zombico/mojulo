# The Crossing

45-second offline study for Journey of a Breath, authored by Astra. Mojulo’s creator initiated the research and approved its overall direction.

The first two shots use the interactive exhibit’s Three.js air sacs. Later shots are illustrations. Colors, distances, cell travel, breathing and pulse are stylized. Oxygen dots show net movement schematically. They are not tracked molecules. The 12 and 6 kPa reservoirs in the diagram are illustrative. The final question uses fixed pressures, so doubling area doubles transfer. In the later circulating model, blood pressure for oxygen varies and the rate changes with time.

Each chime in the tracking shot represents another half model unit of net oxygen transfer in the default transport model. The ten model time units occupy ten screen seconds. The other sounds are musical choices. The guide defaults to the picture language. Select music only to mute narration. English narration is the first audio track in the MP4.

## Rebuild

Apply The-Crossing.patch at the root of zombico/mojulo at 7ecd38758. Install the control dependencies and enter control/scripts/webgpu-geocube/biology/film. Use Chromium with WebGL2, Node 22, Python 3 with NumPy, SciPy and Pillow, and ffmpeg with libflite, libx264 and AAC. For matching typography use DM Sans, DM Mono and Cormorant Garamond under the path in finish.py. Otherwise DejaVu fonts are used.

```sh
CHROME=/usr/bin/chromium node capture.mjs frames
python narrate.py --worker ~/mojulo-voicegen/speak.py --python ~/mojulo-voicegen/venv/bin/python
python mix.py
for lang in en fr es; do python finish.py frames "$lang"; done
python player.py
CHROME=/usr/bin/chromium python check-player.py
```

Edit cut.json for caption and narration timing, audio gains and lung camera keys. Keep the six shot order and current timings for the prepared mix. Later shot blocking, typography and music cues are in macro.js, finish.py and mix.py. Use a fresh frame folder after visual edits. Drop individual dry recordings in voice/en/00.wav through voice/en/08.wav before mixing to override individual takes. Use fr or es for translated lines. The mix script compresses overlong lines to fit, so record close to the allotted time.

The included 48 kHz stereo WAV stems start at zero and already include the gains in cut.json. The guide mix ducks the other four tracks. The offline HTML includes three localized pictures with instrumental audio and a separate guide. At the end, the viewer can choose the experiment or revisit the transcript. Use a browser with H.264 and AAC playback. This prototype runs separately from forge_motion and does not change the live world audio path.

## Language and access

The offline player follows the browser language for English, French and Spanish. Language changes the film labels, transcript, controls and experiment. The caption selector can override the language. Captions include important sound cues. Visual descriptions are available as text beside the dialogue. The experiment honors reduced motion and has a text result. The film starts paused. Use Tab and Enter to jump by transcript line. The native video player supplies volume and transport controls.

The Narration and downloads panel accepts one complete voice-only track per language, approximately 45 seconds long. Include silence before and between lines. Match the start times in the TXT script. Loading a file does not upload it or change the exported MP4. Reopening the page clears local recordings. The per-line voice paths in JSON refer to the separate build-time workflow. The full build includes English, French and Spanish synthetic voices. Audio descriptions are text only. Mobile native video playback and screen reader behavior need further testing.

The MP4 uses English picture labels, three narrated mixes and one instrumental track, six chapters and three selectable timed-text tracks. Some players ignore MP4 text tracks. Use the HTML or sidecars in that case. The access folder includes WebVTT, SRT, narration scripts, chapter and visual description tracks, plus cue metadata in seconds. The HTML download panel exports the script, WebVTT and JSON for the selected language.

Keep translations in locale.json and titles.json aligned with cut.json. To run the optional offline smoke test install Python Playwright. No browser download is needed if CHROME points to a Chromium binary with H.264 support.

## Watermark scope

The cut’s production field controls the persistent lower-right credit. Only science and explainer projects receive it. Games, general animation, and unclassified projects export clean frames. End credits and authorship are separate.

## Voice worker

Run the authoring command above with the multilingual worker installed as described in docs/local-voice-worker.md. The player runs offline and never invokes a worker. The adapter reads the same nine lines as the caption builder and requests one mono PCM16 WAV per line. It uses af_heart, ff_siwis and ef_dora. To replace a single language, pass --locale en --voice am_adam, for example. For the JS worker use --worker ~/mojulo-voicegen/speak.mjs --locale en. The worker executable is an explicit host argument. No recipe supplies it.

Raw takes are cached by worker script, text, voice and speed. Clear takes/ after changing weights or runtime versions. To rebuild the supplied voices without synthesis, unpack the included takes/ next to mix.py and skip narrate.py. mix.py checks the line and audio digest, fits overlong lines at up to 1.32 times speed and otherwise stops. It writes guide-*.json with measured end times and a separate voice stem for each language. The spoken end includes any trailing silence. No phoneme alignment is implied. Without worker takes the English guide falls back to Flite. Run the complete three-language build for the automated player test.
