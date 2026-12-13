import { MATTER } from './matter.js';

// Project only the data needed for a non-destructive response into a game page.
export const contactMatter = Object.fromEntries(Object.entries(MATTER).map(([id,m]) =>
  [id,{family:m.family,bounce:m.bounce,density:m.density,frac:m.frac}]));

// Closing speed is positive into the face, slip is signed along its tangent.
// Relative mass in kg. Slip work is an art approximation, never applied to the solver.
export function contactResponse(m,{closing=0,slip=0,mass=1,gain=1}={}) {
  if (!m || m.family==='gas' || !(mass>0 && gain>0)) return null;
  const normal=Math.max(0,closing), loss=1-m.bounce*m.bounce;
  const energy=.5*mass*(normal*normal*loss+.18*slip*slip);
  if (!Number.isFinite(energy) || energy<.025) return null;
  const intensity=Math.min(1,Math.sqrt(energy/45)*gain);
  // Family controls appearance. Density, fracture energy and restitution control motion.
  const [kind,color,hot,width,aspect]=({
    metal:['spark',0xffad38,0xfff6bc,.018,1],
    wood:['fiber',0xb97b43,0xffd08a,.036,.65],
    glass:['glint',0x7fe6ff,0xedfdff,.027,.37],
    masonry:['chip',0xb09c87,0xe8dbce,.055,.2],
    liquid:['drop',0x4caaed,0xb6f6ff,.048,.26],
    soil:['grain',0xcb9963,0xffcd8b,.069,.16]
  })[m.family] || ['fleck',0x959dab,0xd2d8e2,.041,.25];
  const fine=1/(1+Math.log10(1+(m.frac??10))/4);
  const speed=(1.2+5*intensity)*(.75+m.bounce)*Math.min(1.4,Math.pow(2500/m.density,.13));
  const count=Math.ceil((5+16*fine)*Math.sqrt(intensity));
  return {kind,color,hot,width,aspect,intensity,energy,speed,count,
    bias:Math.atan2(slip*.44,normal+1),life:.18+.18*intensity};
}

// Seeded time sampling in the contact plane. Emit local tangent/normal offsets
// and short vectors. A caller provides the contact frame and the draw buffer.
export function sampleContact(r,age,seed,emit,gravity=14,indexed=false) {
  if (!r || age<0 || age>=r.life) return;
  let state=(seed|0)^0x31f84;
  const rnd=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};
  const flash=Math.max(0,1-age/.063)*r.intensity;
  if (flash && (r.kind==='spark'||r.kind==='glint')) {
    emit(-.32*flash,0,.64*flash,0,.052*flash,r.hot);
    emit(0,0,0,.26*flash,.04*flash,0xffffff);
  }
  for(let j=0;j<r.count;j++) {
    const a=r.bias+(rnd()-.5)*(2.72-1.55*Math.abs(r.bias)/1.57);
    const v=r.speed*(.48+.92*rnd()), x=v*Math.sin(a), y=v*Math.abs(Math.cos(a));
    const fade=1-age/(r.life*(.55+.45*rnd()));
    const len=r.aspect*(.023+.045*rnd())*Math.sqrt(Math.max(0,fade));
    const h=age*(y-gravity*age*.5);
    if (fade<=0 || h<0) continue;
    emit(x*age,h,-x*len,Math.max(-h,(gravity*age-y)*len),
      r.width*Math.sqrt(fade),j%3===0?r.hot:r.color,...(indexed?[j]:[]));
  }
}

// Lift the same seeded fan into a contact frame. The world owns gravity, so
// sample the planar launch in zero gravity and bend it down in world Z once.
export function sampleContact3D(sample,r,age,seed,normal,sliding,emit,gravity=9.81){
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const unit=a=>a.map(x=>x/(Math.hypot(...a)||1));
  if(!r || !normal || !(Math.hypot(...normal)>1e-6))return;
  const n=unit(normal),s=sliding||[0,0,0];
  const project=a=>a.map((x,i)=>x-dot(a,n)*n[i]);
  let u=project(s);
  if(Math.hypot(...u)<1e-6)u=project(Math.abs(n[2])<.95?[0,0,1]:[1,0,0]);
  u=unit(u);
  const v=[n[1]*u[2]-n[2]*u[1],n[2]*u[0]-n[0]*u[2],n[0]*u[1]-n[1]*u[0]];

  sample(r,age,seed,(x,y,dx,dy,w,color,j)=>{
    // Stable per particle even after its neighbours have expired.
    const a=j==null?0:Math.sin((j+seed)*2.39996)*(1.55-.77*Math.abs(r.bias));
    const tangent=u.map((q,i)=>q*Math.cos(a)+v[i]*Math.sin(a));
    const p=n.map((q,i)=>q*y+tangent[i]*x);
    const d=n.map((q,i)=>q*dy+tangent[i]*dx);
    if(j!=null){
      p[2]-=.5*gravity*age*age;
      if(dot(p,n)<0)return;
      const dt=Math.min(age,age*Math.hypot(dx,dy)/(Math.hypot(x,y)||1));
      d[2]+=gravity*dt*(age-.5*dt);
    }
    emit(p,d,w,color,j);
  },0,true);
}
