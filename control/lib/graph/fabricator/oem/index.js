// Resolve the product before importing any specialist shelf. City names are
// mnemonics for industrial specializations, independent of part provenance.
import { INVENTORY } from '../inventory.js';
import { partsIndex } from '../../tooling/parts.js';

const families = [
  { family: 'cordless-drill', city: 'Yongkang', sector: 'Portable power tools',
    aliases: ['drill', 'd18', 'cordless drills', '电钻', '充电钻'], load: () => import('./yongkang.js') },
  { family: 'rice-cooker', city: 'Lianjiang', sector: 'Cooking appliances',
    aliases: ['rice cookers', '电饭锅', '电饭煲'], load: () => import('./lianjiang.js') },
  { family: 'drone', city: 'Shenzhen', sector: 'Multirotors',
    aliases: ['drones', 'quadcopter', 'd4 pro', '无人机'], load: () => import('./shenzhen.js') },
];
const key = value => value.trim().toLowerCase().replace(/[\s_-]+/g, '-');
const routes = new Map();
for (const entry of families) {
  for (const name of [entry.family, ...entry.aliases]) {
    if (routes.has(key(name))) throw Error('Duplicate OEM alias: ' + name);
    routes.set(key(name), entry);
  }
}

export function oemDirectory() {
  return families.map(({ family, city, sector }) => ({ family, city, sector }));
}

async function loadShelf(productName) {
  const entry = typeof productName === 'string' && routes.get(key(productName));
  if (!entry) throw Error('Unknown OEM product family. Choose a family from oemDirectory().');
  const { family, city, sector, load } = entry;
  const { build, knowledge } = await load();
  const { product, groups, hardware, review } = build();
  const { definitions, bom } = partsIndex(product);
  const assigned = new Set();
  for (const id of Object.values(groups).flat()) {
    if (!definitions.has(id) || assigned.has(id)) throw Error('Invalid OEM group member: ' + id);
    assigned.add(id);
  }
  if (assigned.size !== definitions.size) throw Error('Ungrouped OEM part');
  // Shared options remain outside the BOM until a specific fit is selected.
  const options = hardware.map(id => {
    if (!Object.hasOwn(INVENTORY, id)) throw Error('Unknown Fabricator inventory part: ' + id);
    return INVENTORY[id];
  });
  return { shelf: { family, city, sector, product, groups, bom, options, review }, knowledge };
}

export async function openOemShelf(productName) {
  return (await loadShelf(productName)).shelf;
}

export const OEM_TOPICS = Object.freeze([
  'assembly', 'materials', 'tooling', 'service', 'power', 'sourcing', 'validation',
]);

// Semantic discovery chooses a family. Only curated, requested tasks enter model context.
export async function primeOem(request) {
  if (!request || typeof request !== 'object' || Array.isArray(request) ||
      Object.keys(request).some(k => !['product', 'topics'].includes(k))) {
    throw Error('Expected OEM { product, topics? }');
  }
  const { product: name, topics = ['assembly'] } = request;
  if (!Array.isArray(topics) || !topics.length || topics.length > 3 ||
      new Set(topics).size !== topics.length || topics.some(t => !OEM_TOPICS.includes(t))) {
    throw Error('Choose one to three distinct OEM topics from ' + OEM_TOPICS.join(', '));
  }
  const { shelf, knowledge } = await loadShelf(name);
  const { family, city, product, bom } = shelf;
  const relevant = new Set();
  const tasks = topics.map(topic => {
    const card = knowledge[topic];
    if (!card) throw Error('Missing OEM knowledge for ' + topic);
    for (const id of card.parts) relevant.add(id);
    return { topic, ...structuredClone(card) };
  });
  const parts = product.parts.filter(p => relevant.has(p.id)).map(p => ({
    id: p.id, label: p.label, strategy: p.strategy, basis: p.basis,
    quantity: bom.find(row => row.part === p.id)?.quantity ?? 0,
    ...(p.candidate && { candidate: [p.candidate.maker, p.candidate.model].join(' ') }),
  }));
  if (parts.length !== relevant.size) throw Error('Unknown part in OEM knowledge');
  return { family, city, concept: product.id, tasks, parts,
    guidance: 'Use these as design hypotheses. Distinguish unknowns, simulations and measured results. Verify supplier data before specifying parts.' };
}
