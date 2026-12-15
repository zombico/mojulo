// Head units, before the species' head and muzzle multipliers. Paired forms
// are mirrored by the same field that joins the cheeks to the cranium.
export function grandeMuzzle() {
  return {
    eggs: [
      { name: 'muzzle', c: [0,.48,2.56], u: [0,1,-.12], r: [.32,.25,.2], e: .43, bone: 'head', group: 'Belly', join: .13 },
      { name: 'padR', c: [.125,.61,2.516], u: [0,1,-.06], r: [.17,.174,.135], e: .2, bone: 'head', group: 'Belly', join: .085 },
      { name: 'chin', c: [0,.452,2.38], u: [0,1,0], r: [.215,.325,.152], bone: 'head', group: 'Belly', join: .14 },
      { name: 'nose', c: [0,.795,2.605], u: [0,1,.18], r: [.094,.119,.078], bone: 'head', group: 'Nose', join: .026 },
    ],
    mouth: { nose: [0,.83,2.525], centre: [0,.751,2.425], corner: [.275,.605,2.458], pivot: [0,.42,2.52] },
    nose: 'nose',
  };
}

export function grandeCheeks(eggs, at, scale) {
  const fit = (name,c,u,r,e) => Object.assign(eggs.find(x=>x.name===name),
    { c:at(c), u, r:r.map(x=>x*scale), e });
  fit('jowlR',[.36,.306,2.52],[.91,.28,.12],[.324,.226,.217],.32);
  fit('ruffR',[.506,.089,2.55],[.93,.04,-.22],[.377,.295,.249],.61);
}

// A pale eyebrow sweep follows the dark band into the cheek fan.
// Leave the bridge between the two eyes in the coat colour.
export function grandeMask(at, scale, detail) {
  const sweep = (name,group,points,widths) => ({
    name, group, on:'head', weld:true, ...(detail === 'game' ? { levels: 0 } : {}), strokes:[{ both:true, points:points.map(at), r:widths.map(w=>w*scale) }],
  });
  return [
    sweep('mask','Patch',[[.157,.66,2.765],[.304,.61,2.777],[.53,.44,2.682],[.78,.27,2.56],[.89,.13,2.51]],
      [.081,.195,.152,.076,.012]),
    sweep('mantle','Belly',[[.062,.613,2.98],[.265,.53,3.006],[.504,.39,2.902],[.695,.283,2.79],[.81,.16,2.735]],
      [.035,.084,.079,.048,.009]),
  ];
}

export const grandeEye = { portrait:true, az:26, el:.5, r:.174, proud:.47,
  rest:{ lid:9, at:58, iris:38, pupil:24, toe:5, browR:[1.02,.19,.22] } };

export const grandeColours = {
  Body:'#886f63', Belly:'#ffe3bf', Patch:'#36272a', EarInner:'#ac6e5f',
  Iris:'#995729', Pupil:'#21151a', Sclera:'#fff4dd', Nose:'#281b1b', Ink:'#321c1b',
};

// Keep the stride pivots fixed. Give the shoulder a sloping seat under the
// ruff and carry the dark glove up the forearm, clear of the elbow crease.
export function grandeBody(B, tufts) {
  const egg = name => B.eggs.find(e => e.name === name);
  const neck = egg('neck'), chest = egg('chest');
  neck.r = [.32, chest.r[1] * 1.04, chest.r[2] * .84];
  neck.join = .21;
  chest.r[1] *= 1.21;
  chest.r[2] *= 1.08;
  // Blend the haunches into the belly, leaving the sole and toe targets fixed.
  const belly = egg('belly'), front = egg('front'), thigh = egg('haunchR');
  belly.r[1] *= 1.14;
  front.r[1] *= 1.12;
  thigh.r[1] *= 1.22;
  thigh.join = .32;
  // The generic brush has a slim neck. Carry the fur back into the
  // haunch instead, keeping the tail pivots and ring centres fixed.
  const base = egg('tail0'), middle = egg('tail1'), brush = egg('tail2'), end = egg('tail3');
  if (base && middle && brush && end) {
    base.c = [base.c[0], base.c[1], base.c[2]+.112];
    base.r = [.69, .46, .43];
    base.join = .32;
    middle.c = [middle.c[0], middle.c[1], middle.c[2]+.074];
    middle.r = [.61, .54, .51];
    middle.join = .42;
    brush.r = [.54, .575, .55];
    end.r = [.44, .43, .415];
    if (tufts > 0) for (const [i, dx, dz, len] of [[0,.28,.15,.45],[1,.19,.28,.39]]) {
      B.tufts.push({ name: `brushFringe${i}R`, root: [dx, base.c[1]+.12, base.c[2]+dz],
        aim: [.46,-1,.08], len: len*tufts, r: .152, curl: 22, bend: [-1,0,-.35],
        bone: 'tail', join: .085 });
    }
  }
  const [x, y, z] = B.joints.shoulder;
  B.eggs.push(
    { name: 'mantleR', c: [x*.72,y-.075,z+.075], u: [1,0,-.46], r: [.46,.32,.245],
      hint: [0,1,0], bone: 'torso', join: .17 },
    { name: 'bib', c: [0,chest.r[2]*.78,z-.03], u: [0,-.38,1], r: [.49,.34,.22],
      hint: [1,0,0], bone: 'torso', group: 'Belly', join: .14 }
  );
  const arm = B.limbs.find(l => l.name === 'upperArmR');
  const fore = B.limbs.find(l => l.name === 'foreArmR');
  Object.assign(arm, { ra: .266, rb: .192, join: .115 });
  Object.assign(fore, { ra: .218, rb: .162, join: .072, group: 'Patch' });
  const paw = egg('pawR'), foot = egg('footR');
  paw.r = paw.r.map((v,i) => v * [1.18,1.54,1.58][i]);
  paw.join = .06;
  foot.r = foot.r.map((v,i) => v * [1.1,1.28,1.08][i]);
  const digits = B.digits;
  for (const [key, scale] of Object.entries({ at: 1.24, offset: 1.58, len: 1.13, r: 1.6 }))
    digits[key] = digits[key].map(v => v * scale);
  digits.fan = [-42,-18,2,21,63];
  if (tufts > 0) for (const [i,dx,dz,len] of [[0,.66,.17,.48],[1,.80,.09,.42]]) {
    B.tufts.push({ name: `shoulder${i}R`, root: [x*dx,.22,z+dz], aim: [.87,.55,-.38],
      len: len*tufts, r: .15, curl: 24, bend: [0,0,-1], bone: 'torso', join: .065 });
  }
}
