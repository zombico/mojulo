// Shape the skull before the orbit is seated. The jaw's hinge, bite line,
// horn sockets and original expression addresses stay on the same rings.
import { buildFauna } from '../build.js';

export function herbivorePlan(id,p,colors) {
  const rodent = p.family === 'rodent', bovid = p.family === 'bovid';
  const trunk = id === 'elephant' || id === 'mammoth', hippo = id === 'hippo';
  const broad = ['bull','bison','waterBuffalo','yak','dairyCow'].includes(id);
  const pouch = ['hamster','guineaPig','groundhog'].includes(id);
  const c = colors || p.colors, scale = p.headScale*(p.scale ?? 1);
  const relative = p.headRelative ? scale/(p.headRelative===true ? 1 : p.headRelative) : 1;
  const cheek = pouch ? 1.29 : rodent ? 1.15 : broad ? 1.17 : 1.09;
  const rise = trunk ? .061 : hippo ? .028 : rodent ? .013 : .017;
  for (const [i,row] of p.craniumRows.entries()) {
    const mass = [0,.65,1,.58,0,0,0][i];
    row[2] += rise*mass;
    row[3][1] += rise*mass*.86;
    row[3][0] *= 1+mass*(broad ? .25 : .15);
    row[4][0] *= 1+mass*(hippo ? .18 : .09);
    row[5][0] *= 1+mass*(cheek-1);
    row[6][0] *= 1+mass*(cheek-1);
    if (i>=4 && (hippo || broad)) {
      row[5][0] *= 1.09;
      row[6][0] *= 1.12;
    }
  }
  for (const [, ,row] of p.jawRows.slice(2)) {
    row.jaw[0] *= hippo ? 1.18 : 1.08;
    row.bottom -= (row.gum-row.bottom)*.14;
  }
  // The legacy nose pad is centred on the face. Give the muzzle its own
  // nose and paired nares below, leaving the elephant's trunk unobstructed.
  const R = rodent ? Math.min(p.eyeR,.039*scale/relative) :
    (trunk ? .05 : hippo ? .043 : bovid ? .03 : .038)*scale/relative;
  const eyeAt = rodent ? [2.57,2.42] : hippo ? [1.65,2.02] : p.eyeAt;
  const plan = buildFauna({...p,colors:c,eyeStyle:'set',eyeR:R,eyeAt,orbitFallback:true,
    eyeSet:{...p.eyeSet,sink:rodent ? .32 : .28, pupil:rodent ? 34 : 26,
      open:rodent ? [.98,.9] : hippo ? [.88,.66] : [.82,.56]},
    nosePad:false});
  const h = plan.heads[0].plan;
  h.regions.nostril.hidden = true;
  if (rodent) h.regions.fold.scale = scale;
  h.palette.Brow = c.coat;
  h.palette.LidRim = c.ink;
  h.palette.EarInner = rodent ? c.ears || c.ash : c.ash;
  h.regions.brow.w = .009*scale;
  h.regions.brow.h = .006*scale;
  if (rodent) h.eye.irisAngle = 57;
  h.eye.gaze = [rodent ? 8 : 5,0];
  for (const o of h.ornaments) {
    if (o.name==='ear' || o.name==='earInner') {
      o.m = 10;
      o.radii = o.radii.map((r,i)=>r*(i===0 ? .83 : i===1 ? 1.14 : .94));
    }
  }
  const skull = h.parts.cranium, [,y,face] = skull.rows.at(-1);
  const [,tip,z] = skull.caps.tip, w = face.cheek[0];
  // Centres are in skull units. Sweep radii are measured in metres.
  function pad(name,group,x,cy,cz,a,b,depth,single=false) {
    h.ornaments.push({kind:'sweep',name,group,at:[5.5,2.5],space:'head',m:10,
      ...(single ? {side:'R'} : {}),squash:[b/a,1],
      spine:[-1,-.62,-.15,.52,.88,1].map(t=>[x,cy+t*depth,cz]),
      radii:[.31,.78,1,.93,.6].map(r=>a*r*scale)});
  }
  if (rodent) {
    const r = Math.min(.034,w*.65);
    pad('muzzlePad','Cheek',.61*r,tip-r*.58,z-.67*r,r,.91*r,r);
    pad('leather','NosePad',0,tip+.28*r,z+.21*r,.83*r,.55*r,.57*r,true);
    for (let i=0;i<3;i++) {
      const root = [r*1.16,tip-r*.38,z-r*(.44+i*.25)];
      h.ornaments.push({kind:'sweep',name:'vibrissa'+i,group:'Whiskers',at:[5.6,3.2],space:'head',m:6,
        spine:[0,.4,.78,1].map(t=>[root[0]+t*(.093-.009*i),root[1]+t*(.015-.042*t),
          root[2]+t*(.026-.023*i)-.009*t*t]),radii:[.0019,.0012,.00052].map(v=>v*scale)});
    }
  } else if (bovid) {
    const r = w*(broad ? .86 : .95);
    h.palette.NosePad = id==='dairyCow' ? '#b67b72' : c.nose;
    pad('muzzlePad','Snout',w*.43,y,z-.09*w,.52*w,.48*w,.46*w);
    pad('leather','NosePad',0,tip+.08*r,z+.12*w,r,.57*r,.45*r,true);
    pad('naris','Nostrils',.49*r,tip+.44*r,z+.18*w,.2*r,.13*r,.105*r);
  } else if (!trunk) {
    const x = w*(hippo ? .56 : .76), cy = y-(hippo ? .05 : .01);
    const cz = hippo ? face.crown[1]+.03 : face.brow[1]-.017;
    pad('muzzlePad','Snout',.54*w,y,z-.02,.59*w,.56*w,tip-y+.027);
    pad('nostrilRim','Skull',x,cy,cz,.32*w,.27*w,.38*w);
    pad('naris','Nostrils',x,cy+.28*w,cz+.08*w,.18*w,.13*w,.12*w);
  }
  return plan;
}
