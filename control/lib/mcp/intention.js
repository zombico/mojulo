import { plainStart } from './starts.js';

// A bounded English front end for the PCB manual. Evidence selects a reading,
// never an authorization. Do not send the brief to builders or echo it into help.
// Reuse the existing departments for named techniques. A mention in a
// prohibition or a read-only request must never open a build workflow.
const jigsaw = /\bjigsaw[ -](?:knights?|sand)\b/;
const vfx = /\b(?:vfx|visual effects?)\b/;
const tabletop = /\b(?:board[ -]?games?|tabletop games?|hex board|worker placement|tile placement|card drafting|deck[ -]building game|turn[ -]based strategy game|abstract strategy game)\b/;
const subjects = {
  simulation: /\b(?:simulat(?:e|ion|ions)|concept worlds?|numerical (?:models?|modelling|modeling)|discrete[- ]time models?|model\b.*\b(?:steps|time steps|turns|over time))\b/,
  bind: /\b(?:bind|rebind|sync|adopt|propagate|refresh)\b.*\b(?:recipe|design|source|save|world)\b/,
  world: /\b(?:resident|saved game|save|inventory|progress|learn|teach|skill|skills|turn count|tick|journey)\b/,
  object: /\b(?:3d print|printable|stl|3mf|bore|bores|gear|gears|solid|solids|true-scale)\b/,
  character: /\b(?:portrait|face|expression|character|outfit|costume)\b/,
  game: /\b(?:playable game|game|level|platformer|win condition|victory)\b/,
  scene: /\b(?:scene|stage|room|workshop|lamp|lantern|light|lighting|wall|bench|furnishings|blocks?|landscape|scenery)\b/,
};
const request = /^(?:please |can you |could you |i want (?:you to )?|i need )?(analyze|analyse|review|simulate|model|run|check|inspect|verify|show|report|compare|look|tell|is|does|has|what|where|which|how|make|build|give|design|render|create|recreate|reproduce|learn|teach|have|walk|move|replace|change|adjust|update|edit|repaint|recolour|recolor|resize|fit|print|export|bind|rebind|sync|adopt|propagate|refresh|reopen|resume|continue|turn|add|remove)\b/;
const observe = /^(analyze|analyse|review|check|inspect|verify|show|report|compare|look|tell|is|does|has|what|where|which|how|reopen)$/;
const change = /^(move|replace|change|adjust|update|edit|repaint|recolour|recolor|resize|fit|turn|add|remove)$/;

