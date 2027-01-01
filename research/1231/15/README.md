# 1231 × 15 · The Inheritance of Beauty

31 December 2026 · [Programme](../../../docs/4.0/1231.md) · [Evidence](results.json) · [Settings](../../../packages/world-runtime/USAGE.md#choose-the-live-lamp-rule-at-export)

**Pixel hypothesis.** When every possible live lamp fits, changing the eye cannot admit another lamp. Can the exporter use the room's own evidence to leave out the repeated search and shorten the relief shader, without changing a displayed pose, a camera sample or a lighting edit?

**3D outcome.** Ira and Tavi take a step across Tide Archive. The player can turn toward a chest whose centre the opening shot missed and switch the light twice before returning to the original palette. All 21 matched images on the automatic path had identical RGBA bytes to the reference. In a separate six-lamp room the moving camera changed the fourth lamp. Mojulo retained the original selector there.

The new scene uses a fresh 8 × 7 m layout, five named pieces, a different seed and lighting, the existing Gothic night kit and the two-person take from 05. It exercises a new composition within a known renderer. It is neither an arbitrary import nor an assessment of artistic quality. The review's framing warning never authorizes deletion.

## Which rule did the work?

All four exports use the same saved world, seed, lighting family, motion, player and turn. The reference has surface sharing enabled explicitly because the motion player requires it for multiple light states. It has no Golden Defaults. The other paths introduce one decision at a time. The reference produced before the change and a new direct export had identical embedded stage digests.

| Path | Scene renders per turn | WebGL draw calls per turn | Rankings during five eye moves | Relief loop width | Changed pixels vs reference |
| --- | ---: | ---: | ---: | ---: | ---: |
| Reference | 11 | 462 | 5 | 4 | — |
| Existing motion rule, retain lamps | 6 | 252 | 5 | 4 | 0 |
| Also schedule lamps | 6 | 252 | 0 | 4 | 0 |
| Automatic | 6 | 252 | 0 | 2 | 0 |

The 45.45% reduction in draw calls belongs entirely to 06's scheduling rule. The five early draws differed from their preceding images by 13,141–14,739 pixels. Their replacements were submitted at the same respective display timestamps. An intermediate image can be different and still have no effect on the final presentation. All paths uploaded 10,561,536 bytes of character data for six poses. The experiment held the simulation and turn fixed. The exported engine uses no AI calls.

The new rule removes five observed sorts and two unused loop entries wherever the shader executes that relief branch. The original first choice and three relights still ran. The live set remains intact across eye moves. Lights still move in view space. This measures work submitted and shader source, without claiming faster hardware, half the shading time or a particular frame rate.

## Scope and fallback

The exported stage records the lighting decision separately from the motion decision. A single stage or a compatible shared family can qualify. The room review must agree with the emitted lamp count and four-slot capacity. Only the reviewed relief channel qualifies. The exporter checks its code digest independently of the room data, preserves the first selection delay and leaves the original light sum order alone. Shared variants have already passed the renderer, geometry and live-set comparison. A layer edit resets the ranking. Ineligible families preserve the independent renderer paths. The process cache stores original assets.

The one-, two- and six-lamp static controls reused 14's workshop. Three camera positions each yielded nine matching RGB screenshots. The one- and two-lamp loops narrowed to one and two. With six lamps the original compressed payload remained unchanged and the live set switched from [4, 3, 5, 1] to [4, 3, 5, 2] and back. The static tests also reopened each unspecialized asset after the automatic export. The guards reject altered channels, mismatched data, duplicate channels and unsupported rooms. Three- and four-lamp scenes were not independently rendered in this run.

## Price and evidence

On a separate decoded two-lamp control, the warm room review and decision took a median 3.63 ms over 31 passes. A single compressed page required about 246 ms including opening, hashing and recompression over seven passes. Shared variants already pay for decoding and packing. The final single-page fallback checks eligibility before decompressing. Timings came from a shared Linux machine under load. The cold and warm exports in the evidence have different cache histories and must not be used to infer speedup.

Chromium ran offline with WebGL 2 on SwiftShader at 840 × 585. The comparison harness held the child display clock, monitored actual draw and buffer calls, read the shader loop bound at submission and counted lamp sorts. The five eye probes used cloned camera poses at 301 ms intervals to cross the native 250 ms selection interval. Relights went through the player's lighting control. Each path produced one opening image, six final pose images, five eye images and nine images across three lighting edits. The report embeds one image per identical pair, plus a skipped intermediate draw. This is a controlled comparison, not a hardware refresh measurement.

## Replay

Run from the repository root with Node 24, installed core dependencies, Playwright, Pillow, MOJULO_CHROMIUM and the original 05 motion JSON as TAKE. Its SHA-256 is `0244f40375fbc315ba142673ef6e5c510d3b1fa4850cb0da24be72754246e6cb`. Use a fresh temporary directory. The first command checks the committed evidence without a browser.

```sh
D=research/1231/15
node "$D/check.mjs"
out=$(mktemp -d)
mkdir "$out/base" "$out/static" "$out/home"
export MOJULO_HOME="$out/home" MOJULO_UI_NO_FETCH=1 MOJULO_SEMANTIC_INDEX_DISABLED=1
node "$D/create.mjs" "$out" "$TAKE"
cp -r "$out/base" "$out/reference"
node "$D/export.mjs" "$out" "$TAKE"
node "$D/static.mjs" "$out/static"
node "$D/check.mjs" "$out/static"
node "$D/price.mjs" "$out"
python "$D/replay.py" "$out" reference auto schedule retain
python "$D/smoke.py" "$out/auto/player.html"
python "$D/views.py" "$out/static"
python "$D/analyze.py" "$out"
python "$D/report.py" "$out" "$out/comparison.html"
```

The uninstrumented offline player completed a live turn with five shared draws. Relighting preserved pose, foot and wrist data and uploaded zero character bytes. The packaged 4.0.0-alpha.52 runtime alongside the private 14 core also exported a compact two-lamp room at tick 0 with 24 gas.

The first harness attempt stopped while waiting for a relight on a held clock. The completed runs explicitly advance that callback on all four paths. A final rebuild checked identical stage bytes across all four exports and identical stage digests for all three static pairs. No private save, character take, browser dependencies or generated player is committed here.
