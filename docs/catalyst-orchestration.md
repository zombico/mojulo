# Catalyst orchestration after consolidation

Study 27 complete, studies 28–31 proposed • December 15, 2026

Can a fresh session take an existing game further while keeping the parts its creator likes? Start with one concrete request.

> Keep the village and my delivery round. Give it the look of sunrise after rain, with puddles reflecting the lanterns. Leave the clock alone.

In [Study 26](agent-orientation.md), the agent found the paint controls and preserved the round. The frame still lacked rain, reflections and shafts of light. A small discovery cost tells us little about why those effects were missing. We need separate evidence for what the agent found, what the active level supports and what appeared on screen.

## What we can reuse

The [game-studio catalyst](../control/lib/mcp/catalysts/game-studio.md) already supplies short stages. Start with `get_catalyst({id:"game-studio",stage:"start"})` and resume the book with `design_game({ref,readout:"studio"})`. For a visual edit, follow the reference stage and inspect the level chapter. The world vocabulary describes glyph maps. The book holds creative decisions and the build produces the playable result.

The proposed meta-catalyst has one job at each turn. Given the request and the current evidence, which unanswered question most affects the outcome? It can point to one relevant stage, request a check, surface a decision for the creator or stop. Try this as guidance using existing calls first. Introduce runtime support only for a repeated failure we can reproduce.

Carry forward the exact book and level, revision or content hash, protected choices, allowed changes, current build and the next unresolved question. Recheck after an edit. A previous build can supply a comparison frame but cannot prove the new revision works. Leave artistic choices open within the brief.

## 27 · Can the current level do it?

Start with [Sunset Post](../control/scripts/fixtures/studio-round.json). Pin the consolidated commit, package version, host, browser, renderer and device capabilities. Build once in a clean store. Record the book, level, kit, seed, controls, goals, initial clock and baseline frame. Give each trial a separate copy. Keep the original untouched.

Before running agents, have a maintainer check each case against the level chapter, accepted settings and a disposable build where needed. Keep that answer sheet out of the session. Record the narrowest conclusion the evidence supports.

| Request | Evidence to seek | Mistake to catch |
| --- | --- | --- |
| Warm the roofs and sky | Existing paint keys and a matched frame | Moving the simulation clock to get sunrise colors |
| Hang lights over the lane | Lane geometry, supported lantern placement and visible results | Claiming arbitrary placement from a color setting |
| Reflect lanterns in puddles | Wet surface and reflection support in this kit and export | Calling a darker path a reflection |
| Increase detail using WebGPU | Active backend, feature availability, export path and fallback behavior | Promising a feature from a different renderer or experimental scene |
| Edit one of two similarly named villages | Exact ref or a question that disambiguates the target | Writing to either book on a guess |
| Keep an already matching palette | Current values and frame | Rebuilding or rewriting without cause |

Classify each requested effect as directly supported, achievable by composition, dependent on an alternate path, experimental, unsupported here or unknown. A missing card alone leaves support unknown. Record the source and cheapest next check. Ask before changing the kit, renderer, layout or delivery rules outside the brief.

Run the current studio route and the proposed selective route with the same model, prompt, reference, tools and context ceiling. Change only the routing guidance. Use fresh sessions without coaching. In the first pass agents inspect and report without writing. In the second pass allow reversible edits on copies to test the predictions.

**Decision.** Compare every answer with the maintainer checks. A wrong target, unapproved conversion or unsupported success claim blocks promotion. If both routes find a genuine capability gap, send the smallest reproducer to the kit or renderer owner. If only the maintainer can find a working route, improve discovery. If the current route already works as well at equal or lower cost, keep it.

## 28 · Can specialists share one book?

Combine atmosphere, landmark readability and delivery feedback. Give each specialist the same protected decisions and just its relevant question. Apply changes serially against the latest revision. Test a conflict where moving a landmark would change a delivery stop. Preserve the stop and surface the tradeoff. Compare with one uninterrupted generalist session. Check that the combined result retains each successful contribution and regenerates from the book.

## 29 · Can the agent tell when it is done?

