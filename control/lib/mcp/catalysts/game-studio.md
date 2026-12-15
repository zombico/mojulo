---
{
  "id": "game-studio",
  "name": "Design a playable game in one editable book",
  "summary": "Read one stage at a time with get_catalyst({id:'game-studio',stage:'start'}).",
  "valueHook": "Keep creative choices, playable rules and revisions together across sessions.",
  "version": 2,
  "category": "world-building",
  "tier": "design",
  "requires": { "protocols": [], "writeTarget": "none" },
  "parameters": [{ "name": "intent", "description": "The player's experience in the creator's words." }],
  "mcpTools": { "mojulo": ["design_game", "get_game_vocab", "export_game"] }
}
---

# Game studio

Adapt each stage to the brief. Retrieve one stage by name or read the complete method here.

## @start

Use design_game with readout:"studio". Art edit from an image? Read "reference". Existing book? Resume with {ref}. Otherwise send {world:{name}} for intake. stored:false gives no ref. Keep the player's action, goal and mood. Respect producer questions and review. Never invent answers or approval. With a clear draft request, choose reversible details. Read stage "book" next.

## @book

Write world:{id,name,brief,levels} with a short lowercase id. Keep its ref. Add loop:{moment,encounter,reward,session}, camera, characters, feel and mainQuest as needed. Read one get_game_vocab card at a time, starting with gameworld-guide if unsure. Edit via {ref,patch:[{op:"set",path:"/camera",value:"top-down"}]}. For parcel rounds read "delivery". Otherwise read "build".

## @delivery

On one compact level use glyphs:{rows,key,tile:24}. # path, . land, ~ water. Put each building letter once beside a connected path. Example key:{H:{use:"house"},S:{use:"shop"}}. Beside glyphs write goal:{deliver:{stops:{home:"H",shop:"S"},before:"dusk"}}. No deadline? Omit before. Keep dial with clock:true. Include "deliver parcels" in loop.moment. Check bound and guided. Read "build".

## @build

Read design_game({ref,readout:"studio"}). Fix blockers in this book. Inspect chapter:"build" for detail, chapter:"level:<id>" for a map. Respect reviews and hand edits. Check page cost. Run {ref,run:true,readout:"studio"} and resume pending work on that ref. Read "play" when the game is current.

## @play

Play the current game from its shell. For requested exports use export_game({ref:gameRef}). Test movement, visible cues, the defining action, a repeat, victory and failure. Distinguish checks from human judgment. Patch the book, rerun and retest. Return the playable result and book ref. On failure keep the draft and name the gap.

## @reference

Open design_game({ref,readout:"studio"}) and chapter:"level:<id>". Inspect the supplied reference and the actual frame. If invited, an external image artist can supply a target. Name visible differences and what must stay fixed. Keep a baseline recipe and view. For a painted glyph map read "paint". For other levels check their vocabulary before editing.

## @paint

Patch /levels/<id>/glyphs/paint on the same ref. Use #rrggbb for ground, grass, path, rock, bark, foliage, wall, roof, cloud, ridge, horizon, zenith, haze, lanterns or leaves. Foliage and leaves accept up to six colors each. Lanterns hang over straight lanes, leaves drift. Keep the kit, grid, seed and rules. Merge existing colors. Run, then read "compare".

## @compare

Compare the same camera and moment in the rebuilt game with the baseline and target. Check door positions, controls, timing and win conditions. Verify another session can regenerate the edit from the book. Report mismatches. Keep any further pass focused on the largest visible gap. Share the actual render and book ref. Leave final approval to the creator.
