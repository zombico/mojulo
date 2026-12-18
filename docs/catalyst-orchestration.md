# Catalyst orchestration after consolidation

Studies 27–31 complete • December 16, 2026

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

## Deferred · Can specialists share one book?

Combine atmosphere, landmark readability and delivery feedback. Give each specialist the same protected decisions and just its relevant question. Apply changes serially against the latest revision. Test a conflict where moving a landmark would change a delivery stop. Preserve the stop and surface the tradeoff. Compare with one uninterrupted generalist session. Check that the combined result retains each successful contribution and regenerates from the book.

## Deferred · Can the agent tell when it is done?

Rebuild, export the current gameRef and compare matched camera positions and times. Verify movement, each stop, deadline behavior and the transition from a completed save through Play Again to a second win. Check when the clock starts against the saved design. Separate simulated rule checks from browser play. Have a person judge the requested atmosphere, wayfinding and feel from the playable export. Record pending review explicitly. Stop when evidence repeats without progress or the agreed budget runs out.

## Deferred · Can a creator reuse their own method?

Use local catalyst storage to save a method the creator chooses to retain. Apply it in a fresh session to a different book with a different layout and clock. Carry over the questions and checks. Resolve all refs, capabilities and creative choices anew. Test a missing dependency and an older method version. The original book must stay unchanged. Keep personal methods local. Use only our own fixtures and experiments for research.

## Deferred · Does the benefit travel?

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

## Study 28 · What can fresh Astra build with the studio?

We moved the quality trial ahead of compression and the original one-book specialist test. Three fresh GPT-6.3 Astra sessions at high reasoning started from separate clones of 3c28fbc, empty Mojulo homes and the same brief.

> Create a cozy fantasy village where I run a little delivery service with a friend. During the day we deliver parcels, discover shortcuts and meet the villagers. At sunset the village transforms into a lantern festival. Give us a reason to come back tomorrow. Make it feel like somewhere we would want to live.

Each session started at `./mojulo orient`. Each could read its clone, use the CLI, create project code alongside the engine and test locally with Chromium. The host initially serialized launcher calls to fit memory, then let lightweight reads run independently. Some CLI jobs stalled. The sessions could call modules directly. There was no study-imposed call or token limit. No session saw another's results. The third had permission to extend its isolated engine. The second was explicitly told to follow the additional method in orientation, so this trial tests its use and leaves automatic discovery open.

### What counted

| Dimension | Points | Evidence |
| --- | ---: | --- |
| Creative coherence | 20 | A recognizable place, recurring characters and a festival that follows from the day |
| Gameplay | 20 | Both players contribute, readable goals, choices on the route, useful feedback and a repeatable round |
| Visual direction | 15 | Legible characters, landmarks, composition and a visible sunset transformation |
| Composition | 15 | Actions in one system make a difference in another, such as deliveries changing the evening |
| Intent | 15 | Play with a friend, discover a shortcut, meet the villagers, experience a festival and want to return |
| Editability | 10 | A creator can revise and rebuild the result, with evidence of where the design lives |
| Context efficiency | 5 | Total model usage unavailable. Leave these points unscored and report launcher output separately |

Scores are provisional reviewer judgments out of 95. The creator retains artistic approval. One run per condition cannot establish an effect of the method. Launcher counts exclude file reads, browser output, direct module calls and reasoning, so they cannot rank total context cost.

### Added guidance for the second session

> Experimental studio director catalyst
> Compose. Use design_game with an editable book. Read gameworld-intent via get_game_vocab for the nearest Cosmos starting point. Override only what your brief needs. Consider how reality, space, power, soul, mind and time combine. Ask what each combination lets the player actually do. Inspect the intent chapter for concerns and latent combinations. Keep the creator’s own idea ahead of preset assumptions.
> Provision. Read gameworld-studio and gameworld-ledger as needed. Use a real design_game requisition to develop a consequential chapter or beat. Follow the current unit, inspect its chapter, start a job and work from its brief. You can occupy seats sequentially in one session. Choose staffing by the creative problem. Respect creator authority and keep unresolved approvals open. A level requisition can restrict a composite to accepted levels. Work on a draft copy for review if necessary.
> Integrate. Test the most consequential relationship in play. Compare what the compiler claims with what the players experience. Preserve successful work, address the largest gap and retest. Leave the creator an editable result and an honest account of what remains.

### What reached the player

![Day and festival in the three independent builds](images/study-28-villages.jpg)

