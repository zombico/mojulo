# Mojulo native rendering · Studio and player

## Phase 32 · The supply run

Create `portage`. Wait ten turns at the entrance. Ren chooses nearby stock, retrieves a peg and cedar, carries both to the crossing and installs a repair. Observe Joinery and learn Mend. Move east once, collect Cedar#2 and Peg#2, then move north once. Shape and install the second repair. On the CLI use `collect Cedar#2`, `drop Cedar#2` and `maintain Garden 2`. Quote IDs when required by the shell.

An embodied joinery workshop opts into spatial stock with a cosmos.freight map. Give every inventory material a positive kg per lot and one XYZ point in metres per unit, ordered by lot number. For example

    "freight": {
      "Cedar":{"kg":28,"points":[[-1.55,-1.37,0],[1.25,-1.82,0]]},
      "Peg":{"kg":2,"points":[[-1.32,-1.32,0],[0.88,-1.74,0]]}
    }

Loose lots need a supporting deck. Pickup checks ownership, crouching reach, clear contact, free hands and combined mass against the existing strength formula. The load contributes to timber demand. Put stock down at the current position before leaving the region or switching to an incompatible body. Custody follows the carrier until drop or consumption. Shaping combines the parents into one carried product with their total mass. The work ledger, recipe view and renderer use the same lot identities. Existing non-freight workshops remain regional.

Freight is scoped to joinery. Regional serve, split and automatic workshop trading are disabled for these stocks. Ren acts on Wait, tries straight swept segments up to one metre and can decline an excessive load. There is no general route search, shared lifting, collision hull for each loose item or inter-region hauling. Graphics use approximate hand offsets.

Run `node world/portage.test.mjs` to check custody, reach, weight, restoration, and production.

## Phase 31 · The apprentice

Create `mender`. Wait seven turns near the entrance. Ren approaches on turn 5, shapes Cedar and Peg into lot P6 on turn 6 and installs it on turn 7. Choose Iva observes Joinery, Learn Mend from Ren, Move North, Shape repair stock and Repair deck. Each step costs one turn. On the CLI the last two actions are both `maintain Garden 2`. The second pair becomes P11 and is consumed on turn 12. Saving just before installation preserves the pending lot.

A keeper environment with an embodied household workshop can add a joinery rule such as

    "joinery": {"skill":"Mend","timber":"Cedar","fastener":"Peg","strength":10}

The worker needs the skill, two usable hands, sufficient reach from a clear stance, and a live combined lot containing both material types with sufficient inherited strength. Shaping requires accessible compatible inputs and proficiency with raw materials. The workshop checks parentage on replay. A successful installation removes the lot from circulation. Each worker step is recorded once in the production ledger and charged against that worker's agency account. Other maintenance remains regional.

The repair:Ren inquiry requires an actual installation witnessed in the same region by an awake resident within three metres and with a clear sightline. In this template the learning law requires Iva's SATI observation of that demonstration. Learning still requires the teacher. Skills survive body changes. Existing upkeep templates are unchanged.

The keeper advances on Wait, using a straight swept approach of up to one metre each turn. There is no route search around obstacles. The renderer shows a kneeling work pose and installed boards. The stock is local inventory, with no separate tool or hauling simulation. Sight uses geometry and proximity independently of the camera direction. Run `node world/mender.test.mjs` for the replay and failure cases.

## Phase 30 · The groundskeeper

Create `keeper`, learn greeting from Ren and wait four turns. Try the crossing after the first wait. Ren holds off during rain, drains the two basins on turns 4 and 5, and keeps one unit of gas. Walk to the teahouse and back. Further rain brings brambles and damaged timber. Use the offered maintenance actions to reopen the route. The original rain template is unchanged.

A clocked greybox with inference enabled can opt in with an environment field `"keeper":"Ren"`. The keeper must be a local non-resident inhabitant with an agency budget. On Wait the highest-priority eligible job in the region or its direct neighbours consumes one personal gas and the existing shared turn. The keeper checks dormancy, duty, depleted household stock and personal reserves. The same account includes work and cooperation. Drainage waits until rain stops. The resident can instead issue `maintain Garden 2` to spend one world turn on block 2. Regional tasks are available on either side of a link, including when a path is blocked. Repairs apply after the turn's weather. The maintenance log survives edits and standalone round trips.

These are deterministic gameplay rules. From four water units a wet halo extends 0.08 metres per unit and limits crossing segments to one metre. From five growth steps a bank obstructs its expanded footprint by 0.49 metres per step. Exposed deck capacity is 150 minus eight per timber exposure and three per crossing. Demand is 100 times body scale cubed. Cracks and preventive repair priority start below 120. The movement solver checks the swept route including elevated basin edges. This model approximates footing and strength and does not simulate slipping or structural failure. Upkeep is a regional action with no tool or reach requirement. Keeper decisions use fixed priorities.

Run `node world/keeper.test.mjs`, `node world/landscape.test.mjs` and `node world/pass.test.mjs`.

## Phase 29 · Persistent environmental consequences

Run `mojulo-world ./garden create rain`. Wait three turns to fill the basins and six more to dry them. Learn the greeting, walk to the teahouse and return to see wear. A clocked greybox region opts in through its environment, for example

    "weather": {"clock":"Sun","rain":["Rain"]}

Name an existing Sun or Moon and rain phases on that clock. Use infer=true to display inferred roles. Each successful turn samples the previous phase, the new block placement and actual traversed segments. The Sun advances every turn. A Moon must receive a parent pulse while active. Weather continues away from the resident. Looking, previewing time and applying edits spend no turns. INDRA and Bifrost retain each region's exposure calculation until placement or definition changes.

The environment history attached to the resident recipe lists [water, timber exposure, growth, wear] per block. Water gains two units of rain up to six, loses one under cover or during dry turns, and drains on the next local pulse after a rim opens. Wood darkens with rain or water contact up to twelve exposures. Shoreline banks seed adjacent banks after two growth pulses. Rain promotes up to eight growth steps outside snow season. Travelling abrades each crossed floor once per turn. The player shows summed units and the evidence panel shows per-block values.

This is discrete surface history with centre-point cover, approximate bank adjacency and deck-level wear. It does not simulate fluid transport or change collision. The SQLite transaction and standalone checkpoint preserve sparse rows by region, authored pose, dimensions, paint, tone, mobility and duplicate ordinal. Editing one support preserves unchanged receivers. Replacing an owner, removing weather or removing its region discards the affected history. Older worlds remain opt-in.

Run `node world/landscape.test.mjs` and `node world/pass.test.mjs` from the checkout.

## Phase 28 · Inferring environmental detail

Create willow and switch Detail between Infer from surroundings and Assigned paints only. Apply each edit. Open Environment evidence in the renderer to see reasons and one-based supporting block numbers. Willowmere now has an empty paint map. To opt another greybox place in, add this entry to its constitution using its region name.

    "environments": {
      "Quay": {"season":"summer","density":"lush","seed":11,"infer":true,"surfaces":{}}
    }

Omitting infer preserves Phase 27. Explicit paint roles win. Use plain to suppress reconstruction for that paint. Movable blocks are excluded from automatic role assignment. The rules look for water below decks, green banks near water, rooted trunks, shoreline rocks, supported overhangs and warm fixtures. Other heuristics identify timber and paving. Vertical faces touching the water can acquire a tide mark. A neutral floor with four distinct raised neighbours at its edge midpoints and an open centre can show a rain puddle.

These are visual approximations based on colour, proportions, orientation and contact tolerances. They cannot establish watertightness, simulate rainfall or identify arbitrary materials. The existing lamp approximation uses the inferred emitters. Geometry, laws and authoritative motion remain unchanged. Each projector retains one inference result across camera movements and recomputes it on slot or paint-map changes. Decorative geometry still rebuilds and the face budget can defer replacements.

## Phase 27 · Shared environments

Run `mojulo-world ./tea create willow`. Learn greeting from Ren, visit Teahouse and return. In Studio or a standalone player, change the environment and apply the draft. The recipe digest, walkable surfaces, interactions and accumulated story remain independent of decorative faces.

A constitution can opt a place with a greybox recipe into reconstruction. Match explicit block paints with lowercase keys, for example

    "environments": {
      "Quay": {"season":"spring","density":"lush","seed":118,
               "surfaces":{"#247e8b":"water","#844222":"tree"}}
    }

Use spring, summer, autumn or snow, light or lush growth, seed 0–65535 and up to 64 colours. Roles include water, tree, bank, rock, roof, lamp, wood and stone. Blocks sharing a paint share the role. Unmapped blocks keep their geometry. The sequence is seeded per block index, so reordering can change planting. Ember Pass retains its dedicated structures and shares the environmental primitives. Decorations regenerate during projection. The 4096-face budget reserves physical proxies ahead of extra detail. Lamp spill uses the first 32 emitters and face-centre distances without occlusion. Decorative geometry adds no physics or new shadow casters.

Pin a view and choose Find next look after a change. Following Manifestation 25M, the top two of eight simulated directions are tested again with paired offsets of ±2° yaw and ∓1.5° pitch at 64 pixels. Rank by worst separation, flag initial scores within 5%, then check the selected direction at three resolutions. These simplified predictions can abstain. This tests local sensitivity inside one renderer and cannot establish an independent painting match.

