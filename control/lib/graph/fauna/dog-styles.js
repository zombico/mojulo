// The domestic dog's measurements are in family units before world scale.
// One set of landmarks drives both the visible plan and its gait skeleton.
const cream = '#fff3da', black = '#292632', tan = '#cc7834';
export const dogStyles = {
  corgi: { coat:'#db8139', bib:cream, ear:'wide', scale:.41, leg:.57, length:1.08, head:1.63, muzzle:.70, width:1.06, bulk:1.12, tail:'bob', blaze:true },
  goldenRetriever: { coat:'#dca14d', bib:'#f5ce83', ears:'#b36d2c', ear:'drop', scale:.60, leg:1, length:1, head:1.6, muzzle:.88, width:1.42, bulk:1.23, tail:'plume' },
  husky: { coat:'#505966', bib:'#fff9ee', ear:'point', scale:.58, leg:1.06, length:1, head:1.56, muzzle:.88, width:1.13, bulk:1.22, tail:'sickle', blaze:true, iris:'#80cdec' },
  dachshund: { coat:'#552e26', bib:'#b95e2f', ears:'#402326', ear:'hound', scale:.34, leg:.47, length:1.32, head:1.38, muzzle:1.07, width:1.05, bulk:.88, tail:'whip' },
  borderCollie: { coat:black, bib:cream, ear:'fold', scale:.53, leg:1, length:1.03, head:1.51, muzzle:.84, width:1.08, bulk:1.07, tail:'plume', blaze:true },
  beagle: { coat:'#bd6b30', bib:cream, ears:'#873f25', ear:'hound', scale:.44, leg:.84, length:1.04, head:1.64, muzzle:.81, width:1.34, bulk:1.14, tail:'flag', blaze:true, saddle:true },
  shiba: { coat:'#d37830', bib:cream, ear:'short', scale:.45, leg:.9, length:.91, head:1.63, muzzle:.65, width:1.12, bulk:1.14, tail:'curl' },
  germanShepherd: { coat:'#bc793b', bib:'#dfac6c', ears:black, ear:'tall', scale:.64, leg:1.06, length:1.11, head:1.63, muzzle:1.02, width:1.14, bulk:1.18, tail:'brush', saddle:true },
};

export function dogStyleOf(id) {
  const key = typeof id === 'string' && id.startsWith('dog~') && id.slice(4);
  return Object.hasOwn(dogStyles,key) ? key : null;
}

// Seven successive tail centres from rump to tip, in the local sagittal plane.
const tails = {
  bob: [[-.52,.85],[-.56,.87],[-.60,.89],[-.64,.90],[-.67,.90],[-.70,.89],[-.72,.88]],
  plume: [[-.52,.85],[-.66,.82],[-.80,.74],[-.94,.63],[-1.06,.56],[-1.18,.54],[-1.29,.57]],
  sickle: [[-.52,.85],[-.69,.92],[-.80,1.05],[-.82,1.21],[-.73,1.36],[-.58,1.41],[-.45,1.39]],
  curl: [[-.52,.86],[-.66,.99],[-.68,1.15],[-.57,1.27],[-.4,1.26],[-.33,1.16],[-.38,1.07]],
  flag: [[-.52,.85],[-.64,.93],[-.73,1.06],[-.77,1.19],[-.76,1.31],[-.72,1.43],[-.66,1.51]],
  whip: [[-.52,.85],[-.67,.86],[-.81,.90],[-.95,.97],[-1.07,1.05],[-1.17,1.14],[-1.23,1.23]],
  brush: [[-.52,.85],[-.66,.77],[-.77,.64],[-.83,.51],[-.91,.38],[-1.01,.30],[-1.10,.28]],
};

export function dogParams(p,key) {
  const d = dogStyles[key], dark = key==='germanShepherd';
  const fluffy = ['curl','sickle','plume','brush'].includes(d.tail);
  Object.assign(p,{scale:d.scale,headScale:d.head,muzzleLen:d.muzzle,muzzleW:d.width,
    bulk:d.bulk,legBulk:d.leg<.6?1.13:d.bulk*1.08,tailBush:1,headRelative:true,
    markDensity:{torso:3,neck:3}});
  Object.assign(p.colors,{coat:d.coat,ash:dark?black:d.bib,ashAlt:d.ears||d.coat,
    ears:d.ears||d.coat,iris:d.iris||'#714322',sock:dark?tan:d.bib,tip:d.blaze?d.bib:d.coat,
    mane:black,belly:"#ffffff",snout:dark?black:d.coat,folds:d.coat});
  for (const row of p.legs) {
    if (row[0].endsWith('PawR')) {
      for (const r of [row[3],row[4]]) { r[0]*=1.18; r[1]*=1.1; }
    }
    if (['metaR','pasternR'].includes(row[0])) row[6]=[.8,.55];
  }
  for (const [, ,row] of p.jawRows) {
    row.bottom=row.gum+.8*(row.bottom-row.gum);
    row.jaw[1]=row.gum+.8*(row.jaw[1]-row.gum);
  }
  if (!fluffy) { p.headTiles=[]; p.bodyTiles=[]; }
  const dz=.8*(d.leg-1);
  for (const [name,v] of Object.entries(p.joints)) {
    const fore = v[1]>0;
    v[1]+=(fore ? .36 : -.4)*(d.length-1);
    if (/^neck/.test(name)) v[2]+=dz+(name==='neckTop' ? .1 : .035);
    else if (!/Paw|Toe/.test(name)) v[2]=.05+(v[2]-.05)*(.75+dz)/.75;
  }
  for (const v of [...p.torso.map(s=>s.at),...Object.values(p.torsoCaps)]) {
    v[1]*=d.length; v[2]+=dz;
  }
  const r = fluffy ? [.078,.098,.116,.118,.098,.074,.038] :
    d.tail==='bob' ? [.07,.082,.084,.08,.064,.046,.024] : [.056,.05,.044,.038,.032,.025,.015];
  const path=tails[d.tail].map(([y,z],i)=>[0,y-.52*(d.length-1),z+dz,r[i]]);
  p.tail=path;
  delete p.tip;
  delete p.tipCaps;
  return p;
}

