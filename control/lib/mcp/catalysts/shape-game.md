---
{
  "id": "shape-game",
  "name": "Shape a game concept with the Cosmos Cube",
  "summary": "Start at @start. Turn an open game idea into a playable promise and test the interaction that makes it distinctive.",
  "valueHook": "Catch a convincing pitch whose rules leave a player out.",
  "version": 1,
  "category": "world-building",
  "tier": "judge",
  "requires": { "protocols": [], "writeTarget": "none" },
  "parameters": [{ "name": "intent", "description": "What the player should experience and what the creator wants preserved." }],
  "mcpTools": { "mojulo": ["design_game", "get_game_vocab", "get_catalyst"] }
}
---

# Shape a game

Keep one sentence about play in view through every pass. Track what the creator supplied, what you inferred, what you tried and what the player could actually do. Read one named stage at a time.

## @start

Name the player's action, the choice it creates and a consequence they can see. Keep one signature detail from the creator. Resume design_game({ref,readout:"studio"}) or use {world:{name}} for intake. stored:false gives no ref. Follow producer questions. Read "cube" when the premise is clear.

## @cube

Read get_game_vocab({id:"gameworld-intent"}). Choose the closest intent.from. Read its genre card only if needed. Compare reality, space, power, soul, mind and time with the promise. Keep useful defaults. Pick the smallest intent.cube override that changes a player's decision. Read "resonance".

## @resonance

For a saved book read design_game({ref,chapter:"intent"}). intent.latent lists nearby combinations missing settings in one facet. Check the current values before changing them. For one shared screen read "co-op-screen", for sneaking "watched-sneak", for companions "escorting-party". Otherwise read "combine". An empty list proves nothing about play.

## @co-op-screen

Check soul.seats=two|four, soul.frame=follow-all and space.camera=side|top-down together. Supply a hero and compatible level. On a side view use trails without climbs or buildings. Check each player has a controllable ally. Spread apart, rejoin and swap who completes the objective. Shared framing alone says nothing about shared credit. Read "combine".

## @watched-sneak

Check mind.perception=sight|memory and power.mechanics=unseen together. Preserve other mechanics. Look for both a watcher and the unseen rule in the same level. Try a hidden route and then deliberately cross the sightline. Compare the goal result. For memory, break sight and test what persists. Read "combine".

## @escorting-party

Check soul.party=party and mind.motivation=escort together. Inspect existing companions first. A party can already have followers. Check the escort names a present target. An empty co-op seat may also follow. Verify the intended companion joins, follows through a turn and survives a transition as designed. Read "combine".

## @combine

Test two choices together. If couriers split up but share a bag, can either earn a stamp? What brings them back together? Contrast a solo round. Invent an equivalent test for this game. Name a failure that would expose a hollow feature. Keep the strongest combination. Read "book".

## @book

For a new draft use game-studio stage "book" to store the first playable setting and its intent. Keep the returned ref. On an existing ref inspect design_game({ref,chapter:"intent"}) before patching. Preserve authored exceptions. Read "commission" to develop a consequential choice or "prove" to test one already built.

## @commission

Read get_game_vocab({id:"gameworld-ledger"}). Resume reqs.current first. For new work send design_game({ref,ask:{intent},req:{unit:"intent"}}) with your short interpretation, never a transcript. Use the issued unit even if a prerequisite came first. Read "seat".

## @seat

Read the current chapter. Follow req.does. Start an unstarted req via design_game({ref,req:{id,start:true}}). Read the issued brief with {ref,chapter:unit,as:"r1.j1"} using real IDs. Work one seat at a time. Authors report only their pages and decisions with because. Read "review".

## @review

At a level probe use create-level stage "build". Check req.receipt. For missing evidence return to "seat". A received proposal still needs creator review. Never invent approval. Keep a pending draft separate from the accepted game. For an authorized new build use create-level stage "start". For a built level use "walk" there. Return to "prove".

## @prove

Play the signature interaction twice, reversing roles or action order. Compare the visible outcome and the stored change. If only the lead courier earns a stamp, isolate that rule before more styling. Revisit "combine" when the premise fails. Otherwise record the evidence, ticket and unresolved decisions for the creator.