## Phase 26 · Ember Pass reconstruction

The resident view now reconstructs detail from pass-v1 semantic slots in
both Prime World and standalone builds. Existing pass checkpoints keep
their recipe digest. The editor block draft and a detached local greybox
still show authored boxes. Sanctuary remains a linked regional view.

The default 246 blocks provide collision and directional shadow proxies.
After solving illumination, the resident renderer replaces selected faces
and adds pitched eaves, fir boughs, rocky silhouettes, lamps, shrine
ornaments and movable fittings. The default yields 3,776 quads within the
4,096 face limit. Secondary geometry has stable owner-relative addresses.
It adds no collision or independent shadow casters. A detached recipe
loses the Shrine addresses needed to derive this detail.

The CPU and WGSL paths adapt the Manifestation 25L surface shader to a
mountain palette. Multi-scale noise, directional wood, stone seams, paper
lamps, near-ground darkening, sun, cloud and distance haze are deterministic.
Pass materials are evaluated as base colour before optional funded
synthesis. They cost work even when optional detail is held. Cached
full and budgeted rendering can use the same inputs. A geometry reduction
or performance gain is not claimed. The fixture tests do not compile WGSL.

### Inspect a change

Under Frame changes, pin a resident view, then change the camera, season
or chest placement. Explain change retains the Phase 25 three-angle check.
Find next look compares the distinct types of change present to an
unchanged baseline from eight offset gaze directions. Predictions use
flat-colour proxies. Score each look by the smallest pairwise RGB RMS
separation averaged across widths 32 and 64. Reject a score below four.
Check the selected look against the current world at widths 32, 64 and
128. Require the same winner at all scales, at least 35% error reduction
and a six-point lead at 64. The preview uses the lit renderer.

This adapts 25L to a fixed position and one equal-cost observation. It
neither walks Iva nor spends her turn gas. It measures consistency with
the live model. There is no independent photograph, external image
commission, automatic geometry correction or claim of reference accuracy.
The pass test covers an unambiguous chest slide, ownership, exact settled
CPU pixels, interaction and editing. Run `node world/pass.test.mjs` in a
checkout. Use an actual WebGPU adapter to measure hardware performance.

## Phase 25 · Ember Pass

Choose Ember Pass in Prime World, use templateWorld('pass') or run
`mojulo-world ./ember create pass`. The approach is a Shrine-generated
3.3 greybox. Sanctuary is a linked place with Mei and a return path.
Only the approach has a detailed resident view.

Learn signal from Ren. From the court move north twice, reach for the
offering chest, slide east or west and walk to Sanctuary. The distance
and obstruction checks use the same blocks that Iva sees. Return to Pass
to inspect the cleared path. Save playable HTML carries the checkpoint.

In Constitution choose a span, season and offering position. The generated
recipe changes with these choices, local population and the entrance law.
Changing its digest resets physical placement. Learned skills and turn
history survive. In Studio, opening the generated recipe and applying a
block draft replaces the generator with a local copy. The default has 246
of 256 allowed blocks. The sky ornaments are stylized distant blocks.
This is a hand-designed procedural grammar, not an inferred landscape.

Under Frame changes choose Pin view, then turn, edit or move something
and select Explain change. The same controls work in the Studio viewport
and the portable player. This adapts Manifestation 25K's least-squares
test to three simplified 120 × 62 renders at the current and two offset
headings. Each candidate changes only the camera, physical arrangement
or face colours. Stable addresses match surfaces. The leading candidate
needs at least 35% explained error and a six-point margin. Scores can
overlap. Unresolved results and ties never cause a world edit. Textures,
shadows, artistic reference disagreement and external image fitting are
outside this test. A pin lasts only within the open view and region.

From a checkout, `node world/pass.test.mjs` exercises all twelve choices,
the Studio worker, resident actions, diagnosis, reopening, and 3.3 recipe
binding. The Harbour benchmark remains a separate fixed trace. No harbour
hardware estimate applies to this larger scene.

## Phase 24 consolidation and hardware audit

**Decision as of 26 December 2026** — Keep the native rendering path and
selective repair. Keep learned scheduling opt-in through an initial manual
calibration. Leave the CPU automatic path on cached full detail. No physical
WebGPU speedup, crossover, memory saving in driver allocations or frame-time
guarantee has been established by this audit. No new npm dependencies.

### What reached the application

| Phases | Shipped responsibility | Evidence and boundary |
|---|---|---|
| A–F | Reference sampler, native WebGPU viewport, Shrine manifestation and persistent addresses | The build includes the harbour kernel, resident packet, CPU fallback and GPU implementation. A and E also contain research. The player still ships Bellwater support where requested. This is not a repository-wide Three.js removal. |
| G–I | Selective uploads, lighting evidence, projected damage and retained observation | The command fixture checks frame reuse and invalidation. These are savings in submitted work. There is no general neural upscaler or guarantee for arbitrary scenes. |
| J–M | Gas limits, device merit, paired replay and variable surface workloads | Geometry and direct visibility stay outside optional detail gas. Capped draws still read back counters. The crossover sweep and high tap counts are diagnostics. |
| N–P | Retained material integrals, cache-aware grants, adaptive choice, fused visibility | CPU equivalence passed. The replay below shows why fewer calculations alone cannot justify a scheduling policy. |
| Q–V | Sparse refinement, deferred lists, capacity control, buffer pooling, residency and unified shadow selection | The command fixture exercises allocation decisions under pressure. These counts describe requests to WebGPU. Driver residency and physical bandwidth remain unmeasured. |
| W–Z | Paired calibration, persistent profiles, drift sampling and idle repair | Four shadow comparisons only, for full and 512 gas. Active evidence is scoped to a device description, timing support, workload, dimensions, face count, bytes and forecast range. It is local to the browser. |

**Integration fix.** The 24Z idle predicate compared gas against zero.
The named Automatic and Adaptive policies both failed that comparison.
Both are now eligible alongside positive numeric limits and unlimited
detail. Hold and memory below 32 MiB still pause maintenance. Regression
tests cover all of these choices. The 32 MiB setting limits the live
shadow and idle pool. It does not cap all buffers on a second device.

### Measured CPU control

Node 24.24.0, shared Linux host, 1200 × 620, 68 boxes, 64 combined taps,
six paired runs. Each arm holds, slides the crate, steps and turns, then
settles any detail debt. The baseline already caches material work.
All measured final images matched exactly. Times cover the whole trace.

| CPU path | Median settled ms | Median paired overhead | Wins vs cached full | First trace surface solves |
|---|---:|---:|---:|---:|
| Cached full | 1122.9 | — | — | 320,841 |
| Fixed 512, legacy | 1458.2 | 33.0% | 0/6 | 310,662 |
| Fixed 512, cache-aware | 1508.7 | 35.1% | 0/6 | 304,944 |
| Adaptive | 1331.8 | 17.6% | 0/6 | 312,590 |

Overhead uses the median of paired ratios, so it can differ from a ratio
of the displayed medians. Adaptive avoided 8,251 solves and visited
1,488,000 resolve positions in the first trace. Timing includes other
costs too. These measurements cannot isolate the cost of resolve or
predict WebGPU throughput. Other tests ran concurrently during part of
the shared-host replay. Reproduce with runAdaptive from the crossover
entry point, backend cpu, 64 taps, six pairs and the baked Stillwater field.

### Command and lifecycle checks

The mock WebGPU trace packed 340 faces on entry and none for the identical
view, which required zero submissions. Sliding the crate repacked five
faces, submitted 57 and retained 415,215 of 744,000 pixels. Requested
shadow storage at 32 MiB was 1.5 MiB versus the fixed 16 MiB control.
At zero allowance the policy chose recomputation. The simulated drift
test spent four draws before interruption, then 42 on a later attempt
after refill. It revised full.retain and preserved three other entries.
The fixture has no shader compiler. Its blank images must fail the new
hardware audit even if fabricated timings look excellent.

### Physical device protocol

1. Open the harbour on WebGPU, select retained 64 taps and open Harbour benchmark. Keep the page visible. Use Calibrate 24Z with due estimates and save that JSON separately.
2. Run **Audit saved learning · 64 taps**. Save the audit JSON. It uses 32 MiB independently of the older comparison selector. Six trials cover all six orders of cached full, adaptive and adaptive with saved estimates. Each arm gets an untimed full turn, idle pool trim and invalidation. Device allocations and allocator history may persist. No learning is written during the replay.
3. Inspect motion, settled time, decisions and validation. Each timed draw drains the queue. The final image readback is outside timing. A CPU reference checks the full image and all arms must settle identically. A confirmed adapter, profile use in every pair, a changed decision, at least 80% wins and a median learned/adaptive ratio below 0.8 are required for the settled threshold. This is a single-workload screen. A device description is a browser signal, not hardware attestation.
4. Compare learned against cached full as well. A win over adaptive can still lose to full. Use the separate workload sweep to investigate crossover. Repeat across devices and sessions before promoting defaults.
5. Measure calibration and background checks separately. For each session subtract maintenance and initial calibration time from accumulated paired savings. Compare input-to-present p95 and p99 with maintenance on and off under matched foreground work and memory pressure. The replay excludes those costs and cannot certify interruption latency. Submitted GPU work cannot be cancelled.

