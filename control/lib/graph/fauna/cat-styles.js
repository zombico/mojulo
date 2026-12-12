// Dimensions are relative to the sculpted domestic cat. Keep the jaw, pads
// and eye apertures together when changing the width of the face.
export const catStyles = {
  calico: { width: 1.03, ear: .9, flare: .08, bulk: 1.42, tail: 1.1, iris: '#91bb72', inner: '#e5d55d' },
  tuxedo: { width: .96, ear: 1.08, flare: -.06, bulk: 1.32, tail: .84, iris: '#e9ad3b', inner: '#ffe680' },
  sealPoint: { width: .86, ear: 1.29, flare: .26, bulk: 1.12, tail: .68, iris: '#439ede', inner: '#b3ebff' },
  blue: { width: 1.17, ear: .69, flare: .16, bulk: 1.59, tail: 1.21, iris: '#d87923', inner: '#ffcb49' },
  silverTabby: { width: 1, ear: 1, flare: .04, bulk: 1.36, tail: 1, iris: '#82c895', inner: '#cbe977', bars: true },
  ginger: { width: 1.07, ear: 1.07, flare: -.01, bulk: 1.52, tail: 2.05, iris: '#85be64', inner: '#dbea85', ruff: true, bars: true },
  midnight: { width: .93, ear: 1.18, flare: -.14, bulk: 1.22, tail: .77, iris: '#c6d33e', inner: '#ffdd43' },
  snow: { width: 1.09, ear: .88, flare: .12, bulk: 1.47, tail: 1.88, iris: '#67bde4', inner: '#b2e7ff', ruff: true },
};

const white = [.99,.965,.91], ink = [.115,.115,.155], red = [.94,.48,.175];
const blend = (a,b,t) => a.map((x,i) => x + (b[i]-x)*Math.max(0,Math.min(1,t)));

// Bind-space masks. Only the calico uses signed x for asymmetric patches.
export function catColour(style, [x,y,z], g, part, head, tail, leg, original) {
  const side = Math.abs(x), pad = g === 'Muzzle' || g === 'Jaw';
  const bib = part === 'neck' && z < .223 || part.startsWith('fur.bib');
  switch (style) {
    case 'ginger': return original;
    case 'silverTabby':
      if (pad || bib) return white;
      if (g === 'Stripe' || g === 'Tip') return [.21,.23,.26];
      return blend([.91,.91,.89],[.37,.41,.47], (z-(head ? .235 : .105))*(head ? 12 : 6));
    case 'blue': return blend([.59,.66,.73],[.29,.35,.45], (z-.08)*3.6);
    case 'midnight': return blend([.235,.225,.28],[.06,.065,.095], (z-.06)*3);
    case 'snow': return blend([.82,.855,.92],white,z*5);
    case 'sealPoint': {
      const mask = head ? 1.4 - Math.hypot(side/.046,(z-.253)/.034) : 0;
      const point = tail || g === 'Ears' || pad ? 1 : leg ? (.135-z)*12 : head ? Math.max(mask*1.9,(z-.287)*60) : 0;
      return blend([.96,.847,.68],[.225,.148,.14],point);
    }
    case 'tuxedo':
      if (pad || bib || (leg && z < .048)) return white;
      if (head && y > .205 && side < (.286-z)*.59) return white;
      return blend(ink,[.24,.245,.29],(z-.16)*4);
    case 'calico': {
      if (pad || bib || (leg && z < .09)) return white;
      if (head) {
        if (side < (.29-z)*.42 || z < .246) return white;
        return x < -.006 + (z-.285)*.29 ? ink : red;
      }
      if (tail) return z > .385 ? white : z > .31 ? ink : red;
      const wave = Math.sin(32*y+17*x+12*z) + .81*Math.sin(71*z+23*y-42*x) + .38*Math.cos(73*y-58*z);
      return z < .158 || Math.abs(wave)<.32 ? white : wave>0 ? red : ink;
    }
    default: throw new Error('Unknown cat style');
  }
}
