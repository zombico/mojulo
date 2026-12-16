// Coordinates are anatomy-relative. u is the fraction of the face half-width,
// y is studio height before the lower face, chin and pitch transforms.
const presets = {
  'scar-eye-left': ['slash', 'eye', 'left'],
  'scar-eye-right': ['slash', 'eye', 'right'],
  'scar-cheek': ['slash', 'cheek', 'right'],
  'scar-cross': ['cross', 'cheek', 'left'],
  'scar-stitched': ['stitches', 'cheek', 'right'],
  freckles: ['freckles', 'cheek', 'both'],
  'beauty-mark': ['dot', 'under-eye', 'left'],
  'cheek-stripes': ['stripes', 'cheek', 'both'],
  'eye-mask': ['mask', 'eye', 'both'],
  'bridge-band': ['band', 'bridge', 'centre'],
  'forehead-seal': ['seal', 'forehead', 'centre'],
  'cheek-tattoo': ['sweep', 'cheek', 'right'],
  'jaw-runes': ['rune', 'jaw', 'both'],
  'star-dust': ['star', 'under-eye', 'both'],
};
export const FACE_MARKS = Object.freeze(Object.keys(presets));
const motifs = [...new Set([...Object.values(presets).map(p => p[0]), 'diamond'])];
const anchors = ['eye', 'under-eye', 'cheek', 'jaw', 'forehead', 'bridge', 'chin', 'temple'];
const keys = ['motif', 'anchor', 'side', 'colour', 'scale', 'opacity'];
const entries = spec => spec == null ? [] : Array.isArray(spec) ? spec : [spec];