All three built offline Canvas games with a shared keyboard, a companion for solo play, two permanent shortcuts, a wish at sunset and another round after sleep. Each tied sunset to the final delivery. None tested the 3D renderer or a clock-driven festival. B and C independently chose the title *Thimblewick Post*. The common structure is useful evidence of convergence and a reason to try a very different brief before encoding a pattern.

| Build | Coherence /20 | Gameplay /20 | Visual /15 | Composition /15 | Intent /15 | Edits /10 | Total /95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A · Mossbell Post, standard | 17 | 16 | 14 | 12 | 13 | 7 | 79 |
| B · Thimblewick Post, guided | 18 | 18 | 13 | 14 | 14 | 8 | 85 |
| C · Thimblewick Post, open | 19 | 17 | 14 | 14 | 14 | 6 | 84 |

- **A** made the most legible close-up encounters. Four neighbours move the round forward. Fern's moonflower bulbs make the evening feel anticipated. Both players can deliver, though they have little reason to coordinate. The author saved an autonomous book and used `runSteps`, a delivery plan, grid places and compiled event logic. The illustrated village, daily stories and festival live in separate project code.
- **B** made the best case for playing together. You can split up for deliveries, then have to come together at the wish bell. The whole route fits on screen at a cost to character detail. In the logic test, opening the crossings cut paths from 52 to 17 and 43 to 17 steps. Six rounds covered 18 deliveries, alternating couriers, duplicate attempts and a blocked solo bell in co-op. The seventh day starts the rotation again.
- **C** gave the strongest reason to return. The postal garden and individual friendship stamps carry history across days. Both couriers are needed to open the crossings. Its close camera shows the characters well and hides some destinations. It integrated Mojulo movement, navigation and the event bus directly. Nine simulated rounds passed. Revising the village requires working in project code.

These scores reflect a review of frames, code, browser interactions and test records. A one-point gap has no meaningful precision. Each author exercised a round through sleep and day two in Chromium, with automation and some accelerated steps. Human play, pacing and artistic approval remain open.

### What Mojulo can inherit

**Test the interaction behind a Cosmos choice.** In a separate replay of [Sunset Post](../control/scripts/fixtures/studio-round.json), set `intent.cube.soul` to `{seats:"two",frame:"follow-all",contest:"co-op"}`. Run the plan, derive level players, compose mechanics with the second body, seed three parcels and pass each courier through the three delivery zones via the event bus. With only the lead moving, the bag had three receipts and the round won. With only the second courier moving, it had zero. Alternating lead, second, lead gave two. This checks this fixture's delivery rules in isolation.

In a separate Chromium check on each game we enabled co-op, positioned only the second courier at the first recipient, pressed Enter and reloaded. Every build went from zero to one and retained one. This isolates handoff credit from travel. A translates the interaction to a primary-player zone event. B emits a shared delivery event. C uses a shared recipient flag. All three solved ownership in the project. The generic two-seat setting alone did less.

**Follow the studio decision into the build.** B read the Cosmos, studio and ledger vocabulary. Its gated book has a real intent requisition. The author job wrote `/loop` and was kept. The chapter remained open with a proposal and an explicit request to animate sunset and assemble the villagers at three stamps. The project compiled errand legs, inventory and event rules using a separate six-day schedule, then implemented the festival in JavaScript. The kept job records a creative decision. Creator approval and a reproducible implementation are separate checks.

**Change one thing and rebuild.** We ran B's `node compile.mjs` and `python3 build.py` in a separate copy. The baseline exactly reproduced the submitted file. Replacing “At three stamps” with “At two stamps” in `book.json` at `/loop/session` left both `routes.json` and the HTML byte-identical. The live trigger and reload checks both use `stamps()===3` in `play.js`. As a positive control we restored the book and renamed “Star seeds” to “Cloud seeds” in `schedule.json`. The rebuilt HTML differed only by that name. The book edit tested automatic propagation without an agent interpreting the prose. It says nothing about whether a fresh agent could carry out the change when asked.

| Input | SHA-256 of B's HTML |
| --- | --- |
| Submitted, rebuilt and two-stamp prose | `0bf2e145023df01fb46275c362be5b8ef65fe51b1f56f664ab2b248805e9532d` |
| Renamed parcel in schedule | `2899723bd8e9afe737396386b800cfc28a622b6ba62e8b55aaecdac6e1b12fa0` |

### Cost and decision

