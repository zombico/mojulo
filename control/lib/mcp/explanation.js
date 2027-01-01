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
  [/\b(experiment|hypothesis|research|scientists?|measurements?)\b/, 'Name the variable and measured effect.'],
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
const narration = {terse:'be brief', reflective:'mark decisions', pedagogical:'explain each decision'};
const normalize = text => text.toLowerCase().replace(/\s+/g, ' ')
  .replace(/\b(?:not|without|avoid|never|do not|don’t|don't)\b[^,.;!?]*/g, '');

// Only an explicit phrasing cue can fill a default. Each saved or per-call
// setting takes precedence independently. Never derive expertise from a role.
export function requestedStyle(input) {
  const text = [input?.context, input?.intent].filter(v => typeof v === 'string')
    .map(s => normalize(s.slice(0, 2000))).join(' ');
  const plain = /\b(?:plain (?:terms|language|english)|everyday words|keep it simple)\b/.test(text);
  const brief = /\b(?:briefly|one sentence|keep it short|just the answer)\b/.test(text);
  const teach = /\b(?:teach me|step by step|walk me through)\b/.test(text);
  return { register: plain ? 'plain' : undefined,
    disclosure: brief === teach ? undefined : brief ? 'terse' : 'pedagogical' };
}

export function explanation({context, depth, intent, path}, {register, disclosure}) {
  if (context !== undefined && (typeof context !== 'string' || !context.trim() || context.length > contextField.maxLength))
    throw Error('Use 1–500 characters of reply context.');
  if (depth !== undefined && !depths.includes(depth)) throw Error('Choose ' + depths.join(', '));
  const cues = normalize(context ?? intent ?? '');
  const question = context && intent ? cues + ' ' + normalize(intent) : cues;
  const matches = frames.filter(([pattern]) => pattern.test(cues));
  const frame = matches.length === 1 ? matches[0][1] :
    subjects[path] ?? 'Use the person’s own example.';
  // Vocabulary and narration do not grant access to deeper explanations.
  // Even a technical register can ask for a one-line result.
  const level = depth ?? (/\b(step by step|walk me through|how (?:did|do|does)|show the method)\b/.test(question)
    ? 'method' : /\b(why|reason|cause)\b/.test(question) ? 'reason' : 'result');
  const line = `Reply · ${frame} ${levels[level]} ${words[register]}, ${narration[disclosure]}.`;
  return level === 'core' ? line + '\n' + coreTruth : line;
}
