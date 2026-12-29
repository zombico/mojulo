// Mojulo 1228c CLOSE 02. Modified from the recovered 05D.2 study. See NOTICE.
const {grow,faceField}=(()=>{const {tubeMesh,bladeMesh,ridgeMesh}=(()=>{/**
 * THE APPLIANCE BUILDERS: a make-up artist's pieces as closed meshes in the hero's metres, built on the xeno frame's
 * points (./frame.js), each with the centre line it was built along so its coat maps on it (hair-coat-words.js
 * lockCoatFrame: along it, and round it from its outer face).
 *
 *   ridgeMesh(samples, { height, width, sink, K })  a RIDGE laid on the skin: a bump across its path, its base sunk under
 *                                                  the skin and its edges falling to it with no step (the feathered edge
 *                                                  of a glued appliance), its height and width by the place along it
 *   tubeMesh(line, { radius, R })                  a TAIL or a tendril: a tapered tube along a centre line, its root sunk
 *                                                  in the skull and closed, its tip a point
 *   bladeMesh(line, { radius, flat, face, R })     a LOBE: the tube flattened, its section an ellipse `flat` as thick as it
 *                                                  is wide, its broad face toward `face(i)` (a direction per point)
 *
 * (`plateau` n: the section flat-topped, 1 − |x|ⁿ, for a painted transfer that lies flush across its width.)
 * `samples` are the frame's hits `{ p, n }` (a point on the skin, its outward normal) in order; `height(t)` and
 * `width(t)` metres at t 0 … 1 along them. → { vertices, faces, line } (line: the centre the coat reads). Pure.
 */

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** the normals along a path, each the mean of its neighbours' (a cast's normal is one triangle's: noisy) */
const smoothNormals = (S) => S.map((_, i) => unit(S.slice(Math.max(0, i - 1), i + 2).reduce((a, s) => add(a, s.n), [0, 0, 0])));

/** A ridge on the skin along `samples`. Its section: K points over the bump (x −1 … 1, the bump (1 − x²)^1.5, its base
 * at the sink) and one under it, a closed ring; its ends drawn to points under the skin. */
function ridgeMesh(samples, { height, width, sink = 0.002, K = 9, plateau = 0 }) {
  const N = samples.length; if (N < 2) return null;
  const n = smoothNormals(samples), P = samples.map((s) => s.p), vertices = [], faces = [];
  const T = P.map((_, i) => unit(sub(P[Math.min(N - 1, i + 1)], P[Math.max(0, i - 1)])));
  const rings = [];
  for (let i = 0; i < N; i++) {
    const t = N === 1 ? 0 : i / (N - 1), h = Math.max(0, height(t)), w = Math.max(1e-4, width(t)), b = unit(cross(T[i], n[i])), base = sub(P[i], mul(n[i], sink));
    const ring = [];
    for (let j = 0; j < K; j++) { const x = -1 + (2 * j) / (K - 1), up = (h + sink) * (plateau ? 1 - Math.abs(x) ** plateau : (1 - x * x) ** 1.5); ring.push(vertices.push(add(add(base, mul(b, (x * w) / 2)), mul(n[i], up))) - 1); }
    ring.push(vertices.push(sub(base, mul(n[i], sink))) - 1);   // the underside, below the skin
    rings.push(ring);
  }
  const M = K + 1;
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < M; j++) { const a = rings[i][j], b = rings[i][(j + 1) % M], c = rings[i + 1][(j + 1) % M], d = rings[i + 1][j]; faces.push([a, d, c], [a, c, b]); }
  const cap = (ring, at, flip) => { const e = vertices.push(at) - 1; for (let j = 0; j < M; j++) { const a = ring[j], b = ring[(j + 1) % M]; faces.push(flip ? [e, b, a] : [e, a, b]); } };
  cap(rings[0], sub(P[0], mul(n[0], sink)), false);
  cap(rings[N - 1], sub(P[N - 1], mul(n[N - 1], sink)), true);
  return { vertices, faces, line: P };
}

/** A tapered tube along `line` (its first point the root, sunk), `radius(t)` metres, R round. */
function tubeMesh(line, { radius, R = 10 }) {
  const N = line.length; if (N < 2) return null;
  const vertices = [], faces = [], rings = [];
  const T = line.map((_, i) => unit(sub(line[Math.min(N - 1, i + 1)], line[Math.max(0, i - 1)])));
  // a frame carried along the line without twisting (each side vector the last one made square to the new tangent)
  let side = unit(cross(T[0], Math.abs(T[0][2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
  for (let i = 0; i < N - 1; i++) {
    side = unit(sub(side, mul(T[i], dot(side, T[i])))); const up = cross(T[i], side), r = radius(i / (N - 1)), ring = [];
    for (let j = 0; j < R; j++) { const a = (2 * Math.PI * j) / R; ring.push(vertices.push(add(line[i], add(mul(side, r * Math.cos(a)), mul(up, r * Math.sin(a))))) - 1); }
    rings.push(ring);
  }
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < R; j++) { const a = rings[i][j], b = rings[i][(j + 1) % R], c = rings[i + 1][(j + 1) % R], d = rings[i + 1][j]; faces.push([a, b, c], [a, c, d]); }
  const root = vertices.push(line[0]) - 1, tip = vertices.push(line[N - 1]) - 1;
  for (let j = 0; j < R; j++) { faces.push([root, rings[0][(j + 1) % R], rings[0][j]]); faces.push([tip, rings.at(-1)[j], rings.at(-1)[(j + 1) % R]]); }
  return { vertices, faces, line };
}

/** A flattened tube along `line`: at each point an ellipse `2·radius(t)` across and `flat` of that thick, its thin axis
 * the direction `face(i)` made square to the line (its broad FRONT that way), R round; root and tip closed as a tube's.
 * → { vertices, faces, line, across, front } (across and front: each ring's axes, for what is laid on its face). */
function bladeMesh(line, { radius, flat = 0.35, face, R = 14 }) {
  const N = line.length; if (N < 2) return null;
  const vertices = [], faces = [], rings = [], across = [], front = [];
  const T = line.map((_, i) => unit(sub(line[Math.min(N - 1, i + 1)], line[Math.max(0, i - 1)])));
  let f0 = null;
  for (let i = 0; i < N - 1; i++) {
    let f = face(i); f = sub(f, mul(T[i], dot(f, T[i])));
    if (Math.hypot(f[0], f[1], f[2]) < 1e-6) f = f0 ?? unit(cross(T[i], Math.abs(T[i][2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
    f = unit(f); if (f0 && dot(f, f0) < 0) f = mul(f, -1); f0 = f;
    const w = unit(cross(T[i], f)), r = radius(i / (N - 1)), ring = [];
    for (let j = 0; j < R; j++) { const a = (2 * Math.PI * j) / R; ring.push(vertices.push(add(line[i], add(mul(w, r * Math.cos(a)), mul(f, r * flat * Math.sin(a))))) - 1); }
    rings.push(ring); across.push(w); front.push(f);
  }
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < R; j++) { const a = rings[i][j], b = rings[i][(j + 1) % R], c = rings[i + 1][(j + 1) % R], d = rings[i + 1][j]; faces.push([a, b, c], [a, c, d]); }
  const root = vertices.push(line[0]) - 1, tip = vertices.push(line[N - 1]) - 1;
  for (let j = 0; j < R; j++) { faces.push([root, rings[0][(j + 1) % R], rings[0][j]]); faces.push([tip, rings.at(-1)[j], rings.at(-1)[(j + 1) % R]]); }
  return { vertices, faces, line, across, front };
}
return {tubeMesh,bladeMesh,ridgeMesh}})()
// Coordinates in millimetres. Forward +Y, vertical +Z. Z zero falls just below the eyes.
const {cos,sin,PI,hypot,exp}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const sub=(a,b)=>add(a,b,-1),mix=(a,b,t)=>add(a,sub(b,a),t)
const mul=(p,k)=>p.map(x=>k*x)
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const unit=a=>mul(a,1/(hypot(...a)||1))
const path=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
const sphere=(o,size,n=16,m=11)=>{
 const vertices=[],faces=[]
 for(let j=1;j<m;j++)for(let i=0;i<n;i++){
  const b=PI*j/m,a=i*2*PI/n,k=vertices.length
  vertices.push(add(o,[size[0]*cos(a)*sin(b),size[1]*sin(a)*sin(b),size[2]*cos(b)]))
  if(j>1){const u=k-i+(i+1)%n;faces.push([k-n,k,u],[k-n,u,u-n])}
 }
 const top=vertices.push(add(o,[0,0,size[2]]))-1,end=vertices.push(add(o,[0,0,-size[2]]))-1
 for(let i=0;i<n;i++){const j=(i+1)%n;faces.push([top,i,j],[end,top-n+j,top-n+i])}
 return {vertices,faces}
}
// Cache relative triangle orientation by generated connectivity. Use signed volume for outward orientation.
const orientation=new Map()
function wound(mesh,key){
 const {vertices:v,faces:f}=mesh
 let list=orientation.get(key)
 if(!list){
  const seen=new Map(),links=f.map(()=>[]),flip=new Map()
  for(let i=0;i<f.length;i++)for(let k=0;k<3;k++){
   const a=f[i][k],b=f[i][(k+1)%3],id=Math.min(a,b)*v.length+Math.max(a,b)
   if(seen.has(id)){
    const [j,c]=seen.get(id);links[i].push([j,c===a]);links[j].push([i,c===a])
   }else seen.set(id,[i,a])
  }
  for(let i=0;i<f.length;i++)if(!flip.has(i)){
   flip.set(i,false);const open=[i]
   while(open.length){
    const a=open.pop()
    for(const [b,e] of links[a])if(!flip.has(b)){flip.set(b,e!==flip.get(a));open.push(b)}
   }
  }
  list=f.map(([a,b,c],i)=>flip.get(i)?[a,c,b]:[a,b,c])
  orientation.set(key,list)
 }
 let volume=0
 for(const [a,b,c] of list)volume+=dot(v[a],cross(v[b],v[c]))
 return volume<0?list.map(([a,b,c])=>[a,c,b]):list
}
function faceField(person){
 const {v,f}=person,A=new Float32Array(201*260).fill(-200)
 for(let k=0;k<f.length;k+=3){
  const a=f[k]*10,b=f[k+1]*10,c=f[k+2]*10
  if(v[a+9]!==0||v[b+9]!==0||v[c+9]!==0)continue
  const X=v[a],Z=v[a+2],dx=v[b]-X,dz=v[b+2]-Z,ex=v[c]-X,ez=v[c+2]-Z
  const det=dx*ez-dz*ex
  if(Math.abs(det)<1e-8)continue
  for(let j=Math.max(-120,Math.ceil(Z+Math.min(0,dz,ez)));j<=Z+Math.max(0,dz,ez);j++)
   for(let i=Math.ceil(X+Math.min(0,dx,ex));i<=X+Math.max(0,dx,ex);i++){
    const u=((i-X)*ez-(j-Z)*ex)/det,w=((j-Z)*dx-(i-X)*dz)/det
    if(u>=0&&w>=0&&u+w<=1){const ix=i+100+(j+120)*201;A[ix]=Math.max(A[ix],(1-u-w)*v[a+1]+u*v[b+1]+w*v[c+1])}
   }
 }
 return (x,z)=>{
  let X=Math.floor(x),Z=Math.floor(z)
  const u=x-X,w=z-Z,the=(a,b)=>A[100+a+201*(120+b)]
  while(Math.abs(X)>0&&Math.min(the(X,Z),the(X+1,Z),the(X,Z+1),the(X+1,Z+1))<0)X-=Math.sign(X)
  return ((1-u)*the(X,Z)+u*the(X+1,Z))*(1-w)+((1-u)*the(X,Z+1)+u*the(X+1,Z+1))*w
 }
}
function grow(o,front){
 const {type,s,seed,motion,alert,look,blink,time,low}=o
 const V=[],F=[],notes=[]
 const tone=[[.815,.417,.248],[.19,.685,.68],[.44,.247,.405]][type]
 const edge=[[.99,.68,.37],[.56,1,.924],[.94,.584,.285]][type]
 const shadow=[[.33,.094,.067],[.058,.227,.304],[.129,.06,.146]][type]
 const plate=[.34,.195,.329]
 const size=1+.13*seed
 function put(id,m,c,k=1.21,key=''){
  if(!m)return
  const base=V.length/10,w=wound(m,key+':'+m.vertices.length+':'+m.faces.length),N=m.vertices.map(()=>[0,0,0])
  for(const [a,b,d] of w){
   const n=cross(sub(m.vertices[b],m.vertices[a]),sub(m.vertices[d],m.vertices[a]))
   for(const i of [a,b,d]){N[i]=add(N[i],n);F.push(base+i)}
  }
  m.vertices.forEach((p,i)=>V.push(...p,...unit(N[i]),...(typeof c==='function'?c(i,p):c),k))
  notes.push({id,base,amount:m.vertices.length,triangles:w.length})
 }
 const ball=(id,p,r,c,k=1.21,n=low?10:20,j=low?7:14)=>put(id,sphere(p,r,n,j),c,k,'orb'+n)
 function rod(id,P,r,c,k=1.21,R=low?7:11){
  put(id,tubeMesh(P,{radius:typeof r==='function'?r:()=>r,R}),c,k,'rod'+R)
 }
 const blade=(id,P,w,f,c,face=[0,1,0])=>put(id,bladeMesh(P,{radius:w,flat:f,face:()=>face,R:low?12:20}),c,1.21,'blade'+(low?12:20))
 function ridge(id,L,width,height,color){
  const pts=L.map(([x,z])=>({p:[x,front(x,z)-.45,z],n:unit([x/68,1,(z-12)/77])}))
  put(id,ridgeMesh(pts,{height:t=>height*Math.pow(Math.max(0,sin(PI*t)),.6)+.09,width:t=>width*(.11+.89*sin(PI*t)**.55),sink:2.9,K:11}),color,1.21,'ridge')
 }
 // Closed double-sided sheet with a variable section along a fan or the crown.
 function sheet(id,w,h,fn,col,thick,axis){
  const vertices=[],faces=[]
  const idx=(i,j,r=0)=>r*(w+1)*(h+1)+j*(w+1)+i
  const quad=(a,b,c,d)=>faces.push([a,b,c],[a,c,d])
  for(let r=0;r<2;r++)for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
   const a=idx(i,j,r);vertices.push(add(fn(i/w,j/h),axis,r?-thick:0))
   if(i&&j)quad(a-w-2,a-w-1,a,a-1)
  }
  const join=(a,b)=>quad(a,b,b+(w+1)*(h+1),a+(w+1)*(h+1))
  for(let i=0;i<w;i++){join(idx(i,0),idx(i+1,0));join(idx(i,h),idx(i+1,h))}
  for(let j=0;j<h;j++){join(idx(0,j),idx(0,j+1));join(idx(w,j),idx(w,j+1))}
  put(id,{vertices,faces},i=>col(i%(w+1)/w,Math.floor(i/(w+1))%(h+1)/h),1.21,'sheet'+w+','+h)
 }
 if(o.traits){
  const {eye,sail,thread,guard,layers,veins,blade:span,filament:length,pigment,flute}=o.traits
  const bone=mix([.84,.676,.39],[.98,.904,.72],guard),amber=[1,.609,.195],sea=[.092,.36,.362],night=[.065,.095,.158]
  const coat=mix([.64,.337,.177],[.047,.447,.486],Math.min(1,.14+1.42*sail))
  // The root is anchored at the acoustic canal. An entire fan is a closed
  // sheet. Ribs share the surface function so the pleats can open in motion.
  for(const d of [-1,1]){
   const pulse=motion*(alert*(.9+d*look*.3)+.095*sin(2.3*time+d))
   const B=span*(1+seed*.079)
   ball('canal',[d*67,-6,-5],[14,24,28],mul(coat,.76))
   function wing(u,t){
    const rib=cos(t*PI*2*veins)
    const a=.19+1.14*t+.08*pulse
    const l=B*u*(.73+.68*t+.07*rib*u)
    return [d*(63+(.76+.35*pulse)*l*cos(a)+.39*l+3*sin(PI*u)+u*B*.15*sin(t*PI*2)),4-30*u-33*t*u-17*sin(PI*t)*u+3.6*rib*sin(PI*u)+10*u*pulse,-24+49*t+l*sin(a)-u*B*.17*(1-t)+.23*l*pulse]
   }
   sheet('receiver',18,veins*8,wing,(u,t)=>{
    const band=.5+.5*cos(t*PI*2*veins)
    return mix(mix(night,coat,.28+u*.65),mix(bone,amber,t),Math.min(.92,u**4*.72+.21*band))
   },2.2,[0,1,0])
   for(let j=0;j<=veins;j++){
    let v=j/veins
    rod('ray',path(21,t=>add(wing(t*1.045,v),[0,1,0])),u=>.23+(1-u)*(j===veins?6:2.7),j===veins?bone:mix(sea,bone,.53))
    if(j>0&&j<veins&&sail>.36)ball('ear pearl',add(wing(.87,v),[0,2.2,0]),[1.9,1.3,1.8],amber,1.31)
   }
   for(let j=0;j<2;j++){
    const P=path(18,t=>[d*(65+13*sin(PI*t)+j*2),11-12*t+j*4,19-t*48+8*sin(t*PI)])
    blade('canal fold',P,t=>1+7*sin(PI*t),.63,j?coat:bone)
   }
   // Redistribution of protective material along the upper orbit and vault.
   for(let j=0;j<layers;j++){
    const offset=18+j*12
    ridge('supraorbital ridge',path(26,t=>[d*(3+(.96-.071*j)*57*t),offset+18*t+7*sin(PI*t)]),12,3+6*guard,(i,p)=>mix(mul(coat,.53),bone,.74*exp(-1*(((i%12)-5)/3.8)**2)))
    const h=j/(layers||1)
    const curve=t=>[d*((48-37*h)+(31-14*h)*sin(t*2.61)+3*t),64-(151+8*j)*t,35+56*h+(49-18*h)*sin(t*3.04)-28*t*t]
    blade('vault scute',path(32,curve),t=>.46+(11+9*guard)*sin(t*PI)**.62,.56,(i,p)=>mix(mul(coat,.77),bone,(.2+.65*guard)*Math.abs(sin(PI*i/(low?12:20)))**3),[d*.6,.05,.72])
   }
   ridge('malar flange',path(20,t=>[d*(28+33*t),-22+14*t*t]),6.2,2+guard*5,mix(coat,bone,.62))
   for(let j=0;j<4;j++){
    const x=d*(34+6*j),z=-29+j*1.16
    ball('light organ',[x,front(x,z)+.4,z],[1.02+j*.32,1.55,1.25+.38*j],amber,1.32)
   }
   if(guard>.34){
    const L=guard
    const cap=(u,t)=>{
     const a=(.20+.89*t+.21*u),p=.99+2.16*u
     return [d*84*cos(a)*sin(p),-4+99*cos(a)*cos(p),20+114*sin(a)-u*u*40-8*cos(6*t*PI)]
    }
    sheet('nape shield',27,18,cap,(u,t)=>mix(coat,bone,.085*L+.22*(.5+.5*sin(t*PI*6))),7,[0,0,1])
   }
   if(length>0){
    const n=1+Math.floor(thread*4.5)
    for(let j=0;j<n;j++){
     const q=j/n,l=length*(1-.45*q)
     function organ(t){
      const flex=motion*(.14*sin(time*3.1-t*3.4+d*.78+j*.43)+.29*alert)
      return [d*(42+16*q+l*(.27*t+.53*t*t+.09*flex*t)),43-41*q-l*(.39*t+1.04*t*t)+6*flex*t,54+q*13+l*(.91+.26*flute)*sin(t*(1.76+q*.55))+l*t*t*flex]
     }
     rod('wake filament',path(32,organ),t=>.75+3.32*(1-t)**1.55,(k,p)=>mix(mul(coat,.63),bone,.28+.25*cos(p[2]*.37)))
     const z=organ(1)
     blade('sense bud',path(12,t=>mix(organ(.86),add(z,sub(z,organ(.9)),.21),t)),t=>.46+3.77*sin(t*PI),.7,amber)
     ball('glint',z,[1.97,2.62,2.21],[1,.758,.278],1.34)
    }
   }
  }
  return {v:new Float32Array(V),f:new Uint32Array(F),notes}
 }
 for(const d of [-1,1]){
  const wake=motion*(alert*(.92+d*look*.22)+.11*sin(time*2.5+d))
  if(type===0){
   const curl=(u,t)=>[d*(61+u*57*size*(1-.1*wake)),9-54*u+8*sin(PI*u)-6*t*t+u*wake*12,-9+u*(49+19*wake+seed*10)+t*27*(1-u)**.71+6*sin(PI*u)]
   const fn=(u,t)=>add(curl(u*.993,t*2-1),[0,7*(t-.5)**2-10*sin(PI*u)*sin(PI*t),0])
   ball('ear root',[d*68,-1,-12],[11,15,24],mul(tone,.86))
   sheet('concha',26,13,fn,(u,t)=>mix(shadow,tone,.3+1.45*Math.abs(t-.5)),4,[0,1,0])
   for(let a of [0,1])rod('helix',path(25,u=>fn(u,a)),t=>.24+4.55*(1-t)**.64,a?tone:mul(tone,.78))
   rod('antihelix',path(21,u=>add(fn(u*.76,.36+.17*sin(PI*u)),[0,2,0])),t=>.45+3.2*sin(PI*t),tone)
   for(let j=0;j<3;j++)ridge('frontal fold',path(28,t=>[d*(2+t*(53-4*j)),20+13*j+30*t**.71+6*sin(t*PI)]),12.8,4.8+j*.73,(i,p)=>mix(tone,edge,.27*exp(-1*(((i%12)-5)/3)**2)))
   ridge('malar rim',path(20,t=>[d*(32+31*t),-22+25*t*t]),8,2.85,tone)
  }
  if(type===1){
   const ray=(u,t)=>{
    const an=(1.02-2.03*t)+wake*.18,tip=1-.18*Math.sin(PI*((t*6)%1))**.65
    return [d*(57+u*(55*cos(an)+16)*size*tip*(1+.1*wake)),1-49*u-15*sin(PI*t)*u+wake*20*u+4*cos(t*6*PI)*sin(PI*u),12-34*t+u*(73*sin(an)-11)*size*tip+u*u*(4*sin(3*time+3*t)*motion-8)]
   }
   sheet('sail',16,60,ray,(u,t)=>mix(shadow,mix([.025,.57,.61],edge,u*u),.28+.6*u+.11*cos(12*PI*t)),1.55,[0,1,0])
   for(let i=0;i<=6;i++){
    const t=i/6
    rod('fin ray',path(25,u=>add(ray(u*1.12,t),[0,1,-15*u**5])),u=>.35+3.4*(1-u)**1.1,mix(tone,edge,.43),1.22)
   }
   blade('gill',path(18,t=>[d*(61+18*sin(PI*t)),3+7*sin(PI*t),17-60*t]),t=>1+10*sin(PI*t),.53,tone)
   for(let j=0;j<3;j++)ridge('gill slit',path(18,t=>[d*(46+13*t),-24-6*j+8*t]),4.3,1.8,mul(tone,.69))
  }
  if(type===2){
   ball("carapace",[d*12,0,76],[65,86,60],plate)
   for(let j=0;j<4;j++){
    const plateAt=(u,t)=>{
     const a=d*(.012+u*3.136),k=(.72-.24*j)+t*.38+.272*Math.exp(-1*(u*11)**2)+.117*sin(u*PI*3.65)-.119*cos(u*PI*6.5)+.069*(1-u)
     const rr=1.04+.092*(1-t)+.03*sin(t*PI)
     return [85*rr*cos(k)*sin(a),4+(102+9*u**3)*rr*cos(k)*cos(a),30+117*sin(k)+5*sin(t*PI)-25*u**2]
    }
    sheet('crown plate',46,9,plateAt,(u,t)=>mix(plate,[.135,.075,.161],t*.78),7,[0,0,1])
    rod('plate lip',path(46,u=>plateAt(u,0)),1.11,[.69,.415,.26],1.22)
   }
   const feel=u=>[d*(21+60*size*u**1.4+6*wake*u),76-69*u-35*u*u+u*18*wake,75+(105+13*seed)*sin(u*2.15)-20*u**3+u*u*(wake*20+motion*7*sin(time*3-u*3+d))]
   rod('feeler',path(36,feel),t=>1.23+4.1*(1-t),plate,1.21,12)
   for(let j=1;j<=6;j++){
    const u=j/7,b=5.9-u*3.9
    ball('joint',feel(u),[b,b,b],j%2?plate:mul(tone,1.07))
   }
   for(let j=0;j<6;j++){
    const u=.58+.067*j,P=feel(u)
    blade('comb',path(7,t=>add(P,[d*(5*t-11*t*t),5*t,-t*(8+j)])),t=>1.8*(1-t)+.12,.59,[.56,.278,.179])
   }
   ball('photophore',feel(1),[3.7,3.7,6.3],[1,.55,.089],1.36)
   ridge('cheek plate',path(25,t=>[d*(32+29*t),-29+26*t]),13,4.7,plate)
   ridge('brow',path(22,t=>[d*(8+48*t),23+12*sin(t*PI)+8*t]),13,4.1,tone)
  }
 }
 if(type===2){
  const center=front(0,42)+2.1
  const aperture=Math.max(.045,1-blink)
  ball('socket',[0,center+1,42],[15,5.5,10],shadow)
  ball('median eye',[0,center+3,42],[10.2,5.6,7.6*aperture],[1,.484,.054],1.27)
  if(aperture>.18){
   ball('pupil',[look*3.1,center+8.33,42],[2,1.15,5.7*aperture],[.044,.014,.059])
   ball('catchlight',[look*3.1-1.8,center+9.31,42+2*aperture],[1.05,.54,.94],[1,.97,.8],1.36)
  }
  for(const d of [-1,1])rod('median lid',path(24,t=>[11.5*cos(t*PI),center+4.1+4*sin(t*PI),42+d*7.1*aperture*sin(t*PI)]),1.64,plate)
 }
 return {v:new Float32Array(V),f:new Uint32Array(F),notes}
}
return {grow,faceField}})()


export {grow,faceField}

// The original illustrated skull omits four facial plates. Preserve the full
// anatomy and select the remaining contiguous parts without rebuilding it.
export function illustrated(source){
 if(!source)return null
 const skip=new Set(['malar flange','supraorbital ridge','light organ','vault scute'])
 const v=[],f=[],notes=[]
 let cursor=0
 for(const part of source.notes){
  const {base,amount,triangles,id}=part,end=cursor+3*triangles
  if(!skip.has(id)){
   const start=v.length/10
   for(let j=base*10;j<(base+amount)*10;j++)v.push(source.v[j])
   for(let j=cursor;j<end;j++)f.push(start+source.f[j]-base)
   notes.push({...part,base:start})
  }
  cursor=end
 }
 return {v:Float32Array.from(v),f:Uint32Array.from(f),notes}
}
