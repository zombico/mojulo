// A bounded English front end for the PCB manual. Evidence selects a reading,
// never an authorization. Do not send the brief to builders or echo it into help.
const subjects = {
  simulation: /\b(?:simulat(?:e|ion|ions)|concept worlds?|numerical (?:models?|modelling|modeling)|discrete[- ]time models?|model\b.*\b(?:steps|time steps|turns|over time))\b/,
  bind: /\b(?:bind|rebind|sync|adopt|propagate|refresh)\b.*\b(?:recipe|design|source|save|world)\b/,
  world: /\b(?:resident|saved game|save|inventory|progress|learn|teach|skill|skills|turn count|tick|journey)\b/,
  object: /\b(?:3d print|printable|stl|3mf|bore|bores|gear|gears|solid|solids|true-scale)\b/,
  character: /\b(?:portrait|face|expression|character|outfit|costume)\b/,
  game: /\b(?:playable game|game|level|platformer|win condition|victory)\b/,
  scene: /\b(?:scene|room|workshop|lamp|lantern|light|lighting|wall|bench|furnishings|blocks?|landscape|scenery)\b/,
};
const request = /^(?:please |can you |could you |i want (?:you to )?|i need )?(analyze|analyse|review|simulate|model|run|check|inspect|verify|show|report|compare|look|tell|is|does|has|what|where|which|how|make|build|give|design|render|create|learn|teach|have|walk|move|replace|change|adjust|update|edit|repaint|recolour|recolor|resize|fit|print|export|bind|rebind|sync|adopt|propagate|refresh|reopen|resume|continue|turn|add|remove)\b/;
const observe = /^(analyze|analyse|review|check|inspect|verify|show|report|compare|look|tell|is|does|has|what|where|which|how|reopen)$/;
const change = /^(move|replace|change|adjust|update|edit|repaint|recolour|recolor|resize|fit|turn|add|remove)$/;

export function discernIntent(brief) {
  if (typeof brief !== 'string' || !brief.trim() || brief.length > 2000)
    throw Error('Supply a short intention (1–2000 characters).');
  const text = brief.toLowerCase().replaceAll('’', "'").replace(/\s+/g, ' ');
  const actions = new Set(), checks = new Set();
  // A comma inside a prohibition is still part of that prohibition.
  const positive = text.replace(/\b(?:do not|don't|never|avoid|without)\b[^.!?;]*/g, '');
  const clauses = positive.split(/[.!?;,]|\b(?:and then|then|and|but)\s+(?=(?:please )?(?:keep|leave|preserve|avoid|do not|don't|analyze|analyse|review|simulate|model|run|make|create|build|change|move|teach|learn|bind|check|verify|show|inspect|edit|add|remove)\b)/);
  let edit = false, inquiry = false;
  for (const part of clauses) {
    const s = part.trim().replace(/^(?:in|on|for) (?:my |the )?(?:existing |current )?(?:save|world|game|design|scene) /, '');
    const verb = s.match(request)?.[1];
    if (!verb) continue;
    const read = observe.test(verb);
    let hits = Object.keys(subjects).filter(k => subjects[k].test(s));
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
  const veto = /\b(?:read[- ]only|no changes|no edits|inspect only|report only|do not (?:change|edit|modify) anything|don't (?:change|edit|modify) anything)\b/.test(text);
  if (routes.length !== 1 || (!readOnly && veto))
    return {path: null, mode: 'clarify'};
  const path = routes[0];
  const supplied = /\b(?:supplied|attached|provided|exported)\b.{0,40}\b(?:recipe|source|file|export)\b/.test(positive);
  if (path === 'simulation' && inquiry) return { path, mode: 'inquiry' };
  if (readOnly) return { path, mode: 'inspect' };
  if (path === 'scene' && supplied) return { path, mode: 'import' };
  return { path, mode: edit ? 'revise' : 'guide' };
}