**Release disposition.** Remain on the current defaults. Return to Studio
and game integration while collecting physical reports. Reopen performance
policy only when repeated hardware results cover settled fidelity, net
session savings and foreground responsiveness.

## Phase 24Z · Autonomous shadow recalibration

Calibrate 24Z once in Harbour benchmark. In Studio and the standalone
player, a matching WebGPU view with saved evidence can then repair drift
or expiry automatically. Missing or forgotten records require manual
calibration. The foreground continues using default estimates while due.

The player waits three quiet seconds, then prioritizes drift over age.
It uses a separate canvas and device, with a new browser idle callback
offering at least 12 ms before each draw. It requires a visible view,
positive foreground gas, completed automatic refinement, no benchmark
dialog and the 32 MiB shadow and idle memory setting. Lower that setting
to pause checks. Browsers without requestIdleCallback stay manual.

The maintenance allowance is separate from observation gas. A unit buys
one replay draw, regardless of duration. Each display permits 42 in a
rolling minute. One comparison costs seven pairs including warmup, two
arms per pair, three draws per arm for preparation, timing and verification.
No partial comparison starts with less than 42 left. Interrupted attempts
pay for admitted draws. The player aborts after 30 seconds or on activity,
visibility changes, new rendering or loss. Uncertain evidence backs off
for five minutes. Completed timing pairs must pass image, grant, hardware
and confidence checks before live adoption. Maintenance never edits a world.

The crossover entry point exports shadowMaintenance for custom hosts.
Supply knowledge and an abortable idle callback. Call run with context,
signal, visible, prepare (isolated canvas and materials) and apply.
remaining() reports unused draws. Hosts must abort on input and provide
their own timeout. Idle deadlines are estimates. Work already submitted
cannot be preempted, and both devices may share a physical GPU. Timing
and frame impact on real hardware still need validation.

## Phase 24Y · Passive shadow timing

Calibrate 24Y in Harbour benchmark to establish paired estimates. Existing
24X evidence works too. The player samples the first and every eighth
eligible camera movement per estimate with one outstanding completion
callback at most. It issues no extra draws or readbacks. It skips hidden
views, queued draws, repairs, probes, changed geometry and mismatched
forecasts. Only the arm actually selected by a learned rule is checked.
A suppressed build due to a retention veto does not test construction.

The elapsed time includes host work and queue completion. It can reflect
backlog, scene variation or browser load. This is a warning about prediction
quality, never proof of a faster alternative. The initial heuristic flags
five of six observations on the same side of the paired arm median beyond
the largest of 35%, 0.5 ms and four median absolute deviations.

On drift the renderer immediately uses the default multiplier for that
estimate. The player records the flag locally and lists it as due in
Harbour benchmark. Other estimates keep their timestamps. Calibrate 24Y
rechecks due comparisons on request. Observation windows are session-only.
Applications using openGPU directly can pass a second argument to
setShadowProfile(profile, (name, at) => knowledge.flag(profile, name, at))
to preserve flags across sessions. Read stats.shadowWatch on subsequent
draws. An unused estimate still relies on expiry or explicit review.

## Phase 24X · Local shadow knowledge and selective recalibration

Open Harbour benchmark and use Calibrate 24X. The player automatically
restores matching evidence when WebGPU starts or surface detail changes.
Timing trials run only on request. The default checks just the due
estimates. Flag one comparison if performance has changed. Forget saved
learning removes all shadow evidence for this browser storage area and
resets the active renderer. No knowledge is included in exported worlds.

The four estimates are full.build, full.retain, 512.build and 512.retain.
A build trial uses the direct control. A retain trial uses release.
With six pairs this means 12 measured target draws per due estimate
plus separate warmup, preparation and image verification. All current
means zero calibration draws. Valid entries keep their own timestamps.
A current negative retention result vetoes building while applicable.

Each versioned record stores paired queue times and shadow forecasts
for a matching adapter description, timestamp support, surface code,
resolution, face count and shadow allocation. Only identified hardware
with validated measurements can contribute. Restore recomputes verdicts
from the samples. Estimates with at least 15% median separation and four
times the median absolute deviation last 30 days. Other accepted estimates
last seven days. Missing, malformed, noisy, future-dated and expired
evidence does not activate a learned factor. Estimates outside their
forecast range stay inactive. Browser-reported adapter identity may not
reveal a driver change. Use a targeted recheck when that happens.

The browser keeps up to 12 contexts under mojulo.shadow-evidence.v1.
Storage is local to the browser and origin. File URLs may have separate
storage per file. Blocked storage or a failed write falls back to memory.
In the library import createShadowKnowledge, shadowContext and
calibrateShadows from the crossover export. Share one knowledge instance
between calls. Supply a localStorage-compatible storage option outside
the browser. Apply the returned profile to a matching live renderer.

```js
const knowledge = createShadowKnowledge()
const context = shadowContext(renderer, materials.work)
renderer.setShadowProfile(knowledge.inspect(context).profile)
// When the user requests calibration, use a separate benchmark canvas.
const report = await calibrateShadows({ materials, canvas, knowledge })
if (report.valid) renderer.setShadowProfile(report.profile)
```

The command tests exercise reload and selective recovery with synthetic
timings. Physical performance and adapter timestamp behavior remain
unverified in the development environment.

## Phase 24W · Device calibration for shadow evidence

Enter a harbour with WebGPU, choose the surface detail, then open Harbour
benchmark and select Calibrate 24W. Keep the tab visible. Reset learning
clears this renderer's profile. Save JSON exports trials, adapter metadata
and decisions. No automatic uploads or profile storage in world saves.

An isolated renderer uses the same 68-box trace at 1200 × 620. After a
warmup it replays four transitions in alternating order on two camera
moves, at full detail and 512 grants. Both build and direct start without
a shadow cache. Retain and release start with a populated cache. The
test disables idle pooling and forces each transition using the shared
limit. It checks actual buffer requests, matching grants and target
pixels. A stopped or hidden run cannot install a profile.

Each sample includes CPU encoding and waits through queue completion.
The image readback and timestamp mapping happen afterwards. Where the
adapter exposes timestamp queries, gpuMs covers the main pass at full
detail or the visibility capture at 512 grants. The GPU pass excludes
host allocation and destruction costs. Queue deltas drive the decision.
Release measures the draw that relinquishes the buffer. It does not
measure when the driver physically reclaims memory.

The paired median must change by at least 5%, 0.1 ms and twice the
median absolute deviation of relative changes. Require at least six
pairs and 80% agreement on direction. A win scales the 24V benefit by
one plus the median fraction saved. A loss sets the benefit to zero.
A losing warm cache also disables construction. Uncertain comparisons
use the default factor. Only a validated run on identified non-fallback
hardware can supply a new profile. Recalibration replaces it. Different
adapter metadata, dimensions, workload code, face count, cache size,
gas mode or substantially different shadow demand fall back to 24V.
The memory ceiling and displacement costs still apply.

In code, call calibrateShadows from the crossover export with materials
and a separate canvas. If report.profile exists, pass it to the active
renderer via setShadowProfile. Pass null to reset. No calibration draws,
queries or additional queue waits run on the live renderer.

Run node world/render/test.mjs and node world/render/crossover.test.mjs
for simulated device and decision tests. Physical adapter timings and
shader execution remain unverified in the development workspace.

## Phase 24V · Unified computation and memory merit

WebGPU now shares idleBudget (0 to 32 MiB, default 32) between retained
shadow evidence and idle demand resources. Active pending work, depth,
colour, material responses, and integrals that inform gas awards are
outside this policy. Choose Shadow and idle memory in the player. Set
unified to false on a draw to restore 24U with a fixed 16 MiB shadow
allocation outside its idle budget.

The cache needs 4 KiB per face rounded up to 64-face blocks. The model
uses projected receiver bounds, a per-face shadow count capped at 16,
and a discount for overlap and uncertain visibility. One estimated
polygon test contributes half a byte equivalent after discounting.
Building costs 3/8 of capacity in the same units and holding costs 1/8.
The pool estimates displaced reuse by comparing the best affordable
resource sets with and without those bytes, including recently missed
textures. Coefficients are heuristics. No adapter timing was available.

When the predicted benefit exceeds both costs together, keep or build
the cache. Otherwise evaluate the original polygons directly. A four-byte
dummy binding disables cache access. Changing capacity rebuilds bindings
and fresh allocations start clear. The material gate and live refinement
lists remain intact. Inspect shadowMerit for the action, estimate,
displaced value and actual allocation request.

Run node world/render/test.mjs with an optional field24576.bin argument.
Across ten views of the harbour the right-sized cache requested 1.5 MiB.
At a shared 12 MiB the command replay selected direct lighting on eight
draws. At 24 MiB it retained lighting after the first draw and requested
24.86 MiB cumulatively for demand resources versus 138.38 MiB under
24U. This comparison includes the benefit of right-sizing. The protocol
uses CPU demand and a mock adapter. Direct and retained CPU pixels
matched on four views. GPU shader execution and physical timing are open.

