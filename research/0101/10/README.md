# 0101 × 10 · The Anatomy of Play

[Consolidation plan](../../../docs/4.0/0101.md) · [Kurotani, one exchange](duel/README.md) · Study one commission at a time. Stop when the intended decision and the relevant failure are both understood.

## What belongs to a game

Start with a player decision and its consequence. A parry can change a score whether the effect is sparks, ice or silence. A shoulder plate can hang from a joint without deciding whether the actor's sword connects. Keep those decisions in gameplay rules. If a visible cue is how the player knows *when* to parry, its timing and legibility are gameplay requirements too. Check the information available to the player separately from the score.

For each commission record the intended action, required state, source of truth, optional technique, inputs and observable test. Let the author choose an existing technique, adapt a study or make a new one. Keep the deterministic operation callable on its own. Preserve its input recipe and stable identifiers across revisions. Avoid a second implementation of the same operation. Leave unused tools out of play. Keep image work, judgement and other authoring costs separate from runtime.

| Need | Existing route | What to preserve or check |
| --- | --- | --- |
| Event feedback | [VFX shelf](../../../control/lib/graph/vfx-shelf/orchestration.js) via get_motion_vocab with id effect, then play.cues | The game supplies the event, target and stable keys. Test the same event sequence with effects changed or absent. Check the intended impact separately from secondary timing. |
| A modular knight | [Jigsaw Sand](../../../control/lib/mcp/catalysts/assemble-sand-figure.md) and [local compiler](../../../control/scripts/praetor-sand/README.md) | Keep the plan, reference cells, reusable blocks, pivots and motion. A prepared sheet or packed blocks can be used offline. New art is a separate authoring step. The example actor has no combat authority. |
| A fitted actor's performance | [Direct Sand Performance](../../../control/lib/mcp/catalysts/direct-sand-performance.md) | For an existing fitted hero check identity, reach, travel, gaze and timing. Compare each requested outcome against the available Shrine path before retiring anything. Keep inherited actor refs usable. |
| A supported real-time view | [WebGPU model export](../../../control/lib/mcp/tools/export-model.webgpu.test.js) | Probe export_model with the actual ref, format webgpu and write false. Check supported content and device behaviour at manifestation. A successful probe cannot establish frame rate or appearance. |
| A recorded comparison | [World Runtime instruments](../../../world/INSTRUMENTS.md) | Preserve the input pair, units, assumptions and measurement. Replay before accepting a notebook as evidence. Keep this optional for game design. |
| A reference rebuilt as editable parts | [Reconstruct from Dream](../../../control/lib/mcp/catalysts/reconstruct-from-dream.md) where available | Image creation and decomposition can involve a model. Retain the editable workbench and assembly recipes. Respect the current tool profile. |
| A candidate shot | [Scouting](../../../control/lib/graph/shoot/scout.js) via forge_motion.direct | Check visibility and framing against a subject before committing. Check the shot under player control separately. |

Benevolent Shrine is responsible for supported scene manifestation. Overlap must be resolved per operation. For example, the [WebGPU cast](../../../control/lib/graph/scene/webgpu-cast.js) imports the Jigsaw performance code. A newer way to display a character can still use the older motion implementation. No replacement of fitted acting, assembly or gameplay was established here.

## Checkpoint evidence

The shared guide for CLI and MCP now points to Jigsaw from the character path and to the installed VFX reader from the game path. Try “Make a Jigsaw Knight” or “Add VFX to a parry” with forward_context using intent. Read the supplied catalyst before building. A direction to a local script requires local execution access. Looking up a technique neither creates an actor nor changes a game.

- [Event replay](../../../control/lib/graph/vfx-shelf/playback.test.js) compares a miss, a parry, another miss and another parry with effects off, sparks and ice. Score is checked immediately and after the delayed beats. The effect operation streams differ. Repeat sparks with the same keys and the operations match.
- [Mount replay](mounts.mjs) reads the actual knight recipe. It selects the waist, trunk and both upper arms. Moving the left pivot from 495 to 505 mm keeps the right at 495 mm, preserves the packed data and restores the original on replay. This checks the binding of four mounts. It does not judge the full figure, animation or collision.
- [Guide tests](../../../control/lib/mcp/machine-guide.test.js) exercise the registered manual, read-only requests, an unavailable optional tool and whole-game requests. These are scripted checks. Independent discovery and complete game generation remain untested.

From the repository root with control dependencies installed, run the conceptual checks with Node 24.

```sh
node research/0101/10/mounts.mjs
cd control
npx vitest run lib/mcp/machine-guide.test.js lib/mcp/tools/motion-vfx.test.js lib/graph/vfx-shelf/playback.test.js lib/graph/vfx-shelf/orchestration.test.js --maxWorkers=1
```
