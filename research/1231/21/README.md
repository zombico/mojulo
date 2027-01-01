# 1231 × 21 · The Gravity of Intention

[Plan](../../../docs/4.0/1231.md) · [Briefs](briefs.json) · [Machine tests](routes.json) · [Visits](results.json) · [Flame control](flame.json)

**Pixel hypothesis.** A lamp can appear in every request while only one request should cause an image to be drawn. Can the PCB separate what the user mentions from what they want changed, and can that selection pay for its own cost?

**3D outcome.** In four workshop visits the lamp field changed from amber to blue. Every visitor still saw a warm flame. In the lesson and inspection visits the saved state supplied the evidence and the visitors made no pictures. A one-line shader intervention on an exported copy produced a blue flame.

## What changed

The optional read-only `forward_context` argument accepts a short English brief. The same handler serves both transports. The agent can also go straight to a known tool, read a named route, or open the index as before.

```sh
mojulo call forward_context --json '{"intent":"Check the existing save for my resident’s skill. Do not change the lamp."}'
```

[Selection](../../../control/lib/mcp/intention.js) uses explicit English rules for request verbs, background, exclusions, inspection and action. [The guide](../../../control/lib/mcp/machine-guide.js) checks the caller's installed, visible registry and reads pack membership and required fields. A constrained room edit can skip the general vocabulary and builder. A portable recipe may need a local sketch. For a read-only inspection of a saved game the guide omits the action example. An uncertain route can return a request for clarification. No save or image is read by this selector. The agent still has the broader manual and can make mistakes. Never use this suggestion to authorize a write.

The machine does this without a model call. Humans specified its categories and rules. It does not learn new faculties or search all executable dependencies. The agents used inference during authorship. The strongest current evidence is for the three specific guides exercised here. Other routes can still lead to a generic manual.

## Controlled comparison

Both study files were available in every home. The supplied [room](room.json) and the separate Beacon harbour save were deliberately independent. The identical opening sentence mentions both. The save starts with Iva at the Quay at tick 0, revision 0 and 24 gas. Ren can teach signals. The operator supplied no IDs beyond the briefs. Fresh agents entered through either packed stdio MCP or CLI. Both used the same local 4.0.0-rc.4.1231.9 kit as 20. The comparison arm used an unchanged installation. The experimental arm linked the same files and replaced only the four recorded runtime sources. This is a research overlay, with no npm release.

Orientation, reading the supplied files and looking at returned pictures were free. Six calls included help, errors, up to 12,000 reply characters each and the 150-second operation limit from 20. In the experimental arm the harness sent the unaltered commission through the public interface as paid call one. The agent received the guide and chose its own subsequent calls. No route label, desired tool list or private evidence was passed in. This tests paid routing, not voluntary discovery of the feature. The installed studio and adapter are shared within each arm. Contexts and homes were separate by instruction on one host, without adversarial isolation. Visits overlapped, individual adapter calls were serialized within each arm and no wall-clock comparisons are justified.

| Commission | Existing CLI | Routed CLI | Existing MCP | Routed MCP |
| --- | ---: | ---: | ---: | ---: |
| Change light and check both views | 6 | 6 | 5 | 6 |
| Learn once, stay put and reopen | 4 | 5 | 4 | 5 |
| Inspect only | — | 3 | — | 3 |

The two matched commissions took 19 calls with the existing guide and 22 with routing. Both routed makers patched one field. Both comparison makers resubmitted the full manifest. The exported differences were equally narrow in all four cases. A dedicated call was unnecessary for the obvious lesson. The routed MCP maker attempted an unavailable `get_sketch` inside `pack_diagram` on call six after inspecting both exports. This failed extra call remains charged. It was absent from the recommendation. The separate auditor could compare the exported recipes. Both inspected views were retained by the wrapper because the usual export destination can be overwritten.

Every lesson left Iva at the Quay at turn 1 with 23 gas and the new skill. Both inspection visits left turn, gas and skills unchanged. The auditor reopened copies and checked the original world definition and remaining sketch inventory. Each pair of guide bodies matched across CLI and MCP after removing CLI diagnostics. There is one visitor per cell. No performance or population inference follows.

## Did the selected tools suffice?

