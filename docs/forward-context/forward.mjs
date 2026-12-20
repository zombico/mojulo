// Read-only study. The caller supplies the study's public interface, never a global.
const source = 'https://github.com/zombico/mojulo/tree/fc991e028cd77e44eb8d228dbf2994006895d4b4/docs/cosmos-composition/mandala';
const drawers = new Map([
  ['weather.rain', ['Rain reaches exposed cells in the selected region.', 'rain shower precipitation downpour', 'rain', 'Coastal rain for 2 s added 6.732 m³ outside the roof.']],
  ['form.roof', ['Shelter blocks direct rain. Existing moisture stays with the ground.', 'roof pavilion cover shelter sheltered eaves dry', 'move', 'The moved roof released its old floor and covered damp sand.']],
  ['rupa.water', ['Water can flow across a coverage boundary.', 'water flow runoff pour pool puddle flood', 'pour', 'A 160 L pour led to 3.62 cm under the roof after 0.45 s.']],
  ['rupa.soil', ['Sand softness affects new impressions. Stone stays rigid.', 'soil sand stone softness soft ground', 'soft', 'Halving shore softness preserved the earlier impression.']],
  ['life.contact', ['A sole can pick up moisture and carry it to another surface.', 'boot boots foot feet sole walk contact', 'boot', 'The same walk without a pour left no transfers.']],
  ['surface.marks', ['Wet transfers and impressions are distinct. Inspect the transfer flag.', 'marks mark footprint footprints tracks wet transfer', null, 'Four wet transfers crossed onto stone after the pour.']]
]);
const edges = [
  ['form.roof','masks direct exposure to','weather.rain'],
  ['weather.rain','supplies','rupa.water'],
  ['rupa.water','can wet','life.contact'],
  ['life.contact','can leave transfers or impressions in','surface.marks'],
  ['rupa.soil','modulates impressions in','surface.marks']
];

function trace(from, to) {
  const queue = [[from, []]], seen = new Set([from]);
  for (const [id, path] of queue) {
    if (id === to) return { path, kind: 'documented relationship, not an observed event' };
    for (const edge of edges) {
      if (edge[0] !== id || seen.has(edge[2])) continue;
      seen.add(edge[2]);
      queue.push([edge[2], [...path, edge]]);
    }
  }
  return { error: 'No documented directed path', from, to };
}

function observe(world, x, z) {
  if (![x,z].every(Number.isFinite)) return { error: 'Supply finite x and z in metres' };
  const cell = world.sample(x,z);
  if (!cell) return { error: 'Outside study' };
  const s = world.state();
  return { x, z, tick: s.tick, seconds: s.tick * .05,
    roofX: s.pavilion.x, roofZ: s.pavilion.z, covered: cell.cover,
    directRain: cell.rain, wetness: cell.wetness, depthM: cell.depth,
    material: cell.material, softness: cell.softness, sole: s.player.T,
    worldMarks: s.marks.length, worldTransfers: s.marks.filter(m => m.transfer).length };
}

export function forwardContext(q = {}, world) {
  const { op = 'orient', id, to, budget = 1600 } = q;
  if (!Number.isSafeInteger(budget) || budget < 128) return { error: 'Minimum budget is 128 UTF-8 bytes' };
  const live = ['state','sample'].every(k => typeof world?.[k] === 'function');
  function read() {
    switch (op) {
      case 'orient': return {
        study: 'Mojulo 4 / coastal relationships', mode: live ? 'attached reader' : 'portable knowledge',
        domains: [...drawers.keys()], calls: ['locate text','inspect id','trace id to','recall id','resolve id','observe x z'],
        start: 'Locate the concern. Inspect adjacent causes. Trace a direction. Check evidence against the current world.',
        limits: 'Read only. Recorded experiments describe the tidal mill. A connected interface does not prove an edit succeeded.'
      };
      case 'locate': {
        if (typeof q.text !== 'string' || !q.text.trim()) return { error: 'Supply text' };
        const words = new Set(q.text.toLowerCase().match(/[a-z]+/g));
        const matches = [];
        for (const [key,[,terms]] of drawers) {
          const hits = terms.split(' ').filter(t => words.has(t));
          if (hits.length) matches.push({ id: key, hits });
        }
        return { matches: matches.sort((a,b) => b.hits.length - a.hits.length) };
      }
      case 'observe': return live ? observe(world,q.x,q.z) : { error: 'Attach a Mandala reader first' };
      case 'trace': case 'inspect': case 'recall': case 'resolve': break;
      default: return { error: 'Unknown operation. Use orient.' };
    }
    if (!drawers.has(id) || (op === 'trace' && !drawers.has(to))) return { error: 'Unknown address. Use locate.' };
    const [principle,,edit,evidence] = drawers.get(id);
    if (op === 'trace') return trace(id,to);
    if (op === 'inspect') return { id, principle, edges: edges.filter(([a,,b]) => a === id || b === id) };
    if (op === 'recall') return { id, recorded: evidence, source: source + '/README.md' };
    return { id, reader: live, documentedEdit: edit, applyInterface: typeof world?.apply === 'function',
      executed: false, guide: source + '/GUIDE.md' };
  }
  const result = read();
  const bytes = new TextEncoder().encode(JSON.stringify(result)).length;
  return bytes <= budget ? result : { error: 'Increase budget', requiredBytes: bytes };
}

export function compare(before, after) {
  if (!before || !after || before.error || after.error || before.x !== after.x || before.z !== after.z)
    throw new Error('Compare successful observations of the same point');
  const changed = {}, unchanged = [];
  for (const key of Object.keys(before)) {
    if (before[key] === after[key]) unchanged.push(key);
    else changed[key] = [before[key], after[key]];
  }
  return { changed, unchanged };
}