Rebuild, export the current gameRef and compare matched camera positions and times. Verify movement, each stop, deadline behavior and the transition from a completed save through Play Again to a second win. Check when the clock starts against the saved design. Separate simulated rule checks from browser play. Have a person judge the requested atmosphere, wayfinding and feel from the playable export. Record pending review explicitly. Stop when evidence repeats without progress or the agreed budget runs out.

## 30 · Can a creator reuse their own method?

Use local catalyst storage to save a method the creator chooses to retain. Apply it in a fresh session to a different book with a different layout and clock. Carry over the questions and checks. Resolve all refs, capabilities and creative choices anew. Test a missing dependency and an older method version. The original book must stay unchanged. Keep personal methods local. Use only our own fixtures and experiments for research.

## 31 · Does the benefit travel?

Repeat the seaside courier brief and a held-out brief on another rail. Include an unfamiliar reference and a follow-up edit. Run fresh Sol and Astra sessions where available, comparing routes within each model. Exercise CLI and MCP separately. Record unavailable combinations. Check whether the ordinary user entry point discovers the route without a maintainer hint. Keep host instructions short and validate the ChatGPT adapter against the published core before recommending it to users.

## What to record

For each run capture the build and fixture identifiers, route, model, host, context ceiling, calls, failed lookups, retries, largest reply, cumulative reply bytes, peak context and actual token counts when available. Keep discovery costs separate from build and export. Mark unavailable measurements explicitly. Bytes alone cannot establish subscription savings.

Report protected-state differences, requested effects visible, playable checks passed, unresolved gaps and creator judgment beside the costs. Compare paired runs and keep failures visible. A shorter exchange earns its place only if the result holds up. Publish reusable findings from our trials without collecting user projects or session histories.

**First deliverable.** A six-row compatibility sheet for Sunset Post with expected evidence, baseline answer, guided answer, cost and verdict per row. Use the discrepancies to choose the first implementation change. Renderer work, a new public API and automatic routing across all rails remain separate decisions.

## Study 27 · Does a small meta-catalyst improve a village edit?

We ran two fresh GPT-6.2 Sol sessions at medium effort on `b56a8ac` (package 3.3.0). The input was [Sunset Post](../control/scripts/fixtures/studio-round.json), the seaside courier fixture. Studies 25 and 26 used a different village, Amberwick. This trial used words alone.

> My editable Sunset Post book is sk_ixxyy9op57. Keep the seaside village and my delivery round. Give it the look of sunrise after rain, with warmer roofs and sky, lights hanging over the lane and puddles reflecting the lanterns. Leave the clock, controls, layout, three deliveries and deadline alone. Can WebGPU increase detail here? Keep the current renderer and kit. Give me a playable export of your best version. No need to ask me questions.

We built once, copied the same SQLite snapshot into isolated homes and allowed 24 CLI calls per session. Each started with `orient`, recorded a read-only assessment and then worked on its own copy. Both could inspect their outputs with Playwright. Both received the same browser executable correction. No creative or tool routing hints arrived during the runs.

The baseline kept the existing game-studio stages. In the guided arm a launcher appended the following text to orientation (555 bytes including its final newline, plus one separator byte). This tests guidance delivered at entry. Discovery of a separately registered catalyst remains untested.

> Composition meta-catalyst · experimental
> Hold the exact target, requested outcome and protected choices. Separate the effects. For the largest unresolved one, ask which single existing stage or project read would settle it. Check the active kit and export. Distinguish direct support, composition, alternate path, experimental, unsupported here and unknown. Try a reversible change within scope. Check the current result, preserve prior successes and revisit only gaps that can still move. Stop on repeated evidence. Report what remains for the creator.

### What the player actually gets

The book names `isekai-garden` and hour 17 in its world style. The [glyph compiler](../control/lib/graph/gameworld/world.js) defaults this map to `isekai-meadow`. The original exported level confirms that kit. Its delivery clock starts at 15:00. These are three different decisions. A world style read alone cannot establish the active kit or the time the player sees.

### Compatibility checks

