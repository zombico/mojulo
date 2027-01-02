# 0102 × Understanding 01 · The Inheritance of Understanding

Can a fresh agent find a change, preserve what matters and explain the evidence within six calls? **All four agents saved correct revisions. The combined build cost more context on both tasks.** It gave the simulation agent a stronger explanation of why two protected outputs stayed unchanged. The painting agents both inferred two counts that the combined package could have measured directly.

## What the package can establish

[Prime 17](../../0101/prime-17/README.md) traces effects back to candidate settings on a current world inheritance. [Prime 18](../../0101/prime-18/README.md) tries bounded changes to saved simulations, paintings and journeys. They have different owners and different proofs. A forecast still needs a separate check in play or in the rendered view.

[Co-processor 01](../coprocessor-01/README.md) can confirm that previously retained guidance still applies. That confirmation says nothing about the current save. [02](../coprocessor-02/README.md) traces effects over revisions, including edits later undone. [03](../coprocessor-03/README.md) chooses a sufficient review under a reply budget. A direct difference can be cheaper than a full history.

The [combined operation](../../../control/lib/machine/consequence.mjs) gives a successful proposal a separate review request. It names the target and protected outputs for models. The agent must supply the reference of the **actual new revision**. The original is still available. There is no automatic commit, new public tool or requirement to use the additional review. Existing inspection, preview, guide, manual, recipe and full reads remain available.

## Fresh operators

The base was 0102 Prime at `7fe006c`. The candidate combined Prime through `139ef4f` and Co-processor through `1f1a215` with the review handoff. Both used Node 24 and locally packed 4.0.0-prime.102 code. Each seat had a fresh home, the same task fixture and standard introduction for its interface, and a ceiling of six studio operations including errors and help. The seed was provided before the trial. No operator received a suggested solution. We subsequently tightened wording in the plugin preamble and world binding guide to meet the existing length checks. Neither was used in the measured exchanges. Standard CLI and MCP openings remained byte-identical.

| Task | Build | Calls | Visible tokens | Evidence the operator used |
| --- | --- | ---: | ---: | --- |
| Dispatch via packed MCP | Base | 3 | 2,094 | Edit receipt with first differences |
| Dispatch via packed MCP | Combined | 5 | 3,343 | Goal search, receipt and structural impact |
| Beacon via CLI | Base | 6 | 3,457 | Recipe, preview and edit receipt |
| Beacon via CLI | Combined | 6 | 3,658 | Recipe, receipt and impact |

[Measurements](records.json) include each brief and opening once, JSON-serialized command arguments and each returned text, using o200k_base from gpt-tokenizer 4.1.2. Local paths and reference tokens can vary. Wrapper status lines, provider framing, reasoning and final prose are excluded. These are visible exchange estimates. No reply was clipped. One operator per cell limits inference about typical cost. The two interfaces had different tasks.

- **Dispatch.** Only fee changed, from 3 to 4. Revenue rose from 180 to 240. Its first difference was step 3, from 15 to 20. We reopened both references and replayed all 15 states despite the seven-step reporting interval. Shipped and paper cost matched throughout and ended at 65 and 120. The combined review also established no path from fee to those two outputs within the horizon.
- **Beacon.** Only the beacon moved, 38 pixels right. We reopened each pair, compared recipe fields, counted distinct opaque fill colours in the PNGs and examined every changed pixel. The beacon gained 484 visible pixels, tower and boat each stayed at 484, and zero changes fell outside the two affected rectangles. Both operators correctly disclosed calculating the protected counts from the geometry. That shortcut is unsafe with arbitrary masks or overlap.

## A separate six-call check

The [scripted route](route.py) exercises the same two fixtures through packed MCP. It checks the interface, independently of what the agents discovered. For a beacon, the third request uses the following goal.

```json
{"work":{"from":"REFERENCE","seek":{"target":"visible.beacon","atLeast":400,"keep":["visible.tower","visible.boat"]}}}
```

1. Ask `forward_context` for dependencies by intent to identify the owner.
2. Read `work:{from,seek:{}}` for the live values and scope.
3. Ask the owner for the goal with its protections. Inspect the unsaved proposal.
4. If authorized, send the proposed edit to that owner. Check the returned parent.
5. Substitute the new reference in the proposed review request. Read the resulting evidence.
6. Read `seek:{}` on the new reference and compare the target and protected values. For simulations, use the edit evidence to check intervening steps too.

The [scripted runs](route.json) chose impact for the model and a difference for the painting. The PCB found a valid 22-pixel shift and returned all three layer counts directly. Several edits can satisfy the same goal. A bounded search miss cannot establish impossibility. The next question is whether agents can discover this direct measurement with less reading. Expanding every opening would charge all callers.

## Reproduce

Use two disposable package installations with their runtime dependencies and a separate analysis environment with gpt-tokenizer available. From this directory, run the following commands, supplying absolute package and study directories. Each study folder must be new.

```sh
python -B setup.py "$BASE_PACKAGE" "$BASE_STUDY"
python -B setup.py "$COMBINED_PACKAGE" "$COMBINED_STUDY"
```

For each study use two fresh operators. Give one only `python -B "$STUDY/visit.py" 1` and the other seat 2. Have each read the introduction first, append studio arguments to the same command and stop within six calls. Restrict access to that adapter and request a concise report with the reference and unverified items. Retain logs privately. The verifier asserts the observed successful case and reports token counts. Review operator claims separately.

```sh
node verify.mjs "$BASE_STUDY" "$COMBINED_STUDY"
python -B route.py "$COMBINED_PACKAGE"
```

The [integration tests](../../../control/lib/machine/understanding.test.js) cover selectivity, an undone edit, crop boundaries and journey state. The Prime 18 replay kept all six successful outcomes and the conflicting case. The new review request and instructions added 147–191 serialized bytes to each successful proposal in that replay.
