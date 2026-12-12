// GeoCity already owns its street grade, furniture and repeat plans. Select among
// the accepted stamps, then split only their templates. No added obstruction or
// second street network, and nothing expands into the static skyline mesh.
import { streetGridNames, streetSignFaces } from '../city/street-signs.js';

export const GEO_FIXTURE_LIMIT = 32;
const dist = ({ pos }, { at }) => Math.hypot(pos[0] - at[0], pos[1] - at[1]);
const select = (entries, spec, limit) => new Set(entries.map(t => [t, dist(t, spec)])
  .filter(([, d]) => d <= spec.radius).sort((a, b) => a[1] - b[1]).slice(0, limit).map(([t]) => t));
const eligibleFront = new Set(['shop-sign', 'shopopen-sign', 'blade-board']);
const eligibleKit = new Set(['lamp', 'signal']);

export function selectGeoPolish(stamps, spec, frontage = false) {
  if (!spec?.polish) return null;
  const keys = frontage ? eligibleFront : eligibleKit;
  const entries = [...stamps].flatMap(([k, list]) => keys.has(k.split(':')[0]) ? list : []);
  return select(entries, spec, frontage ? spec.limit : GEO_FIXTURE_LIMIT);
}

export function splitGeoRepeat(repeat, selected, template) {
  if (!template || !selected?.size) return [repeat];
  const close = repeat.transforms.filter(t => selected.has(t));
  if (!close.length) return [repeat];
  const other = repeat.transforms.filter(t => !selected.has(t));
  return [
    // Keep an ordinary repeat visible up to the original reach, but the selected
    // high-detail stamp still lives in the same near/cone layer (no double drawn).
    ...(other.length ? [{ ...repeat, transforms: other }] : []),
    { ...repeat, group: repeat.group + ':polished', transforms: close, template },
  ];
}

export function labelGeoSigns(stamps, roadAt, lines, spec, seed, near, kit) {
  if (!spec || !stamps.length) return { plain: stamps, named: [], signs: [] };
  const X = streetGridNames(lines.filter(l => l.axis === 'ns').map(l => l.at), 'x', seed, spec.mode);
  const Y = streetGridNames(lines.filter(l => l.axis === 'ew').map(l => l.at), 'y', seed, spec.mode);
  const wanted = select(stamps.filter(t => roadAt.has(t)), spec, spec.limit);
  const signs = [], named = [];
  for (const transform of wanted) {
    const [x, y] = roadAt.get(transform), xRoad = Y.get(y), yRoad = X.get(x);
    if (!xRoad || !yRoad) continue;
    signs.push({ at: transform.pos, xRoad, yRoad });
    named.push({
      group: 'geocity:sign:named', transforms: [transform],
      template: streetSignFaces([{ x: 0, y: 0, z: 0, xRoad, yRoad }]),
      near, compact: true, ...kit,
    });
  }
  return { plain: stamps.filter(t => !named.some(r => r.transforms[0] === t)), named, signs };
}
