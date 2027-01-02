# 0101 × Prime 16 · The Inheritance of Knowledge

**The installed PCB can identify every visible tool. It has much less explicit information about how one tool can safely use another's result.** The audit found 632 public inputs across 104 tools, eight field-level handoffs across three tools and zero declared output schemas. A development scan found 97 plausible result fields on 33 tools by comparing implementation and test evidence. Each is a candidate for review.

[Per-tool inventory](records/coverage.csv) · [Catalog replay](records/catalog.csv) · [Conditional checks](records/guards.csv) · [Result evidence](records/field-evidence.csv) · [Transfers](records/transfers.csv) · [Counts](records/summary.json)

## What the package already knows

The reference is the [Prime 15 checkpoint](https://github.com/zombico/mojulo/commit/28fcd6ad66624178ff8c10d56cd00d42e44af574). This research pass leaves the runtime, instructions, receipt text and routing behavior untouched. SQLite is a disposable research index. The counts below cover public tools in the creative profile. They do not measure the percentage of all engine functions or human knowledge represented.

| Source | Observed | What an agent can rely on |
| --- | ---: | --- |
| Registry | 104 purposes, routes and read-only hints | A way to find the installed tool. A hint describes the tool as a whole. |
| Input schemas | 632 top-level inputs on 99 tools, 85 unconditional requirements on 63 | What the public contract declares. Five tools list no inputs. |
| Effective manual | 917 paths including array items, 185 bounded paths on 57 tools | Declared ranges, patterns, constants and choices along direct paths. 34 bounded paths come from supplemental schemas. |
| Detailed instructions | 26 operation entries on Prime World, nine field-to-guide links on two tools | Operation parameters and focused lookups where published. |
| Handoffs | Eight modes on three tools | What to consult, change, preserve, check and hand on. Three saved-work guides lead to two owners. |
| Shipped Markdown | 250 documents linked by explicit identifiers to 48 tools | 73 routing cards, 141 additional entry cards, 33 workflows and three relationship guides. |
| Vocabulary catalogs | 692 reader and card ID pairs from 12 loaders | All have usage wording. 440 name a visible entry, 222 omit it and 30 refer to an unlisted entry. |
| Output schemas | 0 of 104 tools | The public registry leaves return shape unspecified. Eleven documented workflows describe outputs at workflow level. |

The creative, plugin, recall and game-grant inventories respectively yielded 104, 92, 46 and 24 tools. All four matched the live manual. The study cross-checked the visible names, unconditionally required fields, top-level fields, outputs and packs. Only the creative profile was used to collect the detailed study. Visibility must be checked again for each caller before showing guidance.

The document scan enumerated 629 Markdown files and excluded 16 in fixture directories. It found 567 remaining JSON headers. Matching only explicit entry, owner or workflow tool names reached 18 tools beyond the 30 with routing cards. Catalog entries can also come from generated code and overlap these documents. Adding these counts would double-count knowledge. The 30 wardrobe cards with the historical entry `create_figure` still have a [sketch vocabulary reader](../../../control/lib/graph/sketch-vocab/loader.js). A reader can be useful even when the named creator is absent from the public list.

## The most informative mismatch

A creator asking for a wolf might start at `create_character` with `as: "animal"`. The [character implementation](../../../control/lib/mcp/tools/create-character.js) maps that selection to `mint_solid` with `kind: "animal"`. The [generated species card](../../../control/lib/graph/fauna/entries.js) names the latter. The card itself is read through `get_solid_vocab`. A single owner column would collapse three different responsibilities.

We replayed each of the 440 distinct catalog usage strings with a visible entry through Prime 15's existing `dependencies.intent` lookup. Nothing was added to its search vocabulary. No proposed actions ran.

| Catalog subset | Cards | Same first tool | Named tool among alternatives |
| --- | ---: | ---: | ---: |
| Generated animal/* | 226 | 1 | 0 |
| Remaining entries | 214 | 123 | 14 |
| Total | 440 | 124 | 14 |

Of the remaining responses, 244 selected a different tool, 15 offered other choices and 43 deferred. In 197 animal cases the selected character tool delegates to the named solid tool on the animal path. The lookup did not supply that argument automatically. This is an agreement check against authored phrases, which can contain multiple intents and aliases. It cannot establish task completion, model accuracy or the preferred route for a particular user.

## What a build can learn

The installed package has no source test suite. The static pass scanned 3,301 tracked JavaScript tests under control/lib, matching direct named imports in 140 files against the text of installed handlers. It recorded 1,777 direct call sites across 68 tools. These are source observations. No tests were treated as successful calls.

| Signal | Count | Interpretation |
| --- | ---: | --- |
| Direct conditional throws | 327 on 83 handlers | Includes generic validation and state checks. |
| Throws directly naming a public input in the condition | 22 on 10 | Twelve are inside another if branch. Retain those conditions. |
| Literal returned property names | 469 tool and field pairs on 86 | Partial shapes from different branches, including errors and internal fields. |
| Direct expect expressions on result properties | 314 unique pairs on 46 | A test examined the key. Its assertion could expect absence. |
| Intersection of returns and expectations | 116 pairs on 36 | Removing ok and underscore-prefixed fields leaves 97 on 33, including 31 tools without mode handoffs. |
| Values passed into a later call | 33 sites | 23 cross tools across six source and destination pairs. Ten reuse the same tool. Two cross-tool sites expect rejection. |

Three checks illustrate why the index retains provenance.

- **Conditional limits.** The [motion vocabulary](../../../control/lib/mcp/tools/motion.js) requires the effect ID in the vfx branch. Applying that check globally would hide valid requests. The [exhibit handler](../../../control/lib/mcp/tools/create-exhibit.js) rejects id when rooms is supplied.
- **Transport.** An internal telemetry key appears in a returned object and a test. The [transport removes it](../../../control/lib/mcp/telemetry.js) before serialization. A field that survives the static filter still needs a wire-level check.
- **Compatibility.** An [exhibit test](../../../control/lib/mcp/tools/create-exhibit.test.js) expects a mechanics reference to read back and a fission reference to be refused. The [pixel painter test](../../../control/lib/mcp/tools/pixelizer-asset-painter.test.js) expects a mismatched asset to fail placement. A reference alone cannot establish compatibility.

The syntax scan deliberately skips nested functions in handlers. It follows immediate throws, ordinary direct object keys, and direct expect calls or transfers from an earlier awaited const in the same block. Dynamic dispatch, alternate bindings, spreads, helper returns, module mocks, aliases in local data flow and indirect validation can evade or confuse the scan. The recorded handler line is relative to the registered function text. Test paths are relative to control. The 31 other transfer sites are unclassified. The [review queries](queries.sql) retain rejection evidence and distinguish catalog readers from suggested starting tools.

## Recommended next step

Give Prime 17 one narrow task. Preserve the reader, suggested entry, underlying implementation and verified conditions as separate relationships. Use the animal case to test delegation, the exhibit and painter cases to test refusal, and the 97 output candidates to prioritize contract checks. Promote a result field only after observing it in a caller-visible response for the relevant operation. Keep the complete manual available. A fresh-agent trial can then measure whether those relationships reduce explanation cost under the same six-call budget.

## Reproduce

Use Node 24, Python 3 with SQLite JSON support and a matching Prime checkout with control development dependencies. The test scanner uses rolldown/utils, evaluated with Rolldown 1.6.0. Supply a trusted, extracted package with its dependencies and a fresh path for local output. The audit imports the package's own registration code and the twelve catalog readers specified in [snapshot.mjs](snapshot.mjs). New catalog families require a reader mapping.

```sh
bash research/0101/prime-16/audit.sh "$KIT" "$WORK"
diff -r research/0101/prime-16/records "$WORK/records"
node research/0101/prime-01/check.mjs "$KIT"
```

[Protocol](PLAN.md) · [Static checks](candidates.mjs) · [SQLite builder](inventory.py)

The study ran twice with identical exported records. The Prime 15 runtime hashes and the existing registration, profile, grant and no-dispatch checks passed. The archive used for observation had SHA-256 `287382da092b2682822296994146315462b24c2ef5d7920c5c3f8b8daaa7261b`. Generated raw snapshots and study.sqlite stay local. They include source excerpts and broader visibility than a restricted caller may have.
