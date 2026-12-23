# Midgard 01 · The night shift

A deterministic two-evening thought experiment about reciprocal action in a Toronto lane. Open the separate Midgard-01.html offline or rebuild it with Node 20+ using `node build.mjs`. It writes to the current directory. No packages needed for simulation or HTML.

## Reproduce

Run `node test.mjs`. The 448 configurations combine participation, the kitchen window, the exterior food fold, two memory switches, and seven response delays. See evidence.json for the observations and competing outcomes. Turn numbers start at zero. No real-time durations are implied.

The world starts in progress. A resident with a prior concern about spills is indoors. The raccoon starts at cover with an appetite. A closed mechanical latch protects everything inside the bin. A single food-stained flap outside it is a separate resource. No inhabitants directly know the other's preferences, memory or next action.

1. sense builds a common revision with World Tree 02 aggregate and focus. Each policy gets a distinct frozen subset. Root and aggregate utilities in core are unchanged from World-Tree-02.zip.
2. resident and forage rank authored actions independently using their own observations. Highest positive score wins. Ties keep declaration order. The weights are design choices.
3. settle commits both decisions. There is no retroactive cancellation. If the second pull coincides with the door opening, it succeeds. This scheduling choice contributes to the two-turn threshold.
4. A new evening replenishes the refuse and carries only two optional memories. Resistance leads to skipping the latch. Finding the strip leads to prevention. A resident who finds scuffs alone does not infer the liner problem.

## Observations

In the default run the animal's latch test causes a sound. The resident checks. The animal moves into cover and the resident waits until movement is out of sight. The resident removes the strip. When both remember, the following evening ends before either engages the bin. The resident alone leaves the first fold exposed. The raccoon alone obtains the strip. Closing the kitchen window removes the audible connection under this model. With only the animal's memory retained, a quiet route to the scrap is available on evening two.

## Limits

These are programmed choices with simulated evidence. Neither inhabitant is a separately running language model. The comparison shows causal dependence within the model. It cannot establish species-level autonomy, psychological experience or typical animal behavior. The character classes are role assumptions. Only the resident is given control over the next bin setup. Either role could be extended with tools or additional memories.

The full HTML embeds the AI-generated empty lane painting. scene.js draws procedural actors over it using Canvas. The illustration interpolates discrete actions. It never determines their outcome. ui-check.cjs uses a mock DOM plus @napi-rs/canvas for a rendering smoke test. film.cjs optionally emits raw 1440×810 RGBA frames at 24 fps using the same Canvas dependency. Pipe them to FFmpeg to reproduce the silent video.
