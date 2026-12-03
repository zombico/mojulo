/**
 * A ZONE'S FAR SIGNATURE — what a megaworld's zone looks like from another zone's horizon, read from what its level
 * already says, never written by hand: the ramps it is painted in, the shape its far land takes, the place that stands
 * up out of it, how tall its ridges are and its trees, its snow and its water. The painted backdrop
 * (matte-paint/backdrop.js) paints a neighbour from it, in the neighbour's colours (gameworld/megaworld.js lays where
 * each zone stands).
 *
 *   farSignature(world, level, stages) → { look, green, silhouette, landmark, ridge, trees, snow, water, inside } | null
 *   farSignatures(world, stages)       → { <zone>: signature }: every zone of the world's megaworld (an isle reached
 *                                        aboard too); {} for a world without one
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
 *   snow        its land under snow; `water` 'sea' | 'lake' | 'river' | null
 *   inside      true for a zone with no ground of its own outdoors (a building, a dungeon): its look the world's style,
 *               its landmark what stands for it
 *
 * The ground it reads is the zone's first outdoor stage (a trail, a glyph map), its kit resolved as the stage builder
 * resolves it: a geocube's outside look (geocube.js lowerGeocube), else the stage's own kit, else the meadow.
 * Pure (a geocube's look is registered by its content, era/style/looks.js: the same cube, the same look).
 */
import { readGameworld, resolveLevel } from './world.js';
import { readGeocube, lowerGeocube, withGeocube } from '../era/geocube.js';
import { ISEKAI_STYLES } from '../era/isekai-tiles.js';
import { lookOf } from '../era/style/looks.js';
import { landmarkOfPlace } from '../matte-paint/backdrop.js';

export const FAR_SILHOUETTES = Object.freeze(['mesa', 'sea', 'trees', 'massif', 'crag', 'peak']);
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

/** A zone's far signature (the header). */
export function farSignature(world, level, stages = []) {
  const G = readGameworld(world), L = G.levels[level];
  if (!L) return null;
  const out = stages.find((s) => s.level === level && OUTDOORS.has(s.section) && s.manifest);
  const gr = out ? groundOf(out.manifest) : styleGround(resolveLevel(world, level).style), st = cardOf(gr.kit) ?? ISEKAI_STYLES['isekai-meadow'];
  const P = st.palette, ramp = (...ks) => (P[ks.find((k) => P[k])] ?? P.rock).map(hex);
  const airless = !!st.void || st.trail?.wear === 'regolith' || (!st.grass && !P.foliage);
  const green = !!(st.grass && P.foliage) && st.trail?.wear !== 'regolith';
  const silhouette = airless || gr.dunes || gr.biocube === 'desert' ? 'mesa'
    : gr.water === 'sea' || gr.biocube === 'seabed' ? 'sea'
    : gr.biocube === 'forest' || gr.biocube === 'grove' || P.culm ? 'trees'
    : gr.biocube === 'upland' ? 'massif'
    : gr.biocube === 'bare' || !st.grass ? 'crag'
    : 'peak';
  return {
    look: { rock: ramp('rock'), grass: ramp('grass'), far: ramp('far'), foliage: ramp('foliage', 'grass'), sky: ramp('sky', 'far'), roof: ramp('paint', 'fruit') },
    green, silhouette, landmark: landmarkOf(L),
    ridge: st.layers?.find((l) => !l.skirt)?.height?.[1] ?? null, trees: st.trees?.heights ? [...st.trees.heights] : null,
    snow: green && gr.snow, water: gr.water, inside: !out,
  };
}

/** Every zone's far signature: the rings' and an isle's reached aboard. */
export function farSignatures(world, stages = []) {
  const M = world?.megaworld;
  if (!M) return {};
  const zones = [...new Set([...M.rings.flat(), ...(M.crossings ?? []).flatMap((c) => [c.from, c.to])])];
  return Object.fromEntries(zones.map((z) => [z, farSignature(world, z, stages)]));
}