Harbour benchmark → Compare 24V uses a common 16–32 MiB budget. The
24U arm reserves 16 MiB first and gives the remainder to the idle pool.
For the programmatic comparison use runAdaptive with unified set to true
and idleBudget in bytes. Compare settled images and total times separately
from request volume. The older reports retain their original controls.

## Phase 24U · Adaptive memory residency

WebGPU now chooses which released demand resources to retain. Each draw
accepts idleBudget in bytes (integer, 0 through 33554432, default 32 MiB).
The limit applies to idle resources only. Zero disables retention. Active
work, gas awards and visibility remain independent of the limit. Change
Idle GPU memory in the player to apply a new limit on the next draw.
Use residency set to false for 24T eviction with the same limit.

The pool records up to 18 requests from the last six draws, including
misses. Each compatible request contributes its requested bytes plus a
256 KiB creation allowance, weighted by 0.7 per draw of age. This is a
proxy for replacement cost. Under pressure the pool maximizes summed
value within the cap across at most eight subsets of three resources.
A buffer incompatible with the next known reservation is released before
it can displace an attachment. Low-value items expire after one reuse
opportunity, others after two. No timers run while paused. trimPool still
releases idle memory immediately. pool.residents and pool.evictions
identify retained resources and decisions for the current draw.

Run node world/render/test.mjs with an optional field24576.bin argument.
The ten-view command replay uses 64 taps and 512 grants. It checks six
fixed budgets and one changing budget against FIFO, including protection
of live refinement work. At 16 MiB, creations fell from 19 to 12 and
cumulative allocation requests from 98.65 to 43.02 MiB. At 32 MiB both
created eight resources. Counts come from CPU demand replayed on a
mock WebGPU adapter. Actual residency and GPU timing remain unverified.

For hardware comparison choose Harbour benchmark → Compare 24U, or use
runAdaptive with residency set to true and idleBudget in bytes. The
benchmark defaults to 16 MiB to exercise eviction. Both arms use the
same limit. It checks settled images and reports elapsed time, active
and idle bytes, resource requests and evictions.

## Phase 24T · Persistent GPU memory pooling

WebGPU draws reuse demand ID and shading attachments by format and
dimensions, plus one idle list buffer. Buffers must fit the request and
may be at most twice its size. The bound range equals the 24S reservation
so spare bytes cannot change overflow decisions. A draw clears attachments
and the append counter before filling them. The serialized WebGPU queue
orders uses without extra submissions or waits. Active refinement inputs
are never handed out for reuse.

Idle resources are capped at 32 MiB per renderer and expire after two
subsequent draws without reuse. There is no wall-clock expiry while
paused. Call renderer.trimPool() to release idle resources immediately
and get the byte count. Pass pooling set to false to a draw for the 24S
control. Invalidation on the next draw, resize, error, loss and close
clear the pool. This storage is local to a device and absent from saves.

The pool counters record resource creations, reuse, destruction, bytes
requested from WebGPU, active and idle capacity and peak capacity. They
cover these three resource types only. pendingBytes remains the logical
shading reservation. Compare 24T in Harbour benchmark or call runAdaptive
with pooling set to true to measure against 24S at both gas policies.

Run node world/render/test.mjs with field24576.bin as an optional argument.
On the 64-tap, 512-grant ten-view CPU demand replay, recorded creations
fell from 30 to 8 and cumulative creation requests from 170.74 to 24.86
MiB. Average demand capacity held after draws rose from 2.85 to 17.53 MiB
including idle resources. Both peaked at 19.87 MiB including demand IDs,
with ten submissions and no overflow. The mock checks resource identity,
clears, range binding, trim and logical agreement. Physical residency,
shader execution and adapter timings remain unverified.

## Phase 24S · Adaptive resolve storage

Capped WebGPU draws learn from validated first resolves. No added pass
or readback is required. A cold draw reserves 24R's one-third screen limit,
bounded by the device. Subsequent reservations use the larger of last
demand and an exponential mean (75% new), with 12.5% headroom. Translation
and turn add a margin scaled to two world units and half the field of view.
A lower budget adds a margin proportional to the fraction of previously
spent grants it can no longer fund. Round up to 1,024 slots within the cap.
This forecast only changes storage. It cannot award patches or spend gas.

Camera cuts, cold starts and the first changed view after overflow use the
full allowance. Still refinements do not train the estimate. On overflow
the original attachments stay live until settlement or a view change.
Storage can exceed the fixed policy on a surprise despite using fewer
slots. Pass adaptiveStorage set to false for the 24R control, or use
Harbour benchmark → Compare 24S (runAdaptive with storage set to true).
Inspect reservation reason, slots, actual deferred samples, allocations,
overflow and submissions alongside settled image validation.

Run node world/render/test.mjs with an optional field24576.bin path.
At 64 taps and 512 grants the command recorder uses measured CPU demand
for hold, slide, step, turn, step, slide, hold, slide, step, turn. Mean
retained shading inputs fell 9.6% over the first four and 37.3% over ten.
Both policies submitted once per changed draw with no overflow on this
trace. Peak shading capacity stayed 17.03 MiB. The test separately forces
underprediction and checks recovery. These are requested buffer sizes.
Hardware timing, GPU residency and shader execution remain unverified.

## Phase 24R · Collect deferred samples during WebGPU resolve

The first capped sparse draw now appends unfunded depth winners during
fullscreen shading. It uses the recorded ID and grant, independent of
cache writes racing in the same draw. Four extra bytes in the existing
readback validate the append count against the merit ledger. Mismatch
fails the draw. Only the live prefix is rendered during refinement.

The staging buffer reserves six words per slot plus a counter. Its limit
is one third of the view or the device binding and buffer limits, whichever
is smaller. Overflow discards the partial list and keeps full inputs until
that view settles or changes. This avoids reusing stale IDs after new cache
hits. A successful pack can retain spare capacity. Later point draws still
use 24Q compaction when the backlog shrinks. Unlimited draws, probes and
the CPU renderer keep their previous behaviour.

In the command test with 744,000 pixels and 33,000 simulated misses, the
initial draw submits once instead of twice. Pending storage is 5,952,004
bytes versus 792,004 bytes, with peak shading input capacity 17,856,004
versus 12,696,004. No physical GPU timing or shader execution was available.

Run node world/render/test.mjs for protocol checks. Pass packResolve set
to false to use 24Q. In Studio or standalone select Harbour benchmark
and Compare 24R, or use runAdaptive with packing set to true on WebGPU.
The 64 and 256 tap trials compare fixed and adaptive budgets against 24Q,
record collection mode, submissions, peak capacity and overflow, and check
settled images. Inspect motion and total time separately.

## Phase 24Q · Sparse shading during refinement

Capped, fused rendering now retains outstanding samples. Pass `sparse: false`
to draw with 24P storage. A changed view builds fresh demand. On a still
view, awards and newly shared cache hits release samples. The unlimited
path stays direct. Observation counters distinguish `resolveVisits`,
`shadedSamples`, `pendingBytes` after the draw and transient `pendingPeakBytes`.
These are shading input capacities. Visibility, colour, depth, merit,
material cache and allocator overhead are outside these totals.

CPU pages hold 2,048 records at 40 bytes each and compact in place.
A dense four-byte patch index remains per pixel. A cold view with many
misses can exceed the old 28-byte-per-pixel shading capacity. WebGPU
starts with the full depth-tested attachments. After the existing merit
counter read, a compute submission packs deferred pixels into 24-byte
records plus a four-byte count if smaller than the shading attachment
and within the binding limit. Otherwise it keeps the dense path.
Point draws then update outstanding pixels over retained colour.
Compaction has its own visits and temporarily requires both allocations.
Calibration probes keep dense targets.

Use Harbour benchmark → Compare 24Q or call runAdaptive with compact
set to true. For CPU replay in the repository run

```sh
node world/render/sparse.test.mjs
node world/render/adaptive-cpu.mjs /path/to/field24576.bin 64 sparse
node world/render/adaptive-cpu.mjs /path/to/field24576.bin 256 sparse
```

Across four views and three refinements at 512 grants, CPU resolve
visits fell from 5,208,000 to 1,081,253. Shading capacity peaked at
17.42 MiB against 19.87 MiB and reached zero at settlement.
Median paired total time over six alternating trials per cost on
shared Linux EPYC 9V74, Node 24.24.0, was 4.8% lower at 64 taps
and 5.3% lower at 256. Adaptive took 4.7% less and 1.9% more,
respectively. These results establish reduced traversal on this trace.
WebGPU commands were tested with a mock device. Shader execution,
adapter timing and actual device memory remain unverified.

## Phase 24P · Demand during visibility and shading

The default capped path has one scene rasterization on movement, none
during still refinement, and no demand-only geometry pass. Ranking and
optional shading still follow the depth test. The unlimited path remains
direct. The old path is available as the explicit fused=false control.

**CPU.** The ordinary winning sample resolves its chart coordinates and
direct shadow once. It records merit using those coordinates. Cached hits
can shade immediately. Unresolved pixels retain two local coordinates,
footprint and packed lit colour with material kind (28 bytes per pixel of
capacity). Resolve funded pixels in original pixel order after allocation.
On a still view the existing refinement mask selects saved inputs. An
invalidation, material change, camera or scope transition rebuilds them.
Unrestricted draws release the staging arrays. Historical surface
integrals retain their 24N lifetime.

