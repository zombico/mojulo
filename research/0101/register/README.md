# 0101 × 01A · Explaining the same world

**Start where the person is.** A teacher, a warehouse lead and a programmer can ask about the same queue. The facts of the queue belong to the model. The way to explain them belongs to the conversation.

This follows [One Machine, Many Manifestations](../01/README.md). It extends the existing drawers and the two register settings before the fresh-agent study in phase 02.

## What the person might hear

In the [four-job example](../../../docs/4.0/CONCEPT-WORLDS.md), no new work arrives. The following are illustrative replies written for this example.

| Question or context | Possible answer |
| --- | --- |
| “I manage the shift. How much time do we save?” | With these four jobs and no new arrivals, finishing two per turn clears the backlog two turns sooner. We need the length of a turn to convert that to minutes. |
| “I’m teaching this. Why does that happen?” | Put four counters on the left. Move two across each turn. After two turns they’re all on the right. Moving one at a time takes four turns. Either way you still have four counters. |
| “I’m debugging the last partial turn.” | Complete the smaller of the remaining count and the capacity. With capacity three, four waiting becomes one, then zero. Check that waiting plus completed stays four. |
| “How does this look to the player?” | The markers are beside the player. Facing the exit looks the same at both rates. Turn toward the markers to see what changed. |
| “Take me down to first principles.” | The queue is already a world of states and rules. We can answer the timing question before drawing anything. Making those counts visible requires a choice of representation, a legal placement and a viewpoint. |

No conversation needs to pass through these answers in order.

## How to use it

When the request is clear, answer directly. The agent can use the current conversation without a new call. Use the shortest description that conveys the point of view. Leave names and personal details out.

- **Already choosing a tool?** Use `forward_context({"intent":"Simulate a queue without graphics.","context":"Warehouse operations, in plain terms, briefly"})`. Only the intention chooses the route. The same context field works with an explicit path.
- **Already know the tool?** Use `get_register_kit({"context":"For my class","depth":"reason"})` if a short explanation guide helps. Use `result`, `reason` or `method` to choose a stopping point.
- **Asked to go all the way down?** Use `get_register_kit({"depth":"core","register":"plain"})`. The core account is defined once in [explanation.js](../../../control/lib/mcp/explanation.js). Asking for technical language, a long explanation or a machine map never opens it automatically.
- **Need a definition or refusal explained?** The original `get_register_kit({})` glossary and refusal guide remain available. The machine map remains under `forward_context({"path":"pcb"})`.

Vocabulary (`plain`, `mixed`, `mojulo` and the later [creative and math registers](../registers/README.md)) and narration (`terse`, `reflective`, `pedagogical`) resolve independently. Each uses the explicit argument, then its saved operator setting, then a recognizable wording request, then its existing default. The agent can override an old preference for one answer without changing the saved setting. Depth is independent. Only an explicit `depth:"core"` on the register kit opens the foundational explanation.

## Boundaries and checks

The helper uses bounded English cues for common contexts. Unfamiliar or conflicting cues fall back to the task or the person's own example. It cannot infer someone's expertise or read a conversation the host has not supplied. It returns guidance for the agent. The agent still writes the actual explanation. It neither updates the operator profile nor copies the supplied context into the response. Existing host and tool logging practices still apply.

[The paired test](compare.py) uses the [six-call adapter](../../1228f/loop/visit.py). Each transport asks about the same queue twice, asks for a player's explanation, requests a brief technical result, opens the core in everyday words, then supplies an unfamiliar context. It compares the complete replies and checks that guidance changes while the underlying tool instructions stay the same. These are scripted checks. They do not measure comprehension or prove that an agent will always choose an effective explanation.

To replay, run `python research/0101/register/stage.py <01-kit-directory> <new-directory>` on one filesystem. From that new directory run Python on this directory's `compare.py` using its absolute path. Use `--replay` only with both recorded logs. For the original 01 operations, use its [comparison](../01/compare.py) with a separate fresh kit.

## Checkpoint evidence

[Six calls on each transport](results.json) gave identical replies. Only call five requested and received the core account. The sixth returned to ordinary language guidance. The installed checks covered 15 manual paths and the earlier creative study and render checks passed. The 11 targeted suites passed all 203 tests with the native Node loader. The first run caught a description that failed the studio default wording check. Restoring that wording preserved the existing test. The transport comparison preceded the final tool-index and description edits. The installed checks and targeted suites used the corrected sources.
