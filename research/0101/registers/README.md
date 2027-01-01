# 0101 × 03A · Creative and mathematical registers

The [watch study](../03/results.json) gave two possible answers to the same question. A creator changes the length of each shift from four to six turns. At turn six, when does Ren return?

## How the same result might sound

**Plain** — “If Bea gets credit for the two turns she’s already worked, Ren comes back at turn ten. If we draw up the new schedule from dawn, he comes back at twelve.”

**Mixed** — “The difference is the clock we use. The first schedule carries over two turns of Bea’s shift. The second recalculates both shifts from dawn. That puts Ren’s return at turn ten or twelve.”

**Mojulo** — “The inherited model keeps Bea’s shift age. Editing the resident world’s Sun recomputes duty from tick zero. The inherited model gives tick ten and the resident gives tick twelve.”

**Creative, game design** — “Those extra moments with Bea could give the harbour a different rhythm. If Ren is the player’s cue to enter the market, I’d make his return easy to spot from across the quay. Let his lantern appear in the archway before the player can see his face.”

**Creative, composition** — “I’d keep Bea still against a busy quay. When she leaves, hold the empty archway for a beat. That gap gives Ren’s entrance somewhere to land.”

The schedule establishes who is present. The lantern, staging and pause are proposed choices. Neither a visual scene nor player behaviour was observed in the headless study.

**Math, result** — “Let T be Ren’s return turn. Crediting Bea’s elapsed time gives T = 6 + (6 − 2) = 10. Recalculating both shifts from dawn gives T = 2 × 6 = 12.”

**Math, method** — “Let t be the edit turn, a the number of turns Bea has already worked and L the new shift length. If she keeps that credit and 0 ≤ a < L, she has L − a turns left. Ren returns at T = t + L − a. With t = 6, a = 2 and L = 6, that gives turn 10. Starting the new schedule at dawn puts Ren on the first shift and Bea on the second. Here t = L, so Bea has just started. Ren returns at 2L = 12. Both schedules predict Bea at the edit. The first observation that distinguishes them is turn 10.”

**Math, evidence** — “Let W(t) identify the person on watch. For the tested change, the two rules agree on W(t) for t ∈ {6, 7, 8, 9}. At t = 10 the first predicts Ren and the second predicts Bea. The resident reported Bea. This one counterexample rules out equivalence of the rules. It does not establish that one rule suits every schedule.”

These are authored examples. The register guides the host agent's explanation. No equation solver or proof checker is invoked.

## Selection

Choose `register:"creative"` for composition, rhythm, visual hierarchy and the consequences of design decisions. Start with the player’s or audience’s experience. Mention physical constraints and measurements when the question or a practical limit depends on them. Choose `register:"math"` for notation, quantities and the scope of a claim. A stored `vocabulary_register` of `creative` or `math` is available through the existing operator preference flow on explicit request. The default remains `mixed`. A job title cannot opt someone in. An explicit call setting takes priority. Without one, a request for plain language or no equations suspends a saved math setting for that response. Other saved preferences still take precedence over wording cues.

- `forward_context({"path":"scene","register":"creative"})` focuses on composition, light and silhouettes. The tools and operations remain the same.
- `get_register_kit({"register":"creative","depth":"method","context":"For a player"})` asks for one change, what to preserve and how to judge its effect.
- `forward_context({"path":"simulation","register":"math","disclosure":"terse"})` gives the usual instructions with a short mathematical reply cue.
- `get_register_kit({"register":"math","depth":"method","context":"Staffing a shift"})` asks for assumptions, a derivation and a boundary check.
- `get_register_kit({"register":"math"})` includes the mathematical guide and a worked queue example in the full glossary.
- `get_register_kit({"context":"For a researcher, in plain English"})` keeps the explanation accessible. Use `register:"plain"` to override any saved vocabulary explicitly.

“In creative terms” and “focus on the composition” can select creative guidance. Explicit English phrases such as “show the math” and “derive the equation” can select notation when no vocabulary is set. Use the explicit field for other languages or ambiguous cues. Register does not change tool permissions, simulation inputs, evidence standards or creator approval. Only a request for `depth:"core"` opens the underlying account.
