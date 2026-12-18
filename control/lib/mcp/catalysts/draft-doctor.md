---
{
  "id": "draft-doctor",
  "name": "Write scenes from what is known about each character, one block at a time",
  "summary": "Read one stage at a time with get_catalyst({id:'draft-doctor',stage:'start'}).",
  "valueHook": "Turn loose ideas into scenes whose lines sound like the people saying them, with as much of the writing kept in your hands as you want.",
  "version": 1,
  "category": "world-building",
  "tier": "judge",
  "requires": { "protocols": [], "writeTarget": "none" },
  "parameters": [{ "name": "intent", "description": "The scenes wanted, who is in them and how much of the writing the person keeps." }],
  "mcpTools": { "mojulo": ["forge_motion", "design_game", "get_motion_vocab", "get_game_vocab", "get_play_vocab", "get_catalyst"] }
}
---

# Draft doctor

Know the people, say what each scene does, then write its lines, then join the scenes. Retrieve one stage by name or read the complete method here.

## @start

Keep four things apart: who the people are, what each scene does, its lines, how scenes join. Lines come third. For a cutscene or a film follow every stage. For a talk scene in a level read 'game' after 'sheet'. Lines the person wrote stay as written. Read 'control'.

## @control

Ask the person once how much of the writing they keep. notes: they give notes and see the board. beats: they agree each scene's in, turn and out before its lines. words: the lines are theirs and you only brief. That is the order's control. Unsure? notes. Beats they hand you as settled are agreed already. Read 'sheet'.

## @sheet

Give each speaker a sheet of loose points, more than a scene shows: who they are, never what happens. The person's material first (basis stated: their words, never rewritten). Then your readings (inferred): a want, two ways of speaking (kind want, speech), habits, a fear. Invent no history for a character that is theirs: a short sheet is fine. Shape: film-studio card. Read 'collapse'.

## @collapse

Turn the ideas into events, a scene each. The person's own beats stay whole in an event's notes. Give each a block: in (true as it opens), turn (the one thing that changes), out (true as it closes), each up to 240 letters. One turn a scene. A scene of theirs with two stays one: block the turn its lines serve and say so. Each out is the next in. Their limit: block.seconds or block.lines. Read 'shows'.

## @shows

Add block.shows: {<who>:[n]}, the sheet points this scene is made of, n counted from 1 on that sheet: what its turn reveals, uses or hides behind. They are always in the brief. A secret is shown only where a block names it. The doctor adds a want, ways of speaking and a few more on the dice. A scene already written is an event with its script: never rewritten, it gives the next its before. Read 'order'.

## @order

Send forge_motion({film:{order:{cast,places,events,control,seconds}}}). cast.<who> is a ref or {persona|hero,sheet}. An event: {id,notes,block,who?,place?}. seconds is the whole film's time, shared among scenes; block.weight leans a share. No dramaturgy yet: it directs unwritten events silent, unbriefed. Keep the ref. Choose the camera before the words: patch /camera (styles: film-studio card). Read 'doctor'.

## @doctor

Read forge_motion({film:{ref}}). The first unwritten advice carries doctor, one scene's brief; later ones say what their block waits on. Follow doctor.step. write: say the open parts of the block, then the lines, under doctor.budget if it has one. settle: get the person's yes on the block first. theirs: hand them the brief. Patch as doctor.try says. Read 'lines'.

## @lines

Write to doctor.camera.writes: it says if a line takes a face, NAME (emotion):, and camera.faces lists those words. Named shows points are the scene's matter, the rest colour. A missing point: name it in block.shows, read again. Nobody says how they feel. Let two wants collide. Few lines, short. A speech point shapes how they talk: never a catchphrase. Reread for the next scene. Read 'suture'.

## @suture

When every event is written, read forge_motion({film:{ref,read:'scripts'}}): every script in order, and the sheets. Mend only the joins: the last lines of a scene and the first of the next. Each out must be seen or heard before the next in relies on it. Cut a line that repeats the scene before. Leave agreed blocks and stated lines alone. Read 'scenes'.

## @scenes

Join the scenes to what surrounds them. Film: edit.order; now that every event is written, patch /order/dramaturgy and each event's moment (opens, resolves) so a question raised is answered. Game: the flow's cinematic step for the film, and the flags a story moment sets and a later one reads (gameworld-story card). Read 'read'.

## @game

A talk scene in a level is a story moment (gameworld-story card). Sheets: characters.hero.sheet, characters.cast.<id>.sheet. Give the moment notes and no beats and read design_game: story.write holds its brief, with block and control as a film's. Its joins are flags, what it waits on and what it sets. The words are beats: [{ script }]; what the player decides is a choice between two scripts. Read 'lines'.

## @read

Run forge_motion({film:{ref,run:'storyboard'}}) and give the person the book. They read the scripts and approve each board. You never do. For a scene sent back change its block first, then its lines. A point they correct becomes stated. Hand back with {ref,deliver:true} when the order is ready.
