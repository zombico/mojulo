// Three tools list this schema. Keep per-role weights and Cels portrait
// validation in readVexar and the worked examples in the Vexar catalyst.
export const vexarSchema = {
  anyOf: [
    { type: 'boolean' },
    {
      type: 'object',
      required: ['depiction'],
      additionalProperties: false,
      properties: {
        depiction: { anyOf: [{ type: 'string' }, { type: 'object' }] },
        separation: { type: 'number', minimum: 0, maximum: 1 },
        portrait: { type: 'object' },
      },
    },
  ],
  description: 'Omit for house light. See get_catalyst({id:"vexar"}).',
};
