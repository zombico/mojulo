// First concept: a vented, non-pressure rice cooker with a removable pot.
// Buy rows describe sourcing needs. No supplier or electrical ratings implied.
export function build() {
  const groups = {}, parts = [], instances = [];
  function add(group, id, label, strategy, parent) {
    (groups[group] ??= []).push(id);
    parts.push({ id, label, strategy, massG: null,
      basis: strategy === 'buy' ? 'unselected appliance module' : 'concept geometry pending' });
    instances.push({ id, part: id, ...(parent ? { parent } : {}) });
  }
  add('housing', 'body', 'Outer housing', 'make');
  add('housing', 'base', 'Service base', 'make', 'body');
  add('vessel', 'pot', 'Removable inner pot', 'buy', 'body');
  add('vessel', 'lid', 'Vented lid assembly', 'buy', 'body');
  add('vessel', 'vent', 'Removable steam vent insert', 'buy', 'lid');
  add('heating', 'plate', 'Heating plate assembly', 'buy', 'body');
  add('heating', 'sensor', 'Pot temperature sensor', 'buy', 'plate');
  add('protection', 'cutoff', 'Independent thermal cutoff', 'buy', 'plate');
  add('protection', 'barrier', 'Thermal barrier', 'buy', 'body');
  add('controls', 'controller', 'Cook and keep-warm controller', 'buy', 'base');
  add('controls', 'panel', 'User interface panel', 'make', 'body');
  add('power', 'cord', 'Appliance cord and strain relief', 'buy', 'base');
  add('power', 'harness', 'Appliance wiring harness', 'buy', 'base');
  return {
    product: { id: 'Vented rice cooker', version: 1, units: 'mm', parts, instances },
    groups, hardware: ['washer', 'socket-bolt'],
    review: ['Pot, heater and sensor contact geometry', 'Steam path and lid removal',
      'Food-contact materials', 'Supply market, insulation and independent overheat protection',
      'Supplier specifications, compliance review and physical testing required'],
  };
}

// Design questions for the vented concept. Keep rules next to the associated parts.
export const knowledge = {
  assembly: {
    parts: ['body', 'plate', 'sensor', 'pot', 'lid', 'vent', 'base'],
    sequence: ['Locate the pot against the heater and sensor', 'Reserve the lid and steam path',
      'Plan base access around these interfaces'],
    failure: 'A pot can sit on the housing rim before it reaches the sensor.',
    check: 'Show the contact stack in section and identify the tolerances needed to verify seating.',
  },
  materials: {
    parts: ['pot', 'lid', 'vent', 'barrier', 'body'],
    sequence: ['Map food, steam, hot and touch surfaces', 'Request grades and coating data per zone'],
    failure: 'A housing material can be mistakenly assigned to a food-contact surface.',
    check: 'List missing food-contact, cleaning and temperature evidence by part and market.',
  },
  tooling: {
    parts: ['body', 'base', 'panel', 'cord'],
    sequence: ['Choose a housing split around base access', 'Mark pull directions, ribs, bosses and cord exit'],
    failure: 'A recessed panel or cable exit can trap the mould core.',
    check: 'Review undercuts and wall transitions in section before proposing tooling.',
  },
  service: {
    parts: ['lid', 'pot', 'vent', 'base', 'harness'],
    sequence: ['Separate daily cleaning from technician access', 'Trace pot lift and vent removal with the base closed'],
    failure: 'Condensation can reach the controls during lid removal.',
    check: 'Show the cleaning path, drainage and the boundary around electrical parts.',
  },
  power: {
    parts: ['cord', 'harness', 'controller', 'plate', 'sensor', 'cutoff', 'barrier'],
    sequence: ['Identify target market and supply', 'Request heater, controller and protection ratings'],
    failure: 'A failed temperature sensor can invalidate the normal heating control.',
    check: 'Keep independent protection and isolation review open for a qualified appliance engineer.',
  },
  sourcing: {
    parts: ['pot', 'plate', 'sensor', 'lid', 'vent'],
    sequence: ['Request capacity and pot profile', 'Compare compatible vessel, heater and lid sets'],
    failure: 'Equal nominal capacity does not establish matching rim or bottom geometry.',
    check: 'Ask for mating drawings and tolerances before selecting a supplier set.',
  },
  validation: {
    parts: ['pot', 'vent', 'sensor', 'cutoff', 'cord'],
    sequence: ['Separate simulated checks from physical evidence', 'Assign unresolved tests to qualified reviewers'],
    failure: 'Normal cooking can conceal faults involving steam, sensor loss or cord retention.',
    check: 'Return a test matrix covering normal use, cleaning and fault conditions with evidence still needed.',
  },
};
