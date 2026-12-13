// A roster is planned before its levels exist. Its IDs are also the level keys;
// playable refs are resolved only by the compiler and never enter the design.
const ID = /^[a-z][a-z0-9-]{0,47}$/;
const WORDS = ['opening', 'worlds', 'fortress'];
const obj = v => v && typeof v === 'object' && !Array.isArray(v);
export const CAMPAIGN_REWARDS = 'campaign-rewards';
export const CAMPAIGN_ABILITIES = Object.freeze({ 'double-jump': { airJumps: 1 }, 'wall-kick': { wall: true } });

export function readSideCampaign(raw, { compiled = false } = {}) {
  const err = why => { throw new Error('campaign: ' + why); };
  const validId = v => typeof v === 'string' && ID.test(v);
  const entry = (e, where, world = false) => {
    const keys = ['id', 'boss', 'name', ...(world ? ['reward', 'ability'] : []), ...(compiled ? ['ref'] : [])];
    if (!obj(e) || Object.keys(e).some(k => !keys.includes(k)) || !validId(e.id) || !validId(e.boss))
      err(where + ' needs short lower-case id and boss IDs');
    if (e.name !== undefined && (typeof e.name !== 'string' || !e.name.trim() || e.name.trim().length > 64)) err(where + '.name is 1–64 characters');
    if (world && !validId(e.reward)) err(where + '.reward needs a short lower-case ID');
    if (e.ability !== undefined && !Object.hasOwn(CAMPAIGN_ABILITIES, e.ability)) err(where + '.ability is double-jump or wall-kick');
    if (e.ref !== undefined && (typeof e.ref !== 'string' || !e.ref.trim())) err(where + '.ref needs a playable level reference');
    return { id: e.id, boss: e.boss, ...(e.name ? { name: e.name.trim() } : {}),
      ...(world ? { reward: e.reward, ...(e.ability ? { ability: e.ability } : {}) } : {}), ...(e.ref ? { ref: e.ref } : {}) };
  };
  if (!obj(raw) || Object.keys(raw).some(k => ![...WORDS, ...(compiled ? ['key'] : [])].includes(k)) ||
      !Array.isArray(raw.worlds) || raw.worlds.length < 1 || raw.worlds.length > 16) err('write { opening, worlds: [1–16 stages], fortress? }');
  const opening = entry(raw.opening, 'opening');
  const worlds = raw.worlds.map((w, i) => entry(w, 'worlds[' + i + ']', true));
  const fortress = raw.fortress === undefined ? null : entry(raw.fortress, 'fortress');
  const rows = [opening, ...worlds, ...(fortress ? [fortress] : [])];
  for (const k of ['id', 'boss', 'reward', 'ref']) {
    const values = rows.flatMap(row => row[k] === undefined ? [] : [row[k]]);
    if (new Set(values).size !== values.length) err('duplicate ' + k);
  }
  if (compiled && (!validId(raw.key) || !opening.ref)) err('a compiled campaign needs a game key and playable opening');
  return { ...(compiled ? { key: raw.key } : {}), opening, worlds, ...(fortress ? { fortress } : {}) };
}

export const campaignRows = c => [c.opening, ...c.worlds, ...(c.fortress ? [c.fortress] : [])];

export function campaignForWorld(raw, world) {
  const c = readSideCampaign(raw), rows = campaignRows(c);
  if (world.camera !== 'side' || !world.characters?.hero) throw new Error('campaign: use camera: side and give the game a hero');
  if (world.megaworld || world.quick || world.topology === 'interconnected' || world.links?.length || world.flow !== undefined)
    throw new Error('campaign: the campaign owns the stage selection flow; remove custom flow, links, quick or interconnected routing');
  if (!Object.hasOwn(world.levels, c.opening.id)) throw new Error('campaign: build the opening in levels.' + c.opening.id);
  if (world.start !== undefined && world.start !== c.opening.id) throw new Error('campaign: start is the opening ID');
  for (const id of Object.keys(world.levels)) {
    const row = rows.find(r => r.id === id);
    if (!row) throw new Error('campaign: levels.' + id + ' has no roster entry');
    if (world.levels[id].sidemap?.boss !== row.boss) throw new Error('campaign: levels.' + id + '.sidemap.boss must match its roster boss ' + row.boss);
  }
  return c;
}

export function compileSideCampaign(c, key, stageRef) {
  const bind = e => { const ref = stageRef(e.id); return { ...e, ...(ref ? { ref } : {}) }; };
  return { key, opening: bind(c.opening), worlds: c.worlds.map(bind), ...(c.fortress ? { fortress: bind(c.fortress) } : {}) };
}

export function campaignDesign(c, levels, made = {}) {
  const annotate = e => ({ ...e, state: made['level-' + e.id + '-0'] ? 'built' : Object.hasOwn(levels, e.id) ? 'authored' : 'planned' });
  return { opening: annotate(c.opening), worlds: c.worlds.map(annotate), ...(c.fortress ? { fortress: annotate(c.fortress) } : {}) };
}

// The core projection also powers the exported shell. Save progress comes
// from successful store outcomes, by roster ID rather than order or pilot.
export function sideCampaign({ opening, worlds, fortress }, built, cleared = []) {
  const all = [opening, ...worlds, ...(fortress ? [fortress] : [])];
  for (const key of ['id', 'boss', 'reward']) {
    const values = (key === 'reward' ? worlds : all).map(w => w[key]);
    if (values.some(v => typeof v !== 'string' || !v.trim()) || new Set(values).size !== values.length)
      throw new Error('Missing or duplicate campaign ' + key);
  }
  const ready = new Set(built), done = new Set(cleared);
  if (!worlds.length || !ready.has(opening.id)) throw new Error('Campaign needs opening and roster');
  const open = done.has(opening.id), final = open && worlds.every(w => done.has(w.id));
  return {
    select: open ? worlds.filter(w => ready.has(w.id)).map(w => w.id) : [opening.id],
    rewards: open ? worlds.filter(w => done.has(w.id)).map(w => w.reward) : [],
    fortress: final,
  };
}

// Pure browser adapter. Uses the existing progression slice and a stable
// ID in it, so rebinding a sketch ref does not discard a clear.
export function buildCampaignProgress(project) {
  const keyOf = id => 'side-campaign:' + id;
  function read(c, completed) {
    const rows = [c.opening, ...c.worlds, ...(c.fortress ? [c.fortress] : [])];
    const cleared = rows.filter(r => completed?.[keyOf(r.id)] === 'success').map(r => r.id);
    const p = project(c, rows.filter(r => r.ref).map(r => r.id), cleared);
    const open = [...new Set([c.opening.id, ...p.select, ...(p.fortress && c.fortress?.ref ? [c.fortress.id] : [])])];
    return { ...p, open, cleared, complete: c.fortress ? p.fortress && cleared.includes(c.fortress.id) : p.fortress, rows };
  }
  return { keyOf, read };
}