**WebGPU.** A depth-tested draw emits the demand ID and score in r32uint
and the visible shading payload in rgba32uint. The latter preserves the
float bits of UV and reciprocal depth and packs the byte-derived direct
lighting and material kind into the last word. The same depth winner
supplies both attachments. The gather, histogram and allocation stages
remain resident. A fullscreen triangle resolves the granted material
response from these inputs. Still refinement rechecks newly cached
addresses from the saved attachment without replaying any world geometry.
The cost is another 16 bytes per pixel of attachment storage, plus write
and resolve traffic. A diagnostic timestamp control may draw the scene
again for calibration. It is separate from merit discovery.

### Harbour replay

```sh
node world/render/fused.test.mjs
node world/render/adaptive-cpu.mjs /path/to/field24576.bin 64 fused
node world/render/adaptive-cpu.mjs /path/to/field24576.bin 256 fused
```

In Studio and standalone HTML use Harbour benchmark → Compare 24P.
Each trial measures cached full, fixed 512 with and without the prepass,
and adaptive with and without it. All arms start cold. Adjacent orders
reverse. Compare motion and settled times independently. No display
readback is timed. A paired time ratio below one favours the new path.

Median CPU seconds through settlement, six trials per cost, Node 24.24.0
on shared Linux AMD EPYC 9V74. Percentages use median within-trial ratios.
All 12 trials matched the settled reference. GPU command tests verify
bindings and draw sequences. Shader execution and physical adapter timing
remain unverified.

| Taps | Cached full | 24O fixed | 24P fixed | Fixed saving | 24O adaptive | 24P adaptive | Adaptive saving |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 64 | 1.199 | 1.991 | 1.459 | 27.8% | 1.421 | 1.260 | 11.6% |
| 256 | 1.695 | 2.539 | 1.959 | 23.4% | 1.999 | 1.757 | 13.6% |

Fixed scheduling dropped from 11 scene passes to four, including three
still refinements. Adaptive dropped from six to four. Cached full detail
remained fastest on this trace. Automatic defaults are unchanged.

## Phase 24O · Cache-aware merit and adaptive scheduling

With persistent surface synthesis, a grant now buys one physical patch
containing at least one missing visible response. A paid patch in an older
view cannot authorize a newly sampled texel. A new face may reuse an
existing response without paying. Admission uses the same periodic field
coordinate and stone/prop channel as the local synthesis cache. This rule
covers the added 24M integrals. Basic grain, visibility, depth and direct
shadows remain separate. Cached samples may still require composition.

The CPU prepass excludes hits from priority and coverage. During still
refinement it keeps an address and priority per pixel (eight extra bytes
per pixel) and rechecks pending pixels against the updated cache. Two
faces can share a response. Freed pixels reappear without a grant. The
GPU demand pass reads the atomic response buffer directly, tags hits
through depth testing and ranks only misses. A new gather on refinement
rechecks shared addresses. Two extra counters add eight bytes of readback.
The counters describe the pre-grant snapshot. A concurrent fill can
satisfy a later request, so a missing sample is not a distinct solve.

**Controls.** Numeric gas remains a hard patch cap. Set cacheAware=false
for the 24N control. The existing auto policy is unchanged. The optional
adaptive policy targets responsiveness, with no hard gas cap. Below 64
taps it bypasses ranking. At higher costs it starts with 512 grants, then
uses cached full detail for a repair or a still frame. A camera change
rechecks misses when previous misses outnumbered hits and deferred pixels
exceeded a quarter of the viewport. It also rechecks after moving two
metres or rotating half the horizontal field of view since measurement.
These thresholds are heuristics. The cache determines correctness, never
the movement heuristic. Full detail on a bypass can pay outstanding debt.

### Replaying the comparison

```sh
node world/render/adaptive.test.mjs
node world/render/adaptive-cpu.mjs /path/to/field24576.bin 64
node world/render/adaptive-cpu.mjs /path/to/field24576.bin 256
```

Choose either adaptive comparison in Harbour benchmark for WebGPU.
All four paths use the same retained field, start cold and replay hold,
slide, step and turn. The two fixed schedulers use 512 grants per draw.
The adaptive arm may bypass the cap. Each trial reverses the previous
order in pairs. Validation compares every settled image to the warm
cached control outside the timer. Motion may temporarily defer detail.
The older crossover exports deliberately retain their 24N control.

### 24O shared CPU measurements

Node 24.24.0 on AMD EPYC 9V74. Six four-way trials per cost, 1200 × 620,
with some concurrent tests. All 12 trials matched after settlement.
Times are median seconds for the full sequence including refinement.
These are CPU measurements. The WebGPU command fixture checks resource
and dispatch behaviour only. The shader still needs physical testing.

| Taps per effect | Cached full | Legacy patches | Missing detail only | Adaptive |
|---:|---:|---:|---:|---:|
| 64 | 1.118 | 1.782 | 1.978 | 1.491 |
| 256 | 1.805 | 2.489 | 2.827 | 2.066 |

Adaptive ranked the initial hold and step. It used unrestricted cached
detail for the slide and turn. Median paired time improved by 14.4% and
16.6% against legacy scheduling. It remained 35.3% and 16.8% slower than
cached full detail, respectively. The adaptive policy is opt-in.

Under the fixed cap, the turn exposed 514,943 eligible pixel requests.
419,548 already had a response, leaving 95,395 in the merit calculation.
These requests can share a local texel. On the step, deferred pixels
fell from 209,047 under legacy grants to 148,503 with the same 512 grants.
This comes with a cost. Accurate miss coverage required three final passes
instead of two because an old patch grant could hide a new sample.

## Phase 24N · Persistent material synthesis and illumination reuse

The optional 24M local integrals now persist across draws in one viewer.
Choose **Frame changes → Surface detail** in the player or Studio.
Original is still the default. The world and save schema are unchanged.

**What survives movement.** The 512 × 512 grain coordinate and material
channel determine the local grain filter, relief darkening and fibre value
for a given workload and field. Matching local addresses may share a
response across different faces. Cache only their scalar sum. Reapply
footprint fade, joints, direct illumination, shadow evidence, tint and
depth to the current face. World-space shadows still use 24H and 24I
invalidation. The relief term is local shading, not global illumination.
Changing the field, Rill, workload, region, viewer scope or explicitly
invalidating drops this history. Camera and crate motion alone preserve it.
Rill changes conservatively flush even though the extra term is independent.

**Cost.** The CPU allocates 524,288 Float64 slots (4 MiB) with NaN for
unknown. WebGPU extends the response buffer once by 2 MiB. It uses the
sign of the lens workload code to switch on reuse. Atomic reads and
writes allow redundant concurrent misses with identical results. Zero
uses a negative-zero bit pattern to distinguish a cached zero from a
cleared slot. CPU counts are exact. No GPU fragment count is inferred.
Paired timestamp probes are disabled during retained work to avoid
warming the second draw with the first. Automatic bypasses ranking in
this mode. Explicit budgets still run the resident merit controller.

### Reproduction

```sh
node world/render/reuse.test.mjs
node world/render/reuse-trace.mjs /path/to/field24576.bin
node world/render/crossover-cpu.mjs /path/to/field24576.bin combined 512 reuse
node world/render/crossover-cpu.mjs /path/to/field24576.bin extended 512 reuse
```

The Studio and standalone Harbour benchmark use four paths for every
surface sweep. Geometry remains a two-path control. Pass reuse=true with
a surface workload in runCrossover. Each trial reverses the preceding
order in pairs, with rotations between pairs. Each arm starts cold.
Reference and readback checks are outside the timer. Every settled
image must match the warm full image exactly. CPU tests also check every
moving view and grant report against the same policy without caching.

| JSON key | Policy |
|---|---|
| full | Unlimited, recompute each requested integral |
| scheduled | 24M grants, recompute each admitted integral |
| cached | Unlimited, retain integrals |
| limited | Retain integrals with 24M grants |

Rows compare limited against full, with three additional comparisons.
cacheOnly compares cached against full, cacheUnderBudget compares limited
against scheduled, and scheduleAfterCache compares limited against cached.
A win for limited over full does not establish that scheduling is worthwhile
once caching is available. Compare the latter two cached paths directly.

### CPU replay at 512 gas

Each of six trials per level times the four paths on the same four views
through the final refinement. Both scheduled paths take two additional
passes. Totals below are median milliseconds. The last column is the
median within-trial ratio of scheduled + cached to cached alone. Below
one favours scheduling. Node 24.24.0, AMD EPYC 9V74, shared Linux host.
Tests overlapped portions of the runs. Treat these as screening data.
The WebGPU shader and performance still need physical device validation.

| Sweep | Taps | Full | Scheduled | Cached | Both | Both / cached |
|---|---:|---:|---:|---:|---:|---:|
| combined | 0 | 836 | 1531 | 854 | 1508 | 1.725 |
| combined | 4 | 1057 | 1694 | 990 | 1633 | 1.619 |
| combined | 16 | 1536 | 2367 | 1274 | 1830 | 1.465 |
| combined | 64 | 2664 | 3010 | 1444 | 2146 | 1.524 |
| extended | 0 | 1058 | 1886 | 930 | 1742 | 1.959 |
| extended | 64 | 2611 | 2936 | 1440 | 1996 | 1.558 |
| extended | 256 | 7079 | 6580 | 2255 | 2851 | 1.270 |
| extended | 512 | 11697 | 9762 | 2847 | 3355 | 1.186 |