// Crown to tip. The inset follows the same sweep, including the folded tip.
const ears = {
  wide: [.146,.098,.067], point:[.127,.054,.051], short:[.102,.039,.046], tall:[.195,.046,.055],
  fold:[.115,.045,.052], drop:[-.13,.065,.067], hound:[-.20,.069,.075],
};
export function dogEars(head,key,scale) {
  const type=dogStyles[key].ear, [rise,spread,width]=ears[type], drop=rise<0;
  for (const ear of head.ornaments.filter(o=>o.name==='ear'||o.name==='earInner')) {
    const inner=ear.name==='earInner';
    ear.space='head';
    ear.spine=[0,.22,.46,.72,.9,1].map(t=>{
      const u=inner ? .14+.72*t : t, fold=type==='fold'?Math.max(0,(u-.7)/.3):0;
      return [.073+spread*(drop?Math.min(1,u*3)-.16*u*u:u),
        (drop ? -.077 : -.042)+(inner?width*.32:0)+(drop ? .012 : .038)*u+.064*fold,
        .058+rise*u+(drop ? .05*Math.sin(Math.PI*Math.min(1,u*1.65)):0)-.082*fold];
    });
    ear.radii=(drop?[.42,.81,1,.93,.61]:[.62,1,.8,.5,.21]).map(r=>r*width*scale*(inner ? .69 : 1));
    ear.m=10;
    ear.squash=drop?[1,.54]:[.52,1];
  }
  head.palette.EarInner=drop?dogStyles[key].ears:'#b97364';
  if (key==='dachshund'||key==='germanShepherd') head.palette.Brow=tan;
}

// Markings use rest coordinates so they stay fixed to the moving body.
const rgb = hex => [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
const clamp = x => Math.max(0,Math.min(1,x));
const mix = (a,b,t) => a.map((v,i)=>v+(b[i]-v)*clamp(t));

export function dogCoat(mesh,key,opts) {
  const d=dogStyles[key], base=.8*d.leg, dark=rgb(black);
  const coat=rgb(d.coat), bib=rgb(d.bib);
  const tint=opts.tint?.slice() ?? [];
  const groups=mesh.groups.map((g,i)=>{
    if (!['Coat','Skull','Snout','Sock','Jowl','Cheek','Lids','Pad'].includes(g)) return g;
    const tri=mesh.faces[i], name=mesh.provenance[tri[0]].part;
    if (!['torso','neck','tail','cranium'].includes(name) &&
        !(key==='husky' && (g==='Lids'||g==='Pad'))) return g;
    tint[i]=tri.map((j,k)=>{
      const [x,y,z]=mesh.vertices[j].map(v=>v/d.scale);
      const h=z-base;
      let c=coat;
      if (name==='torso') {
        const chest=d.blaze ? (y-.26)*9-h*2 : 0;
        c=mix(coat,bib,Math.max((-h-.068)*11,chest));
        if (d.saddle) c=mix(c,dark,Math.min((h+.096-.36*Math.max(0,y))*15,(.35-y)*12));
      } else if (name==='neck') {
        c=mix(coat,bib,key==='borderCollie'?1:(y-.39-h*.53)*12);
      } else if (name==='tail') {
        if (['flag','plume','sickle'].includes(d.tail) && d.blaze) {
          const tip=tails[d.tail].at(-1);
          c=mix(coat,bib,(.21-Math.hypot(y+.52*(d.length-1)-tip[0],z-base+.8-tip[1]))*11);
        }
      } else {
        const forward=(y-.36*(d.length-1)-.66)/d.head;
        const side=Math.abs(x)/d.head;
        const blaze=d.blaze ? Math.min((.029-side)*75,(forward-.018)*45) : 0;
        const muzzle=clamp((forward-.19)*30);
        c=mix(coat,bib,Math.max(blaze,(.33-h)*20,d.blaze?muzzle:0));
        if (key==='germanShepherd') c=mix(coat,dark,Math.max(muzzle,(.31-h)*20));
        if (key==='husky' && (g==='Lids'||g==='Pad')) c=bib;
      }
      return c.map((v,a)=>v*(opts.tint?.[i]?.[k]?.[a]??1));
    });
    return 'Belly';
  });
  return {mesh:{...mesh,groups},opts:{...opts,tint}};
}
