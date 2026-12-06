/**
 * A ZONE'S FAR SIGNATURE — what a megaworld's zone looks like from another zone's horizon, read from what its level
 * already says, never written by hand: the ramps it is painted in, the shape its far land takes, the place that stands
 * up out of it, how tall its ridges are and its trees, its snow and its water. The painted backdrop
 * (matte-paint/backdrop.js) paints a neighbour from it, in the neighbour's colours (gameworld/megaworld.js lays where
 * each zone stands).
 *
 *   farSignature(world, level, stages) → { look, green, silhouette, landmark, ridge, trees, rise, snow, water, inside,
 *                                        said? } | null
 *   farSignatures(world, stages)       → { <zone>: signature }: every zone of the world's megaworld (an isle reached
 *                                        aboard too); {} for a world without one
 *   farLaws(world, stages)             → [{ law, ok, says }]: a far look said must change what is read (it advises)
 *
 *   look        the ramps the backdrop paints from, hex dark to light: { rock, grass, far, foliage, sky, roof } (roof:
 *               a landmark's roofs, the kit's paint or fruit, else its rock)
 *   green       a green land, as the backdrop reads it (era/isekai.js): grass and foliage, no regolith. Snow and trees
 *               are a green land's
 *   silhouette  FAR_SILHOUETTES: how its land stands against the sky, by the first that holds:
 *                 mesa    an airless world (regolith, the void), or a dune or desert world
 *                 sea     a coast: water to the horizon
 *                 trees   a forest or grove (its biocube), or a bamboo wood: a deep tree line
 *                 massif  an upland (its biocube): broad shoulders
 *                 crag    a bare or rocky land (no grass)
 *                 peak    else, a green land's mountains
 *   landmark    a far thing's kind (far-things.js LANDMARK_KINDS) or null: its building's (landmarkOfPlace: a keep, a
 *               ruin, a tower), a castle's keep, its goal's place, a town's spire; in that order
 *   ridge       its nearest far ridge's top and `trees` its own trees' heights (metres): the scale the backdrop sizes
 *               its pieces by (planBackdrop's `scale`)
 *   rise        how high the zone stands over the world's plane (metres): its land's (a mountain land its ridge, a mesa
 *               land's lower, a wood its canopy, the sea none) or its landmark's (FAR_RISE), the higher. Whether it is
 *               seen from afar is its rise against its distance and the land between (the horizon's composer)
 *   snow        its land under snow; `water` 'sea' | 'lake' | 'river' | null
 *   inside      true for a zone with no ground of its own outdoors (a building, a dungeon): its look the world's style,
 *               its landmark what stands for it
 *
 *   said        a far look the megaworld says (`megaworld.far.<zone>`, megaworld.js): what it sets and why, laid over what
 *               is read. Said where what is read is the wrong choice or makes no sense (the citadel stands on a mountain
 *               its map does not show), never to save reading: `why` is required, and farLaws says where one restates
 *               what is read. `look` names a kit or a geocube preset whose colours the zone is seen in
 *
 * The ground it reads is the zone's first outdoor stage (a trail, a glyph map), its kit resolved as the stage builder
 * resolves it: a geocube's outside look (geocube.js lowerGeocube), else the stage's own kit, else the meadow.
 * Pure (a geocube's look is registered by its content, era/style/looks.js: the same cube, the same look).
 */
import { readGameworld, resolveLevel } from './world.js';
import { readGeocube, lowerGeocube, withGeocube } from '../era/geocube.js';
import { ISEKAI_STYLES } from '../era/isekai-tiles.js';
import { lookOf } from '../era/style/looks.js';
import { landmarkOfPlace, BACKDROP_RANKS } from '../matte-paint/backdrop.js';
import { GEOCUBE_PRESETS } from '../era/geocube.js';
import { FAR_SILHOUETTES } from './megaworld.js';

