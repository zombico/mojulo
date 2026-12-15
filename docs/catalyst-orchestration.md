# Catalyst orchestration after consolidation

Proposed studies 27–31 • December 15, 2026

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
