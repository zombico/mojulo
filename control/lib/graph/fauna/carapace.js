// Testudine shell. Each original interval carries a vertebral scute and a
// pair of costals. The marginal plates repeat twice as often. All relief
// shares vertices with the body so there are no separate tiles to detach.
import * as dmath from '../../util/dmath.js';

const arc = [0, 10, 19, 21, 23, 32, 45, 55, 59, 61, 64, 73, 82, 89, 95, 114, 141, 180];
const right = arc.slice(1, -1).map((_, i) => 'shell' + i + 'R');
const slots = ['front', ...right, 'back', ...right.slice().reverse().map((s) => s.slice(0, -1) + 'L')];
const steps = [0, .055, .22, .47, .53, .78, .945];
const mix = (a, b, u) => a + (b - a) * u;

export function carapace(torso, { seam, edge, centre, relief }) {
  const rows = torso.stations, stations = [], bandGroups = {};
  const count = steps.length * (rows.length - 1);
  for (let i = 0; i <= count; i++) {
    const j = Math.min(rows.length - 2, Math.floor(i / steps.length)), a = rows[j], b = rows[j + 1];
    const phase = i % steps.length, t = i === count ? 1 : steps[phase];
    const w = mix(a.r[0], b.r[0], t), top = mix(a.r[1] + a.top, b.r[1] + b.top, t);
    const bottom = mix(a.r[1], b.r[1], t), z = mix(a.at[2], b.at[2], t);
    const points = {}, bands = [];
    for (let k = 0; k < arc.length; k++) {
      // Narrow the crown at the joins. Offset the flanking plates so their
      // seams meet the crown at its widest point.
      const crown = k <= 3, rim = k >= 10 && k <= 13;
      const corner = Math.abs(2 * t - 1);
      const angle = (arc[k] - (k <= 5 ? 6 * corner * Math.min(1, k / 2) : 0)) * Math.PI / 180;
      const groove = k === 3 || k === 9 || (crown && phase === 0) ||
        (!crown && k < 14 && (phase === 3 || phase === 4)) || (rim && phase === 0);
      const height = k <= 13 ? top : bottom;
      const bump = k >= 14 ? 0 : groove ? -relief : relief * (1 - corner) * .75;
      const x = k === 0 || k === arc.length - 1 ? 0 : w * dmath.sin(angle) * (rim ? 1.045 : 1);
      const y = mix(a.at[1], b.at[1], t), h = z + height * (dmath.cos(angle) + bump);
      points[slots[k]] = [x, y, h];
      if (x) points[slots[slots.length - k]] = [-x, y, h];
      if (k === arc.length - 1) break;
      const join = k < 3 ? phase === 0 : phase === 3 || (rim && phase === 0);
      const core = k < 2 ? phase === 2 || phase === 3 || phase === 4 : k === 5 && (phase < 2 || phase > 4);
      // Stagger worn edges and darker growth bands along the existing rings.
      const wear = (j * 5 + k * 3 + phase * 7) % 11;
      const border = wear < 3 ? 'ShellWear' : 'ShellEdge';
      const field = wear < 2 ? 'ShellPatina' : 'Coat';
      bands.push(k >= 14 ? 'Belly' : join || k === 3 || k === 9 || k === 13 ? 'ShellSeam'
        : k === 2 || k === 8 || k === 12 ? border : core ? (wear < 3 ? 'ShellEdge' : 'ShellCentre') : rim ? 'Horn' : field);
    }
    stations.push({ id: 'st' + i, points });
    if (i < count) bandGroups['st' + i + '-st' + (i + 1)] = bands;
  }
  Object.assign(torso, { kind: 'rings', slots: [...slots], mirror: null, stations, bandGroups });
  const blend = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(mix(
    parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0')).join('');
  return { ShellSeam: seam, ShellEdge: edge, ShellCentre: centre,
    ShellWear: blend(edge, '#e8cb8b', .42), ShellPatina: blend(centre, seam, .58) };
}
