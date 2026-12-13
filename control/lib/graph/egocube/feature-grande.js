// Head units, before the species' head and muzzle multipliers. Paired forms
// are mirrored by the same field that joins the cheeks to the cranium.
export function grandeMuzzle() {
  return {
    eggs: [
      { name: 'muzzle', c: [0,.48,2.56], u: [0,1,-.12], r: [.32,.25,.2], e: .43, bone: 'head', group: 'Belly', join: .13 },
      { name: 'padR', c: [.125,.605,2.516], u: [0,1,-.06], r: [.17,.174,.135], e: .2, bone: 'head', group: 'Belly', join: .085 },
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
export function grandeMask(at, scale) {
  const sweep = (name,group,points,widths) => ({
    name, group, on:'head', weld:true, strokes:[{ both:true, points:points.map(at), r:widths.map(w=>w*scale) }],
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