export { FAR_SILHOUETTES };
/** How high a landmark stands (metres): as tall as the backdrop paints one (its back rank's lowest × its share), a ruin
 *  half that, a stronghold squatter, a citadel (a castle on its mountain, a world's centre) the tallest; how much of its
 *  ridge a mesa land stands to. */
const PAINTED = BACKDROP_RANKS.back.height[0] * BACKDROP_RANKS.landmark.height;
export const FAR_RISE = Object.freeze({ keep: PAINTED, tower: PAINTED, ruin: PAINTED / 2, stronghold: PAINTED * 0.8, citadel: PAINTED * 2, mesa: 0.6 });
const OUTDOORS = new Set(['trail', 'map']);
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const hex = (c) => `#${c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
const cardOf = (kit) => ISEKAI_STYLES[kit] ?? lookOf(kit)?.card ?? null;
const biocubeOf = (b) => (typeof b === 'string' ? b : isObj(b) ? b.from ?? b.preset ?? null : null);
const waterOf = (w) => (!isObj(w) ? null : w.coast ? 'sea' : w.lake ? 'lake' : w.river ? 'river' : null);

/** A stage's ground as the stage builder resolves it: { kit, snow, water, dunes, biocube }. */
function groundOf(m) {
  if (m.kind === 'map') {
    const lv = m.level ?? {};
    if (lv.geocube === undefined) return { kit: lv.kit ?? 'isekai-meadow', snow: false, water: null, dunes: false, biocube: biocubeOf(lv.biocube) };
    const cube = readGeocube(lv.geocube), O = cube.outside ?? {};
    return { kit: lv.kit ?? lowerGeocube(cube, 'outside').kit, snow: cube.snow !== undefined && cube.snow !== false, water: waterOf(O.water), dunes: !!O.dunes, biocube: biocubeOf(lv.biocube ?? cube.biocube) };
  }
  const g = m.geocube !== undefined ? withGeocube(m) : m, ground = isObj(g.trail) ? g.trail.ground ?? {} : {};
  return { kit: g.kit ?? g.style ?? 'isekai-meadow', snow: g.snow !== undefined && g.snow !== false, water: waterOf(ground.water), dunes: !!ground.dunes, biocube: biocubeOf(g.biocube) };
}

/** A zone with no ground of its own outdoors: the world's style, as its level resolves it. */
function styleGround(style) {
  if (style?.geocube === undefined) return { kit: style?.kit ?? 'isekai-meadow', snow: false, water: null, dunes: false, biocube: null };
  const cube = readGeocube(style.geocube);
  return { kit: lowerGeocube(cube, 'outside').kit, snow: cube.snow !== undefined && cube.snow !== false, water: waterOf(cube.outside?.water), dunes: !!cube.outside?.dunes, biocube: biocubeOf(cube.biocube) };
}

/** The place that stands up out of a level, seen from afar (the header's order), or null. */
function landmarkOf(L) {
  if (L.building) return landmarkOfPlace(L.building.use);
  if (L.places?.castle) return 'keep';
  const goal = Object.values(L.glyphs?.plan?.key ?? {}).find((k) => k?.goal?.use)?.goal.use ?? L.goal?.place ?? L.goal?.use;
  if (goal) return landmarkOfPlace(goal);
  return L.places?.town ? 'tower' : null;
}

/** The kit a said `look` names: a written kit, else a geocube preset's outside look. */
function lookKit(name, at) {
  if (cardOf(name)) return name;
  if (GEOCUBE_PRESETS[name]) return lowerGeocube(readGeocube(name), 'outside').kit;
  throw new Error(`gameworld: megaworld${at}.look '${name}' is neither a kit (${Object.keys(ISEKAI_STYLES).join(', ')}) nor a geocube preset`);
}
const r2 = (v) => Math.round(v * 100) / 100;
const riseOf = (silhouette, ridge, trees, landmark) => r2(Math.max(silhouette === 'sea' ? 0 : silhouette === 'trees' ? trees?.[1] ?? 0 : silhouette === 'mesa' ? (ridge ?? 0) * FAR_RISE.mesa : ridge ?? 0, landmark ? FAR_RISE[landmark] : 0));

/** A zone's far signature (the header). */
export function farSignature(world, level, stages = []) {
  const G = readGameworld(world), L = G.levels[level];
  if (!L) return null;
  const out = stages.find((s) => s.level === level && OUTDOORS.has(s.section) && s.manifest);
  const gr = out ? groundOf(out.manifest) : styleGround(resolveLevel(world, level).style), st = cardOf(gr.kit) ?? ISEKAI_STYLES['isekai-meadow'];
  const F = world?.megaworld?.far?.[level], saidKit = F && F.look !== undefined ? lookKit(F.look, `.far.${level}`) : null, said = saidKit ? cardOf(saidKit) : null;
  const P = (said ?? st).palette, ramp = (...ks) => (P[ks.find((k) => P[k])] ?? P.rock).map(hex);
  const airless = !!st.void || st.trail?.wear === 'regolith' || (!st.grass && !P.foliage);
  const green = !!(st.grass && P.foliage) && st.trail?.wear !== 'regolith';
  const silhouette = airless || gr.dunes || gr.biocube === 'desert' ? 'mesa'
    : gr.water === 'sea' || gr.biocube === 'seabed' ? 'sea'
    : gr.biocube === 'forest' || gr.biocube === 'grove' || P.culm ? 'trees'
    : gr.biocube === 'upland' ? 'massif'
    : gr.biocube === 'bare' || !st.grass ? 'crag'
    : 'peak';
  const read = {
    look: { rock: ramp('rock'), grass: ramp('grass'), far: ramp('far'), foliage: ramp('foliage', 'grass'), sky: ramp('sky', 'far'), roof: ramp('paint', 'fruit') },
    green, silhouette, landmark: landmarkOf(L),
    ridge: st.layers?.find((l) => !l.skirt)?.height?.[1] ?? null, trees: st.trees?.heights ? [...st.trees.heights] : null,
    // (a zone a slice leaves unbuilt has no stages: it is read from its level's words, and stands outdoors)
    snow: green && gr.snow, water: gr.water, inside: !out && !(Array.isArray(world?.megaworld?.slice) && !world.megaworld.slice.includes(level)),
  };
  read.rise = riseOf(read.silhouette, read.ridge, read.trees, read.landmark);
  if (!F) return read;
  // (a far look said: its words over what is read, its rise read anew from them unless it says its own)
  const { why, look: _l, ...set } = F, sig = { ...read, ...set };
  if (set.rise === undefined) sig.rise = riseOf(sig.silhouette, sig.ridge, sig.trees, sig.landmark);
  const restates = Object.keys(set).filter((k) => set[k] === read[k]).concat(saidKit && saidKit === gr.kit ? ['look'] : []);
  return { ...sig, said: { sets: Object.keys(F).filter((k) => k !== 'why'), why, ...(restates.length ? { restates } : {}) } };
}

/** The laws over the far looks a megaworld says: each must change what its level reads (they advise). */
export function farLaws(world, stages = []) {
  return Object.entries(world?.megaworld?.far ?? {}).map(([z, F]) => {
    const r = farSignature(world, z, stages)?.said?.restates ?? [];
    return { law: 'far-said', ok: !r.length, says: r.length ? `${z}'s far look restates what its level reads (${r.join(', ')}): say a far look only where what is read is the wrong choice` : `${z}'s far look changes what is read: ${F.why}` };
  });
}

/** Every zone's far signature: the rings' and an isle's reached aboard. */
export function farSignatures(world, stages = []) {
  const M = world?.megaworld;
  if (!M) return {};
  const zones = [...new Set([...M.rings.flat(), ...(M.crossings ?? []).flatMap((c) => [c.from, c.to])])];
  return Object.fromEntries(zones.map((z) => [z, farSignature(world, z, stages)]));
}
