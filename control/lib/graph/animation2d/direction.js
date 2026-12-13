export const directions = [
  {
    id: 'dusk',
    name: 'Last light',
    tag: 'Dramatic OVA',
    ink: 'Narrow eyes, a firm jaw and long, tapered strokes. Keep the profile quiet and let a small smile carry the answer.',
    paint: 'Cool indigo shadow planes, a vermilion scarf and a narrow sunlit edge.',
    timing: 'Wait on the profile. Hide the turn in a quick blink. Settle into a slow push.',
    cue: [0, 26, 31],
    colors: [
      '161937',
      'ffc098',
      'da2924',
      '2e3260',
      'ffca57',
      'fff9ee',
      '090c1e',
      'c26a52',
      '811425',
      '141735',
      'c67421',
      'edd8d0',
    ],
    rim: 4,
  },
  {
    id: 'petal',
    name: 'First spring',
    tag: 'Romantic shōjo',
    ink: 'Long curves and tapered lashes. Open the eyes wide, keep the chin fine and soften the cheek. Let the smile arrive gently.',
    paint: 'Light lilac shadows, warm rose scarf and small flecks of blossom on a luminous plate.',
    timing: 'Let the eyelids rest. Ease the camera forward while the petals continue past the held pose.',
    cue: [0, 17, 32],
    colors: [
      '49365a',
      'ffdfc1',
      'eb5578',
      '826fa8',
      'ffd582',
      'fff9ee',
      '271d47',
      'e89186',
      'b23462',
      '453768',
      'd38c58',
      'f0dcfa',
    ],
    rim: 3,
  },
  {
    id: 'pop',
    name: 'Double take',
    tag: 'Chibi comedy',
    ink: 'A large round head and compact body. Simplify each lock into a bold curve. Pinch the eyes shut, then open the mouth into a delighted laugh.',
    paint: 'Cobalt blocks, bright red cloth and a single hard shadow. Accent the reveal with a graphic burst.',
    timing: 'Wind up quickly. Pop into the answer with a short camera overshoot and stop on the laugh.',
    cue: [0, 11, 18],
    colors: [
      '19254a',
      'ffd09a',
      'fa432a',
      '2471d5',
      'ffcf36',
      'fffaf0',
      '10152a',
      'ec8f58',
      'ac1e1b',
      '173e91',
      'eb8712',
      'ffeecc',
    ],
    rim: 5,
  },
];
// A drawing change gets a new inventory identity. Timing is authored in frames
// in the request, so an editor can retime any event independently of the preset.
export function direct2D({ drawing = 'dusk', paint = drawing, timing = drawing } = {}) {
  const [art, finish, movement] = [drawing, paint, timing].map((id) => {
    const entry = directions.find((x) => x.id === id);
    if (!entry) throw Error('Unknown direction ' + id);
    return entry;
  });
  return {
    drawing,
    paint,
    timing,
    ink: art.ink,
    paintNotes: finish.paint,
    colors: [...finish.colors],
    rim: finish.rim,
    motion: movement.timing,
    cue: [...movement.cue],
  };
}
