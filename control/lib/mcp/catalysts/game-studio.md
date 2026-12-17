---
{
  "id": "game-studio",
  "name": "Design a playable game in one editable book",
  "summary": "Read one stage at a time with get_catalyst({id:'game-studio',stage:'start'}).",
  "valueHook": "Keep creative choices, playable rules and revisions together across sessions.",
  "version": 4,
  "category": "world-building",
  "tier": "design",
  "requires": { "protocols": [], "writeTarget": "none" },
  "parameters": [{ "name": "intent", "description": "The player's experience in the creator's words." }],
  "mcpTools": { "mojulo": ["design_game", "get_game_vocab", "export_game", "get_catalyst"] }
}
---

# Game studio

Adapt each stage to the brief. Retrieve one stage by name or read the complete method here.

## @start

Use get_catalyst({id,stage:"start"}) for one deeper loop. Exported project? smart-clone. Book with art reference? Read "reference" here. New game concept? shape-game. Level in a book? create-level. Otherwise resume design_game({ref,readout:"studio"}) or use {world:{name}} for intake. stored:false gives no ref. Respect review. Read "book" next.

## @book

Write world:{id,name,brief,levels} with a short lowercase id. Keep its ref. Add loop:{moment,encounter,reward,session}, camera, characters, feel and mainQuest as needed. Read one get_game_vocab card at a time, starting with gameworld-guide if unsure. Edit via {ref,patch:[{op:"set",path:"/camera",value:"top-down"}]}. For parcel rounds read "delivery". Otherwise read "build".

## @delivery

On one compact level use glyphs:{rows,key,tile:24}. # path, . land, ~ water. Put each building letter once beside a connected path. Example key:{H:{use:"house"},S:{use:"shop"}}. Beside glyphs write goal:{deliver:{stops:{home:"H",shop:"S"},before:"dusk"}}. No deadline? Omit before. Keep dial with clock:true. Include "deliver parcels" in loop.moment. Check bound and guided. Read "build".

## @build

Read design_game({ref,readout:"studio"}). Fix blockers in this book. Inspect chapter:"build" for detail, chapter:"level:<id>" for a map. Respect reviews and hand edits. Check page cost. Run {ref,run:true,readout:"studio"} and resume pending work on that ref. Read "play" when the game is current.

## @play

For melee, check stance and planted feet before dressing the rig. Run `design_game({rehearse:{study:"temple",temple:{discipline:"hands",student:"Duelist"}}})`. Replace the inner temple recipe with `{weapon:"axe"}` to inspect the working surface or `{rail:"ebon-spirits"}` for a timed three-cut string against a stationary target. Review misses and recovery before changing the game feel. This study uses practice rigs and leaves the campaign untouched.

Play the current game from its shell. For requested exports use export_game({ref:gameRef}). Test movement, visible cues, the defining action, a repeat, victory and failure. Distinguish checks from human judgment. Patch the book, rerun and retest. Return the playable result and book ref. On failure keep the draft and name the gap.

## @reference

Read design_game({ref,readout:"studio"}) then design_game({ref,chapter:"level:<id>"}). Keep the original recipe and frame. Compare the image and frame. Name what must stay fixed. For glyphs read get_catalyst({id:"game-studio",stage:"paint"}). Glyph map details live on gameworld-world. For other levels use their chapter cards. External art needs an invitation.

## @paint

design_game({ref,patch:[{op:"set",path:"/levels/<id>/glyphs/paint",value:{grass:"#669944"}}],run:true,readout:"changed"}). Merge prior colors. Hex keys ground grass path rock bark wall roof cloud ridge horizon zenith haze lanterns (straight lanes), foliage and leaves (up to six colors each). Keep grid, kit, seed and rules. Wait for build before export. Read "compare".

## @compare

Export the current gameRef after build. Check the exported recipe, controls, stops, timing and win rules. Compare the same camera and moment against baseline and target. For a visible mismatch read "gap". Verify regeneration from the book. Share the actual frame, book ref and unresolved differences for creator review.

## @gap

Pick the largest visible gap. For color revisit "paint". For layout read get_game_vocab({id:"gameworld-world"}) only if changes are allowed. For light or weather check the level chapter's cards for a matching kit before loading one. Never borrow settings from another kit. If unsupported, name the missing effect. Otherwise patch one thing and compare again.
