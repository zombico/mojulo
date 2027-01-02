// Shared orientation for CLI and MCP. The PCB describes responsibilities.
// Only the selected route is expanded, using the current caller's tools.
import { creativeStarts, continuation } from './creative-starts.js';
import { starts } from './starts.js';
import { discernIntent } from './intention.js';

export const MACHINE_INTRO = `Mojulo is a 3D creative studio for your agent. Start with the user's goal and familiar words. Give the result first. Explain causes or machinery when asked. Use get_register_kit({context}) for a tailored reply.`;

export const MACHINE_MAP = `**Virtual PCB · how work travels**
A simulation yields a trace. For a view, Sky sets the intended appearance. Save a design as a recipe or use Prime World for a resident and its history. Earth resolves physical consequences. The World Tree holds the world revision. INDRA indexes dependencies and Bifrost routes changes where connected. Benevolent Shrine builds supported scenes. The Virtual GPU draws a view. These are responsibilities, not tool names.
Check the requested outcome. Design, action and appearance need separate evidence.`;

const paths = {
  ...Object.fromEntries(Object.entries(creativeStarts).map(([id, [entry, title, guide]]) => [id, {
    title: title + ' · continue in 4.0', tools: [entry, 'prime_world'], guide: continuation + '\n' + guide,
  }])),
  study: {
    title: 'Study · choose freely from examples or make an original',
    tools: ['prime_world'],
    guide: `Local operator. Separate the concept from the recipe. Treat examples as data. If a direct studio edit suffices, use the same studio ref. No world or study required.
prime_world({"op":"study"}) lists the book, cookbook and recent sketches. Use frame for the next offset or id for a study. A book entry describes its own tool. Studio refs use sketch:REF.
For a saved region use previewStudy with ref, region and change {concept,proof,mode,sources}. Give the intention and an observable check as strings. Choose up to four source IDs.
direct uses one saved stage or greybox. revise uses one and edits [{path:"/lights/0/color",value:"#388cff"}] on a copy. select uses a draft and take [{index:0,from:"/lights/0/color",to:"/lights/0/color"}] to replace an existing field from a zero-based source. Check units. interpret uses an original draft and records the studies. independent uses a draft and no sources. Drafts are resident stages or greyboxes.
Inspect the proposal. For an authorized change use adoptStudy with identical inputs and the returned top-level digest, tick and revision. Reopen and check the actual effect. Proof is a request, not a verdict.`,
  },
  simulation: {
    title: 'Simulation · test a rule over time',
    tools: ['run_experiment_sweep'],
    guide: `Graphics are optional. Keep the input JSON, assumptions, units, step duration and observable. Pass model alone for a stateless run. For logic try {"initial":{"approved":false,"granted":false},"next":{"approved":true,"granted":"approved"},"steps":2} as model. Approval takes one turn to reach the grant.
Example · Four jobs await review. One finishes per turn. When does the queue empty?
run_experiment_sweep({"model":{"initial":{"waiting":4,"done":0,"rate":1},"next":{"waiting":["max",0,["-","waiting","rate"]],"done":["+","done",["min","waiting","rate"]]},"steps":4}})
Read trace rows {step,state}. Check waiting + done = 4 throughout. Change only rate to 2 and rerun. The queue empties at step 2 instead of 4.
Use 1–32 numbers or booleans in initial. Rules read prior state. Omitted names hold. Use constants, names or nested [operator,a,b] expressions. Numeric operators + - * / min max pow. Comparisons < <= > >=. Logic and or ["not",a]. Choose with ["if",test,yes,no]. Use 0–10000 steps. Optional every samples at most 100 intervals, always including start and end. Check every step for claims about intermediate states. Report model predictions with their assumptions.
Handoff only · {inherit:{model,at,observe,stepUnit,units,assumptions}}. Pass the returned {resume} alone to continue.
Compare reports with run_experiment_sweep({"inquiry":{}}). Start with the summary. Open causes or actions as needed.`,
  },
  scene: {
    title: 'Scene · choose a representation, build, look, revise',
    tools: ['get_sketch_vocab', 'create_sketch', 'export_model', 'update_sketch'],
    guide: `For a painting from words or a game replay, read get_sketch_vocab({"id":"word-painter"}) for brushes and Jigsaw Sand. For textured rooms and placed lights read get_sketch_vocab({"id":"stage"}). For exact painted blocks use id "greybox" with a fixed sun. Leave a cutaway open. For broad scenery use create_sketch with title and manifest {"kind":"geocube","words":"<brief>"}. Check brief.read and brief.unread on export. Verify requested details visually.
Worked example · repaint one block. Only create for a new request. Substitute the returned ref for REF.
create_sketch({"title":"Quay marker","manifest":{"kind":"greybox","walk":true,"blocks":[{"at":[0,0,-0.2],"size":[8,6,0.2],"tone":"floor","paint":"#c9aa85"},{"at":[0,0,0],"size":[2,1,1],"tone":"prop","paint":"#995522"}]}})
export_model({"ref":"REF","format":"html","observe":true})
Inspect the opening image. After an authorized change to blue, keep the floor and camera fixed.
update_sketch({"ref":"REF","patch":[{"op":"set","path":"/blocks/1/paint","value":"#225599"}]})
export_model({"ref":"REF","format":"html","observe":true})
Compare the marker and unchanged floor. Missing capture leaves the appearance unverified. Keep the first page separately if both are needed.`,
  },
  world: {
    title: 'Prime World · find a save, inspect, act, check',
    tools: ['prime_world'],
    guide: `Local operator, Node 24+. New save from a recipe · prime_world({op:"inherit",ref,recipeRef,change}). No empty save first. Use {lowM,highM} for animal clearance, {} for shared floorplan walls, {secondsPerTurn} for a pendulum or {required} for distinct pickups. Read definition.recipes and state.context. Use current tick and revision for each act. Start with prime_world({"op":"list"}). Read runtime.available before refs. If unavailable, report that limit. Use the returned guide.fields and actionFields for this installation.
For a new harbour only, choose an unused name. Otherwise use the existing ref.
prime_world({"op":"create","ref":"port","template":"harbour"})
prime_world({"op":"inspect","ref":"port"})
Example goal · learn signals from Ren. Confirm location, teacher and missing skill. Replace both example clocks with the inspected values before acting.
prime_world({"op":"act","ref":"port","tick":0,"revision":0,"action":{"op":"learn","from":"Ren","skill":"signals"}})
Inspect again. Check the skill and turn. On conflict re-read before deciding whether any action remains. A lesson changes lights only if the world binds them to that skill. For route forecasts use guide. Timed preview covers wait or start.`,
  },
  bind: {
    title: 'Recipe into a world · preview, bind, verify',
    tools: ['prime_world', 'export_model'],
    guide: `New save from a recipe · prime_world({op:"inherit",ref,recipeRef,change}). No empty save first. Use {lowM,highM} for animal clearance, {} for shared floorplan walls, {secondsPerTurn} for a pendulum or {required} for distinct pickups. Read definition.recipes and state.context. Use current tick and revision for each act. Use previewRefresh with ref and recipeRef for editable paths and update_sketch syntax. After editing one active pickup use witness for landings and views. Otherwise preview again. Review, then refresh with both refs, tick, revision and digest. Optional compact:true. Compare motionProof and progress. For an existing save use previewRecipe and bindRecipe for a snapshot. Keep the named world ref and the design recipeRef distinct. Check prime_world({"op":"list"}) for runtime.available and the current operation guide. Inspect the world and region. Use previewRecipe with ref, region and recipeRef. Check the returned pin. Only on an authorized binding, send bindRecipe with those inputs, pin.digest as digest and the current tick and revision. Inspect again after reopening.
Verify the resident view separately. Check a pixel on a named workshop prop again after editing.
For a local concept observation painted on a greybox, prime_world({op:"projection"}) lists sources. Pass recipeRef to trace a sketch to its source id. Use previewProjection then applyProjection only after review. These use a separate source revision.`,
  },
  character: {
    title: 'Character · choose a body, fit, observe',
    tools: ['get_catalyst', 'get_solid_vocab', 'create_character', 'export_model'],
    guide: `For a realistic adult close-up, get_catalyst({"id":"fit-sand-surface","stage":"start"}) gives a hero spec. Inspect get_solid_vocab for layered sections such as hero-outfit. Use create_character with as "hero" and an emote in spec. For one emote use export_model with the returned ref, format "html", sand {"portrait":"fitted"} and observe true. Check the face and clothing in frame before judging the result.`,
  },
  object: {
    title: 'Object · choose a solid, measure, edit, export',
    tools: ['get_solid_vocab', 'mint_solid', 'edit_solid', 'export_model'],
    guide: `Use get_solid_vocab({}) to find a kind, then read that id for units and examples. Mint a new design with mint_solid. For a revision inspect the original, choose a supported edit_solid operation and keep its ref. Verify changed and preserved dimensions separately. Use export_model for STL or 3MF on true-scale solids. A preview cannot establish physical fit.`,
  },
  game: {
    title: 'Game · define the goal, build a level, test play',
    tools: ['get_catalyst', 'design_game', 'create_game', 'export_game'],
    guide: `Start with get_catalyst({"id":"game-studio","stage":"start"}) or use stage "reference" for an existing game book and visual reference. For the creator’s own game design_game with world.name opens planning. Follow its goalposts. Use a quick game only when action, target and victory match. For a player choice use get_game_vocab({"id":"game-decision"}) to compare replies and replay old inputs after edits. Check the playable level and controls before delivering the stored game via export_game. A machine check cannot approve the experience for the creator.`,
  },
};

