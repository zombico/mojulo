// Resolve the product before importing any specialist shelf. City names are
// mnemonics for industrial specializations, independent of part provenance.
import { INVENTORY } from '../inventory.js';
import { partsIndex } from '../../tooling/parts.js';

const families = [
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

export async function openOemShelf(productName) {
  const entry = typeof productName === 'string' && routes.get(key(productName));
  if (!entry) throw Error('Unknown OEM product family. Choose a family from oemDirectory().');
  const { family, city, sector, load } = entry;
  const { build } = await load();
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
  return { family, city, sector, product, groups, bom, options, review };
}