export function faceMarkErrors(spec) {
  const errors = [];
  entries(spec).forEach((item, i) => {
    const at = 'faceMarks[' + i + ']';
    if (typeof item === 'string') {
      if (!FACE_MARKS.includes(item)) errors.push(at + ': expected ' + FACE_MARKS.join(', '));
      return;
    }
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      errors.push(at + ': expected a preset or a mark object');
      return;
    }
    for (const key of Object.keys(item)) if (!keys.includes(key)) errors.push(at + ': unknown control ' + key);
    if (!motifs.includes(item.motif)) errors.push(at + '.motif: expected ' + motifs.join(', '));
    if (!anchors.includes(item.anchor)) errors.push(at + '.anchor: expected ' + anchors.join(', '));
    if (item.side !== undefined && !['left','right','both','centre'].includes(item.side)) errors.push(at + '.side: expected left, right, both or centre');
    if (item.colour !== undefined && !(typeof item.colour === 'string' && /^#[a-f0-9]{6}$/i.test(item.colour))) errors.push(at + '.colour: expected #rrggbb');
    for (const [key, min, max] of [['scale', .25, 2], ['opacity', 0, 1]]) {
      const v = item[key];
      if (v !== undefined && !(Number.isFinite(v) && v >= min && v <= max)) errors.push(at + '.' + key + ': expected ' + min + ' to ' + max);
    }
  });
  return errors;
}

export function resolveFaceMarks(spec) {
  const errors = faceMarkErrors(spec);
  if (errors.length) throw new Error(errors.join('; '));
  return entries(spec).map(item => {
    if (typeof item !== 'string') return { ...item };
    const [motif, anchor, side] = presets[item];
    return { motif, anchor, side };
  });
}

// A stamp is a short list of flat triangles. The same projection as the eye
// and mouth layers puts it on the skin without adding another mesh.
export function drawFaceMarks(marks, { eye, level, half, down, lip, project }) {
  const low = level - down;
  const positions = {
    eye: [eye + half * .2, level], 'under-eye': [eye + half * .42, low - .063],
    cheek: [eye + half * .29, (low + lip) / 2], temple: [eye + half * 1.08, level + .08],
    jaw: [.74, lip - .04], chin: [0, lip - .2], bridge: [0, low - .073], forehead: [0, level + .33],
  };
  const out = [];
  for (const { motif, anchor, side, colour, scale = 1, opacity = 1 } of marks) {
    const [cx, cy] = positions[anchor];
    for (const sign of side === 'both' ? [-1, 1] : [side === 'left' ? -1 : 1]) {
      const x = side === 'centre' ? 0 : cx;
      const point = ([u,v]) => project(sign * Math.max(-.98, Math.min(.98, x + u * scale)), cy + v * scale);
      const layer = tone => {
        const tris = [];
        out.push({ tone, ...(colour ? { colour } : {}), opacity, tris });
        return (a,b,c) => tris.push(...point(a), ...point(b), ...point(c));
      };
      const line = (tri, a, b, w, end = w) => {
        const dx = b[0]-a[0], dy = b[1]-a[1], length = Math.hypot(dx,dy);
        const edge = (p,r) => [p[0]-dy*r/length, p[1]+dx*r/length];
        const l = edge(a,w), r = edge(a,-w), t = edge(b,end), s = edge(b,-end);
        tri(l,r,t); tri(t,r,s);
      };
      const dot = (tri, u,v,r) => {
        const ring = [[1,0],[.71,.71],[0,1],[-.71,.71],[-1,0],[-.71,-.71],[0,-1],[.71,-.71],[1,0]];
        const p = ([a,b]) => [u+a*r*1.25,v+b*r];
        for (let i=1;i<ring.length;i++) tri([u,v],p(ring[i-1]),p(ring[i]));
      };
      if (motif === 'freckles' || motif === 'dot') {
        const t = layer(motif);
        if (motif === 'dot') dot(t,0,0,.019);
        else for (const [u,v,r] of [[-.38,.058,.009],[-.26,.04,.013],[-.18,-.018,.01],[-.06,.068,.012],[.05,.01,.015],[.16,.064,.009],[.21,-.025,.011]])
          dot(t,u,v*sign*.56+.07,r);
      } else if (['slash','cross','stitches'].includes(motif)) {
        const t = layer('scar'), h = anchor === 'eye' ? .36 : .118;
        const a = [-.15,-h], b = [.14,h];
        line(t,a,[0,0],0,.027); line(t,[0,0],b,.027,0);
        if (motif === 'cross') line(t,[-.12,.072],[.11,-.098],.019,.006);
        line(layer('light'),[-.121,-h*.84],[.09,h*.78],.003,.009);
        if (motif === 'stitches') {
          const ink = layer('ink');
          for (const k of [-1,0,1]) line(ink,[.06*k-.046,.048*k+.022],[.06*k+.033,.048*k-.037],.009);
        }
      } else if (motif === 'mask') {
        const t = layer('paint');
        const edge = [[-eye, .05], [-half, .12], [0, .2], [half * 1.6, .24],
          [half * 1.3, -.04], [half * .66, -down - .11], [-half * .3, -down - .04], [-eye, -.056]];
        const points = edge.map(([u,v]) => [u - half * .2, v]);
        for (let i = 0; i < points.length; i++) t([0,0],points[i],points[(i+1)%points.length]);
      } else if (motif === 'stripes' || motif === 'band') {
        const t = layer('paint');
        if (motif === 'band') line(t,[-.48,0],[.48,0],.033);
        else for (const k of [0,1]) line(t,[-.17+k*.047,.025-k*.084],[.3,.135-k*.09],.003,.038);
      } else if (motif === 'sweep') {
        // Two tapered curves share a high outer point, leaving a sliver of skin.
        const t = layer('ink');
        const curve = (a, b, c, radius) => {
          let prev = a;
          for (let i = 1; i <= 12; i++) {
            const q = i / 12, p = 1 - q;
            const next = a.map((v,j) => p*p*v + 2*p*q*b[j] + q*q*c[j]);
            line(t, prev, next, radius * (p + 1/12), radius * p);
            prev = next;
          }
        };
        curve([.21,.103],[.18,-.015],[-.25,-.165],.046);
        curve([.135,.074],[-.024,.012],[-.22,.073],.029);
        dot(t,.12,-.071,.019);
      } else if (motif === 'rune') {
        const t = layer('ink');
        line(t,[-.123,.055],[.118,.107],.006,.025);
        line(t,[.11,.106],[-.036,-.113],.026,0);
        line(t,[-.086,-.018],[.108,.027],.015,.009);
      } else {
        const t = layer('paint');
        const corners = [[0,.105],[.09,0],[0,-.105],[-.09,0],[0,.105]];
        for (let i=1;i<corners.length;i++) {
          const a = corners[i-1], b = corners[i];
          if (motif === 'seal') line(t,a,b,.014);
          else if (motif === 'star') {
            const mid = [(a[0]+b[0])*.27,(a[1]+b[1])*.27];
            t([0,0],a,mid); t([0,0],mid,b);
          } else t([0,0],a,b);
        }
        if (motif === 'seal') { dot(t,0,0,.02); dot(t,0,-.152,.015); }
      }
    }
  }
  return out;
}