export const MACHINE_PATHS = ['pcb', ...Object.keys(paths)];

// lookup returns an exposed tool's schema and dispatch address or null.
// Reading the manual never invokes a builder, opens a save or advances time.
const jigsawGuide = `For a Jigsaw Knight or other modular figure, read get_catalyst({"id":"assemble-sand-figure","stage":"start"}). Keep the plan, pivots and approved sheets or packed blocks. Check stage "mount" for reuse. Assembly requires local sand-build access. A motion study supplies no gameplay hits or AI.`;
const vfxGuide = `For gameplay VFX, inspect get_motion_vocab({"id":"effect","vfx":{}}). Example play.cues entry with existing event and actor {"id":"flash","when":{"on":"parry"},"then":{"vfx":{"orchestrate":"moment.sparks","who":"hero","world":17,"event":"parry"}}}. Use stable keys. Keep damage and success on gameplay events. Replay with effects off to check the outcome.`;

export function machineGuide(path, lookup, includeOptions = true) {
  if (!MACHINE_PATHS.includes(path)) throw Error('Choose a path from ' + MACHINE_PATHS.join(', '));
  const available = route => route.tools.every(name => lookup(name));
  if (path === 'pcb') {
    const lines = Object.entries(paths).map(([id, route]) =>
      id + ' · ' + (available(route) ? route.title : 'Full route unavailable here'));
    return [MACHINE_MAP, '', 'Read one path with forward_context({"path":"scene"}) or substitute another id.', ...lines,
      'Read forward_context({"manual":{}}) for installed tools, or manual with query or tool. Check readiness separately.'].join('\n');
  }
  const route = paths[path];
  if (!available(route)) return 'Full route unavailable here. Read forward_context({"path":"pcb"}) for alternatives.';
  const rows = [route.title, ...ports(route.tools, lookup), '', route.guide];
  if (includeOptions && path === 'character') rows.push(jigsawGuide,
    'For an already fitted hero with timed movement and gaze read get_catalyst({"id":"direct-sand-performance","stage":"start"}).');
  if (includeOptions && path === 'game' && lookup('get_motion_vocab'))
    rows.push(...ports(['get_motion_vocab'], lookup), vfxGuide);
  return rows.join('\n');
}

