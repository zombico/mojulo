// A shared bind-space treatment for the fauna registry. Never project from
// the camera or the moving skeleton. Small features keep their own colours.
import { SPECIES } from './species.js';
import { encodePngGrey } from '../landscape/surface-textures.js';

const covers = {
  fur: 'canine feline equine cervid bovid ursine procyonid macropod rodent mustelid monotreme leporid suid primate giraffid',
  hide: 'pachyderm',
  plume: 'avian',
  plates: 'testudine',
  scale: 'crocodilian squamate',
  pebble: 'theropod ceratopsian hadrosaur sauropod thyreophoran',
  membrane: 'pterosaur chiropteran',
  wet: 'anuran cephalopod',
  sleek: 'cetacean chondrichthyan pinniped plesiosaur',
  fish: 'teleost',
};
const byFamily = Object.fromEntries(Object.entries(covers).flatMap(([kind, names]) => names.split(' ').map(n => [n,kind])));
const allowed = /^(Coat|Sock|Fur|FurAlt|Mane|Tail|Skull|Belly|Tip|Jaw|Ash|AshAlt|Cheek|Jowl|Muzzle|Ears|Snout|FacePlanes|Folds|Brow|Gill|Shell|Carapace|Flight.*|Lesser.*|Covert.*|Membrane.*)$/;
const clamp = x => Math.max(0, Math.min(1,x));
const frac = x => x-Math.floor(x);
const noise = (x,y) => (Math.imul(x+37,374761393) ^ Math.imul(y+71,668265263)) >>> 0;
const tiles = new Map();

// Distance to the nearest two jittered cell centres gives an irregular
// scale boundary. Wrinkles and small pebbles use the same field.
function cells(x,y) {
  let near=10, next=10, colour=0;
  for (let i=Math.floor(x)-1;i<=Math.floor(x)+1;i++) for (let j=Math.floor(y)-1;j<=Math.floor(y)+1;j++) {
    const h=noise(i,j);
    const dx=i+.15+.7*((h>>>8)%257)/257-x, dy=j+.15+.7*(h%251)/251-y;
    const d=dx*dx+dy*dy;
    if (d<near) { next=near; near=d; colour=(h%113)/113; }
    else if (d<next) next=d;
  }
  return { rim:clamp(1-9*(Math.sqrt(next)-Math.sqrt(near))), colour, near };
}

// Reserve a white strip for parts that share the material but skip the grain.
function tile(kind) {
  if (tiles.has(kind)) return tiles.get(kind);
  const w = 256, h = 256, data = Buffer.alloc(w*h,255);
  const [nx,ny] = ({ plates:[7,5], plume:[11,8], fish:[25,15], scale:[15,10], pebble:[20,12] })[kind] || [10,8];
  for (let j=0;j<240;j++) for (let i=0;i<w;i++) {
    const u=i/w, v=j/240, y=v*ny, x=u*nx+.5*(Math.floor(y)%2);
    const a=frac(x)-.5, b=frac(y)-.5;
    const cell=(noise(Math.floor(x),Math.floor(y))%101)/100;
    const edge=Math.max(Math.abs(a)*2,Math.abs(b)*1.62+.63*Math.abs(a));
    const grit=(noise(i,j)%127)/127;
    let l=.88;
    switch (kind) {
      case 'plates':
        l=.69+.21*cell+.17*(1-edge)+.065*Math.cos(edge*25)-.34*clamp((edge-.89)*12); break;
      case 'scale': case 'pebble': case 'hide': {
        const freq=kind==='scale'?21:kind==='hide'?38:31;
        const {rim,colour,near}=cells(u*freq+Math.sin(v*9),v*freq*.74);
        if (kind==='hide') l=.84+.075*grit+.05*colour-.085*rim+.021*Math.sin(122*u+8*Math.sin(13*v)+grit);
        else l=.79+.16*colour+.05*grit-.15*rim-.065*near+.045*Math.sin(25*u+3*Math.sin(7*v));
        break;
      }
      case 'fish': case 'plume': {
        const f=frac(y+.76*a*a), seam=clamp((f-.86)*8);
        l= .83+.1*f+.07*cell-.23*seam;
        if (kind==='plume') l+=.05*Math.cos(45*a+Math.sign(a)*17*f)-.12*clamp(1-26*Math.abs(a));
        break;
      }
      case 'wet': {
        const r=Math.hypot(a,b);
        l=.87+.07*Math.cos(21*u+5*Math.sin(15*v))+.05*grit;
        if (cell>.51) l-=.39*clamp((.22*cell-r)*35)-.1*clamp(1-Math.abs(r-.23*cell)*40);
        break;
      }
      case 'fur': {
        const flow=j+4*Math.sin(8*u+3*v)+2*Math.cos(12*u-14*v);
        l=.84+.035*Math.sin(flow+Math.sin(31*u)+2*grit)+.14*((noise(i>>4,Math.floor(flow))%101)/100-.5)+.07*grit; break;
      }
      case 'membrane': l=.9-.13*Math.pow(Math.cos(28*u+4*v),12); break;
      case 'sleek': l=.89+.019*Math.sin(12*u+6*v); break;
    }
    data[j*w+i]=Math.round(255*clamp(l));
  }
  const url='data:image/png;base64,'+encodePngGrey(data,w,h).toString('base64');
  const result={w,h,url};
  tiles.set(kind,result);
  return result;
}

