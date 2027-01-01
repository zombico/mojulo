// This layer only chooses language. It never selects a tool, authorizes an
// operation, changes a model or remembers a guess about the person.
export const depths = ['result', 'reason', 'method', 'core'];
export const contextField = { type: 'string', minLength: 1, maxLength: 500, description: 'Optional audience or task context for this reply.' };

export const coreTruth = `Mojulo uses simulation computing. Pure concept worlds are first-class. Graphics are optional.
A world can be relationships, state and rules alone. Ask what changes, what must hold and what observation would settle the question. A trace may be the whole answer. A design, a playable world and a view each require their own evidence.
For example, a queue can empty in two turns. Showing that with blocks takes a separate mapping. The blocks must fit, and someone facing the exit may never see the change. A model step, a resident turn and an image are different observations.`;

// These are examples of familiar points of departure, not user types.
// A specific audience given by the agent takes precedence over task vocabulary.
const frames = [
  [/\b(classroom|class|lesson|students?|teachers?|teaching|pupils?)\b/, 'Use an example the learner can check.'],
  [/\b(backlog|orders|operations|staffing|throughput|warehouse|shift|fulfill?ment)\b/, 'Use workload, capacity and elapsed time.'],
  [/\b(players?|playing|gameplay|game designer|level design)\b/, 'Start with what the player can do or notice.'],
  [/\b(painting|artists?|illustrator|lighting|composition|cinematographer|camera)\b/, 'Start with what changed in the visible frame.'],
  [/\b(prints?|printing|machining|fabrication|maker|millimetres?|dimensions)\b/, 'Use the part, its units and fit.'],
  [/\b(debug(?:ging)?|developers?|programmers?|engineers?|software|code|api)\b/, 'Use inputs, state changes and a check.'],
  [/\b(experiment|hypothesis|research(?:ers?)?|scientists?|measurements?)\b/, 'Name the variable and measured effect.'],
];
const subjects = {
  simulation: 'Use the quantity or condition being tested.',
  scene: 'Describe the requested visible difference.',
  world: 'Use the resident’s situation and progress.',
  character: 'Use the person’s appearance or movement.',
  game: 'Start with the player’s experience.',
  object: 'Use the object’s purpose and dimensions.',
  study: 'Say what was borrowed and what stayed intact.',
  bind: 'Distinguish the source from the saved result.',
};
const levels = {
  result: 'Give the outcome.',
  reason: 'Explain the cause.',
  method: 'Show the steps and checks.',
  core: 'Connect the question to the underlying principle.',
};
const words = {plain:'Everyday words', mixed:'Define new terms', mojulo:'Use Mojulo terms'};
// Mathematical notation is optional at every depth. The full example stays
// inside the register kit, away from routing and ordinary explanations.
const mathLevels = {
  result: 'Give the relation or value first',
  reason: 'Identify the dependency in the equation and the assumptions it needs',
  method: 'Derive the relation from the stated assumptions and check a boundary case',
  core: 'Connect the formal assumptions to the underlying principle',
};
export const mathGuide = `## Mathematical register

Answer the actual question first. Define symbols, units, domain and time step where relevant. Keep the user's notation. State the assumptions behind any equation. Distinguish a definition, a deduction, a model prediction and a measurement. Give a proof only when justified. A sample can refute a universal claim but cannot by itself prove one. Report uncertainty only when supported.

For example, let Q(t) count waiting jobs after t turns. With no arrivals and a fixed positive integer capacity r jobs per turn, Q(t+1) = max(0, Q(t) − r). The first empty turn is T = ⌈Q(0)/r⌉. With four jobs and capacity three, T = 2 turns. The last turn completes one job. If r = 0 and Q(0) > 0, the queue never empties.

Use the example only when relevant. For a short result give just the necessary relation and its meaning. Expand the derivation on request.`;
const creativeLevels = {
  result: 'Describe what draws attention and how it feels',
  reason: 'Explain which design choice creates that effect and what it costs',
  method: 'Suggest one change, what to preserve and how to judge the difference',
  core: 'Connect the intended experience to the underlying relationship',
};
const creativeFrames = {
  scene: 'Follow the eye through the composition, light and silhouettes.',
  character: 'Read the pose, expression and silhouette.',
  game: 'Describe what the player notices and which choice that invites.',
  world: 'Describe the rhythm of the encounter and the opportunity it creates.',
  object: 'Describe the form, material and how it feels to use.',
  simulation: 'Translate the result into a design consequence. Mark imagined scenes as proposals.',
  study: 'Name the effect of what was borrowed and what stays original.',
};
export const creativeGuide = `## Creative register

Start with what the audience notices. Follow the creator’s intention and medium. Name a concrete relationship such as the balance of shapes, contrast, pacing or how a path invites movement. Explain what the choice gains and what it obscures. Keep measurements in the background unless the question or a real constraint needs them.

For example, in the workshop the flame pulls the eye left while a pillar holds the centre. The crates read as stone. To make the cargo easier to recognise, try a wider frame that shows the bases and a surface with visible grain. Keep the lamp in place so the comparison isolates the design changes.

Separate what was observed, what you infer and what you would try. If only a rule was tested, describe its design potential without claiming to have seen or played it. Advice gives no permission to edit. Leave the final aesthetic judgment to the creator.`;
const narration = {terse:'be brief', reflective:'mark decisions', pedagogical:'explain each decision'};
const normalize = text => text.toLowerCase().replace(/\s+/g, ' ')
  .replace(/\b(?:not|without|avoid|never|do not|don’t|don't)\b[^,.;!?]*/g, '');

// Only an explicit phrasing cue can fill a default. Each saved or per-call
// setting takes precedence independently. Never derive expertise from a role.
export function requestedStyle(input) {
  const fields = [input?.context, input?.intent].filter(v => typeof v === 'string')
    .map(s => s.slice(0, 2000));
  const text = fields.map(normalize).join(' ');
  const noMath = fields.some(s => /\b(?:no|without|skip|avoid|omit|never|not|don’t|don't|do not)\s+(?:(?:use|show|include|any|the)\s+)*(?:math(?:s|ematical)?(?: notation| register)?|equations?|formulas?|symbols?)\b/i.test(s));
  const math = /\b(?:use (?:the )?math(?:s|ematical)? register|(?:use|in|with) math(?:s|ematical)? notation|(?:show|include|use|derive) (?:me )?(?:the |an? )?(?:maths?|equations?|formulas?))\b/.test(text);
  const creative = /\b(?:use (?:the )?creative register|in creative terms|as (?:an? )?(?:art|creative) director|focus on (?:the )?(?:composition|design consequences)|give (?:me )?(?:an? )?creative critique)\b/.test(text);
  const plain = /\b(?:plain (?:terms|language|english)|everyday words|keep it simple)\b/.test(text);
  const brief = /\b(?:briefly|one sentence|keep it short|just the answer)\b/.test(text);
  const teach = /\b(?:teach me|step by step|walk me through)\b/.test(text);
  const notation = math && !noMath;
  const register = plain ? 'plain' : creative === notation ? undefined : creative ? 'creative' : 'math';
  return { register, noMath,
    disclosure: brief === teach ? undefined : brief ? 'terse' : 'pedagogical' };
}

export function explanation({context, depth, intent, path}, {register, disclosure}) {
  if (context !== undefined && (typeof context !== 'string' || !context.trim() || context.length > contextField.maxLength))
    throw Error('Use 1–500 characters of reply context.');
  if (depth !== undefined && !depths.includes(depth)) throw Error('Choose ' + depths.join(', '));
  const cues = normalize(context ?? intent ?? '');
  const question = context && intent ? cues + ' ' + normalize(intent) : cues;
  const matches = frames.filter(([pattern]) => pattern.test(cues));
  let frame = matches.length === 1 ? matches[0][1] : subjects[path] ?? 'Use the person’s own example.';
  if (register === 'creative') {
    const medium = creativeFrames[path] ?? 'Start with the audience’s experience and the design choice behind it.';
    frame = matches.length === 1 ? matches[0][1] + ' ' + medium : medium;
  }
  // Vocabulary and narration do not grant access to deeper explanations.
  // Even a technical register can ask for a one-line result.
  const derive = register === 'math' && /\b(?:derive|derivation)\b/.test(question);
  const level = depth ?? (derive || /\b(step by step|walk me through|how (?:did|do|does)|show the method)\b/.test(question)
    ? 'method' : /\b(why|reason|cause)\b/.test(question) ? 'reason' : 'result');
  const style = register === 'math'
    ? `Math · ${mathLevels[level]}. Define notation and units. Separate deductions from observations and ${narration[disclosure]}.`
    : register === 'creative'
      ? `Creative · ${creativeLevels[level]}. Distinguish observations from suggestions and ${narration[disclosure]}.`
      : `${levels[level]} ${words[register]}, ${narration[disclosure]}.`;
  const line = `Reply · ${frame} ${style}`;
  return level === 'core' ? line + '\n' + coreTruth : line;
}
