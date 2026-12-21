# Alpha 6H · Between observations

When can the railway cutting reuse a decision? The observer is unchanged from 6G. One camera input advances one Alpha 3A world tick, even if no review occurs. The coordinator opens a cognitive moment only when the scheduler calls the observer. A moment counts one logical review, not a model call or elapsed time. Optional branch steps predict travel using the latest speed and cannot change Prime. Camera inputs are external. The scene and lighting are fixed. No product defaults changed.

## Results

| Route | World steps | Adaptive reviews | Branch steps | Steps differing from 6G | Under / over | Longest disagreement |
|---|---:|---:|---:|---:|---:|---:|
| Outbound | 720 | 107 | 799 | 10 | 1 / 9 | 5 |
| Return | 360 | 114 | 412 | 3 | 2 / 1 | 2 |

The outbound route pauses on the platform and at the bend. After a sudden turn at 413, offscreen contact starts at 452 and ends at 489. The camera cuts back at 523. Each interruption received a review on its own tick. The longest gap was 48 steps, including 47 intervening reuses. The return route uses more continuous movement and turns. Tick counts carry no assumed frame rate.

Across both routes, 221 reviews replaced 1,080. The scheduler agreed with the five settled 6G patch choices on 1,067 steps. Ten disagreements retained an extra patch, three omitted one. An extra patch can still change pixels because its edge taper affects the next patch. We rendered every disagreement at 768 × 512 and compared RGB values before compression. Peak mean absolute error was 0.5631 of 255 at return step 262, with 46,437 pixels affected. Mean error across the route was 0.00333 outbound and 0.00320 returning, counting identical decisions as zero. These measure agreement with settled 6G, not visual preference, temporal blending, the image plan or GPU time.

Periodic reviews every seven outbound steps and three return steps used 225 calls and differed on 29 steps. These intervals were chosen retrospectively from 1 through 48 for the closest review counts, with identical interrupt handling. The periodic screenshots cover only the highest summed missed score on each route plus selected comparison frames.

Turning off branch forecasting left the movement test and 48-step timeout in place. This used 217 reviews and produced the exact same geometry decisions at every step, with no speculative work. Prefer that simpler policy on these paths. Keep branching available for changes that cannot be detected cheaply from current motion. No claim of a universal safe review interval follows from these two routes.

## Rules and replay

Movement is translation divided by 25 cm plus angular change divided by 0.07 radians since the last review. A score within 45 of the 6G threshold shrinks the allowed movement to 0.24 units, within 100 to 0.55 units, otherwise one unit. These are chosen tolerances. A forecast runs up to 16 steps in motion or 48 while still. A sudden pose change, contact change or revision bypasses reuse. The routes exercise camera cuts and contact. A changing scene would also require updating 6G's static geometry and caches.

The evaluator builds an every-step reference, then independently runs both sparse policies inside Chromium with calls to 6G only at review time. It checks their complete traces against the evaluation, including counters and decisions. It also checks for missed interrupts, world pauses and forecast leakage. The retained threshold and deadline are local study code.

From an empty output directory run bash with the absolute path to replay.sh. Use the same Node, Three.js, Chromium, NumPy, Pillow and ImageMagick setup as 6G. MOJULO_CHROMIUM and THREE_BUILD can supply local paths. No image plan is needed. The script generates trace.json, results.json, mismatch captures and Intervals.html. In the viewer choose Next disagreement and alternate Adaptive with Every step. The images for those cases are embedded JPEGs. Other positions use WebGL 2 to render the logged choices on demand. Results use one-based ticks except the raw worst index in each policy summary, which is zero-based.