The zero-tap anchor measures noise and cannot establish surface payback.
Caching alone first paid at 16 taps in the standard sweep. It saved 75.7%
at 512 taps in the extended sweep. Scheduling on top of caching still took
18.6% longer than cached full rendering there.

All 48 trials settled to identical pixels across all four paths. With
nonzero work, the same trace required 1,882,618 uncached evaluations,
1,440,157 after scheduling, 320,841 with caching alone and 310,662 with
both. This is an 83.5% reduction in local evaluations against full.
Adding scheduling after caching avoids just 10,179 additional solves.

The independent replay counts one distinct key per draw first, then
checks whether earlier draws saw that key. Of 1,440,157 scheduled
requests, 742,318 repeated within their draw and 387,177 more were
distinct within their draw but already available from an earlier draw.

| View | Requests | Unique this draw | Found in earlier draws | New evaluations |
|---|---:|---:|---:|---:|
| hold | 245621 | 91401 | 0 | 91401 |
| slide | 321226 | 170351 | 80865 | 89486 |
| step | 358367 | 167191 | 78440 | 88751 |
| turn | 452444 | 211445 | 173633 | 37812 |
| refine | 51628 | 46733 | 44294 | 2439 |
| refine | 10871 | 10718 | 9945 | 773 |

## Phase 24M · Cost of manifestation

In **Harbour benchmark**, vary a surface workload or select **Geometry only**
for the original 24L sweep. The default panel tests all three effects.
The API retains the 24L default. CPU example from the repository root

```sh
node world/render/crossover-cpu.mjs /path/to/field24576.bin combined 512 > combined.json
```

Keep 68 boxes, 340 faces, 1200 × 620, the four 24L views, the baked field
and the pass budget fixed within a sweep. A tap is one sample of **each**
enabled effect per admitted fragment with nonzero material fade. Gas still
counts patch grants. A tap has no universal cost in gas, energy or time.

| Workload | Added response at a surface |
|---|---|
| material | Average neighbouring grain along an anisotropic footprint |
| illumination | Estimate local relief darkening from neighbouring height rises above a slope threshold |
| detail | Supersample warped procedural fibres in local coordinates |
| combined | All three integrals at 0, 4, 16 and 64 taps each |
| extended | All three at 0, 64, 256 and 512 taps each |

These are bounded shading experiments. Direct shadows and geometry stay
mandatory. Illumination here measures local relief, with no extra world-space
rays. The 64-tap anchor covers an 8 × 8 grid. The extended sweep widens
the material and relief kernels to 16 × 16 and 32 × 16, and samples the
fibre pattern more densely. The look can change between levels. Compare
arms within a level. Both retain the original 24I responses and evaluate
the extra integrals **after** cache lookup. This measures work paid on
each eligible draw. Caching those integrals would be a different workload.

The CPU and WebGPU paths use the same local coordinates and sample pattern.
The lens uniform's spare forward.w carries 8 times the count plus channel
bits 1, 2 and 4. A workload change invalidates retained output. Normal
gameplay uses zero. CPU counts in motionSamples and surfaceSamples include
only evaluations of the added integrals, with surfaceSamples including
refinement. Multiply by taps and active effects for individual tap counts.
GPU trials omit per-fragment counting to avoid charging extra atomics.

Each nonzero level must change the cold CPU reference relative to zero.
The 24L final-image and timing gates below still apply. Read payback for
the weaker test of repeatable positive savings with the same win frequency,
confirmation and validity requirements. A bracket describes sampled levels.
Separate the motion result, which can defer visible detail, from the settled
result. Only hardwareCrossover applies the strict settled gate on hardware.
Use the exported paired trials to inspect variability.

### CPU measurements at 512 gas per pass

Node 24.24.0 on a shared AMD EPYC 9V74 host. Other tests and sweeps
overlapped parts of the run. Use the within-pair ratios for screening.
Each entry shows the median scheduled/full elapsed time ratio and wins
out of six, in ascending tap order. A value below one favours scheduling.

| Effect | Taps | Motion | Settled |
|---|---:|---:|---:|
| material | 0 | 1.509 (0/6) | 1.703 (0/6) |
| material | 4 | 1.546 (0/6) | 1.716 (0/6) |
| material | 16 | 1.451 (0/6) | 1.652 (0/6) |
| material | 64 | 1.254 (1/6) | 1.407 (0/6) |
| illumination | 0 | 1.290 (0/6) | 1.438 (0/6) |
| illumination | 4 | 1.429 (0/6) | 1.604 (0/6) |
| illumination | 16 | 1.431 (0/6) | 1.581 (0/6) |
| illumination | 64 | 1.151 (0/6) | 1.260 (0/6) |
| detail | 0 | 1.394 (0/6) | 1.613 (0/6) |
| detail | 4 | 1.473 (0/6) | 1.631 (0/6) |
| detail | 16 | 1.245 (0/6) | 1.400 (0/6) |
| detail | 64 | 1.112 (1/6) | 1.216 (0/6) |
| combined | 0 | 1.501 (0/6) | 1.711 (0/6) |
| combined | 4 | 1.504 (0/6) | 1.689 (0/6) |
| combined | 16 | 1.287 (0/6) | 1.440 (0/6) |
| combined | 64 | 1.120 (0/6) | 1.227 (0/6) |
| extended | 0 | 1.544 (0/6) | 1.751 (0/6) |
| extended | 64 | 1.061 (2/6) | 1.156 (0/6) |
| extended | 256 | 0.780 (6/6) | 0.841 (5/6) |
| extended | 512 | 0.785 (6/6) | 0.830 (6/6) |

In the extended sweep the first observed payback was at 256 taps per
effect, confirmed at 512. Motion met the strict target at both levels.
Settled savings of 15.9% and 17.0% missed it. The two 64-tap runs both
lost despite variation in absolute timings. No isolated effect paid
back through 64 taps.

All 120 pairs matched after refinement. At every nonzero level, the full
trace evaluated 1,882,618 added responses. Scheduling evaluated 1,377,658
in motion and 1,440,157 including two final passes. Only 23.5% of the
added work was avoided after refinement. This constrains the savings
possible on this trace even as shading grows more expensive. Physical
WebGPU timing and shader validation remain open.

## Phase 24L · Hardware validation and crossover measurement

Choose **Harbour benchmark** in Studio or in a standalone export, keep the tab visible and select **Run hardware test**. The benchmark creates a separate viewer, builds independent frames and never touches the player's checkpoint. Run on the device being evaluated. **Save JSON** exports the raw pairs, settings, device classification, validation and any timestamp diagnostics. A hidden tab or device loss interrupts the sweep. Software and unidentified adapters cannot establish a hardware crossover.

### What is being compared

The control is the native full-detail path with observation reuse, shadow caching and local repairs. The treatment uses the same renderer and a fixed numeric detail budget, including visibility, ranking and grant costs. Automatic bypass is intentionally disabled for the test. This comparison isolates the incremental merit scheduler. It does not measure the benefit of the entire native renderer against a separate engine.

Each level adds five boxes per cargo bay on either side of the original lane. The nested levels have 68, 108, 168, 268 and 388 boxes. The four 1200 × 620 packets show Iva holding the crate, sliding it east, stepping north and turning 30°. The reference fixture is tested against a real replay. Scene generation is outside the clock. This sweep varies local geometry and shadow complexity, holding resolution, field and camera path constant.

One warm-up per path precedes six, ten or twenty paired trials per level. The first path alternates. Each arm resets viewer history but retains the device and allocations. A WebGPU queue fence follows every draw on both paths. Motion time ends after the turn. Total time includes subsequent still passes until the visible detail debt reaches zero. Neither interval includes validation image readback. This measures serialized latency, including host work, merit counter readback and submitted GPU work, without waiting for monitor refresh. Separate cold diagnostic probes with timestamp queries measure GPU decision, gated render and control render times per view. Probe times do not determine the crossover.

### Decision rule and safeguards

- Within each pair, divide scheduled time by control time. Require the median ratio to be strictly below 0.80 and at least 80% of pairs to finish faster. Default six pairs require five wins. This is a screening rule, not a confidence interval.
- Every settled image must equal its full-detail counterpart byte for byte. The control must also repeat exactly. Compare the warm control against the cold CPU reference, allowing mean absolute channel error up to 3 of 255 and at most 5% of pixels with any channel off by more than 8.
- Require a passing level and all larger tested levels to pass, with at least one larger confirmation. A win only at 388 boxes is inconclusive. Report a sampled bracket rather than interpolating an exact threshold. The primary hardware result also requires all levels to be valid and the adapter to be identified as hardware.
- Motion and settled results are separate. A motion-only win can involve temporarily reduced material detail. Neither result silently retunes production settings. Recheck at other budgets and resolutions before generalizing beyond this trace.

### CPU control, 512 gas per pass