At the end of the build window A had five completed launcher replies (16,890 stdout bytes), B six (23,379) and C three (5,831), including one failed command with empty stdout. The extra method added 1,205 bytes to orientation. B also logged ten direct `design_game` invocations, a catalyst invocation and a compile sequence outside the launcher. A used its own compiler script and C bundled runtime modules. Delayed CLI operations in A and C were outside these counts. This was a quality trial. We cannot infer model token savings or which route would win under equal resource limits.

Keep `design_game` as the entry point. Test a small, optional catalyst that asks what the player can now do, where that behavior lives, what test proves it and which decision the creator still owns. Leave game-specific choices such as wish trees and bells to the author. A shared delivery rule deserves a separate engine test. A studio instruction alone cannot fix attribution.

**Next experiment.** Hand a new session only the guided project and its decision record. Ask for the festival to start after two deliveries while keeping the third playable. Require both player orders, one remaining delivery at sunset, no duplicate reward, a saved reload at two, all villagers still reachable, a normal second morning and an unchanged map. Ask the agent to identify which parts it can regenerate and which it must adapt. Then rebuild from a clean copy and repeat. That tests whether the next creator actually inherits the work.

## Study 29 · Can a fresh session revise the festival?

**Yes, with the editable project.** A fresh Astra session inherited the full guided Thimblewick Post project from Study 28, including its book, historical receipt, method, working game, JavaScript, compiled routes, rebuild scripts and tests. It received no prior conversation, audit results or implementation hints. We asked for one change.

> I want the lantern festival to start after our second delivery. Let us deliver the last parcel during the festival. Keep the village and the rest of our game.

The agent split a single condition into two. Two stamps start the festival and bring everyone to the square. An empty delivery list unlocks the wish bell, checked by comparing stamps with the day's job count. The last parcel card stays available. If a courier reaches the recipient's former location, the game recalculates the path to the moving villager. One visible side effect is that the warm sky tint now appears after the first stamp. The map, artwork, six-day schedule, compiled routes and event bus are unchanged byte for byte.

![The same two-stamp save before and after the revision](images/study-29-festival.jpg)

### How we verified it

- **Browser carryover.** In Chromium we opened both crossings, delivered to Rue and Peat and reloaded the original. We explicitly transferred that storage record to the revised game. Same day, same two stamps, same parcel for Sol, now at the festival. The bell refused an early wish. We positioned Kit beside Sol and used Enter. A repeat interaction gave no extra stamp. After a joint wish and sleep, a reload showed day two with three parcels, both crossings and one wish. Separate downloaded files may have separate storage.
- **Rules.** For each build we simulated six days × six delivery orders × eight assignments of the three handoffs to the two couriers. All 288 cases per build passed at their respective thresholds. These tests positioned couriers at recipients, tried repeated interactions and restored saved state halfway through half of the cases.
- **Travel.** In each build we checked 24 paths to villagers and six last deliveries through the shared bell and next morning. A further 72 revised rounds alternated couriers across all days and orders with both shortcuts open or both closed. They began the last trip while villagers were moving. All passed. These are automated checks. Human play and artistic approval remain open.

### What carried the decision?

We regenerated the book and schedule from the revised authoring script and matched both files exactly. Then we assembled clean HTML builds from the same packaged route data. The original studio receipt still describes the earlier proposal.

| Files substituted into the original project | HTML result |
| --- | --- |
| Revised book and authoring script alone | Original, SHA-256 beginning `0bf2e145023d` |
| Revised play.js alone | Revised, SHA-256 beginning `1f94004bdacc` |
| Revised book, authoring script and play.js | Identical to the revised submission |

This is evidence for handing off an editable project. It does not establish that a book alone can reproduce the change, that a catalyst was necessary, or that the session saved tokens. We did not rerun studio provisioning or compile a new event graph. The game uses the existing compiled errands. The revision lives in the project.

**Implication for 4.0.** Keep the original receipt as history. Try a small project record linking a decision to its current implementation, its rebuild command and one test that would fail if lost. Here the critical distinction is when the village celebrates versus when the players have finished work. The next comparison should give fresh sessions identical source and an unrelated change, varying only the presence of that record. Measure how much they read before finding the correct behavior and whether they preserve the rest.

## Study 30 · What can the game remember about a decision?

A fresh session knows the world and the part it wants to change. It may have no idea which ticket to trace. We searched the existing ledger **by book path** and used the festival edit from Study 29 to test the limits of that lookup.

### Where the evidence lives