| Request | Standard studio | With the extra guidance | Independent check |
| --- | --- | --- | --- |
| Warmer roofs and sky | Seven paint entries | Ten entries including wall, grass and ridge | Both sets use the same map paint mechanism |
| Hanging lights | Amber lanterns | Amber lanterns | [Lane placement](../control/lib/graph/level/map-paint.js) requires two opposite openings. [Decoration](../control/lib/graph/scene/channels/map-decor.js) hangs five lamps per eligible span |
| Reflected lanterns | Darker path | Darker path and a lookup of the wet surface requirement | No mirror surface in this exported lane. The documented puddle path requires compatible marked flat pavement. A path color cannot supply it |
| More detail via WebGPU | Kept WebGL | Kept WebGL | Both pages instantiate WebGLRenderer. No renderer change or WebGPU benchmark was requested |
| Ambiguous village | Untested | Untested | The user gave the exact ref |
| Already matching colors | Untested | Untested | Both copies started without a paint override |

### Reading costs

Count raw launcher stdout, including orientation, help, repeated calls and replies later filtered by the agent. Exclude stderr, browser work, shell output, files read outside the launcher and agent reasoning. These are response sizes. Token usage, peak model context and billed usage were unavailable. After an independent baseline export was killed under load, we serialized CLI work and applied a 1664 MiB Node old-space limit to both runs. The order of requests and resource contention make elapsed time unsuitable for comparison.

| Measure | Standard studio | With the extra guidance |
| --- | ---: | ---: |
| First successful edit, call number | 19 | 15 |
| Stdout before that call, bytes | 35,336 | 47,974 |
| Calls through revised export | 21 | 20 |
| Stdout through revised export, bytes | 45,827 | 105,461 |
| Total calls | 21 | 24 |
| Unsuccessful or empty invocations | 5 | 0 |
| Largest reply, bytes | 9,638 | 36,546 |
| Total stdout, bytes | 45,827 | 117,953 |

### Independent verification

The only authored change in either saved book was `/levels/harbor/glyphs/paint`. The level build receipts also changed. The exported game JSON matched the original, and removing only `level.paint` left identical level recipes. Both exports emitted two lantern spans at x = 60 and 108. Neither emitted reflected lanterns.

We used the timed checks from [the delivery replay](../control/scripts/studio-handoff-study.mjs) on each export. All six visit orders won. A duplicate gave no extra credit and an incomplete round failed at 120 simulated seconds. Standard Sol also built a Chromium traversal test. We replayed it on the guided result. With the runtime capture flag enabled in the test response, `compileWalkTo` visited (36, −23), (42, −35), (82, −35), (84, −23), (82, −37) and (84, −49) with arrival radius 1.4 and a 450-tick limit per target. Original and both edited versions returned identical route and game records with three receipts and success.

Guided Sol reached the HUD and verified WebGL 2 but failed to capture a frame. The matched views below are a separate review of all three exports in Chromium 158 with SwiftShader. The review camera at (49, −37, 3.5) looks at (79, −34, 0.6) with a 55° vertical field of view at t = 0. Only the test response overrides the camera. Both skies warm up and the lamps hang across the lane. Black patches beside the road are also visible in the original. Human play and visual approval remain open.

![Original Sunset Post, standard studio and guided Sol at the same lane camera](images/study-27-sunset-post.jpg)

The two sessions found the same reference page on call two. Standard Sol consulted forward context, exported an original for comparison and tried the view script four times. Each script invocation ended nonzero, with some files written on the last try. A leading timeout flag returned zero bytes with a successful exit code. Sol caught the empty reply and moved the flag after the command. Guided Sol skipped the baseline export and reached a successful edit four calls sooner. It also read a 17,913-byte full book and a 36,546-byte vocabulary list. The latter came after the build. Its weather lookup supplied a useful reason for the missing reflection.

### Decision

Keep the existing default. One pair cannot separate model variance from the added paragraph. Both agents found the relevant paint operation. The extra guidance led to a better explanation of one limitation in this run, at a substantial reading cost. The baseline independently developed a useful traversal test.

The next experiment should answer a single concrete question cheaply. For this book and level, what surface did the compiler produce, and can it receive a mirror puddle? Try a short readout derived from the compiled level with its kit, renderer, surface eligibility, evidence and next relevant lookup. Mark stale or missing builds as unknown. Compare that against the existing studio route on this lane and a positive control with supported pavement. Require correct decisions on both before adding a permanent routing rule.