Median elapsed milliseconds across six pairs per level on Node 24.24.0, Linux, AMD EPYC 9V74. The timing host is shared. All 30 settled images matched. Scheduling won no pairs for motion or for total latency. This CPU control cannot identify a WebGPU threshold.

| Boxes | Faces | Final shadow polygons | Full | Scheduled motion | Scheduled total |
|---:|---:|---:|---:|---:|---:|
| 68 | 340 | 465 | 828 | 1,328 | 1,503 |
| 108 | 540 | 886 | 1,003 | 1,573 | 1,883 |
| 168 | 840 | 1,899 | 1,112 | 1,748 | 2,147 |
| 268 | 1,340 | 3,853 | 1,319 | 2,033 | 2,741 |
| 388 | 1,940 | 6,379 | 1,492 | 2,434 | 3,389 |

Run `node world/render/crossover.test.mjs` for the test fixture and decision checks. For a fresh CPU sweep with the baked native field, run `node world/render/crossover-cpu.mjs /path/to/field24576.bin > report.json`. WebGPU command tests use injected timestamps. Physical adapter timings must come from the browser runner.

## Phase 24K · GPU-resident merit and expenditure control

Select **Automatic · measured** in **Frame changes**. The Studio and browser player start in this mode. Explicit budgets still set hard limits even if the measurement would favour full detail. The library retains unlimited as the default. Pass `{gas:'auto'}` to opt in.

The CPU fallback and adapters without timestamp queries use full detail in automatic mode. This avoids the software ranking pass that cost more than it saved in 24J. A timestamp-capable viewer probes one eligible view. The trial uses 1,024 gas. The same command buffer also draws a full-detail control into a private target. The control runs second with warm caches. GPU timestamps measure the interval from visibility start to colour start, then the colour draw, then the separate full draw. Keep scheduling only if the first two intervals together are strictly below 80% of the full draw. A tie, coarse or invalid timestamps, or insufficient savings select bypass for subsequent frames. This is a single-view heuristic. It does not time host preparation, queue latency, counter mapping, the presentation copy or later idle passes. The probe itself costs an additional render. No device speedup is inferred from protocol tests.

### GPU path for finite budgets

1. Use the same vertex stream, clipping and depth test to write the winning 12.5 cm patch ID and priority to an R32Uint attachment. Nearby samples near the centre and parts with changed poses receive higher scores. Helpers and fully faded surfaces write zero.
2. Gather runs of up to eight pixels into a compact active list. Count coverage, retain peak priority and build 32 bins using visibility, projected area and wait time. Paid patches stay resident. Each work item counts higher bins and takes one atomic ticket within its bin. This caps admissions across workgroups. Equal-score order may differ between devices and from the CPU.
3. The colour pass reads admission by face and local UV directly from storage. Depth, shadow tests and joints remain independent. A still view reuses the active list and runs only histogram and allocation. A settled repeat submits nothing. Pending or moving budgeted views draw the full viewport. Unlimited mode retains 24G scissored repair.
4. A scope change, material reset, device invalidation or quality-mode change resets admissions. Changed or relocated charts are cleared. The field supports 4,194,304 patches. Oversized layouts throw to the display's CPU fallback. **Compare with CPU** settles a budgeted view and compares it to a forced full GPU pass and CPU reference.

### What crosses the device boundary

| 1200 × 620 harbour, 340 faces | 24J grant upload | 24K merit upload | 24K readback |
|---|---:|---:|---:|
| First partial pass | 1,488,004 B | 5,456 B | 16 B |
| Camera only, unchanged chart metadata | 1,488,004 B | 16 B | 16 B |
| Still refinement, work pending | 1,488,004 B | 16 B | 16 B |
| Settled repeat | 0 B | 0 B | 0 B |

The probe additionally reads 48 timestamp bytes. A changed movement bonus can require one more chart upload. These figures exclude normal geometry, illumination and presentation traffic. The extra resident buffers and attachment cost about 12.4 MiB for 623,407 harbour patches. A new view clears the work buffer on device and samples the entire visibility attachment. The UI reports counts rather than per-part awards on WebGPU, so the host never needs the active list.

Run `node world/render/resident-merit.test.mjs` and `node world/render/test.mjs`. They check chart layout, timing decisions and encoded operations with injected totals. They do not compile or run WGSL. To measure a real device, open the standalone harbour, expand **Frame changes** and inspect the GPU probe line. Try a numeric budget, rotate, allow refinement, then use **Compare with CPU**.

## Phase 24J · Adaptive observation budgets and the GPU merit field

Open **Frame changes** in the Studio or player. The default is 1,024 gas per pass with automatic refinement after 180 ms of stillness. Pick a smaller allowance to inspect the tradeoff, hold at zero or choose Unlimited. Turn off **Refine when still** and use **Spend next pass** to advance detail independently of the world's clock. The library defaults to unlimited for compatibility.

One gas admits the optional grain and deposit detail of a visible 12.5 cm square on a surface. It does not represent milliseconds, pixels, energy or an inhabitant's action gas. The current pose, perspective, depth, colour, direct illumination, cast shadows and joint filter do not depend on admission. A patch that is waiting has zero extra grain and deposit contrast. No rendering decision enters a checkpoint.

A shared CPU depth prepass identifies winning material samples. Samples whose footprint already filters away all detail are ignored. Group the rest by face address and local patch. For each unpaid patch use the following score, with ties resolved in the order of the first visible pixel.

- Take the highest sample score of 4 × max(0, 1 − x² − y²) + 2 × (1 − 85 × footprint), with both screen coordinates normalized to −1 through 1.
- Add min(3, log₂(visible pixel count) / 3), plus 3 if the part changed pose.
- Add 0.5 for each visible pass it has waited. Offscreen patches receive no new gas. Each pass takes the best remaining candidates up to its allowance.

The weights are initial heuristics. Paid patches follow stable face addresses and identical geometry. Moved faces lose their old grants. Scope, material texture, quality mode and explicit viewer resets clear the allocation history. A stationary view reuses the projected candidate list. CPU refinement touches only newly funded samples. With unfinished work a moving view can require a full redraw. WebGPU uses a screen-space grant buffer containing two 16-bit face IDs per word. While work remains, a fragment must match its assigned face before requesting detail. Once complete, the shader returns to the full path. CPU and GPU rasterization may differ at boundaries during refinement.

The prepass, sorting, live face records and grant uploads are real costs. A partial 1200 × 620 GPU pass uploads 1,488,004 bytes of grants. This is an allocation experiment. No claim of faster frames follows from fewer material evaluations.

### Reproduce the 512 gas run

Use unloading cargo, learn signals, approach at (0, −1) and reach. Start the viewer at −28° pitch. Spend 512 gas per draw without intermediate idle passes. Slide east, step north and turn 30°. Stay at that angle for two additional passes.

| View | Paid earlier | Spent | Waiting | Highest allocations |
|---|---:|---:|---:|---|
| Holding the crate | 0 | 512 | 1,696 | Pier 194, cargo 80 |
| Slide east | 314 | 512 | 1,221 | Pier 374, cargo 138 |
| Step north | 691 | 512 | 2,551 | Pier 230, landing 70 |
| Turn 30° | 1,013 | 512 | 783 | Landing 174, water 160 |
| First refinement | 1,525 | 512 | 271 | Landing 183, water 116 |
| Second refinement | 2,037 | 271 | 0 | Shore 113, water 83 |

The last two passes redraw 51,628 and 10,871 CPU samples respectively. The final image matches a cold full CPU render. Run `node world/render/merit.test.mjs` and `node world/render/test.mjs` for policy, convergence and WebGPU command tests. Adapter execution remains a separate check.

## Phase 24I · Persistent observation and temporal reconstruction

In a Shrine harbour with unloading cargo, learn signals, move to (0, −1), reach for the crate and slide it east. With **Frame changes** open, move north, turn 30° and look back. Keep the same viewer. At a pitch of −28°, using the 1200 × 620 CPU renderer and the reference material field, the sequence produced these counts.

| Work | One metre north | Turn 30° | Look back |
|---|---:|---:|---:|
| Visible material samples | 719,568 | 681,586 | 719,568 |
| Samples using earlier sunlight visibility | 470,795 | 541,327 | 690,083 |
| Newly classified surface cells | 61,056 | 85,386 | 0 |
| Exact shadow boundary tests | 29,485 | 19,997 | 29,485 |
| New material responses | 144,639 | 63,712 | 0 |

The first two rows count samples. Many samples can fall in the same cell. Exact tests include cells for which the renderer cannot prove uniform visibility. Material responses use a separate cache and may be found within the same frame. These units measure rendering work and never debit inhabitants' action gas.

### How it works