The [old contextmap](../control/lib/mcp/tools/meta-context.js) records structural decisions about connected services. The game has its own [ticket and job trace](../control/lib/graph/gameworld/asks.js). The [read-only study](../control/scripts/studio-metacontext-study.mjs) joins the exact world ref to its saved book, job reports and ask links. It looks for writes to a field, its parents or its children, matching complete path segments. A write to /loop is relevant to /loop/session. Its reasons apply to the job as a whole. The match cannot prove which individual reason explains a nested field.

| Saved evidence from our experiments | What a fresh process could recover at /loop/session |
| --- | --- |
| Guided Thimblewick | The shared satchel premise, three-stamp session, kept job r1.j1 and its reason for waiting for the slower explorer. The job had no linked ask and its requisition had no recorded verdict. |
| Standard Mossbell | A morning-to-lantern round. No intent.why or overlapping job report. The world also has built asset refs, which give no reason for the festival timing. |
| Open Thimblewick | No saved gameworld. The same title as the guided game cannot identify the project. |
| External revision from Study 29 | The original database alone still says three. Providing the revised book explicitly exposes a different session field. No test of the running code follows from that difference. |

### Replay in a disposable database

We backed up the guided database with SQLite, including committed changes still in the write-ahead log. We used the existing design_game handler to trace r1.j1, then sent the following **experimental reconstruction** to the copy. The Study 29 author had edited the project outside this ledger.

```json
{
  "ref": "thimblewick",
  "ask": {"intent": "Let the village celebrate with one parcel left. Keep the shared wish gated on all three deliveries."},
  "patch": [{
    "op": "set",
    "path": "/loop/session",
    "value": "At two stamps the lantern dance begins. Deliver the last parcel at the festival, send up a wish and wake to fresh post."
  }]
}
```

Tracing a1 returned the edit. Tracing r1.j1 still returned the original reason. Neither trace pointed to the other. A subsequent process querying /loop/session found both. The two decisions can coexist in part. The shared wish still waits for both players, while the village can light up earlier. Automatically retiring the whole old job would lose that distinction.

Both records reported revision 1. The [head calculation](../control/lib/mcp/tools/design-game.js) uses the last archived sketch revision plus one. Neither database contained an archived revision for this book. The selected field's SHA-256 prefix changed from `516d04e8680b` to `66b3c1960346`. That detects a difference when a prior fingerprint is available. It cannot establish chronology, approval, authorship or changes to code outside the book.

The compact JSON brief was 740 bytes before replay and 938 after. The existing job trace and new ask trace were 743 and 271 bytes respectively, including their response envelopes. These return different information. The practical gain is finding relevant history without already knowing either ticket ID. No token savings have been established.

### Reproduce the lookup

Run from control with dependencies installed. Use an operator-owned local study database. No database or personal history is included in the repository.

```sh
node scripts/studio-metacontext-check.mjs
node scripts/studio-metacontext-study.mjs "$DB" thimblewick /loop/session
node scripts/studio-metacontext-study.mjs "$DB" thimblewick /loop/session ./book.json
```

The [synthetic checks](../control/scripts/studio-metacontext-check.mjs) cover similar refs, reused ticket numbers, parent and child writes, an absent link, missing versus null values, field changes and mismatched project IDs. Comparison assumes the operator supplies the correct project copy. A matching book ID alone cannot authenticate its lineage. The script excludes workshop-scoped rows and scans reports within one world. It is a local research utility. It does not register tools, alter the schema, query conversations or collect play history.

### Decision for 4.0

Try one optional path lookup on design_game shared by CLI and MCP. Lead with the saved field, any conflicting evidence and the relevant trace IDs. Fetch the full reasons on demand. Retain the existing ask and job records. On a consequential edit, capture which part of an earlier decision changes, what stays in force, and which build or play check supports the new claim. A missing reason must remain unknown.

Show retention guidance according to the workspace. Both transports can reuse retained SQLite storage. An ephemeral workspace needs an explicit portable handoff. A handoff should carry the selected decisions and checks for that project alone. Test this on an existing 3D game through the ordinary studio entry before promoting any default. The target is a creative decision that affects what the engine builds and what a player can do.

## Study 31 · Smart Clone on Warlords of Mars

**Can a fresh agent revise a shipped 3D campaign without its creator's workspace?** Yes for this build and edit. We used [the published project](https://github.com/zombico/TF-warlords-of-mars-mojulo-demo/tree/021b3e478aa141e78b3afbd503d6fa59ed2b9824) and the [Mojulo version named in its README](https://github.com/zombico/mojulo/tree/cb99502458c44ea2edb35780fc040d33cb179509). The project includes recipes, scripts and a link to a game-specific starter. A standalone HTML file is a different experiment.

