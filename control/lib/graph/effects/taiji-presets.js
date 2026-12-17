// A preset fills missing field controls. Keep anchor, id and overrides on the saved recipe.
const look = (color,shape,size,opacity,glow,streak=1,taper=0,angle=0) =>
  ({color,shape,size,opacity,glow,streak,taper,angle});

export const taijiPresets = {
  'dust-devil': {radius:1.2,height:4.6,turns:.55,lift:1.2,shear:.85,dust:480,
    appearance:look('#edb679','mist',.42,.36,0)},
  'rising-embers': {radius:1.35,height:5,turns:.12,lift:1.55,shear:.84,dust:260,
    appearance:look('#ff762b','spark',.072,.98,.78,2.8,.8)},
  'power-aura': {radius:1.1,height:4.1,turns:.29,lift:2.2,dust:280,
    appearance:look('#8d76ff','spark',.068,.88,.68,6,.95)},
  'portal-spiral': {axis:[0,1,0],radius:2,height:.55,turns:.36,lift:.17,shear:.95,dust:480,
    appearance:look('#47e6e2','diamond',.095,.95,.48,1.5,.2)},
  'falling-petals': {axis:[0,0,-1],radius:1.7,height:4.5,turns:.14,lift:1.5,dust:0,leaves:78,
    appearance:look('#ff99be','petal',.19,.94,.05,1.3,.35)},
  'energy-stream': {axis:[1,0,0],radius:.65,height:4.8,turns:.68,lift:2.7,dust:330,
    appearance:look('#58afff','spark',.054,.9,.65,6,.66,90)},
  'branching-plume': {radius:.61,height:1.9,turns:.47,lift:1.5,dust:512,
    branches:[{axis:[-.6,0,1],height:3,radius:.9},{axis:[.6,0,1],height:3,radius:.9,chirality:'left'}],
    appearance:look('#8fe9b4','mist',.39,.48,.22)},
  'orbital-dust': {radius:2.3,height:.34,turns:.17,lift:0,shear:.76,dust:512,
    appearance:look('#ffda83','dot',.065,.92,.32)},
};

const defaults=look('#ffdb95','dot',.075,.7,0);
export function resolveTaijiPreset(field, fail) {
  const {preset,appearance} = field;
  if (preset === undefined && appearance === undefined) return field;
  if (preset !== undefined && (typeof preset !== 'string' || !Object.hasOwn(taijiPresets,preset)))
    fail('preset must name a Taiji motion preset');
  if (appearance !== undefined && (!appearance || typeof appearance !== 'object' || Array.isArray(appearance)))
    fail('appearance must be an object');
  const base = preset ? taijiPresets[preset] : {};
  const style = {...defaults,...base.appearance,...appearance};
  for (const key of Object.keys(style)) if (!Object.hasOwn(defaults,key)) fail('unknown appearance control '+key);
  if (typeof style.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(style.color)) fail('appearance.color must be #rrggbb');
  if (!['dot','mist','spark','diamond','petal'].includes(style.shape)) fail('unknown appearance.shape');
  for (const [key,min,max] of [['size',.005,2],['opacity',0,1],['glow',0,1],['streak',1,8],['taper',0,1],['angle',-360,360]]) {
    if (!Number.isFinite(style[key]) || style[key]<min || style[key]>max)
      fail('appearance.'+key+' must be '+min+' to '+max);
  }
  return {...base,...field,appearance:style};
}

// Shared RGBA stamp for the offline exhibit, Three.js and WebGPU. Streaks
// stretch the sprite in screen space without changing a particle's path.
export function taijiStamp(style) {
  const {shape,color,streak,taper,glow}=style;
  const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
  const radians=style.angle*Math.PI/180, c=Math.cos(radians), s=Math.sin(radians);
  const pixels=new Uint8Array(64*64*4);
  const span=streak*(1+glow*1.45);
  for (let i=0;i<4096;i++) {
    const u=(i%64-31.5)/32, v=(Math.floor(i/64)-31.5)/32;
    const y=(-s*u+c*v)*span/streak;
    const x=((c*u+s*v)*span - (shape==='petal' ? .46*y : 0))/Math.max(.08,1-taper*(y+1)*.45);
    const d=x*x+y*y;
    let a=Math.min(1,Math.max(0,(1-d)*4));
    if (shape==='mist') a=Math.exp(-4*d);
    if (shape==='diamond') a=Math.min(1,Math.max(0,(1-Math.abs(x)-Math.abs(y))*7));
    if (shape==='spark') a=Math.exp(-2*d);
    if (shape==='petal') a*=.64+.36*Math.abs(x);
    const halo=glow*Math.exp(-.62*(x*x+y*y*streak))*.68;
    for(let k=0;k<3;k++)pixels[i*4+k]=rgb[k]+(255-rgb[k])*glow*a;
    pixels[i*4+3]=Math.round(255*Math.min(1,a+halo));
  }
  return {pixels,size:style.size*span};
}
