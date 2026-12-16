---
{
  "id": "create-level",
  "name": "Create and rehearse a playable level",
  "summary": "Start at @start. Build one level around a readable route, a consequential choice and a tested finish.",
  "valueHook": "See whether a player can find, understand and finish the level before investing in detail.",
  "version": 1,
  "category": "world-building",
  "tier": "judge",
  "requires": { "protocols": [], "writeTarget": "none" },
  "parameters": [{ "name": "level", "description": "Game book ref and intended level, or the opening beat of a new game." }],
  "mcpTools": { "mojulo": ["design_game", "get_game_vocab", "get_catalyst", "export_game"] }
}
---

# Create a level

Judge each pass from the player's camera. Preserve the game book, accepted neighbours, controls and hand edits. Keep a short record of the level ref, route, failed check and last good build. Read one stage at a time.

## @start

No book yet? Use game-studio stage "book" first. Read design_game({ref,readout:"studio"}). Identify the exact level ID and its incoming and outgoing state. Resolve ambiguous targets before writing. Name the first thing players see, what they try and how they know it worked. Read "route".

## @route

Sketch the shortest route from spawn to the first decision and finish. Give each turn one landmark visible from the approach. Offer a meaningful alternative when appropriate. A shortcut should save travel without bypassing a required action. Inspect {ref,chapter:"level:<id>"} for an existing level. Read "author".

## @author

Read only the chapter's relevant kit card. For a new level follow gameworld-world and preserve existing keys. Use game-studio "delivery" for a parcel map. For studio jobs read gameworld-ledger and request {ref,ask:{intent},req:{unit:"level:<id>"}} with inferred intent. Follow reqs.current and shape-game "seat". Read "build" when ready.

## @build

For an active level req run design_game({ref,chapter:"level:<id>",run:true}) when its brief permits. Follow req.does and use {ref,req:{id,probe:true}} at probe. Review the receipt with the creator. For a normal book use game-studio "build". Check the build belongs to this level and revision. Read "walk".

## @walk

Start from the shell without debug aids. Can you find the first move, approach each required target, recover from a wrong turn and finish? Compare the shortcut with the long route. Record any obstruction and the first confusing cue. If blocked read "repair". Otherwise read "consequence".

## @consequence

Repeat a reward, leave midway, reload and finish. Check the intended save rules. Try a loss or retry if supported. Check the next level opens only when expected and a new run starts cleanly. Separate simulated events from travel and human judgment. Failures go to "repair", success to "finish".

## @repair

Identify one cause. A hidden landmark needs a sightline check. A visible unreachable target needs a collision check. A reachable silent target needs an event check. Patch only the owning page with the ticket and preserve the baseline. Return to "build". Stop with the reproducer if the same failure persists.

## @finish

Add detail where it helps the player read the action. Check the same camera before and after. Rebuild and repeat "walk" after edits. For an export use export_game({ref:gameRef}) on the current game. Hand off the book ref, level ID, route, result and any checks still needing a person.