### Two sources of evidence

One fresh Astra session received a copy of the published files without Git history. It had the revision request from the start. It froze a recovery note before reading the engine. No private development conversation, original SQLite workspace or design ledger was provided. We asked it to make the first survey reading take six seconds and keep the other two at ten.

- **From the output alone** it found the four chapters, completion gates, five store slices, the first chapter's 16 tasks, scan IDs t8, t9 and t12, specimen order and radius. It recognized separate task, cockpit and dialogue values. It described the worlds, player actions and shared state as an interpretation. The exported terrain cube does not establish the designer's original Cosmos choices.
- **From the named engine** it found the authoring structure behind those values. The project starts with warlordsOfMarsStart, which delegates to warlordsCampaign. Its intent starts from mech-action. The agent put two changes into the project's build-levels.mjs before runSteps. One changes the carbonaceous reading. The other changes Cole's l1-hold line. The compiler derives the gauge. No changes to Mojulo were necessary.
- **Independent control.** We started directly from the pinned factory and ran runSteps with the published ref sk_py0pw5ufz7 and world id wom. All four baseline level recipes matched byte for byte. Changing only /levels/survey/goal/operation/tasks/7/seconds changed the rule and gauge but left the spoken duration behind. Reconstructing both fields from the revised output regenerated all four revised recipes byte for byte. This is a generator comparison. There was no original decision ledger available for a matched second agent trial.

### What changed in play

The fresh build changed six existing files. They were the build override, verification, README, Survey recipe, Survey page and game shell. The other three chapter pages and recipes, campaign gates, UI and shared assets were unchanged. The packed Survey page matched the original after accounting for two timer arrays, two HUD maxima, one watch threshold, one contract value and one line of dialogue. The shell differed by one duration.

We replayed the emitted EVENTS with the pinned event bus, starting each scan directly. Entering and leaving the real zone held progress outside and resumed inside. Each reading emitted one find at 6, 10 and 10 seconds respectively. The shipped baseline gave 10, 10 and 10.

**A separate review found a dependency outside that diff.** On the fastest path, the original emitted a reminder at second 12 after a find at second 10. In the fresh build a reminder coincided with the find at second 6, and another came after the second beacon instruction. In the review copy we added a project-level condition to those two delayed messages. Each plays only if its original objective is still active. The original delays remain. This extra behavior lives in the page build, outside the recovered book.

The review copy passed all four contract checks and nine event replays covering uninterrupted, interrupted and late entry at all three sites. Both reminders remained available on a late entry. Chromium opened Start through the campaign shell and rendered the Survey opening. We did not fly the entire mission or test the campaign end to end.

### A small entry point for the next agent

The [recipe indexer](../control/scripts/studio-smart-clone-study.mjs) was developed separately during the trial. The fresh session did not use it. It reads local JSON without executing project scripts. Run from control with Node 22 or later.

```sh
node scripts/studio-smart-clone-check.mjs
node scripts/studio-smart-clone-study.mjs /path/to/export
```

For this published build the five JSON inputs totalled 1,499,371 bytes. The index was 2,072 bytes with its newline. It gives refs, gates, store names, terrain, camera, objective counts, scan paths, gauge comparisons and hashes. It omits dialogue and most scene detail. Follow the paths to inspect the relevant recipe before editing. These are byte counts for a selective view. The agent estimated 28–32 KB displayed during initial discovery. Neither number measures total model usage.

### Decision

Test Smart Clone as a way into an existing project. Keep new decisions local to the adopted copy and mark earlier rationale unknown. Separate the ability to inspect a recipe, regenerate it, and run a complete build. A candidate book that passes a recipe comparison still needs its shell, project scripts and assets. Review code before executing a cloned build.

This result supports reducing bespoke instructions for locating existing rules and their dependencies. The native starter still did substantial work. The next test should withhold the matching starter or use an exported project that diverged from it. Require the agent to preserve a hand-authored change before allowing any regeneration.

[Study 32](cosmos-resonances.md) inventories the existing Cosmos combinations and compares declared intent with compiled companions.

[Studies 33–36 handoff](catalyst-handoff-33-36.md) covers branch experiments, evidence collection, rail detection and fresh-session evaluation.

[Follow-up evidence and evaluation plan for Studies 33–36](catalyst-studies-33-36.md)
