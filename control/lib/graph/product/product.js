import { partsIndex } from '../tooling/parts.js';
import { solveBus } from './electrical.js';

// Mechanical ownership and power connections share occurrence IDs.
// Optional mass is never silently treated as zero in the total.
export function studyProduct(product, stages) {
  const { definitions, occurrences, bom } = partsIndex(product);
  const { source, branches } = product.power;
  const root = product.instances.filter(row => row.parent == null);
  if (root.length !== 1) throw Error('Expected one assembly root');
  const loads = new Set(), supplies = [], missingMass = [];
  let knownMassG = 0;
  for (const row of occurrences.values()) {
    const part = definitions.get(row.part);
    const seen = new Set();
    for (let node = row; node.parent != null; node = occurrences.get(node.parent)) {
      if (seen.has(node.id) || !occurrences.has(node.parent)) throw Error('Invalid assembly path: ' + row.id);
      seen.add(node.id);
    }
    if (!['make','buy'].includes(part.strategy) || !part.basis) throw Error('Missing sourcing basis: ' + part.id);
    if (part.massG == null) missingMass.push(row.id);
    else if (Number.isFinite(part.massG) && part.massG > 0) knownMassG += part.massG;
    else throw Error('Invalid mass: ' + row.id);
    if (part.powerRole === 'source') supplies.push(row.id);
    else if (part.powerRole === 'load') loads.add(row.id);
    else if (part.powerRole != null) throw Error('Unknown power role');
  }
  if (supplies.length !== 1 || supplies[0] !== source.id) throw Error('Expected one matching power source');
  const connected = new Set(loads);
  for (const { id, via } of branches) {
    if (!connected.delete(id)) throw Error('Unexpected power connection: ' + id);
    if (via != null && (!occurrences.has(via) || via === id || via === source.id))
      throw Error('Invalid converter reference: ' + via);
  }
  for (const { drivenBy } of occurrences.values()) {
    if (drivenBy != null && !loads.has(drivenBy)) throw Error('Unknown drive: ' + drivenBy);
  }
  if (connected.size) throw Error('Disconnected load: ' + [...connected]);
  if (!Array.isArray(stages) || !stages.length) throw Error('Missing load profile');
  const results = stages.map(({ name, seconds, outputW }) => {
    if (!Number.isFinite(seconds) || seconds <= 0 || !name) throw Error('Invalid stage');
    if (!outputW || Object.keys(outputW).some(id => !loads.has(id))) throw Error('Unknown demand');
    const bus = solveBus(source, branches.map(b => {
      if (!Object.hasOwn(outputW, b.id)) throw Error('Missing demand: ' + b.id);
      return { ...b, outputW: outputW[b.id] };
    }));
    return { name, seconds, ...bus };
  });
  const status = results.some(s => s.status === 'unresolved') ? 'unresolved'
    : results.some(s => s.status === 'review') ? 'review' : 'within-model';
  const energyWh = status === 'unresolved' ? null : Object.fromEntries(
    ['sourceW','usefulW','lossW'].map(key => [key.slice(0,-1),
      results.reduce((sum, s) => sum + s[key] * s.seconds / 3600, 0)]));
  return { id: product.id, status, bom: bom.map(({part,quantity}) => ({...definitions.get(part),quantity})),
    knownMassG, missingMass, totalMassG: missingMass.length ? null : knownMassG, results, energyWh };
}
