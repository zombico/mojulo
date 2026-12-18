// Compact enough for pack manuals. The shared reader validates the controls
// of each region and enforces that portraits have a Cels cast.
const treatment = {
  anyOf: [
    {
      type: 'string',
      enum: ['continuous', 'animation', 'pigment', 'sculpt', 'afterglow', 'anime', 'cels', 'imperfect-cel'],
    },
    { type: 'array', minItems: 4, maxItems: 4, items: { type: 'number', minimum: 0, maximum: 1 } },
  ],
};
export const vexarSchema = {
  description:
    'Omit for automatic house light. True requests inheritance, false disables automatic lighting. For art direction see get_catalyst({id:"vexar"}).',
  anyOf: [
    { type: 'boolean' },
    {
      type: 'object',
      additionalProperties: false,
      required: ['depiction'],
      properties: {
        depiction: {
          anyOf: [
            treatment.anyOf[0],
            {
              type: 'object',
              additionalProperties: false,
              properties: Object.fromEntries(['all', 'cast', 'props', 'room', 'vista'].map((k) => [k, treatment])),
            },
          ],
        },
        separation: { type: 'number', minimum: 0, maximum: 1 },
        portrait: {
          type: 'object',
          description:
            'Cels cast only. Eyes, nose, cheekbones, jaw and hair use lowercase keys and faithful, soft, graphic or partial numeric settings.',
        },
      },
    },
  ],
};
