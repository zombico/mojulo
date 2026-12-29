# 1228d × Harmony 02 × The Highest Rung

In The Survey the loose stones shared the equipment shader. Under a low sun even distant fragments could look like glowing pickups. Use the quarry as the material reference. A chip should look like it broke off the wall beside it. Test that idea again from inside the machine.

## Play the comparison

With Node 24, from the repo root, build the [H01 Harmony release](../harmony-01/README.md) and then this separate offline page. Skip the first two steps if you have Warlords-Harmony.html.

```sh
node research/1228b/studio.mjs new ../asteroid
node research/1228d/harmony-01/build.mjs ../asteroid/rev-0001/The-Survey.html Warlords-Harmony.html
lab=research/1228d/harmony-02
node "$lab/build.mjs" Warlords-Harmony.html Warlords-The-Highest-Rung.html
```

Open the page in a WebGPU browser. Choose **Compare lighting**. The first stop is Talus. Press **G** or click **Strata** to put the H01 rocks back. Step right to Quarry and Ridge. Use 1–4 to change the sun. Try G again in play, then V for the cockpit. The inherited H key independently changes the equipment treatment. Leave it at Harmony to reproduce this comparison. Use `?rock=old` to open on the earlier quarry. WebGL 2 shares the changed shapes and retains its earlier shaders. The original Survey, saved pilot and production renderer remain independent of this page.

## The decision

[Design](protocol.md) · [Artist brief](brief.md) · [Still ledger](plates.csv) · [Motion ledger](motion.csv)

Three fresh agents each saw the same five H01 stills and the world shader without the research history. Each produced one shape rule and one material, without previewing their own result. Each could use 10 command calls, 5 image views, 5,600 UTF-8 bytes and the same field samples. The host, inspection cameras and later correction are separate work. All entries compiled as submitted.

| Treatment | Bytes | Commands / views reported | Reviewer 1 | Reviewer 2 | Reviewer 3 | Sum ↓ |
|---|---:|---:|---:|---:|---:|---:|
| Slate | 4,229 | 5 / 5 | 1 | 1 | 1 | 3 |
| Iron | 3,368 | 6 / 5 | 2 | 3 | 2 | 7 |
| Ochre | 3,523 | 7 / 5 | 3 | 2 | 3 | 8 |
| H01 | — | — | 4 | 4 | 4 | 12 |

Three more fresh agents saw only the four unlabeled sheets each, with columns rotated. Their orders were A C D B, D C B A and C A B D. All preferred Slate. Iron's repeated bands competed with the target. Ochre's angled streaks read as wood grain. H01's flat facets could suggest collectibles. All three also flagged a black halo around Slate's boulders. These are three agent judgments on stills from one game.

**After judging** the host reduced the strength of the inherited ground footprint to 34% in Slate. That map includes equipment footprints, too. The actual directional shadows remain active and changing geometry invalidates the static sun atlas, including off-camera casters. The selected page and movie include this correction. The vote was on the original entries. Use the trial switch below to reproduce them.

## Where the work went

The inherited H01 equipment pass remains active in both arms. The new allowance is incremental. All three artists share an additional 5,760 installed triangles. H01 is the unchanged reference. Keep the same 4,900 seeded horizontal positions and the same random stream. Deform the rotated stones before applying their scale and seat the centre 0.27 nominal radii below the ground. Rank the larger stones near the playable corridor once. Only 96 move from 20 to 80 triangles. The quarry keeps its mesh. Its apparent relief comes from shading.

Slate combines broad tilted layers, younger fractures and small chipped edges in world space. Distance reduces the small detail. Dust, soil colour and sunlight connect the loose fragments to the slope. Three filtered samples reuse grit and fracture maps, with a separate existing footprint sample on the ground. This adds shader work. The comparison page keeps both geometries in memory. Matching the geometry limit and available pages does not establish equal GPU time, memory or model tokens.

At 960 × 540 on Chromium with SwiftShader, 12 matched stills per entry kept draws and terrain pages equal. The complete release was checked again against H01. Three sampled pilot states matched per sequence. On the two chase frames, near-pad contrast in code-value luma went from 138.89 to 138.91 and 177.37 to 177.36. These use masks from H01 Harmony, so compare only within this study. The toggle test advanced a pilot 45 ticks, switched geology and changed camera with the clock held. The saved Visit stayed equal on WebGPU and WebGL 2. These are targeted checks. They do not measure hardware frame rates or every mission outcome.

In the motion reel, 95 of 96 paired frames had identical draw counts. At frame 26 (counting from zero) the upgraded view made 38 draws instead of 39. The first equality assertion caught this. Replaying frames 25–27 with frustum probes confirmed that the sixth 350-stone batch fell outside the new bounds test for that frame. The old view submitted 220,646 triangles. The new view omitted a 7,000-triangle batch and submitted 4,140 extra triangles on visible batches, giving 217,786. The ledger retains both counts. All 24 chase state comparisons matched. The canopy of the cockpit and the HUD keep the previous art.

## Replay

Use Playwright with Chromium, NumPy and Pillow. Set CHROMIUM to a local executable and USE_SWIFTSHADER=1 for the software path. The unlabelled sheets use ImageMagick. FFmpeg with DejaVu fonts makes the silent comparison reel and board.

```sh
mkdir -p takes
for a in iron ochre slate; do
  node "$lab/build.mjs" Warlords-Harmony.html "takes/$a.html" "$a" --trial
done
cp Warlords-The-Highest-Rung.html takes/final.html
python "$lab/check.py" takes/final.html
python "$lab/replay.py" takes takes/test
python "$lab/blind.py" takes
python "$lab/replay.py" takes takes/finish finish
python "$lab/replay.py" takes takes/motion motion final
python "$lab/replay.py" takes takes/bounds bounds
python "$lab/contrast.py" takes/finish/old takes/finish/final
python "$lab/summarize.py" takes/test/old takes/test/slate takes/test/ochre takes/test/iron takes/finish/final
python "$lab/summarize.py" takes/motion/old takes/motion/final
cp "$lab/present.sh" takes/
(cd takes && bash present.sh still && bash present.sh film)
```

Draw and triangle columns each follow the argument order above. Views 0–2 are Talus, Quarry and Ridge, 3–4 are landing and Rhino, 5–6 are the boost controller in chase and cockpit, 7 is the opening. The film samples four paths at 24 positions each. Playback at 12 fps holds the last image for 0.75 seconds. The motion check compares serialized pilot state on the 24 chase samples. Only the inspection camera moves on the first three paths.
