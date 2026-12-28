# Advanced Virtual GPU 07 · Subpixel reconstruction

The module accepts a fresh packed RGB8 observation and its camera. Retain the draw function per viewer. For a world edit, moving subject, changed light, translation or camera cut, change epoch. A resolution change resets the window automatically. Yaw, pitch and horizontal field of view are in radians relative to the same optical basis.

```js
import {lens,subpixelHistory} from './world/render/subpixel.mjs'
const draw=subpixelHistory(8)
const output=draw({rgb,w:320,h:180,camera:lens(yaw,pitch,fov),epoch:1})
```

Each observation stays unfiltered in the ring. The renderer rotates sample rays directly into the current view. Nearby output centres accumulate squared bilinear weights. Weakly covered pixels fall back to the current bilinear image. Identical poses return ordinary interpolation. A stationary camera gets no extra detail here.

## Replay

Use Node 24 from the repository root. Separate the high-resolution material render from the replay to limit peak memory. The optional movie script uses Bash, FFmpeg with libx264 and drawtext, and DejaVu fonts on Linux.

```sh
study="$PWD/research/virtual-gpu-1228"
out=$(mktemp -d)
node --max-old-space-size=3200 "$study/subpixel.mjs" --source "$out/source"
node --max-old-space-size=256 "$study/subpixel.mjs" "$out" "$out/source"
(cd "$out" && bash "$study/movie.sh")
```

One 1600 × 900 Shrine view from Module 06 supplies a fixed radiance image. At each step, both the 320 × 180 input and the separate 640 × 360 reference sample that image through a rotating pinhole camera. This models rotation about a fixed eye. It does not test parallax, changing visibility behind moving objects or dynamic lighting. The reconstruction receives only the lower resolution input. All arms see identical 57,600 new samples per step. Reference and source costs, history reads and filtering are outside that count. Playback at 24 fps is offline.

| Window | RGB error | Frame change error | Gradient error | Relative RMS edge strength |
|---|---:|---:|---:|---:|
| One | 10.31 | 15.57 | 11.02 | 53.9% |
| Four | 7.21 | 10.43 | 9.28 | 80.3% |
| Eight | 5.43 | 7.75 | 7.20 | 83.4% |

Metrics use RGB8 before video encoding over 144 frames including startup. Frame change error is RMS of consecutive differences in the signed error image, a proxy for shimmer that includes spatial error in motion. Gradient error compares horizontal and vertical first differences to the reference, excluding the first row and column with zero contribution there. Edge strength is a ratio of RMS gradients, not a percent of recovered information. High contrast alone could reflect noise, so compare both measures. Fine textures still show sampling patterns. Future tests should add translation, depth checks and per-object invalidation before carrying observations across edits.
