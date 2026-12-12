// Skull and jaw are baked separately. Carry the return of the cheek on the
// mandible itself, so its root remains embedded throughout the jaw hinge.
const mouths = {
  deer: { gape: .52, cheek: [.023,.057,.02,.007,.004], tongue: .036 },
  otter: { gape: .85, cheek: [.018,.052,.018,.005,.004], fang: .019, tongue: .036 },
  wolf:      { cheek: [.024, .066, .019, .005, .004], fang: .028, tongue: .043 },
  lion:      { cheek: [.025, .068, .032, .007, .004], fang: .031, tongue: .047 },
  brownBear: { cheek: [.028, .078, .052, .008, .009], fang: .035, tongue: .058 },
  rabbit:    { gape: .68, cheek: [.02, .043, .031, .013, .004], incisor: .014, tongue: .036 },
  horse:     { gape: .45, cheek: [.02, .043, .073, .087, .018, .006], incisor: .023, tongue: .062 },
};

export function shapeMouth(head, id) {
  const { cheek, fang, incisor, tongue, gape } = mouths[id];
  const { jaw, cranium } = head.parts, k = head.units.scale;
  const last = jaw.rows.length - 1;
  // The same 0–35 control spans a smaller opening on long faces.
  if (gape) {
    const d = head.dials.jawOpen;
    d.op = 'chain';
    d.links = [{ parts: [d.part], pivot: d.pivot, weight: gape }];
    d.doc = 'Jaw opening control, scaled by ' + gape + ' for this species';
  }
  const half = ['gum', 'gumR', 'liningR', 'rollR', 'lipR', 'jawR', 'bottom'];
  jaw.slots = [...half, 'jawL', 'lipL', 'rollL', 'liningL', 'gumL'];
  jaw.bandGroups = {};
  Object.assign(head.palette, { Lip: '#392524', Gum: '#713d41', Cavity: '#381d23', Tongue: '#ba666a' });
  for (const [i, [key, , r]] of jaw.rows.entries()) {
    const w = r.gumR[0], z = r.gum, high = cheek[i];
    r.gumR = [.72 * w, z + .001];
    r.lining = [.76 * w, z + high];
    r.roll = [.98 * w, z + high * .98];
    r.lip = [1.1 * w, z - .003];
    r.jaw[0] = Math.max(w, r.jaw[0]);
    r.bottom -= i === 1 ? .012 : i === 2 ? .009 : .003;
    if (i < last) jaw.bandGroups[key + '-' + jaw.rows[i + 1][0]] =
      ['Gum', 'Cavity', 'Lip', i < last - 2 ? 'Jaw' : 'Lip', 'Jaw', 'Jaw'];
  }
  head.regions.web.jaw[2] = .55;
  head.regions.web.cranium[2] = 5.84;
  // Rounded back of the mouth, rising inside the skull at rest.
  const [, root, floor] = jaw.rows[last - 3];
  const width = floor.gumR[0] * 1.06;
  const rise = cheek[last - 3] * 1.35;
  head.ornaments.push({ kind: 'sweep', part: 'jaw', name: 'pharynx', side: 'R', at: [last - 3, .5], space: 'head',
    group: 'Cavity', m: 10, spine: [0, .28, .66, 1, 1.2].map(t => [0, root + width * (.46 - t * .5), floor.gum + t * rise]),
    radii: [.9, 1, .97, .75].map(r => r * width * k) });
  head.regions.tongue = { at: [.35, .001], to: last - .18, slide: .02 * k, width: tongue * k,
    thickness: tongue * .34 * k, lift: 0, seat: .002 * k, groove: .24, tip: 'round', curlMax: 1, swayMax: .5, droop: .5 };
  const tooth = (name, part, x, y, z, length, radius) => {
    const down = part === 'cranium';
    head.ornaments.push({ name, part, group: 'Teeth', kind: 'sweep', space: 'head', m: 7,
      at: down ? [5, 5.5] : [last - .6, .6],
      spine: [-.28, .15, .7, 1].map(t => [x, y - (fang ? .18 : 0) * length * t, z + (down ? -1 : 1) * length * t]),
      radii: [1, .93, fang ? .49 : .87].map(a => a * radius * k) });
  };
  if (fang) {
    const [, y, r] = cranium.rows[5];
    tooth('canine', 'cranium', r.lip[0] * .55, y, r.palate + .006, fang * .85, fang * .25);
    const [, tip, front] = cranium.rows[6];
    for (const [i, x] of [.16, .48].entries())
      tooth('incisor' + i, 'cranium', x * front.lip[0], tip - .017, front.palate + .002, fang * .31, front.lip[0] * .15);
    const [, ly, lr] = jaw.rows[last - 1];
    tooth('lowerCanine', 'jaw', lr.gumR[0] * .83, ly, lr.gum, fang * .58, fang * .19);
  } else if (incisor) {
    const [, y, r] = cranium.rows[6];
    tooth('incisor', 'cranium', incisor * .4, y - .009, r.palate + .003, incisor, incisor * .39);
  }
  // Round the corner into the lip instead of ending the cheek in one flat plane.
  const corner = last - 2;
  const [a, y0, start] = jaw.rows[corner], [b, y1, end] = jaw.rows[corner + 1];
  const mid = {};
  for (const [slot, value] of Object.entries(start)) {
    mid[slot] = Array.isArray(value) ? value.map((v, j) => (v + end[slot][j]) / 2) : (value + end[slot]) / 2;
  }
  for (const slot of ['lining', 'roll']) mid[slot][1] -= (cheek[corner] - cheek[corner + 1]) * .28;
  jaw.rows.splice(corner + 1, 0, ['corner', (y0 + y1) / 2, mid]);
  const groups = jaw.bandGroups[a + '-' + b];
  jaw.bandGroups[a + '-corner'] = [...groups];
  jaw.bandGroups['corner-' + b] = [...groups];
  delete jaw.bandGroups[a + '-' + b];
  head.regions.tongue.to++;
  if (id === 'deer') Object.assign(head.regions.tongue, { at: [1.12, .001], to: 4.52 });
}
