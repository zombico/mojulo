// Finish the existing rings in place. Keep their names, so joints and species markings
// still address the same surfaces and a wing case can still open independently.
import { SLOT_FAMILIES } from '../polygonizer/station-loft-plan.js';
import { paintParts } from '../polygonizer/body-paint.js';
import { cosd, sind } from './ring.js';

function tint(base, target, f) {
  if (!/^#[0-9a-f]{6}$/i.test(base)) return base;
  return '#' + [1, 3, 5].map((i) => Math.round(parseInt(base.slice(i, i + 2), 16) * (1 - f)
    + parseInt(target.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('');
}

// Two half-domes sharing a centre line. One arc wraps over the flank, the
// return arc closes inside the abdomen. A narrow chamfer catches the seam.
export function wingCase(part, rings) {
  part.stations.forEach(({ points }, j) => {
    const { c, r } = rings[j], width = c[0] + r[0], slots = SLOT_FAMILIES[part.slots];
    slots.forEach((slot, i) => {
      const half = slots.length / 2, outer = i > half;
      // Reserve only five degrees for the painted suture, even on coarse rings.
      const angle = outer ? 5 + (slots.length - i - 1) * 175 / (half - 1) : 180 * i / half;
      const x = outer ? .012 + .988 * sind(angle) : .012 * (1 - sind(angle));
      const z = (outer ? 1 : .97) * cosd(angle);
      points[slot] = [width * x, c[1], c[2] + r[1] * z];
    });
  });
  return part;
}

export function finishChitin(plan, sections, wings, finish) {
  const palette = plan.palette;
  const paint = [];
  // The thicker leading edge stays opaque against light backgrounds.
  wings?.forEach((wing, i) => {
    if (!['membrane', 'narrow'].includes(wing.form)) return;
    const part = 'wing' + (i === 0 ? 'Fore' : i === 1 ? 'Hind' : i);
    palette.WingSpar = tint(palette.Wing, palette.Leg, .56);
    paint.push({ part, t: [0, .09], group: 'WingSpar' });
  });
  function tone(group, suffix, colour, amount) {
    const name = 'Chitin' + group + suffix + Math.round(amount * 100);
    palette[name] = tint(palette[group], colour, amount);
    return name;
  }
  const light = (g, f = .18) => tone(g, 'Edge', '#ffe2a8', f);
  const dark = (g) => tone(g, 'Fold', '#110f18', .49);
  for (const part of plan.segments) {
    const { name, group } = part, sec = sections[name];
    if (!palette[group]) continue;
    if (sec?.F.plates) {
      const { n, per } = sec, edge = light(group), fold = dark(group);
      const shield = n === 1;
      // The ridge sits just inboard of the flared rim. Keep the underside and
      // leg sockets unchanged. The outer lip of a crab has a toothed outline.
      part.stations.forEach(({ points }, i) => {
        const { w, h } = sec.at(sec.stations[i].u);
        const keys = SLOT_FAMILIES[part.slots], count = keys.length;
        for (const sign of [-1, 1]) {
          const side = Math.round(count / 4), rim = keys[(count + sign * side) % count];
          const shoulder = keys[(count + sign * (side - 1)) % count];
          points[rim][0] *= 1 + (sec.F.teeth && i % 2 ? .11 : .035);
          points[shoulder][0] += sign * sec.S[0] * w * .035;
          points[shoulder][2] -= h * .09;
        }
        points.front[2] += h * (shield ? .08 : .12);
      });
      paint.push({ part: name, t: [.33, .49], group: edge }, { part: name, t: [.5, .67], group: fold });
      if (shield) {
        paint.push({ part: name, t: [0, .16], run: [.12, .8], group: light(group, .14) });
      } else {
        for (let i = 1; i < n; i++) paint.push({ part: name, u: [i * per - 1, i * per], t: [0, .5], group: fold });
      }
    }
    if (/^elytron\d*R$/.test(name)) {
      const id = name.slice(0, -1);
      if (finish === 'jewel') {
        palette.CaseBlue = tint(palette[group], '#159baa', .67);
        palette.CaseGold = tint(palette[group], '#b8bb43', .46);
        paint.push({ part: id, t: [.22, .39], group: 'CaseBlue' },
          { part: id, t: [.39, .56], group: 'CaseGold' });
      }
      paint.push({ part: id, t: [0, .09], group: dark(group) },
        { part: id, t: [.13, .23], run: [.16, .74], group: light(group, .1) });
    }
    if (/^metasoma\d+$/.test(name)) paint.push({ part: name, run: [0, .2], group: dark(group) });
    if (group === 'Eye') paint.push({ part: name.slice(0, -1), run: [.41, .5], t: [0, .14], group: light(group, .49) });
    if (/(Finger|Dactyl)R$/.test(name)) paint.push({ part: name.slice(0, -1), run: [.65, 1], group: dark(group) });
  }
  for (const [group, exp] of [['Leg', /(?:Femur|Tibia)R$/], ['Claw', /PalmR$/]]) {
    const names = plan.segments.filter((p) => exp.test(p.name)).map((p) => p.name.slice(0, -1));
    if (names.length) paint.push({ part: names, run: [0, .14], group: dark(group) },
      { part: names, run: [.7, .91], group: light(group, group === 'Leg' ? .13 : .25) });
  }
  // Authored stripes, spots and overrides always win.
  const layers = Object.fromEntries(plan.segments.map((p) => [p.name, { ...p, layer: 1, slots: SLOT_FAMILIES[p.slots] }]));
  paintParts(layers, paint);
  for (const part of plan.segments) {
    const layer = layers[part.name];
    if (layer.bandGroups) part.bandGroups = layer.bandGroups;
  }
}
