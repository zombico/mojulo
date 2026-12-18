// Optional marks in the existing station/slot chart. Distances are millimetres.
// A chart's front is turn zero. Pelvis is deliberately outside the painted regions.
const clamp = x => Math.min(1, Math.max(0, x));
const bell = x => Math.exp(-x*x);
const hash = n => {const a=Math.sin(n*17.7123)*42637.53;return a-Math.floor(a)};
const signed = a => a-Math.floor(a+.5);
export function bodyMarks(A,D,hair,mpt=.25,fit={}) {
  const {part,around:a,along:u}=A;
  if (!['finger','hand','upperArm','forearm','thigh','shank','foot','trunk'].includes(part)) return null;
  const L=A.length*1000, G=A.girth*1000, x=signed(a)*G, y=L*u, back=signed(a-.5)*G;
  let shade=0,shine=0,warm=0,rough=0;
  const crease=(d,w,gain)=>{
    const b=Math.hypot(w,mpt*.5);
    shade+=gain*w/b*(bell(d/b)+.24*bell(d/(b*3)));
    shine+=gain*.42*w/b*bell((d-b*1.72)/b);
  };
  if(part==='finger'){
    const q=back/(G*.109), v=(u-.861)/.101;
    const border=(Math.hypot(q*q,v*v)**.5-1)*5;
    const bed=clamp(.5-border/Math.max(.35,mpt));
    crease(border,.35,.27);
    shine+=bed*(.065+.23*clamp((v-.62)*6)+.13*bell((v+.9-.28*q*q)/.15)+.07*bell((q+.36)/.12));
    rough-=.07*bed;
    const t=(Math.abs(x)<G*.25?x:back)/(G*.21);
    for (const joint of [.38,.68]){
      const d=y-joint*L+1.12*t*t+.12*Math.sin(9*t);
      crease(d,.46,.28*bell(t*t));crease(d-1.85,.31,.14*bell(t*1.55));
    }
  } else if (part==='hand'){
    const t=(A.side==='L'?-x:x)/(G*.198);
    for (const [line,reach] of [[.74-.065*t-.089*t*t,1],[.54+.098*t+.03*t*t,.94],[.25+.61*(t+.25)**2,.69]]){
      const d=y-line*L+.55*Math.sin(10*t);
      crease(d,.65,.24*bell((t/reach)**2));
      crease(d-2,.38,.09*bell((t/reach)**2));
    }
  } else if (part==='trunk'){
    const n=y-(fit.navel??.31)*L;
    const dist=Math.hypot(x/5.7,n/8.1);
    shade+=.84*bell(dist*1.37);shine+=.135*bell((dist-1.15)*4)*clamp(-n/4);
    crease(n-4+.12*x*x,.9,.32*bell(x/5));
    // Pigment only, independently adjustable on either chest island.
    const r=fit.radius??(D.sex==='female'?18:12);
    const X=Math.abs(x)-(fit.offset??.108)*G,Y=y-(fit.chest??.706)*L;
    const a0=Math.atan2(Y,X),q=Math.hypot(X,Y*1.06)/r+.018*Math.sin(13*a0)+.014*Math.cos(21*a0);
    warm=.32*clamp((1.13-q)*4.1);
    shade+=.20*bell(q*4)+.15*bell((q-.21)*15);
    shine+=.11*bell((q-.15)*15)*clamp(Y/2);
  } else {
    const elbow=part==='upperArm'||part==='forearm';
    const d=(part==='thigh'||part==='upperArm'?y-L:y),t=(elbow?back:x)/(elbow?31:43);
    if(part!=='foot'){
      for(let k=-3;k<=3;k++)crease(d-k*4.1+5*t*t+.65*Math.sin(7*t+k),.71,(.17-.026*Math.abs(k))*bell(t*t));
      shade+=.09*bell(t)*bell(d/24);
    }
    if(part==='shank'||part==='foot'){
      const z=part==='shank'?y-L:y;
      for(const k of [-11,-5,4,10])crease(z-k+.006*x*x,.78,.19*bell(x/28));
    }
  }
  // Short tapered strokes in the same direction as the terminal hair tract.
  if (hair?.kind==='terminal' && !['hand','finger','foot'].includes(part) && D.body>0) {
    const angle=hair.flow, sx=Math.sin(angle),sy=Math.cos(angle);
    const X=x*sy-y*sx,Y=x*sx+y*sy, step=2.6, span=Math.min(11,hair.length)*(.54+.46*clamp(D.body));
    const i=Math.floor(X/step),j=Math.floor(Y/span);
    for(let k=j-1;k<=j;k++){
      const seed=i*73+k*977+D.seed;
      if(hash(seed+1)>1-Math.exp(-hair.density*step*span/370))continue;
      const t=(Y/span-k-hash(seed+2))/(.52+.48*hash(seed+4));
      if(t<0||t>=1)continue;
      const delta=X-(i+.18+.64*hash(seed))*step-(hash(seed+3)-.5)*1.4*Math.sin(t*2.3);
      const width=.155+mpt*.38;
      shade+=(.21+.37*clamp(D.body))*bell(delta/width)*(1-t*t)*.155/width*clamp((G*.5-Math.abs(x))/6);
    }
  }
  const gain=1-Math.min(.91,shade)+shine;
  return {gain:[gain*(1-.53*warm),gain*(1-1.2*warm),gain*(1-1.1*warm)],rough};
}