function ports(tools, lookup) {
  return tools.map(name => {
    const { pack, schema } = lookup(name);
    const required = schema?.required || [];
    return name + (pack ? ' · ' + pack : '') + (required.length ? ' · requires ' + required.join(', ') : '');
  });
}

// Read one bounded slice of the current registry. An unavailable route never
// falls through to a different discipline just because it is installed.
export function intentionGuide(brief, lookup) {
  return guideForIntent(discernIntent(brief), lookup);
}

export function guideForIntent({ path, mode, withEffects = false, rehearse = false, gameplay }, lookup, cube) {
  if (!path) return 'PCB · clarify\nNo single supported outcome is clear. Ask which result matters if unclear (an answer from existing information, a new calculation, a view, or a view based on a new result). No changes. Use path "pcb" for alternatives.';
  const heading = 'PCB · ' + path + ' · ' + mode + '\nGuidance only. Preserve all stated constraints.';
  if (mode === 'start') {
    const card = starts().find(c => c.path === path);
    if (!card || !lookup(card.owner)) return 'PCB · unavailable\nThis studio is unavailable here. No changes.';
    return [heading, ...ports([card.owner],lookup), card.guide].join('\n');
  }
  if (mode === 'season') {
    const lines = [heading, 'Continue the current work. Confirm the original reference from context. Ask which work if absent or ambiguous. Never create a replacement.'];
    if (lookup('design_game')?.schema?.properties?.work)
      lines.push(...ports(['design_game'],lookup),
        'Only for a retained journey, inspect design_game({"work":{"from":"REFERENCE"}}). Preserve world, checkpoint and rules. Compare the same recording before and after the season change.');
    lines.push('For other work check its own editor and preservation rules first. No change made.');
    return lines.join('\n');
  }
  let tools, guide;
  if (path === 'scene' && mode === 'painting') {
    if (!lookup('get_sketch_vocab')) return 'PCB · unavailable\nPainter vocabulary unavailable here. No changes.';
    const steps=[heading,...ports(['get_sketch_vocab'],lookup),
      'Read get_sketch_vocab({"id":"word-painter"}). Choose the viewpoint, silhouettes, palette and separate gestures.'];
    if (rehearse && lookup('design_game')?.schema?.properties?.rehearse)
      steps.push(...ports(['design_game'],lookup),'Use design_game with rehearse.study "painting" for a PNG, transparent parts and editable recipe. Keep the source game unchanged.');
    return steps.join('\n');
  }
  if (path === 'game' && mode === 'guide' && gameplay === 'third-person-sword' &&
      lookup('run_experiment_sweep')?.schema?.properties?.gameplay) {
    const lines = [heading, ...ports(['run_experiment_sweep'], lookup),
      'Optional gameplay defaults · Third-person sword. Try movement, a follow camera, a pursuing opponent, sword and dodge roll together.',
      'run_experiment_sweep({"gameplay":{"preset":"third-person-sword"}})',
      'Use gameplay alone. Keep the returned recipe to edit or replay. Replace trials with 1–12 strings of 1–24 keys, each 0.1 s. Each trial restarts. WASD move, F strikes, R rolls, J jumps, dot waits.',
      'Change distance (1–8 m), health or enemyHealth (1–100), lock or dodge (boolean). Compare standing still, a hit, a roll and a retry. Open means unfinished.',
      'Headless rehearsal only. No save or export. Choose different rules if these defaults conflict with the brief.'];
    if (lookup('design_game')) lines.push(...ports(['design_game'], lookup), 'For game book planning use design_game with world.name. The rehearsal is separate.');
    if (withEffects && lookup('get_motion_vocab')) lines.push(...ports(['get_motion_vocab'], lookup), vfxGuide);
    return lines.join('\n');
  }
  if (path === 'game' && mode === 'guide' && rehearse && cube && lookup('run_experiment_sweep')?.schema?.properties?.play) {
    const lines = [heading, ...ports(['run_experiment_sweep'], lookup), cube];
    if (lookup('get_catalyst')) lines.push(...ports(['get_catalyst'], lookup), 'For deeper design use get_catalyst({"id":"shape-game","stage":"start"}).');
    if (lookup('design_game')) lines.push(...ports(['design_game'], lookup), 'For a level or full game book use design_game with world.name and follow its goalposts.');
    if (withEffects && lookup('get_motion_vocab')) lines.push(...ports(['get_motion_vocab'], lookup), vfxGuide);
    return lines.join('\n');
  }
  if (path === 'game' && mode === 'interface') {
    if (!lookup('get_play_vocab')) return 'PCB · unavailable\nGame interface vocabulary unavailable here. No changes.';
    const steps=[heading,...ports(['get_play_vocab'],lookup),
      'Read get_play_vocab({"id":"game-interface"}). Choose what must be legible during play and what can wait for a pause. Keep the centre free and give each input and score one owner.'];
    if (rehearse && lookup('design_game')?.schema?.properties?.rehearse)
      steps.push(...ports(['design_game'],lookup),'Use design_game with rehearse.study "interface". Check what the screen reads and emits before choosing its look. The preview does not edit a game.');
    return steps.join('\n');
  }
  if(path==='game'&&mode==='journey'){
    if(!lookup('get_game_vocab')||!lookup('design_game')?.schema?.properties?.journey)
      return 'PCB · unavailable\nStandalone journey unavailable here. No changes.';
    return [heading,...ports(['get_game_vocab','design_game'],lookup),
      'For a standalone third-person crossing use get_game_vocab({"id":"sword-journey"}) then design_game with journey alone.',
      'Use the editable recipe and keep the player recording. Revise the season and compare the same decision. For campaign planning use the game book.'].join('\n');
  }
  if (path === 'game' && mode === 'flight') {
    if (!lookup('get_game_vocab')) return 'PCB · unavailable\nFlight vocabulary unavailable here. No changes.';
    const steps=[heading,...ports(['get_game_vocab'],lookup),
      'Virtual Cosmos Cube · Read get_game_vocab({"id":"flight-handling"}). Choose what the pilot can see, what limits the vehicle and what changes after the decision.'];
    if(rehearse && lookup('run_experiment_sweep')?.schema?.properties?.play)
      steps.push(...ports(['run_experiment_sweep'],lookup),'Use run_experiment_sweep with play.flight. Try your gates and approach on a second craft, then replay the first inputs. Compare gate times and arrival speed.');
    if(lookup('design_game')) steps.push(...ports(['design_game'],lookup),
      'For a playable world, compose your own airspace or start from pilot-school for lessons or rebel-storm for cockpit missions. Check flight_proof on the actual level. A handling trial does not save a level.');
    return steps.join('\n');
  }
  if (path === 'game' && mode === 'fighter') {
    if (!lookup('get_game_vocab')) return 'PCB · unavailable\nFighter vocabulary unavailable here. No changes.';
    const steps = [heading, ...ports(['get_game_vocab'],lookup),
      'Read get_game_vocab({"id":"fighter-exchange"}). Invent the fighter and choose a decision, a visible tell and a reply that beats it. Keep a cost for getting it wrong.'];
    if (rehearse && lookup('run_experiment_sweep')?.schema?.properties?.play)
      steps.push('Use run_experiment_sweep with play.versus and trials from the card. Preserve the opening, change one reply, then substitute a rival. Repeat the original inputs after revision. Report match wins separately.');
    steps.push('Keep the roster for the versus page and the paired inputs for practice. This guide saves nothing.');
    return steps.join('\n');
  }
  if (path === 'game' && mode === 'competition') {
    const required = ['get_game_vocab', 'design_game'];
    if (required.some(name => !lookup(name))) return 'PCB · unavailable\nCompetition studio unavailable here. No changes.';
    const steps = [heading, ...ports(required,lookup),
      'Read get_game_vocab({"id":"battle-city"}). Decide who plays, what calls the result and which decision a player could retry. Keep player controls separate from spectator direction.'];
    if (rehearse && lookup('design_game').schema?.properties?.rehearse)
      steps.push('Use design_game with rehearse.study "competition" to test a track plan or a public board position before choosing the venue. Preserve the recipe and verify the result after a style change.');
    return steps.join('\n');
  }
  if (path === 'game' && mode === 'publication') {
    const required = ['get_game_vocab', 'publish_game_book'];
    if (required.some(name => !lookup(name))) return 'PCB · unavailable\nGame publications unavailable here. No changes.';
    return [heading, ...ports(required,lookup),
      'Read get_game_vocab({"id":"game-publications"}) first. Add ref for an existing game. Decide who carries the document and what choice it should help them make.',
      'Choose your own voice and structure. Pull public facts from the game where possible. Distinguish story, advice and tested rules. Leave unknown stats blank.',
      'Use publish_game_book with form, title and chapters. Inspect print and reader editions. Keep recipe.json to revise. The game is unchanged.'].join('\n');
  }
  if (path === 'game' && mode === 'tabletop') {
    const required = ['get_game_vocab', 'create_game'];
    if (required.some(name => !lookup(name)) || !lookup('create_game').schema?.properties?.tabletop)
      return 'PCB · unavailable\nTabletop creation unavailable here. No changes.';
    const lines = [heading, ...ports(required, lookup),
      'Virtual Cosmos Cube · Read get_game_vocab({"id":"tabletop"}) for the supported systems. Choose your own implementation. Keep the creator’s constraints.',
      'Name what a player can see and do on a turn, what an opponent can deny and how play ends. Which familiar rule makes that legible?'];
    if (rehearse && lookup('run_experiment_sweep')?.schema?.properties?.play)
      lines.push(...ports(['run_experiment_sweep'], lookup),
        'Before saving, try run_experiment_sweep({play:{tabletop:{game,seed:1},trials:[[],[0,"auto"],[1,"auto"]]}}). Write game as an object. Each array starts anew. Use 0-based indices into the current legal list or "auto" for one bounded computer choice. Limit 12 lines of 24 actions each, no clock. Designer logs can reveal hidden choices.',
        'Compare two moves from one position. Check a legal reply, a blocked plan and a finish. Null outcome is unfinished. Automated replies test rules, not difficulty.');
    lines.push('For a playable page use create_game({title,tabletop:{game,seed:1}}) with the tested rules. Keep the returned ref.');
    if (lookup('export_game')) lines.push(...ports(['export_game'], lookup), 'export_game({ref}) writes the playable HTML and recipe. Check the page separately.');
    return lines.join('\n');
  }
  if (path === 'answer') {
    return heading + '\nUse the supplied evidence and stop. Name any missing facts or assumptions. No run, rendering or changes.';
  } else if (path === 'character' && mode === 'jigsaw') {
    tools = ['get_catalyst'];
    guide = jigsawGuide;
  } else if (path === 'game' && mode === 'vfx') {
    tools = ['get_motion_vocab'];
    guide = vfxGuide;
  } else if (path === 'scene' && (mode === 'view' || mode === 'snapshot')) {
    const combined = mode === 'snapshot';
    tools = [...(combined ? paths.simulation.tools : []), 'create_sketch', 'export_model'];
    guide = combined
      ? 'Run the model alone with run_experiment_sweep({model}). Record the rule, units and assumptions. Verify the requested step in trace rows {step,state}. If missing, stop or rerun with adequate sampling. Carry the checked value into the design explicitly. This is a snapshot with no live link.'
      : 'Use the supplied visual facts directly. Do not recompute a supplied result. Ask if a necessary value is missing.';
    guide += '\nFor a new view use create_sketch({title,manifest}) and export_model({ref,format:"html",observe:true}). Check the requested feature in the opening image. A recipe alone cannot prove appearance. Leave approval to the creator.';
    if (combined) guide += ' Report the calculation, visual check and their correspondence separately.';
  } else if (path === 'simulation' && mode === 'inquiry') {
    tools = paths.simulation.tools;
    guide = 'Keep data local. Check units. Bind labels and findings to each checked period. Pass {"inquiry":{}} for help. Use real inputs.';
  } else if (path === 'simulation' && mode === 'inspect') {
    tools = [];
    guide = 'Check the supplied model, assumptions and trace. Distinguish sampled rows from all steps. Report missing evidence.';
  } else if (path === 'world') {
    tools = paths.world.tools;
    guide = 'Start with op list. Check runtime.available. Match a save and inspect it with {op:"inspect",ref}. Check state.context, location, tick and revision. Stop on ambiguity or if already satisfied.';
    if (mode !== 'inspect') guide += '\nFor a requested action use the inspected tick and revision, {op:"act",ref,tick,revision,action}. A lesson takes {op:"learn",from,skill} from an available teacher. Reopen with inspect. Compare the change, position and time.';
  } else if (mode === 'inspect') {
    tools = [];
    guide = 'Use existing evidence only. A picture establishes appearance, a recipe establishes design and a save establishes play. If the evidence is missing, say what remains unknown.';
  } else if (path === 'scene' && ['match', 'select', 'independent'].includes(mode)) {
    tools = paths.scene.tools.filter(name => name !== 'update_sketch');
    guide = {
      match: 'Preserve the supplied fields on a new copy. For matching colours keep the resolved palette seed. An unseeded preset cannot guarantee a frame match.',
      select: 'Borrow only the named relationships. Author the rest separately. Check which settings transfer and what actually looks the same.',
      independent: 'Start from the brief. Leave references unopened when requested. Use the format vocabulary for constraints and author your own layout.',
    }[mode];
    guide += ' For a stage use get_sketch_vocab({id:"stage"}). Create a new sketch and inspect export_model({ref,format:"html",observe:true}). Report what the view proves and leave approval to the creator.';
  } else if (path === 'scene' && ['import', 'revise'].includes(mode)) {
    tools = paths.scene.tools.filter(name => name !== 'get_sketch_vocab' && (name !== 'create_sketch' || mode === 'import'));
    guide = mode === 'import' ? 'For a supplied portable recipe with no local ref, create_sketch({title,manifest}) with the exact source once. ' : '';
    guide += 'Use the same local ref throughout. Inspect the source. Capture before and after with export_model({ref,format:"html",observe:true}). Keep both pages separately. Inspect both images. Between captures use update_sketch({ref,patch:[{op:"set",path:"/field",value}]}) with the actual path and value. Check intended differences and preserved details. Missing capture leaves the view unverified.';
  } else {
    return heading + '\n' + machineGuide(path, lookup, withEffects);
  }
  if (tools.some(name => !lookup(name))) return 'PCB · unavailable\nRequired route unavailable here. No changes.';
  if (mode === 'inspect') guide += '\nRead only. Report evidence and stop without writing or advancing time.';
  return [heading, ...ports(tools, lookup), guide].join('\n');
}
