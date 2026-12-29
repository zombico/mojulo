# Modern Anime 18B × Humanji · On the Return

Open Iris-Vesper-18B.html in a WebGL 2 browser. Everything required for playback is embedded. The initial frame is 100. Press Play to start from the beginning at quarter speed or pick 1×. Compare shows the original Composed reading on the left and 18B on the right by default. Mobile opens in Solo. Drag to orbit or change Face to Strike for the whole punch. Reach and Return jump to 89.75 and 100. Tune → Defiance scales the response. Zero restores Composed exactly. 100% is the authored subtle lift, with a little headroom for adjustment.

## Performance

The new take uses 18's Composed reading throughout, with a local change to the lips and jaw on withdrawal. No change to gaze, brow, eyelids, shoulder or fist. The 18B mouth corner has a separate uniform for surface displacement and ink so the same curve holds when the head is rotated. The maximum offset term at the near corner is approximately 2.6 model millimetres at the default setting.

The solved hand has to pass maximum reach, withdraw at least 7.5% of the way to guard, and release enough brace for the expression to start. As effort falls, the jaw closes and one corner lifts. The lift fades to about a quarter as guard settles. Timing follows 18's sampled clip with lookahead and an authored effort curve. It does not detect impact, read an opponent or infer emotion.

## Verification and replay

Run python3 build.py then node audit.mjs. The build uses the embedded 17 base and the 18 acting and interface code with the new 18B changes. audit.json compares the body against 17 across 145 quarter-frame samples and five readings. It also checks identical 18B and Composed eyes and brows, identical parameters through frame 93, the timing of the corner lift, and the zero-gain setting. This is a check of rig transforms and control values, not a perception test.

Optional render tools use Python Playwright, a SwiftShader-capable Chromium executable at /tmp/chromium (adjust as needed), FFmpeg with drawtext, libx264 and Liberation Sans. Run python3 smoke.py to check the viewer. Run python3 capture.py in a fresh directory with the built HTML, then python3 movie.py for the still and silent preview. Delete the wide frame cache before capturing a modified version. The synchronized views show the same performance at normal speed and quarter speed, with brief holds at full reach and on the return in the second pass.