- Rebuild current visibility from geometry and depth as the camera moves. On CPU, delay material work until the winning face is known. The depth test still uses the original float buffer. Reconstruct the winner with its original double precision inverse depth.
- Map the current hit into the face's local metres. Store a visibility result in a 1/32 m square only if an entire shadow polygon covers the square or all polygons miss it. Test ambiguous cells at the sample. Compare face addresses, geometry and shadow footprints before reuse. A prior screen pixel is never blended into the new view.
- Cache the periodic material response independently of lighting. Within one 512-row grain interval, the 192-row deposit texture can span at most two adjacent rows. Their parity plus the 1024-column index and grain row identifies both texture fetches. Props use their own grain channel. Reapply lighting, footprint fade and joints at the current sample.
- Each CPU viewer retains up to 262,144 visibility cells and a 10 MiB response table. Eviction discards batches under pressure. The optional `draw(frame, materials, {coverage:true})` mask identifies untouched or background (0), prior proof (1), newly resolved uniform cell (2) and exact test (3). The regular report is `image.observation`.
- WebGPU uses 1,024 atomic slots per face and 5 MiB for material responses, 21 MiB in total. The full cell tag and result share one word. Collisions can evict a result but cannot substitute a different cell. Clear affected rows before rendering and carry pending invalidations across skipped submissions. Scope, material and explicit resets clear both buffers. Unshadowed faces bypass visibility storage. Device reports give capacity and clear bytes. The CPU sample counts above do not estimate GPU hits.
- This history lasts for the open viewer across camera motion, separate from saved world facts. A fresh viewer starts cold. The 24G repair path still applies to a stationary lens. Moving the camera requires a full raster pass. This is exact surface-space reuse without neural upscaling or screen-space colour accumulation.

Run `node world/render/observation.test.mjs` for byte comparisons against uncached renders and `node world/render/test.mjs` for the WebGPU command protocol. Device shader execution and frame times need an adapter. The extra memory and atomic traffic may cost more than they save on some devices.

## Phase 24H · Virtual Illumination

Create a Shrine harbour with unloading cargo, approach and reach for the crate, then expand **Frame changes** and slide east. At the player grip angle of −28° the two views share the same camera.

| Projection work | Held, cold | Slide east | Repeat |
|---|---:|---:|---:|
| Face lighting evaluations | 340 | 0 | 0 |
| Receiver and caster pairs tested | 13,668 | 402 | 0 |
| Pair results reused | 0 | 13,266 | 13,668 |
| Clipped shadow polygons present | 461 | 465 | 465 |

The 68 boxes each have three sun-facing surfaces in this scene. Each of those 204 surfaces considers 67 other casters. Changing one box requires testing 3 × 67 incoming pairs plus its outgoing contribution on 201 other surfaces. A test includes early rejection by disjoint projections along the sun. A polygon may be hidden by other geometry or overlap another shadow.

The projector retains lit and sky-only RGB per face. The visibility cache keys geometry by physical part and receiver address within a view scope and light direction. It retains intersections sparsely. Unchanged geometry also proves a previous miss. Colour changes refresh the palette without moving shadows. A new projection reconstructs everything from world state.

The solver clips the caster at the receiving plane, projects along the greybox sun, takes the convex hull and clips to the receiver in local metres. Both backends test the same half-planes and remove direct light once even under overlapping blockers. The damage calculation compares old and new footprints against the last packet each backend consumed. It includes off-camera casters. Topology and unsafe projections retain the 24G full replay rules.

WebGPU uses a 4 MiB storage buffer per viewer. Each face has five header floats for offset, polygon count and sky RGB. A polygon stores UV bounds, coefficient count and edge triples. Growing rows relocate independently. Exhaustion triggers compaction, then a renderer error and player CPU fallback if still over capacity. The command recorder measured 39,040 bytes for the full harbour and 9,476 bytes of shadow writes for the east slide, in addition to 24G geometry and selection traffic. The scissor remains 356,454 pixels in this view. No hardware timing was measured. Projection still scans geometry and serializes frame evidence.

Run `node world/render/illumination.test.mjs` for shadow-only repair, `node world/render/retention.test.mjs` for cold image and checkpoint parity, and `node world/render/test.mjs` for recorded buffer contents and ordered replay. On a WebGPU device use **Compare with CPU** for actual adapter validation. Hard directional shadows apply to opaque resident box surfaces. Temporary helpers cast shadows but keep their flat paint. Diffuse bounce, soft shadows and a moving solar clock remain outside this pass.

[Phase 24G · Selective execution](RETENTION.md) covers retained colour and depth, scissored repairs, device comparison and expenditure accounting for the crate slide.

Phase 24C builds on [Phase 24B](https://github.com/zombico/mojulo/commit/b242bb7f5f1f7022d0eb6675fbeb882f7c778340). The [24A replay](../../research/rendering-24a/README.md) remains the CPU reference.

## Inspect a harbour in Studio

Open `/prime-world` in the running local Studio. Create a world, choose **Create & edit places**, then **Detailed harbour** at Quay. Orbit the draft, select the crate and frame it. Choose **Apply to world only** to bind the draft to this save and return as Iva. This replaces the region's library link with a local snapshot. The original library entry stays intact. Use the library picker to relink it.

Learn signals, walk to Tower and return. Open the editor, set the crate's X and Y to zero and apply again. Iva sees the crate in the crossing. The route closes while the old crossing and learned signals remain. Reload to verify persistence. **Save viewport PNG** captures the native view. The SVG map remains available separately.

The operator route serves a fixed subset of the embedded player modules. The first view builds the materials once per server process. Drafts stay in the browser until applied. The resident camera and geometry come from Earth and Sky at the specified revision and turn. Both views use the same native canvas pair, materials and display backend. Non-greybox library previews retain the existing 3.3 viewer.

Run `node world/viewport.test.mjs` for the Studio route and UI flow with real saved worlds, a VM DOM adapter and CPU output. Set FRAMES to an existing directory to record 1200 × 620 RGBA frames. Run `node world/creator.test.mjs` with the control dependencies installed for library writes and stale revision handling.

## Play from a checkout

On Node 24, create a fresh save and export a new file.

```sh
node world/cli.mjs ./quay24 create reciprocal
node world/cli.mjs ./quay24 export ./Iva.html
```

Open the file in a browser with WebGPU. The label above the canvas reports the active backend. If local files cannot acquire a device, the standalone still runs on CPU. For a served browser player, use [the static build](../browser/README.md) on localhost or HTTPS.

For the acceptance route, learn signals from Ren, move north, reach for the crate and attempt to slide east. Ask for help twice, step one turn, reach and ask again. Slide with Ren, cross to Tower and return to Quay. Save playable HTML and reopen. The material follows the moved block. All decisions and placements come from Prime.

## Contract

| Layer | Responsibility |
| --- | --- |
| [frame.mjs](frame.mjs) | createProjection() owns one per-save Shrine reader. Give it a current state and camera options. The resulting mojulo.resident/1 record contains region, tick, reevaluated keys and a detached packet. Camera, viewport and shaded faces are plain data. No code or device resources enter the save. |
| CPU | cpuFrame uses the trusted 24A sampler, clipping and inverse projection. It returns RGB rows with one initial filter byte per row. |
| GPU | packFrame emits two triangles per quad, nine floats per vertex and a 64-byte lens. Coordinates are Z-up metres. Face-local UVs follow the same corner axes as the CPU. The perspective frustum spans 0.1 to 8000 metres in the view direction with a depth32float attachment. |
| [webgpu.mjs](webgpu.mjs) | openGPU owns the presentation context, vertex and camera buffers, textures and WGSL pipeline. Draws reuse allocations until geometry outgrows capacity or the viewport changes. Lighting targets are solved on CPU. The fragment stage samples the original 512 × 512 Stillwater field and 1024 × 192 Rill surface, applies footprint fading, grain, deposits and the Sunwell joint filter. Helper faces retain their supplied colours. |
| [display.mjs](../browser/display.mjs) | Separate WebGPU and 2D canvases allow a lost device to fall back without replacing the world. Compilation or adapter failure selects CPU for the rest of the page lifetime. The overview still uses the original software renderer. |
| [build.mjs](../browser/build.mjs) | Bake the selected Stillwater field from trusted sources for embedding. A standalone checkpoint without Bellwater skips both its mesh generator and geometry masks. The full static distribution and native package retain Bellwater support and its licence. |

The graphics API is available through the package subpaths `@mojulo/world-runtime/render` and `@mojulo/world-runtime/webgpu`. Call draw serially. Passing true as the second argument requests a padded texture copy and an RGB readback. Ordinary draws avoid full image readback. Capped draws can read merit counters. Close the renderer when finished. The field bake runs at export time and increases build time and player size. No new npm dependency is required.

## Verification

```sh
NODE_OPTIONS="--import=$PWD/research/rendering-24a/guard.mjs" node world/render/test.mjs
NODE_OPTIONS="--import=$PWD/research/rendering-24a/guard.mjs" node world/cli.mjs ./quay24 export ./Guarded.html
node world/browser/standalone.test.mjs
node world/verify.mjs
```

The protocol test records WebGPU calls against a test double, checks row alignment and colour conversion with synthetic readback, and triggers a simulated loss. Pass a path to field24576.bin as its first argument for the recovered field. The standalone suite executes the bundled modules and fallback with a DOM adapter.

**Device validation remains open.** In a WebGPU browser select **Compare with CPU**. It compares the submitted frame with the CPU packet without advancing time. Record the error at the initial angle, after looking down, with Ren in view and after reopening the crossing. Inspect silhouettes and texture seams. The renderer uses floating-point hardware clipping and interpolation, so edge equality needs separate evaluation. No measured GPU image agreement, device-loss recovery on hardware or frame-rate claim is implied by the headless checks.