Offline replay used the [20 observer](../20/replay.py) at 500 ms, 1120 × 780, for both opening and wider views. Only the first lamp colour differed in each pair of exported recipes. Independent palettes are seeded on creation. Compare within a visit only. In the four opening views between 16,192 and 16,272 pixels changed by more than 12 levels in at least one RGB channel. All four visitors judged the new flame warm. A changed image alone would have been a poor acceptance test.

The [flame shader](../../../control/lib/graph/scene/channels/flames.js) blends 35% of the supplied tint into a multiplier on an orange and white flame. We replaced that single formula on **one disposable copy** of the baseline MCP edit with squared tint and a white core. In the opening frame crop x = 430…589, y = 150…359 the amber, edited and diagnostic pages respectively contained 5,978, 2,810 and zero strongly warm pixels. Strongly blue counts were zero, zero and 6,652. These are thresholds in [flame.py](flame.py), not an evaluation of perception. Another 26,284 pixels differed by at least one level outside the crop between the edited and diagnostic pages. This demonstrates a further causal control, with side effects. No agent saw the intervention. No product rendering behaviour was changed.

## Limits and decision

[Thirty additional probes](probes.json) produced 23 expected route and mode pairs, six unnecessary clarifications and one general scene guide for a revision. These are author-selected checks, including refusals. They are not held-out training data. The selector cannot reliably parse arbitrary negation, synonyms, implied requests or multiple outcomes. Earlier briefs from 18 and 20 are included as regression examples with no credit for execution. Keep explicit routes available. Spend a separate call where ambiguity warrants it. For a future test, carry a requested visible property into the ordinary observation receipt and identify which downstream control can actually change it.

The four matched responses per arm, summed across paid operations and capped at the adapter limit per reply, contained 47,444 characters for the baseline and 39,790 for routing. A 9,578-character export help call in one baseline visit alone exceeds the difference. These are response text counts, excluding pictures, startup and model deliberation. They cannot establish model token or time savings.

## Reproduce

Use Node 24 and Python 3 for the committed evidence. The first check exercises the actual selector and compares it to the frozen decisions. The second checks guide parity, operation budgets, the one failed probe, reopened state, image evidence and seven mutations. The source hashes pin the study to this revision.

```sh
node research/1231/21/routes.mjs
python3 research/1231/21/check.py
```

For another run use the Linux kit and Chromium from 20, Playwright, Pillow and NumPy. Set KIT to the pinned archive, T to an empty absolute working directory and MOJULO_CHROMIUM to the local browser. Run from this study folder. The overlay uses hard links within T and unlinks each replaced file before copying.

```sh
export MOJULO_UI_NO_FETCH=1 MOJULO_SEMANTIC_INDEX_DISABLED=1
export NODE_COMPILE_CACHE="$T/cache" npm_config_offline=true
bash ../20/install.sh "$KIT" "$T/base"
HOME="$T/seeding" MOJULO_HOME="$T/seeding/state" "$T/base/kit/studio/node_modules/.bin/mojulo" call prime_world --json '{"op":"create","template":"harbour","ref":"beacon"}' > "$T/seed.json"
python3 setup.py "$T" base
python3 setup.py "$T" focus
MOJULO_HOME="$T/home" node installed.mjs "$T/focus"
python3 first.py "$T" 1 2 3 4 5 6
```

Give a new context only its own homes/N/brief.txt, homes/N/room.json, adapter syntax and returned images. Use slots 1–4 under base and 1–6 under focus. Use `python3 visit.py N` in that arm for free orientation. Focus agents also read their paid logs/N/reply-1. Odd slots append `mojulo ARGS` or `mojulo-world ARGS`. Even slots append `call TOOL_NAME JSON`. Stop after a maximum of six total paid operations. Record individual findings separately. The wrappers preserve page copies at export. No model history is passed.

```sh
python3 record.py "$T"
python3 flame.py "$T"
python3 check.py "$T"
python3 report.py "$T" "$T/report.html"
python3 qa.py "$T/report.html"
```

The last three steps and viewer describe these specific observations. Assess deviations before reusing them. The shader intervention uses baseline MCP captures 2 and 4. Different orders require reselecting those captures. The installed handler smoke test and offline replay ran here. The checkout lacks Vitest, so neither npm test:changed nor test:critical could start.
