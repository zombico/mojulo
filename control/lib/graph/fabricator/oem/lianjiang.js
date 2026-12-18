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