export function naturalSurface(mesh, id, opts) {
  const family=SPECIES[id]?.family, kind=byFamily[family];
  if (!kind || opts.character || opts.paint || opts.fields) throw new Error('natural-v1 requires a plain fauna rig');
  const uv=[], tint=[], bounds=new Map();
  for (const [i,p] of mesh.vertices.entries()) {
    const name=mesh.provenance[i].part;
    if (!bounds.has(name)) bounds.set(name,{ lo:[...p], hi:[...p] });
    const {lo,hi}=bounds.get(name);
    for (let k=0;k<3;k++) { lo[k]=Math.min(lo[k],p[k]); hi[k]=Math.max(hi[k],p[k]); }
  }
  for (const [fi,tri] of mesh.faces.entries()) {
    const g=mesh.groups[fi], name=mesh.provenance[tri[0]].part;
    if ((kind==='plume' && /^(Sock|Snout|Jaw)$/.test(g)) || !allowed.test(g) || /^eye|^catch|^lip|^tooth/i.test(name)) { tint[fi]=opts.tint?.[fi]; continue; }
    const {lo,hi}=bounds.get(name), span=hi.map((v,k)=>Math.max(1e-7,v-lo[k]));
    const body=name==='torso', shell=kind==='plates' && body;
    const wing=/Flight|Covert|Lesser|Membrane/.test(g);
    const upright=!body && span[2]>span[1]*1.35;
    const [long,wide]=[0,1,2].sort((a,b)=>span[b]-span[a]);
    const organic=['wet','pebble','scale','hide'].includes(kind);
    uv[fi]=[];
    tint[fi]=tri.map((vi,k)=>{
      const p=mesh.vertices[vi], x=(p[0]-lo[0])/span[0], y=(p[1]-lo[1])/span[1], z=(p[2]-lo[2])/span[2];
      let u=1-y, v=1-z;
      if (shell || wing) { u=x; v=1-y; }
      else if (upright) { u=1-z; v=.6*x+.4*y; }
      else if (span[0]>span[1]) u=x;
      if (organic) {
        const coords=[x,y,z];
        u=coords[long];
        v=coords[wide]*Math.max(.28,span[wide]/span[long]);
      }
      const size=body ? 1 : wing ? .34 : .46;
      uv[fi].push([.01+.98*u*size,.08+.91*(1-v*size)]);
      // Cooler dorsal shadows, warm pale throat. Preserve the painted
      // markings and any existing per-corner colour multipliers.
      let level=1.11, warmth=0;
      if (body || name==='neck' || name==='cranium') {
        level+=.22*(.55-z);
        warmth=.065*(1-z);
        if (kind==='fish' || kind==='sleek') { level+=.47*(.5-z); warmth=-.09*z; }
        if (kind==='wet') { level+=.15*(.5-z); warmth=.1*(1-z); }
        if (shell) level=1.24+.13*z;
        if (kind==='fur' && g==='Coat') { level+=.33*(.47-z); warmth+=.08*(.5-z); }
        // Mirror a narrow dorsal stripe over a broader saddle. Sampling
        // body coordinates keeps the edge fixed through a bend.
        if (kind==='fur' && body && g==='Coat') {
          const side = Math.abs(2*x-1);
          const ridge = clamp((z-.55)*3)*clamp(1-side*1.6);
          const saddle = clamp(1-((y-.48)/.39)**2)*clamp((z-.43)*3);
          const strength = family==='canine' || family==='cervid' ? 1 : .48;
          level -= strength*(.16*ridge+.12*saddle);
          warmth += strength*.045*side*clamp(1-Math.abs(z-.48)*4);
        }
        if (kind==='plume' && body) { level+=.34*(.5-z); warmth+=.075*(.5-z); }
        if (kind==='wet' || kind==='pebble' || kind==='scale') level+=.24*(.72-z);
      } else if (wing) level+=.24*(y-.45);
      else if (g==='Sock') level+=.23*(z-.58);
      const colour=[level+warmth,level,level-warmth];
      if (family==='anuran' && g==='Coat') { colour[1]*=1.16; colour[0]*=1.04; }
      if (family==='cephalopod' && (g==='Coat'||g==='Sock')) { colour[0]*=1.17; colour[1]*=.85; }
      if (id==='salmon' && body && g==='Coat') {
        const blush=clamp(1-Math.abs(z-.48)*4);
        colour[0]*=1+.29*blush; colour[1]*=1-.22*blush; colour[2]*=1-.18*blush;
      }
      return colour.map((n,c)=>n*(opts.tint?.[fi]?.[k]?.[c]??1));
    });
  }
  return {...opts,tint,paint:{ atlas:tile(kind), white:[.5,.028], painted:()=>false, clothUV:i=>uv[i] }};
}
