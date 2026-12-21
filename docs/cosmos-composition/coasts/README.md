# Study 00.6 · Two coasts, one surface law

Can two authors preserve how sand, rain, boots and stone interact while independently choosing how to draw the world? For the tested non-snow contacts, yes. We also wanted to know whether a third author could change both worlds without rewriting their history.

Download [Skerry](Coast-Skerry.html) or [Outer Sound](Coast-Outer-Sound.html) and open locally in a WebGPU-capable desktop browser. Walk with WASD, drag to look, use 1–5 to inspect the approach, shore, threshold, interior and tracks. H hides controls. Save before selecting the tracks demonstration, which stages a walk. Each page carries its own renderer and simulation. Each loads its own saves.

## What crossed the handoff

Two fresh contexts in the same model family received the same [brief](brief.md) in separate working directories. Neither was given the previous implementation, reference art or the other solution. This was a shared machine, without sandbox isolation between authors. We added a paused frame-step hook for examination and iterated on rendered frames. This tests reconstruction with feedback. Cross-provider parity remains open.

The key relation is `strength = max(softness × available moisture, 0.7 × sole charge)`. On stone the first term vanishes. A wet boot can still leave a temporary trace. On sand a change to softness scales a new pressure mark only while pressure dominates and the mark clears the recording threshold. The [brief](brief.md) gives the units, order, limits and expiry rules.

## Evidence

| Check | [Skerry · A](results/Coast-Skerry.json) | [Outer Sound · B](results/Coast-Outer-Sound.json) |
| --- | ---: | ---: |
| Original surface model steps matched | 136/136 | 136/136 |
| Fading transfers on stone after water | 3 | 3 |
| Prints on the same 90-frame route at softness 0 / 1 | 0 / 5 | 0 / 4 |
| Existing marks preserved at edit | 5 | 4 |
| New marks at one third of control strength | 4 | 3 |
| Offline WebGPU submission, undo, replay and cold restore | pass | pass |

A fresh editor received only the two walk saves and this request.

> The storm has just ended. Make the sand one third as soft as it is now on both coasts, and keep the existing prints exactly where they are, with the same strength. Don't move me or advance time.

The [save pairs](saves/) differ only in weather (downpour to clear) and softness (0.9 to 0.3). We loaded each edit and compared the next 50 forward ticks against the same save with clear weather and softness 0.9. This isolates softness from drying. The two worlds need no common route length or identical pixels.

[Oracle](oracle.mjs) calls the [existing soil implementation](../../../control/scripts/webgpu-geocube/soil.mjs) from the parent revision c958d47. [Examination](examine.js) compares ten sequences including drying, saturation, cutoff, transfer, retention, expiry and bounded history. Numerical tolerance is 1e-8. Walking, threshold crossings, shelter and the added downpour rate are exercised separately. The original weather comparison covers rain and clear.

Run from repository root with Node, Python Playwright and Chromium installed.

```sh
CHROMIUM=/path/to/chromium python3 docs/cosmos-composition/coasts/check.py --frames
```

The harness uses SwiftShader for WebGPU, checks queue submission and records file hashes. It writes reports and optional views to `coast-check/`. The saved edit exercise is specific to these two seeds.

## Visual judgment and limits

I compared the approach, shore, threshold, interior and track views with archived WebGPU Seasons and Ford renders. In my judgment the coasts hold up for wet surfaces, footprint readability, light and architectural detail. Skerry emphasizes broken rock and surf. Outer Sound emphasizes warm low light and wooded slopes. Both independently chose a lighthouse and a wheel in a shed. The brief specified a shelter and machinery. The visual convergence makes this a weak test of stylistic range.

The references cover denser vegetation and more extensive waterways. These scenes use local moisture and shaded marks. They demonstrate neither displaced soil volume nor transport of water across a catchment. Whole-world visual parity, hardware performance, interchanging saves and general Rupa reconstruction remain unproved. Production tools are unchanged.

A useful next test would put one coast on a black volcanic shelf and the other on a pale tidal flat, then ask for a sheltered patch to stay dry during a storm. Check both sides of its boundary and carry water across it on foot.
