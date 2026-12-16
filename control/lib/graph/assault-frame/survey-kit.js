// Refit only the paired stock racks. A custom hangar selection takes precedence.
export function fitSurveyKit(rule) {
  const slots = rule.slots;
  if (slots?.backR?.id !== 'ms-hornet' || slots.backL?.id !== 'gc-mortar') return;
  delete slots.backL;
  slots.backR = { id: 'survey-cutter', kind: 'cutter', name: 'Mining laser', fire: 'beam',
    burn: 4, cool: 2.5, vent: 3, power: 950, range: 320, mag: 9999, reload: 0 };
}
