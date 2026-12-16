---
{
  "id": "smart-clone",
  "name": "Adopt an exported Mojulo game",
  "summary": "Start at @start. Recover a playable project's structure from its files, make one independent edit and verify what survived.",
  "valueHook": "Start from a shipped game in a fresh workspace, even when its design ledger is missing.",
  "version": 1,
  "category": "world-building",
  "tier": "judge",
  "requires": { "protocols": [], "writeTarget": "none" },
  "parameters": [{ "name": "project", "description": "Authorized local copy of a game export or repository and the desired revision." }],
  "mcpTools": { "mojulo": ["get_game_vocab", "design_game", "get_catalyst"] }
}
---

# Adopt an exported game

Work from one snapshot. Keep evidence separate from interpretation. Preserve working files, hand edits, saves and credit. The creator owns future changes and Git merges. Each stage can be read separately.

## @start

Use an authorized local copy. Record origin, commit or file hashes, engine version if known and requested change. Leave upstream untouched. If files are inaccessible, request the export. Inspect data before executing anything. Never run unreviewed build scripts. Read "inventory".

## @inventory

Read recipe/game.json for level refs, gates and shared state. Resolve the affected recipe/<ref>.json inside the copy. Follow only relevant dependencies. Check UI, assets and shell contracts. Missing recipes? Read "partial". Otherwise read "recover".

## @partial

Keep the working original. Inspect available source, embedded manifests and visible behaviour. Mark missing dependencies and unsupported rebuilds. Never substitute a similar starter silently. If an isolated project edit is possible read "edit". Otherwise hand back evidence and name the missing input.

## @recover

Identify the player action, its rule and its visible cue. List observed facts, derived links and unknown intent separately. For a Cosmos interpretation consult gameworld-intent only as needed. Label inferred choices. Never invent a ticket, creator approval or historical reason. Read "baseline".

## @baseline

Capture the current behaviour and hashes. Inspect the project's build instructions and pinned engine. Rebuild in a disposable copy if possible. Compare recipes and hand edits before trusting regeneration. If they differ preserve the shipped version and read "partial". Otherwise read "edit".

## @edit

Locate the owning input. With a real saved book use design_game({ref,readout:"studio"}) and trace known tickets. Otherwise edit project sources. A generated file may be overwritten. Change one relationship. For a shorter scan check rule, gauge, dialogue and delayed reminders. Read "verify".

## @verify

Compare the result with the baseline. Check both the recipe and playable build. Try immediate success, interruption and delay. Verify the next task, shared state and untouched chapters. On a regression isolate the first difference and return to "edit". If blocked report what remains unverified. Read "handoff".

## @handoff

Return the independent copy, provenance, new decisions, owning files, rebuild steps and test evidence. State what cannot be regenerated. Keep the history local. If workspace storage is temporary include a portable handoff. Future upstream changes are ordinary Git work. No automatic sync.