// Identify requested evidence before treating every noun as a discipline.
// A trace can be input to an image, an output, or both. Only compose a
// new snapshot when the brief links it to a new run. No automatic writes.
function evidenceRoute(positive, veto, text) {
  const clauses = positive.split(/[.!?;,]|\b(?:and then|then|and|but|or)\s+(?=(?:please )?(?:simulate|run|render|make|create|build|draw|paint|export|design|teach|learn|walk|print|play|delete|publish|show|explain|describe)\b)/);
  let answer = false, run = false, view = false, other = false;
  for (const part of clauses) {
    const s = part.trim().replace(/^then /, '').replace(/^(?:please |can you |could you |i want (?:you to )?|i need )/, '');
    if (/^(?:explain|describe|who|why|when|what|how)\b/.test(s)) answer = true;
    else if (/^(?:simulate\b|run (?:a |the |my )?(?:(?:new|fresh|supplied|provided|numerical) )*(?:simulation|model)\b|show (?:me )?a (?:new|fresh) simulation trace\b)/.test(s)) run = true;
    else if (/^(?:render|create|make|build|draw|paint) (?:me )?(?:a |an |the )?(?:new )?(?:picture|image|view|scene)\b/.test(s)) view = true;
    else if (/^(?:make|build|create|render|export|design|teach|learn|walk|print|play|save|delete|publish|draw|paint)\b/.test(s)) other = true;
  }
  const supplied = /\b(?:supplied|provided|given|attached|this) (?:rules?|schedule|table|data|picture|image|trace|results?|model)\b/.test(positive);
  if (view && /\b(?:new|fresh) simulation\b/.test(positive)) run = true;
  if (!run && !view && !(answer && supplied)) return;
  // Leave save access, revisions, other crafts and reference contracts to
  // the established routes. Never reduce a mixed commission to one of them.
  if (/\b(?:edit|change|update|move|replace|revise|recreate|reproduce|borrow|copy|recipe|from scratch|your own|existing|saved|save|resident|bind|refresh|reopen|inspect|check|verify)\b/.test(positive)
      || ['game','character','object','bind'].some(k => subjects[k].test(positive))) return;
  const ask = { path: null, mode: 'clarify' };
  if (other || (veto && (run || view))) return ask;
  if (view && /\b(?:no (?:new )?(?:views?|pictures?|graphics|images?|renders?)|(?:do not|don't|never) (?:render|draw))\b/.test(text)) return ask;
  if (run && /\b(?:no (?:new )?(?:runs?|simulations?)|(?:do not|don't|never) (?:run|simulate))\b/.test(text)) return ask;
  if (run || view) {
    if (/\bor\b.*\b(?:simulate|run|render|draw|paint|create|build|make)\b/.test(positive)) return ask;
    if (/\b(?:trace|table|numbers) only\b/.test(positive) && view) return ask;
    if (run && view) {
      const linked = /\b(?:using|based on|from|showing|depicting) (?:its |the |that )?(?:(?:final|computed|resulting|simulated) )?(?:results?|output|trace|state|count|value)\b/.test(positive)
        || /\b(?:of|showing) the (?:last|final) (?:state|step|frame|signal|reading|result|value)\b/.test(positive);
      return linked ? { path: 'scene', mode: 'snapshot' } : ask;
    }
    return run ? { path: 'simulation', mode: 'guide' } : { path: 'scene', mode: 'view' };
  }
  return { path: 'answer', mode: 'explain' };
}

export function discernIntent(brief) {
  if (typeof brief !== 'string' || !brief.trim() || brief.length > 2000)
    throw Error('Supply a short intention (1–2000 characters).');
  const text = brief.toLowerCase().replaceAll('’', "'").replace(/\s+/g, ' ');
  const actions = new Set(), checks = new Set();
  // A comma inside a prohibition is still part of that prohibition.
  const positive = text.replace(/\b(?:do not|don't|never|avoid|without)\b[^.!?;]*/g, '');
  const rehearsalAllowed = !/\b(?:no|without|avoid|never|do not|don't) (?:a |any |the )?(?:rehearsal|simulation|simulate|rehearse|trials?)\b/.test(text);
  const veto = /\b(?:read[- ]only|no changes|no edits|inspect only|report only|do not (?:change|edit|modify) anything|don't (?:change|edit|modify) anything)\b/.test(text);
  // A new illustration can have a game as its subject. Leave ordinary edits,
  // pixel sprites and mixed commissions on their existing routes.
  const painting = /^(?:please |can you |could you )?(?:(?:make|draw|create|compose|paint) (?:me )?(?:a |an |the )?(?:new )?(?:digital |layered |brush |word |game )?(?:painting|illustration|concept art)\b|paint (?:me )?(?:a |an |the |my )?(?:landscape|scene|game replay|picture|game moment)\b)/;
  if (!veto && painting.test(positive.trim()) && !/\b(?:pixel art|sprite|repaint|instead|or|simulate|then|and (?:build|create|edit|make|save|publish|delete|render))\b/.test(positive))
    return {path:'scene',mode:'painting',rehearse:rehearsalAllowed};
  // Match the requested document before the character, world or game it describes.
  const publication = /\b(?:lore[ -]?books?|stat[ -]?sheets?|character sheets?|bestiary|bestiaries|grimoires?|monster manuals?|rule[ -]?books?|(?:game|player'?s?|tabletop|field) manuals?|quick[ -]?reference (?:cards?|sheets?))\b/;
  const writing = /^(?:please |can you |could you |i need |i want (?:you to )?)?(?:write|make|draft|create|design|prepare|give|build|print|produce|export)\b/;
  const asks = positive.trim().split(/[.!?;]|\b(?:and|then|but)\s+(?=(?:please )?(?:make|create|write|build|edit|run|teach|simulate|change|save|export|publish|delete|render)\b)/);
  const action = asks[0].split(/\b(?:for|about|from|based on)\b/)[0].replace(/\bno\b.*/, '');
  const contest = /\b(?:battle[ -]city|athletics meet|track meet|100 ?m(?:etre|eter)? sprint|sprint race|hurdles|long jump|holographic (?:board|chess)|holo arena|board practice|chess puzzle|tennis game|soccer game|football game|bowling game|hockey game|golf game|sports game)\b/;
  const document = publication.test(action) || (/\bmanual\b/.test(action) && (/\b(?:game|rpg|campaign)\b/.test(positive) || contest.test(asks[0])));
  if (!veto && writing.test(action) && document && !/\b(?:playable|no|not|or)\b/.test(action) &&
      !/\b(?:a|an|the) (?:new )?(?:board game|game|portrait|simulation|level|scene) (?:and|with)\b/.test(action) &&
      !asks.slice(1).some(s => writing.test(s.trim()) || request.test(s.trim()) || /^(?:save|publish|delete)\b/.test(s.trim())))
    return { path: 'game', mode: 'publication' };
  // Recognise an interface as the requested object, even when it belongs to
  // a sport. Leave requests for a complete game with their game guide.
  const screen = /\b(?:game (?:ui|interface)|mana[ -]?ui|hud|heads?[ -]up display|pause menu|inventory screen|results screen|combat forecast|score bug)\b/;
  if (!veto && !document && screen.test(action) && (writing.test(action) || /^(?:preview|rehearse|prototype)\b/.test(action)) &&
      !/\b(?:no|not|without|or|with|and then|recreate|copy)\b/.test(action.split(screen)[0]) &&
      !asks.slice(1).some(s=>writing.test(s.trim()) || request.test(s.trim())))
    return {path:'game',mode:'interface',rehearse:rehearsalAllowed};
  if(!veto && !document && writing.test(action) && /\b(?:third|3rd)[ -]person\b/.test(action) &&
     /\b(?:swords?|swordsman|swordswoman|swordplay)\b/.test(asks[0]) &&
     /\b(?:bridges?|bandits?|crossing|shrine)\b/.test(positive) &&
     !/\b(?:no|not|without|avoid|never|poster|portrait|paint|illustration|first[ -]person|top[ -]down|or|copy|recreate)\b/.test(text) &&
     !asks.slice(1).some(s=>!/^give me a reason to (?:explore|look around)\b/.test(s.trim())&&
       (writing.test(s.trim())||request.test(s.trim()))))
    return {path:'game',mode:'journey'};
  const flightGame = /\b(?:flight sim(?:ulator)?|pilot school|space combat (?:sim(?:ulator)?|game)|space dogfight|flight game|flying game|starfighter game|rebel storm|x[- ]?wing[- ](?:like|style) game)\b/;
  // A handling lesson may ask for a measurement without requesting a game.
  const lesson = /\b(?:flight|flying|pilot) (?:lesson|exercise|training|course)s?\b/.test(action) &&
    /\b(?:gates?|aircraft|rehearsal|rehearse|simulator|controls?|replay|craft)\b/.test(action) &&
    (writing.test(action) || /^(?:please )?(?:measure|test|rehearse|simulate|replay)\b/.test(action));
  if (!veto && !document && ((writing.test(action) && flightGame.test(action)) || lesson) &&
      !/\b(?:not|no|or|recreate|copy|poster|art|illustration|trailer|music|review|guide|story|logo|animation|portrait|manual|book)\b/.test(action) &&
      !asks.slice(1).some(s=>writing.test(s.trim()) || request.test(s.trim())))
    return { path:'game', mode:'flight', rehearse:rehearsalAllowed };
  const versus = /\b(?:fighting game|mojulo fighter|warrior'?s road)\b/;
  if (!veto && !document && writing.test(action) && versus.test(asks[0]) &&
      (versus.test(action) || /\b(?:fighter|roster|moveset)\b/.test(action)) &&
      !/\b(?:not|no|recreate|copy|poster|art|illustration|trailer|music|review|guide|story|logo|animation|portrait|level)\b/.test(action) &&
      !asks.slice(1).some(s=>writing.test(s.trim()) || request.test(s.trim())))
    return { path:'game', mode:'fighter', rehearse:rehearsalAllowed };
  // A player asks for a start, a sport or a second try. Do not take over
  // general board creation, car racing, game edits or requests for a document.
  const retry = /\b(?:rehearse|retry|practise|practice|replay)\b.*\b(?:board game|opening|checkmate|board position|sprint|track|hurdles|long jump)\b/;
  if (!veto && !document && (writing.test(action) || /^(?:please )?(?:rehearse|retry|practice|practise|replay)\b/.test(action)) &&
      (contest.test(asks[0]) || retry.test(asks[0])) && !/\b(?:not|no|recreate|copy)\b/.test(asks[0]) &&
      !asks.slice(1).some(s=>writing.test(s.trim()) || request.test(s.trim())))
    return { path:'game', mode:'competition', rehearse: rehearsalAllowed };
  const evidence = evidenceRoute(positive, veto, text);
  if (evidence) return evidence;
  const clauses = positive.split(/[.!?;,]|\b(?:and then|then|and|but)\s+(?=(?:please )?(?:keep|leave|preserve|avoid|do not|don't|analyze|analyse|review|simulate|model|run|make|create|build|change|move|teach|learn|bind|check|verify|show|inspect|edit|add|remove)\b)/);
  let edit = false, inquiry = false;
  for (const part of clauses) {
    const s = part.trim().replace(/^(?:in|on|for) (?:my |the )?(?:existing |current )?(?:save|world|game|design|scene) /, '');
    const verb = s.match(request)?.[1];
    if (!verb) continue;
    const read = observe.test(verb);
    let hits = Object.keys(subjects).filter(k => subjects[k].test(s));
    if (tabletop.test(s) && !hits.includes('game')) hits.push('game');
    if (jigsaw.test(s) && !hits.includes('character')) hits.push('character');
    if (vfx.test(s) && !hits.length) hits.push('game');
    // A request for a view can contain the analytical task implicitly.
    // Keep this local to the positive clause. A game HUD or a car dashboard
    // alone is no reason to open the report guide.
    const reports = /^(?:analy[sz]e|review|compare|model|simulate)$/.test(verb) &&
      /\b(?:monthly|quarterly|financial|operational|period|variance)\b.*\breports?\b/.test(s);
    const dashboard = /^(?:make|build|design|create|give)$/.test(verb) &&
      /\bdashboards?\b/.test(s) &&
      /\b(?:business|financial|operations?|operational|sales|revenue|expenses?|reports?|kpis?|data|metrics)\b/.test(s);
    if (reports || dashboard) {
      inquiry = true;
      hits = hits.filter(key => key !== 'world' || /\b(?:resident|save|saved game)\b/.test(s));
      if (!hits.includes('simulation')) hits.push('simulation');
    }
    // Binding relates two domains. A saved game is an existing world.
    if (hits.includes('bind')) hits = ['bind'];
    if (s.includes('saved game')) hits = hits.filter(k => k !== 'game');
    for (const key of hits) (read ? checks : actions).add(key);
    if (change.test(verb)) edit = true;
  }
  const routes = [...new Set([...actions, ...checks])];
  const readOnly = actions.size === 0;
  if (!routes.length && !veto && positive === text) {
    const start = plainStart(text);
    if (start) return start;
  }
  if (routes.length !== 1 || (!readOnly && veto))
    return {path: null, mode: 'clarify'};
  const path = routes[0];
  const supplied = /\b(?:supplied|attached|provided|exported)\b.{0,40}\b(?:recipe|source|file|export)\b/.test(positive);
  if (path === 'simulation' && inquiry) return { path, mode: 'inquiry' };
  if (readOnly) return { path, mode: 'inspect' };
  if (path === 'game' && !edit && tabletop.test(positive.replace(/\b(?:no|not)\b[^.!?;]*/g, '')) &&
      !/\b(?:real[ -]time strategy|tabletop (?:rpg|role.playing)|game book|board game level)\b/.test(positive))
    return { path, mode: 'tabletop', rehearse: rehearsalAllowed };
  if (path === 'character' && jigsaw.test(positive)) return { path, mode: 'jigsaw' };
  // Only offer the sword defaults for an affirmative third-person request.
  // Reuse the generic guide for mixed views, custom rules and explicit opt-outs.
  if (path === 'game' && !edit && /\b(?:third|3rd)[ -]person\b/.test(positive) &&
      /\b(?:swords?|swordplay|swordfight(?:ing)?|sword[ -]fighting)\b/.test(positive) &&
      !/\b(?:first[ -]person|top[ -]down|side[ -]scroll\w*|from scratch|no|avoid|without|don't|do not|never)\b/.test(text))
    return { path, mode: 'guide', gameplay: 'third-person-sword', withEffects: vfx.test(positive) };
  if (path === 'game' && !edit && subjects.game.test(positive) &&
      /\b(?:player|play|choices?|mechanics?|rules?|duels?|gameplay|combat|win condition|prototype|conceptual)\b/.test(positive) &&
      rehearsalAllowed)
    return { path, mode: 'guide', rehearse: true, withEffects: vfx.test(positive) };
  if (path === 'game' && vfx.test(positive)) {
    // Keep a whole-game request intact when effects are a supporting detail.
    if (subjects.game.test(positive) && !edit) return { path, mode: 'guide', withEffects: true };
    return { path, mode: 'vfx' };
  }
  if (path === 'scene' && !edit) {
    // A mention of an example is insufficient permission to copy it.
    const modes = [];
    if (/\b(?:recreate|reproduce)\b|\b(?:exact|faithful) (?:copy|replica)\b/.test(positive)) modes.push('match');
    if (/\b(?:borrow|take|reuse) only\b/.test(positive)) modes.push('select');
    if (/\b(?:design|make|create|build) your own\b|\bfrom scratch\b/.test(positive)) modes.push('independent');
    if (modes.length > 1) return {path: null, mode: 'clarify'};
    if (modes.length) return {path, mode: modes[0]};
  }
  if (path === 'scene' && supplied) return { path, mode: 'import' };
  return { path, mode: edit ? 'revise' : 'guide' };
}
