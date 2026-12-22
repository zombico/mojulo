import * as T from './three.module.min.js';const audit=true;
const newRev="bw16-2400b2a73504267f",finding={"purpose": "A place to sit in a shower. A bench at 46 cm follows the inside of the posts. The high lip curls up at both ends, and the roof slopes away from three shallow stemmed bowls. The bowls stand within the open centre where rain can reach them.", "connections": "The middle seat faces southwest through the bowls to the landing of the water stair. It looks across the branch taken after crossing the market bridge, while the other branch runs behind the shelter to the belfry. The maple and this seat both make rooms with curved edges.", "clear": [14.95, 18.45, 3.05, 6.35], "empty": "Keep the southwest mouth open from paving to sky so one can leave the lower path, approach the bowls and see the whole sweep from the landing. Also leave the bowls themselves open to rain and the strip under the raised lip free for feet.", "uncertainty": "The small dishes could be for offerings, birds or simply to show rain. Their heights and exposure seem deliberate. The stair alignment is approximate, especially from the end seats."},proposal={"title": "Four bells for the rain", "intention": "Let the ear imagine a descending scale while the feet climb. Four fluted bells stand mouth up along the north parapet. Each of the upper three rims runs out to a low pouring lip over the next cup. The last cup comes down to hand height.", "relation": "From the water stair the little dishes still sit in an open patch of sky before their bench. Beyond the maple their shape grows to the scale of the belfry. The tallest rim meets the level of the bell terrace, and the low lips face back toward the bridge.", "new spatial commitment": "Keep a vertical drop open between each pouring lip and the interior of its receiving cup, and keep the highest throat open to rain. The four stems occupy the strip north of the upper walk. The stair and the walk pass on their open side.", "camera": {"eye": [16.75, 1.63, 2.62], "look": [16.95, 2.57, -4.63]}, "witness": {"method": "For each pair, sample the vertical through the tip of the higher lip. Start a downward ray at the upper end of the supplied interval. Its first hit should be inside the lower cup. The open interval given for each ray must contain no triangles. At XZ [18.91,-4.37] the highest new hit must be the inner floor near y=4.244, with sky above.", "drops": [{"xz": [15.128800477605877, -4.938683817044498], "openY": [0.8, 1.88]}, {"xz": [16.368061803825004, -4.79293049793428], "openY": [2.05, 3.37]}, {"xz": [17.68684988963602, -4.595545410421726], "openY": [3.51, 5.15]}]}};
const observations={"cups": [[18.72, 3.34, 0.198, 0.37], [19.31, 3.68, 0.327, 0.54], [19.58, 4.46, 0.247, 0.42]], "views": [["Crescent", [13.27, 3.92, 8.74], [19.4, 2.28, 3.1]], ["Eaves", [15, 9, 8.3], [19.2, 1.85, 3.1]], ["Cups", [18.1, 1.25, 5.58], [19.46, 0.57, 3.66]], ["Seat", [20.17, 1.5, 2.78], [18.84, 0.31, 4.01]]]},atlas={"op": "SCAPESHIFT", "version": 1, "world": "Bellwater@19", "inheritance": "S19/D09", "soil": {"axes": "east/up/south", "metres": true, "gravity": [0, -1, 0], "observation": "vertical first-hit rain, dry start"}, "species": "preserve world nodes, movement and receiving surfaces; add grounded occluders", "scope": "plaza", "bounds": [[6, 22], [0, 9], [-5.7, 8]], "void": [17.6, 18.3, 3.8, 4.55], "triangleBudget": 15000, "dependencies": {"geometry": ["collision", "rain", "depiction"], "collision": ["tower", "water"], "rain": ["cover", "opening", "void", "other receivers"], "depiction": ["same-camera comparison"]}, "donors": {"arcade": "sheltered passage", "rock": "layered retreat", "belfry": "vertical rhythm", "bridge": "spanning an opening", "maple": "branching support", "falls": "divided sheet"}, "interrupts": ["unsupported parent or amendment", "scope escape", "blocked route", "changed receiver", "lost opening", "unrealized shelter", "propagation mismatch"]},packet={"op": "SCAPESHIFT", "world": "Bellwater@19", "scope": "plaza", "intention": "Sit inside the arc of a raised eave and watch the rain strike three hollow cups at the edge of the dry stone.", "title": "The Listening Crescent", "inheritance": "S19/D09", "references": [{"source": "bridge", "relation": "A series of short straight joints turns the crossing into one continuous curve.", "decision": "Turn that construction into plan. Bend a seat and shelter around a single patch of open sky."}, {"source": "west arcade", "relation": "Closely spaced roof rolls run across the long structural bays.", "decision": "Fan the rolls out from the opening, so the underside reads as a shell and the high lip frames the rain."}, {"source": "tree", "relation": "A few trunks divide into a much wider crown.", "decision": "Move the posts behind the seat and fork them forward and sideways to leave the inner rim free."}, {"source": "belfry", "relation": "A hollow flared mouth gives a small impact a voice.", "decision": "Invert the bell into three cups of different sizes below the lip, where rain reaches them directly."}], "concerns": {"cover": [19.1, 20.27, 1.84, 2.79], "opening": [17.35, 18.43, 3.59, 4.75]}, "camera": {"eye": [14.88, 1.57, 6.36], "look": [19.42, 1.98, 3.04]}},revision="shift-95409ace0dbc77";
const plan={
  "name": "Bellwater Cut",
  "status": "S17 interpreted layout, no collision mesh",
  "frame": "metres XYZ east up south. Origin below bridge crown at bank level.",
  "source": "C.png 1536x1024. Pixel anchors manually interpreted. Stair turn from A and B.",
  "pixelsPerMetre": 32,
  "nodes": {
    "trail": [
      -16.90625,
      0,
      13.125
    ],
    "bend": [
      -15.5,
      0,
      11.8125
    ],
    "approach": [
      -10.75,
      0,
      10.8125
    ],
    "corner": [
      -7.84375,
      0,
      8.8125
    ],
    "market": [
      -7.34375,
      0,
      0.0
    ],
    "west": [
      -5.9375,
      0,
      0.0
    ],
    "crown": [
      0.0,
      0.42,
      0.0
    ],
    "east": [
      5.9375,
      0,
      0.0
    ],
    "around": [
      8.625,
      0,
      -2.21875
    ],
    "north": [
      13.6875,
      0,
      -3.5625
    ],
    "foot": [
      20.90625,
      0,
      -1.03125
    ],
    "elbow": [
      20.90625,
      2.88,
      -7.0625
    ],
    "terrace": [
      15.59375,
      5.4,
      -10.34375
    ],
    "bell": [
      19.75,
      5.4,
      -10.34375
    ]
  },
  "edges": [
    {
      "start": "trail",
      "end": "bend",
      "lengthM": 1.9236,
      "widthM": 1.25,
      "kind": "path"
    },
    {
      "start": "bend",
      "end": "approach",
      "lengthM": 4.8541,
      "widthM": 1.25,
      "kind": "path"
    },
    {
      "start": "approach",
      "end": "corner",
      "lengthM": 3.5279,
      "widthM": 1.25,
      "kind": "path"
    },
    {
      "start": "corner",
      "end": "market",
      "lengthM": 8.8267,
      "widthM": 1.25,
      "kind": "path"
    },
    {
      "start": "market",
      "end": "west",
      "lengthM": 1.4062,
      "widthM": 1.25,
      "kind": "path"
    },
    {
      "start": "west",
      "end": "crown",
      "lengthM": 5.9375,
      "widthM": 1.35,
      "kind": "bridge",
      "grade": 0.0707
    },
    {
      "start": "crown",
      "end": "east",
      "lengthM": 5.9375,
      "widthM": 1.35,
      "kind": "bridge",
      "grade": 0.0707
    },
    {
      "start": "east",
      "end": "around",
      "lengthM": 3.485,
      "widthM": 1.25,
      "kind": "path"
    },
    {
      "start": "around",
      "end": "north",
      "lengthM": 5.2378,
      "widthM": 1.25,
      "kind": "path"
    },
    {
      "start": "north",
      "end": "foot",
      "lengthM": 7.6497,
      "widthM": 1.25,
      "kind": "path"
    },
    {
      "start": "foot",
      "end": "elbow",
      "lengthM": 6.0312,
      "widthM": 1.5,
      "kind": "stairs",
      "risers": 16,
      "riseM": 0.18,
      "goingM": 0.27695,
      "landingDepthM": 1.6
    },
    {
      "start": "elbow",
      "end": "terrace",
      "lengthM": 6.2441,
      "widthM": 1.5,
      "kind": "stairs",
      "risers": 14,
      "riseM": 0.18,
      "goingM": 0.33172,
      "landingDepthM": 1.6
    },
    {
      "start": "terrace",
      "end": "bell",
      "lengthM": 4.1562,
      "widthM": 1.25,
      "kind": "path"
    }
  ],
  "planter": {
    "centerXZ": [
      12.6875,
      1.03125
    ],
    "radiusM": 1.96875
  },
  "probeCandidates": {
    "marketUnderRoof": [
      335,
      550
    ],
    "openPlaza": [
      1260,
      700
    ]
  },
  "probeUnits": "C image pixels, validate on actual surfaces before use",
  "checks": {
    "minRouteEdgeToPlanterM": 1.59,
    "bridgeSpanM": 11.875,
    "projectedRouteLengthM": 65.22
  },
  "unverified": [
    "support",
    "headroom",
    "stair junctions",
    "overhang depth",
    "rain access",
    "collision",
    "full route traversal"
  ]
};
const {PI,sin,cos,hypot,abs,min,max,round,floor,sqrt,atan2}=Math,tau=2*PI,cl=(x,a,b)=>max(a,min(b,x))
let seed=18893
const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),rand=(a,b)=>a+(b-a)*R()
const plus=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,n)=>a.map(x=>x*n),mix=(a,b,t)=>plus(a,mul(sub(b,a),t)),up=(p,h)=>[p[0],p[1]+h,p[2]],cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a],unit=a=>mul(a,1/(hypot(...a)||1)),at=(p,ax,u,bx,v)=>plus(plus(p,mul(ax,u)),mul(bx,v)),X=[1,0,0],Z=[0,0,1],Y=[0,1,0],dir=a=>[cos(a),0,sin(a)],side=d=>[-d[2],0,d[0]]
const triangles=[],tones=[],surfaces=[],blocks=[],areas={},queries=[],counts={},solid=[],bins=new Map()
let group='ground',grade=1,record=true
function tr(a,b,c,t=grade){
 triangles.push(...a,...b,...c);tones.push(t)
 if(record)solid.push([a,b,c,group])
}
function quad(a,b,c,d,t=grade){tr(a,b,c,t);tr(a,c,d,t)}
function band(r,s,t=grade,closed=true){for(let i=0;i<r.length-(closed?0:1);i++){let j=(i+1)%r.length;quad(r[i],r[j],s[j],s[i],t)}}
function cap(a,t=grade){for(let j=1;j<a.length-1;j++)tr(a[0],a[j],a[j+1],t)}
function rectangle(p,d,w,l){let n=side(d);return [[-1,-1],[-1,1],[1,1],[1,-1]].map(([x,z])=>at(p,d,x*w/2,n,z*l/2))}
function box(p,w,h,l,d=X,t=grade,b=.0){
 const foot=rectangle(p,d,w,l),top=foot.map(v=>up(v,h))
 if(b){const lip=top.map(v=>up(v,-b)),r=rectangle(up(p,h),d,w-2*b,l-2*b);band(foot,lip,t);band(lip,r,t);cap(r,t)}
 else{cap(top,t);band(foot,top,t)}
 cap(foot.slice().reverse(),t)
}
function detail(f){let old=record;record=false;f();record=old}
function ring(p,w,l,n=12,a=0){return Array.from({length:n},(_,i)=>[p[0]+w*cos(i*tau/n+a),p[1],p[2]+l*sin(i*tau/n+a)])}
function rod(a,b,w,v=w,n=8,t=grade){
 let d=unit(sub(b,a)),u=unit(cross(d,abs(d[1])>.91?X:Y)),r=cross(d,u)
 const loop=(p,s)=>Array.from({length:n},(_,i)=>at(p,u,s*cos(tau*i/n),r,s*sin(tau*i/n)))
 let q=loop(a,w),h=loop(b,v);band(q,h,t);cap(q,t);cap(h,t)
}
function beam(a,b,w,h=w,t=grade){
 const d=unit(sub(b,a)),n=unit(cross(d,Y)),k=cross(n,d),end=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>at(p,n,w*i/2,k,h*j/2))
 let r=end(a),s=end(b);band(r,s,t);cap(r,t);cap(s,t)
}
function obstacle(p,w,l,d=X,h=2){blocks.push({p,w,l,d,h,n:side(d)})}
function face(points,kind='walk'){
 let [a,b,c,d]=points,normal=cross(sub(b,a),sub(c,a))
 if(normal[1]<0)points=[...points].reverse()
 const surface={points,kind,group,id:group+'/'+(counts[group]=(counts[group]||0)+1)}
 surfaces.push(surface)
 areas[group]=(areas[group]||0)+hypot(...normal)*(d?1:.5)
 return surface
}
function deck(p,d,w,l,depth=.35,t=grade){
 const a=rectangle(p,d,w,l);face(a)
 let s=a.map(v=>up(v,-depth));band(a,s,t);cap(s,t)
 detail(()=>cap(a,t))
}
function plate(poly,y,depth,t=grade){
 let r=poly.map(([x,z])=>[x,y,z]),s=r.map(p=>up(p,-depth))
 const indices=T.ShapeUtils.triangulateShape(poly.map(p=>new T.Vector2(...p)),[])
 for(let ids of indices){const a=ids.map(i=>r[i]);detail(()=>tr(...a,t));tr(...ids.map(i=>s[i]),t)}
 // Slice along footprint vertices, then split each trapezoid into a receiver and edge wedges.
 const heights=[...new Set(poly.map(p=>p[1]))].sort((a,b)=>a-b)
 const wedge=(a,b,c)=>{if(hypot(...cross(sub(a,c),sub(b,c)))>1e-8)face([a,b,c])}
 for(let j=1;j<heights.length;j++){
  let a=heights[j-1],b=heights[j],z=(a+b)*.5,edges=[]
  poly.forEach(([x,u],i)=>{
   let [l,v]=poly[(i+1)%poly.length]
   if((u-z)*(v-z)<0)edges.push(t=>x+(l-x)*(t-u)/(v-u))
  })
  edges.sort((l,r)=>l(z)-r(z))
  for(let i=0;i<edges.length;i+=2){
   let l=edges[i],r=edges[i+1],x=max(l(a),l(b)),w=min(r(a),r(b))
   let u=[l(a),y,a],v=[l(b),y,b],p=[r(b),y,b],q=[r(a),y,a]
   if(w<=x+1e-6){wedge(u,v,p);wedge(p,q,u);continue}
   face([[x,y,a],[x,y,b],[w,y,b],[w,y,a]])
   wedge(u,v,[x,y,x===u[0]?b:a]);wedge(p,q,[w,y,w===q[0]?b:a])
  }
 }
 band(r,s,t)
}
function fence(a,b,h=.8,gap=1.65,th=.13){
 let n=Math.ceil(hypot(...sub(b,a))/gap)
 for(let i=0;i<=n;i++){
  let p=mix(a,b,i/n)
  box(p,th,h,th,X,.94);detail(()=>box(up(p,h),th*1.35,.075,th*1.35,X,1,.02))
 }
 beam(up(a,h-.09),up(b,h-.09),th*.68,th*.8,.97)
}
function rock(p,w,h,l,t=.91,N=8){
 let angle=rand(0,.9),base=ring(p,w,l,N,angle).map(q=>mix(p,q,rand(.82,1.16)))
 let prev
 for(let [y,k] of [[-.04,.74],[.21,1],[.74,.94],[.96,.69]]){
  let row=base.map(q=>up(mix(p,q,k*rand(.91,1.07)),h*(y+rand(-.059,.059))))
  if(prev)band(prev,row,t);else cap(row,t);prev=row
 }
 cap(prev,t)
}
// A tapered spine carries each branch. The cross-section follows the tangent.
function spine(points,radii,segments=10,tone=.91,rough=.04){
 const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
 let prev,axis=Z,steps=(points.length-1)*3
 for(let i=0;i<=steps;i++){
  let u=i/steps,p=curve.getPoint(u).toArray(),d=curve.getTangent(u).toArray()
  let normal=unit(cross(axis,d));axis=unit(cross(d,normal))
  let j=min(radii.length-2,floor(i/3)),r=radii[j]+(radii[j+1]-radii[j])*(i/3-j)
  let loop=Array.from({length:segments},(_,k)=>{
   let a=tau*k/segments,b=r*(1+rough*(sin(5*a+u*4)+.5*sin(3*a-u*5)))
   return at(p,normal,cos(a)*b,axis,sin(a)*b)
  })
  if(prev)band(prev,loop,tone);else cap(loop,tone)
  prev=loop
 }
 cap(prev,tone)
}
function crown(){
 let base=[12.65,.4,1.05],hub=[12.57,2.48,.86]
 spine([base,[12.85,.86,1.01],[12.88,1.4,.85],[12.53,2.05,.77],hub,[12.18,3.19,1.15],[12.37,4.13,1.28],[11.65,5.75,1]],[.59,.42,.35,.33,.31,.21,.142,.05],14,.88,.08)
 for(let j=0;j<10;j++){
  let d=dir(j*2.4),a=plus(base,mul(d,rand(1,1.61)))
  spine([up(base,.64),up(plus(base,mul(d,.43)),.24),up(mix(base,a,.68),.086),a],[.19,.23,.095,.015],7,.91,.13)
 }
 function leaves(p,r){
  // Sheltering mass, with fine leaf fans confined to the visual layer.
  let row=ring(p,r,r*.82,9,rand(0,.45)).map(q=>up(mix(p,q,rand(.84,1.06)),rand(-.13,.12)))
  let crown=row.map(q=>up(mix(p,q,.56),.44*r))
  band(row,crown,.99)
  for(let j=0;j<9;j++){
   let k=(j+1)%9
   tr(row[j],row[k],up(p,-.28*r),.9);tr(crown[j],crown[k],up(p,.57*r))
  }
  detail(()=>{
   for(let i=0;i<56;i++){
    let a=i*2.4,d=dir(a),l=r*sqrt(R()),p0=up(plus(p,mul(d,l)),.54*r-.58*l*l/r+rand(-.12,.11))
    for(let n=-1;n<=1;n++){
     let v=dir(a+n*.94),q=side(v),len=rand(.15,.44),m=up(plus(p0,mul(v,len*.55)),rand(.025,.117)),tip=up(plus(p0,mul(v,len)),rand(-.115,.092))
     for(let sign of [-1,1]){
      let e=up(plus(m,mul(q,len*sign*.32)),-.047)
      tr(p0,m,e,1);tr(m,e,tip,1)
     }
    }
   }
  })
 }
 for(let j=0;j<15;j++){
  let theta=2.4*j,d=dir(theta),r=j<9?rand(2.37,3.09):rand(.53,1.98),h=j<9?rand(3.46,4.38):rand(4.73,5.9)
  let a=plus(up(hub,j<9?-.23:.45),mul(d,.08)),b=plus(plus(a,mul(d,r*.43)),[0,.69,0]),c=plus([12.49,h-.29,1],mul(d,r*.74)),end=plus([12.45,h,1],mul(d,r))
  spine([a,up(mix(a,b,.68),-.12),b,c,end],[j<9?.165:.125,.136,.107,.082,.04],8,.88)
  for(let k of [-1,0,1]){
   let v=dir(theta+k*1.12),q=up(plus(end,mul(v,rand(.52,1.04))),rand(-.09,.52))
   spine([c,up(mix(c,q,.63),.12),q],[.063,.05,.015],6,.86)
   leaves(q,rand(.72,1.19))
  }
 }
}
function beds(x,z,y,w,l,h,n,lean){
 // Keep long ledges continuous across neighbouring outcrops. Reuse one fissure field along the wall.
 const sides=16,ph=rand(0,6),power=t=>Math.sign(t)*abs(t)**.72
 const profile=Array.from({length:sides},(_,j)=>{
  let a=j*tau/sides+.07,cut=rand(.87,1.09)*(j%5===0?.78:1)
  return [w*power(cos(a))*cut,l*power(sin(a))*cut]
 })
 for(let i=0;i<n;i++){
  const level=j=>h*(j+.26*sin(2.11*j+ph))/n,h0=level(i),y0=y+h0,step=level(i+1)-h0,offset=rand(-.04,.035),spread=rand(.87,1.08)
  const ringAt=(u,f)=>profile.map(([a,b],j)=>{
   let fold=sin(j*7.84+ph+i*.57),t=f*(1+offset+.078*fold+.041*sin(4*j+u*2.7))
   let X=x+a*t+lean*(i+u)/n,Z=z+b*t
   return [X,y0+step*(u+.067*fold+.052*cos(j*1.3+i))+.091*a-.068*b+.14*sin(X*.72+Z*.59),Z]
  })
  const rows=[ringAt(-.12,.91),ringAt(.026,1.01),ringAt(.14,.977),ringAt(.31,1.015),ringAt(.82,.99),ringAt(1.12,.89)]
  cap(rows[0],.93);cap(rows[5],1)
  for(let j=1;j<rows.length;j++)band(rows[j-1],rows[j],.973+offset)

 }
}
function falls(){
 // Staggered splays run off the sides of the ledge.
 for(let j=0;j<6;j++){
  let s=j<3?-1:1,q=s*(.79+.24*(j%3)),a=[-5.63-q*.5,3.04,-12.6+q]
  let b=[-3.96-q*.5,2.68-.09*j,-12+q],c=[-2.88-q*.49,.47,-11+q],d=[-2.54-q*.46,-3.62,-10.88+q]
  spine([a,up(mix(a,b,.5),.39),b,c,d,[-2.35-q*.51,-5.08,-10+q]],[.13,.17,.14,.108,.155,.26],8,1.045)
 }
 // A sheet follows two lips. Folds spread into a fan at each foot.
 function sheet(path,width,phase){
  const c=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
  let prev
  for(let i=0;i<=36;i++){
   let t=i/36,p=c.getPoint(t).toArray(),loop=[]
   for(let k=0;k<=28;k++){
    let f=k/28-.5,flute=.033*sin(k*1.66+t*1.21+phase)+.027*cos(k*3.28-t*1.33)+.053*sin(k*.78+2*t)
    let z=width*f*(.8+.53*t*t+.033*sin(12*t+k*.7))
    loop.push([p[0]+flute-.48*z+.14*sin(5*t+phase)+.44*sin(PI*t),p[1]+flute*(1-t),p[2]+z+flute+.57*sin(PI*t)])
   }
   if(prev)band(prev,loop,1.045,false)
   prev=loop
  }
 }
 sheet([[-8.1,7,-14],[-6.61,7.08,-13.36],[-5.65,6.68,-13],[-5.21,5.58,-12.89],[-4.82,3.09,-12.7],[-4.65,2.72,-12.51]],2.6,0)
 sheet([[-5.5,2.84,-13],[-4.72,2.95,-12.48],[-4.01,2.63,-12.04],[-3.53,1.95,-11.73],[-3.26,-1.9,-11.17],[-2.97,-3.79,-10.96],[-2.54,-5.12,-10.5]],3.1,3.78)
 for(let i=0;i<11;i++){
  let q=rand(-1.65,1.65)
  rock([-6.08-q*.51,-5.56,-13.45+q],1.01,rand(7.52,8.27),1.02,.94,8)
 }
 detail(()=>{
 for(let j=0;j<2;j++)for(let i=0;i<80;i++){
  let q=rand(-1.7,1.7),r=rand(.09,.43)
  const p=j?[-2.39-rand(-.83,.56)-q*.4,-5.09,-10.34+q]:[-4.95-rand(-.53,.27)-q*.44,2.42,-12.64+q*.8]
  rock(p,r*1.43,r*1.67,r,1.07,6)
 }
 })
}
const N=plan.nodes,route=[...Object.values(N).slice(0,-1),[15.7,5.4,-11.38],[17.65,5.4,-11.38],[17.88,5.4,-10.26],N.bell],lower=[N.east,[9,0,3.1],[13.55,0,4.8],[13.55,0,6.6],[12.5,0,6.6],[4.5,-4.5,6.6],[3,-4.5,6.6],[3,-4.5,-4]]
group='market'
deck([-9.96875,0,-1],X,8.0625,20,5.4)
group='trail'
plate([[-14,9],[-5.9375,9],[-6,9.5],[-9.8,12],[-14.5,13],[-17,15.6],[-19,13],[-16,10.2],[-14,10]],0,5.6)
group='plaza'
const piazza=[[5.9375,-1.4],[6.55,-4],[9,-6],[12,-6.5],[16,-6.2],[19.65,-5.7],[22.3,-4],[23,-.2],[23,5],[21,8.5],[18,10],[14.5,9.4],[12.5,8],[12.5,5.5],[9,5.5],[7,4],[5.9375,1.3]]
plate(piazza,0,5.45)
function edge(a,b,y=0,w=.31,h=.22){
 let A=[a[0],y,a[1]],B=[b[0],y,b[1]],d=unit(sub(B,A)),L=hypot(...sub(B,A)),n=Math.ceil(L/.9)
 for(let j=0;j<n;j++)box(mix(A,B,(j+.5)/n),L/n-.012,h,w,d,rand(.9,1.05),.028)
}
for(let i of [0,1,2,3,4,7,8,9,10,11,13,14,15])edge(piazza[i],piazza[i+1])
for(let [a,b] of [[-10.9,-1.1],[1.1,8.7]])fence([-6.09,0,a],[-6.09,0,b],.71,2.25)
fence([-6.09,0,8.7],[-10.2,0,11.7],.69,2.1)
fence([-10.2,0,11.7],[-14.8,0,12.76],.69,2.1)
group='bridge'
const L=5.9375,crest=x=>.42*(1-(x/L)**2),soffit=x=>-.2-3.95*(1-sqrt(max(0,1-(x/L)**2)))
for(let i=0;i<36;i++){
 let a=L*(i/18-1),b=L*((i+1)/18-1)
 let section=(x,s)=>[[x,crest(x),-s],[x,crest(x),s],[x,soffit(x),s],[x,soffit(x),-s]]
 let u=section(a,.965),v=section(b,.965)
 face([u[0],u[1],v[1],v[0]])
 detail(()=>quad(u[0],u[1],v[1],v[0]))
 for(let j=1;j<4;j++){let k=(j+1)%4;quad(u[j],u[k],v[k],v[j],.88)}
 detail(()=>{
 for(let sign of [-1,1]){
  const rim=(x,t)=>[[x,soffit(x),sign*.96],[x,soffit(x)+.38,sign*.96],[x,soffit(x)+.38,sign*t],[x,soffit(x),sign*t]]
  let r=rim(a+.007,1.02),s=rim(b-.007,1.02)
  band(r,s,rand(.92,1.08));cap(r);cap(s)
  beam([a,crest(a)+.06,sign*.86],[b,crest(b)+.06,sign*.86],.21,.13,.97)
 }
 for(let j=0;j<3;j++)beam([a+.007,crest(a)+.009,(j-1)*.5],[b-.007,crest(b)+.009,(j-1)*.5],.489,.024,rand(.96,1.04))
 })
}
for(let z of [-.86,.86]){
 for(let i=0;i<12;i++){
  let a=L*(i/6-1),b=L*((i+1)/6-1)
  beam([a,crest(a)+.66,z],[b,crest(b)+.66,z],.103,.085)
  box([a,crest(a),z],.1,.68,.1)
 }
 for(let x of [-L,L]){
  box([x,0,z],.36,.86,.36,X,.97,.025)
  box([x,.86,z],.47,.15,.47,X,1,.04)
 }
}
function flight(A,B,n,inset,tail,width,base){
 let d=unit([B[0]-A[0],0,B[2]-A[2]]),r=side(d),len=hypot(A[0]-B[0],A[2]-B[2])-inset-tail,g=len/n,dy=(B[1]-A[1])/n
 const point=(i,j=0)=>up(at(A,d,inset+i*g,r,j),i*dy)
 for(let i=0;i<n;i++){
  let p=up(point(i+.5),abs(dy)*.5)
  deck(p,d,g,width,p[1]-base,rand(.94,1.02))
  detail(()=>box(up(plus(p,mul(d,-Math.sign(dy)*(g/2-.03))),-.042),.088,.05,width,d,1,.009))
 }
 for(let s of [-1,1]){
  const a=point(0,s*(width/2-.08)),b=point(n,s*(width/2-.08))
  beam(up(a,.78),up(b,.78),.18,.14)
  beam(up(a,.39),up(b,.39),.14,.73,.94)
  for(let u of [a,b]){box(u,.26,1,.26,d,.94);box(up(u,1),.35,.12,.35,d,1,.024)}
 }
}
group='ascent'
flight(N.foot,N.elbow,16,.8,.8,1.94,-.03)
flight(N.elbow,N.terrace,14,.8,.8,1.94,-.04)
deck(N.elbow,X,2.26,1.6,3)

group='terrace'
plate([[14,-14.46],[21.8,-14.46],[21.8,-9.54],[17.77,-9.54],[16.78,-10.75],[15.76,-9.05],[14,-9.54]],5.4,6.5)
fence([14.18,5.4,-9.68],[14.18,5.4,-14.2])
fence([17.65,5.4,-9.68],[21.6,5.4,-9.68])
fence([21.6,5.4,-9.68],[21.6,5.4,-14.2])
group='water stair'
flight(lower[4],lower[5],25,0,0,1.88,-5.4)
group='undercroft'
deck([3.275,-4.5,6.6],X,2.45,2.12,1.2)
deck([3,-4.5,.24],X,1.8,10.6,1.2)
for(let k=0;k<2;k++)fence([2.18,-4.5,k?1.2:-5],[2.18,-4.5,k?7.36:-1.2],.67,2.3)
group='river'
box([0,-5.38,-2],52,.45,114,X,.88)
detail(()=>{
for(let i=0;i<70;i++){
 let z=rand(-31,23),x=rand(-5.8,6)
 if(abs(z)<2||x>1.2&&z<9&&z>-6)continue
 rock([x,-5.37,z],rand(.35,1.3),rand(.44,1.58),rand(.58,1.72))
}
})
group='arcade'
const ridge=-11.66
for(let i=0;i<=6;i++){
 let z=7.6-i*2.9
 for(let x of [-13.91,-9.41]){
  let p=[x,0,z]
  box(p,.245,3.38,.245,X,.91);obstacle(p,.42,.42)
  box(p,.45,.42,.45,X,.96,.04)
  box(up(p,2.95),.39,.17,.39,X,1,.033)
  for(let s of [-1,1])beam(up(p,2.52),[x,3.15,z+s*.75],.12,.13,.92)
 }
 beam([-14.35,3.27,z],[-8.92,3.27,z],.22,.23,.93)
 beam([-14.31,3.37,z],[ridge,4.59,z],.175,.19,.95)
 beam([-9,3.37,z],[ridge,4.59,z],.175,.19,.95)
 if(i===6)continue
 let p=[-11.48,0,z-1.46]
 obstacle(p,1.42,2.49)
 box(up(p,.82),1.36,.165,2.44,X,.96,.035)
 for(let s of [-1,1])for(let h of [-1,1])box(plus(p,[s*.53,0,h*1]),.105,.87,.11)
 detail(()=>{
  for(let j=0;j<4;j++){
   let q=up(plus(p,[0,0,(j-1.5)*.564]),1)
   box(q,1.16,.082,.51,X,.9)
   for(let k=0;k<4;k++)rock(plus(q,[rand(-.3,.3),.07,rand(-.14,.14)]),.14,.17,.135,1,6)
  }
  let l=[-9.61,2.31,z-1.45];rod(l,up(l,.96),.017);rod(l,up(l,.38),.155,.155,8);box(up(l,.38),.36,.073,.36)
 })
}
group='roof'
for(let s of [-1,1]){
 let a=[ridge,4.65,-10.56],b=[ridge+s*3.04,3.27,-10.56],c=plus(b,[0,0,18.97]),d=plus(a,[0,0,18.97])
 face([a,b,c,d],'roof')
 detail(()=>quad(a,b,c,d))
 band([a,b,c,d],[a,b,c,d].map(p=>up(p,-.15)));quad(...[a,b,c,d].map(p=>up(p,-.15)))
 beam(b,c,.17,.22,.94)
 detail(()=>{
 for(let j=0;j<=95;j++){let h=j*.1994;rod(plus(a,[0,0,h]),plus(b,[0,0,h]),.079,.094,6,.98)}
 for(let j=1;j<10;j++)beam(up(mix(a,b,j/10),.045),up(mix(d,c,j/10),.045),.045,.043)
 })
}
rod([ridge,4.71,-10.7],[ridge,4.71,8.56],.165)
for(let x of [-13.89,-9.4])beam([x,3.14,-10.41],[x,3.14,8.26],.225,.235,.91)
function crate(p,w){
 box(p,w,w,w,X,.87,.03);obstacle(p,w+.06,w+.06)
 detail(()=>{for(let y of [.08,w-.1])box(up(p,y),w+.05,.091,w+.05)
 for(let j of [-1,1])for(let k of [-1,1])box(plus(p,[j*w*.46,0,k*w*.46]),.12,w+.02,.12)})
}
group='stock'
for(let p of [[-10.8,0,8.04],[-12,0,8.1],[-10.64,0,-9.38],[20,0,6.8],[20.8,0,6.5],[20.35,.77,6.7]])crate(p,.77)
group='maple'
const root=[12.6875,0,1.03125]
obstacle(root,0,0);blocks.at(-1).radius=1.97
rod(root,up(root,.44),1.89,1.89,30,.84)
for(let j=0;j<24;j++)box(plus(root,mul(dir(tau*j/24),1.77)),.47,.52,.38,dir(tau*j/24+PI/2),rand(.94,1.04),.037)
crown()
seed=535679121 // Resume the frozen S18 sequence for unaffected objects.
group='belfry'
const tower=[19.7,5.4,-12.83]
box(tower,3.25,1.5,3.25);obstacle(tower,3.4,3.4)
for(let y of [.1,1.36,4.55,4.82])box(up(tower,y),3.53,.22,3.53,X,.97,.05)
for(let s of [-1,1])for(let k of [-1,1]){
 let p=plus(tower,[1.235*s,1.5,1.235*k])
 box(p,.78,3.19,.78)
 for(let h of [.05,1.9])box(up(p,h),.95,.19,.95,X,.98,.035)
}
for(let j=0;j<4;j++){
 let n=dir(j*PI/2),r=side(n)
 for(let h=0;h<16;h++){
  const arc=(i,v)=>{let x=i/8-1;return up(at(tower,n,v,r,x),3.38+sqrt(max(0,1-x*x)))}
  let a=arc(h,1.61),b=arc(h+1,1.61),q=[a,b,arc(h+1,1.14),arc(h,1.14)]
  band(q,q.map(p=>[p[0],10,p[2]]));cap(q)
  detail(()=>beam(plus(a,mul(n,.02)),plus(b,mul(n,.02)),.155,.15))
 }
}
let bell=up(tower,2.16)
rod(bell,up(bell,1.26),.62,.35,20,.8);rod(bell,up(bell,.12),.73,.67,20,.85);rod(up(bell,1),up(bell,2.6),.12)
let top=up(tower,7.19)
for(let j=0;j<4;j++){
 let n=dir(j*PI/2),r=side(n),a=at(up(tower,5.06),n,2.07,r,-2.07),b=at(up(tower,5.06),n,2.07,r,2.07)
 tr(a,b,top,.93);beam(a,b,.17,.15);rod(a,top,.084)
 detail(()=>{for(let i=1;i<14;i++)rod(mix(a,b,i/14),top,.046,.018,5)})
}
rod(top,up(top,.76),.1,.01);rod(up(top,.15),up(top,.45),.19,.14)
group='karst'
function crag(x,z,y,w,l,h,n,lean=0){
 if(!(x===-20&&z>5)&&z>=-26&&z<15&&Math.abs(x)<24){
  let state=seed
  beds(x,z,y,w,l,h,n,lean)
  seed=state
  for(let k=0;k<102*n+1;k++)R()
  return
 }
 let height=h/n,shift=rand(0,.6)
 for(let i=0;i<n;i++){
  let a=i/n,k=1+rand(-.087,.08),p=[x+lean*a,y+i*height,z]
  let r=ring(p,w*k,l*k,11,shift+rand(-.09,.09)).map(q=>mix(p,q,rand(.88,1.08)))
  const strata=(v,t)=>r.map(q=>up(mix(p,q,t*rand(.97,1.03)),height*(v+rand(-.075,.075))+.087*(q[0]-x)))
  let first=strata(-.24,.91),b=strata(.09,1),c=strata(.85,.995),last=strata(1.18,.92)
  let shade=rand(.89,1)
  band(first,b,shade);band(b,c,shade);band(c,last,shade);cap(first,shade);cap(last,shade)
 }
}
for(let j=0;j<8;j++){
 let z=9-j*3.62
 crag(-20,z,-5.5,5,4,rand(20,29),9,1.85)
 if(j<6)crag(-17.4,z,5.15,5.3,4.6,rand(10,17),7,2.5)
}
for(let j=0;j<8;j++)crag(28.9,10-4*j,-5.8,5.2,4.6,rand(16,29),10,-.7)
for(let s of [-1,1])for(let j=0;j<9;j++){
 let z=-16.6-j*4.2,x=s*(10+2*sin(j*1.18))+(s>0?4:0)
 crag(x,z,-5.9,s>0?7.1:5.7,4.9,rand(20,37),11)
 crag(x+s*9,z-4,-5.6,7.5,6,rand(25,40),11)
}
crag(0,-57,-6,22,6,39,10)
for(let i=0;i<5;i++)crag(8.77+i*2.67,-12.6,-5.7,3.4,3.6,i<2?rand(9,10.12):8.04,6)

crag(22.75,-8,-5,1.19,3.43,8.1,5)
for(let i=0;i<4;i++)crag(-8.7-i*2,-13,-5.65,2,2.05,rand(9,14),6)
for(let j=0;j<6;j++)crag(-19+j*2,19-j*.49,-5.76,2.29,1.5,rand(5,7.5),4)
group='cascade'
 falls()
seed=837713745
group='bank'
detail(()=>{
 for(let i=0;i<170;i++){
  let z=rand(-12,9),s=R()<.5?-1:1,x=s*6.65
  if(s>0&&z>1)continue
  rock([x,rand(-5.7,-2.6),z],rand(.65,1.47),rand(.8,2.32),rand(.7,1.6))
 }
 for(let i=0;i<90;i++){
  let x=rand(-15,-7.6),z=13.5-(x+15)*.36
  rock([x,-.64,z+rand(.46,1.65)],rand(.32,1.11),rand(.68,2.1),rand(.42,.84))
 }
})
// Outer slopes close the reverse view. Preserve the upstream opening.
for(let j=0;j<11;j++){
 let z=22+j*3.7
 for(let s of [-1,1])crag(s*(14+4*sin(j*.7)),z,-6,6,4.6,j===0?6.6:j===1?7:rand(10,19),6)
}
crag(-2,54,-6,21,6,24,8)
for(let j=0;j<8;j++)crag(32,14-j*4,-6,6,5,25,9)
for(let j=0;j<7;j++)crag(-26,13-j*5,-6,7,5,28,8)
for(let j=0;j<4;j++)crag(-14.9,5-j*4.6,5.34,5.8,4.15,9,5,1.5)
for(let i=0;i<4;i++)crag(13+i*2,-9.5,-5.6,2.4,1.47,8.08,5)
for(let i=0;i<8;i++)crag(14+i*1.3,8.98+sin(i*.45)*1.7,-5.9,1.84,1.41,5.81,4)
for(let j=0;j<5;j++)crag(-11+j,12.25-j*.57,-5.7,1.9,1.4,4.94,4)
for(let i=0;i<4;i++)crag(4.91+i*1.5,8.69,-5.74,1.51,1.5,1.57+.67*i,3)
for(let j=0;j<6;j++)crag(-6+j*.47,-14.8,-5.65,1.65,2,9-j*1.53,4)
detail(()=>{
 for(let j=0;j<6;j++){
  let x=5.48+j*1.29
  rock([x,-5.16,7.7],.93,.7+j*.59,.49,.93)
 }
seed=2807144884
})
// Shallow masonry joints are visual. The slab underneath carries every step.
detail(()=>{
 function paving(poly,w,h){
  const inside=(x,z)=>poly.reduce((q,[u,v],i)=>{
   const [a,b]=poly[(i+1)%poly.length]
   return (v>z)!=(b>z)&&x<(a-u)*(z-v)/(b-v)+u?!q:q
  },false)
  let xmin=min(...poly.map(p=>p[0])),xmax=max(...poly.map(p=>p[0])),zmin=min(...poly.map(p=>p[1])),zmax=max(...poly.map(p=>p[1]))
  for(let z=zmin;z+h<=zmax+.001;z+=h){
   let x=xmin+rand(0,w*.45)
   for(;x<xmax;){
    let dx=w*rand(.74,1.23)
    if([[.01,.01],[.01,h-.01],[dx-.01,h-.01],[dx-.01,.01]].every(([a,b])=>inside(x+a,z+b)))box([x+dx*.5,-.029,z+h*.5],dx-.012,.041,h-.012,X,rand(.945,1.04),.018)
    x+=dx
   }
  }
 }
 paving(piazza,1.12,.71);paving([[-14,-11],[-5.94,-11],[-5.94,9],[-14,9]],.97,.67)
 for(let i=0;i<42;i++){
  const z=-10.98+i*.472
  for(let j=0;j<4;j++)box([-5.958,-.51-j*.55,z],.125,.5,.459,X,rand(.89,1),.024)
 }
seed=2807144884
})
group='lip'
// Shape the west rock shelter as one cantilever rather than a row of isolated shelves.
for(let i=0;i<5;i++){
 let prev
 for(let j=0;j<7;j++){
  let [dy,dx]=[[-.24,-2.9],[.04,-.57],[.25,-.03],[.52,0],[1.18,-.19],[1.39,-.41],[1.55,-2.1]][j]
  let row=[]
  for(let k=0;k<=46;k++){
   let z=-10.3+.5*k
   let x=-9.34-.46*sin(z*.64)-.56*cos(z*.29)+.22*sin(z*3.6)+.19*rand(-1,1)+.14*i+dx
   x-=max(0,abs(z-.5)-8)*1.26
   let y=5.52+.175*cos(z*.83)-.052*z+i*1.42+dy+rand(-.082,.082)
   row.push([x,y,z])
  }
  if(j===0)band(row.map(([x,y,z])=>[-16,y+.3,z]),row,.93,false)
  if(j===6)band(row,row.map(([x,y,z])=>[-16,y+.45,z]),.96,false)
  if(prev)band(prev,row,.97,false)
  prev=row
 }
}
for(let k=0;k<42;k++){
 let z=rand(-9,9.2),x=-10.27-.56*cos(z*.29)-.46*sin(z*.64)-max(0,abs(z-.5)-8)*1.26
 rock([x,5.09-.035*z,z],rand(.78,1.59),rand(1.55,2.35),rand(.61,1.65),.97)
}
group='buttress'
// Attach masonry to the cut face. Leave the arch opening and low walkway free.
for(let j=0;j<8;j++){
 let x=6.22+.15*j
 rock([x,-5.33,1.33+j*.49],.63+.18*R(),rand(3.1,4.69),.65)
}
for(let j=0;j<6;j++){
 const x=5.48+j*1.32
 rock([x,-5.48,8.06],rand(.78,1.1),1.39+j*.63,.81)
}
detail(()=>{
 for(let j=0;j<34;j++){
  let a=j*PI/34,b=(j+1)*PI/34
  for(let sign of [-1,1]){
   let arc=(t,r,z)=>[L*cos(t)*(1+r*.015),-.2-3.95*(1-sin(t))+r*.4,z*sign]
   let lo=[arc(a+.002,0,.95),arc(b-.002,0,.95),arc(b-.002,0,1.077),arc(a+.002,0,1.077)]
   let hi=[arc(a+.002,1,.95),arc(b-.002,1,.95),arc(b-.002,1,1.077),arc(a+.002,1,1.077)]
   band(lo,hi,rand(.91,1.06));cap(hi);cap(lo)
  }
 }
 for(let j=0;j<125;j++){
  let x=rand(-5.94,5.5),z=rand(1.9,16)
  if(x>1.22&&z<8.68)continue
  let r=rand(.13,.77)
  rock([x,-5.25,z],r*1.25,r*rand(.52,1.11),r*.95,1,7)
 }
 // Short pendants follow the edge of the rock, with irregular paired leaf silhouettes.
 for(let i=0;i<25;i++){
  let z=rand(-9,10),x=-9.31-.56*cos(z*.29)-.46*sin(z*.64)-max(0,abs(z-.5)-8)*1.26
  let p=[x,7.32-.05*z,z],length=rand(.78,2.79)
  for(let j=1;j<=16;j++){
   let a=[x+.18*sin(j*.27),7.32-.05*z-length*j/16,z+.13*sin(j*.58)]
   rod(p,a,.022,.019,5)
   for(let s of [-1,1]){
    let d=dir(s*1.47+rand(-.64,.64)),q=up(plus(p,mul(d,rand(.105,.22))),-.045)
    let u=up(mix(p,q,.57),.067)
    tr(p,plus(u,mul(side(d),.045)),q);tr(p,q,plus(u,mul(side(d),-.045)))
   }
   p=a
  }
 }
})
// Broken aprons connect the waterfall shelf and the cut retaining walls to the gorge.
group='apron'
for(let i=0;i<32;i++){
 let z=rand(-15,-10.16),x=rand(-6.35,-4.94)-.57*(z+12)
 rock([x,-5.32,z],rand(.68,1.23),rand(2.06,7.16),rand(.63,1.36),.96)
}
for(let i=0;i<19;i++){
 let z=rand(-5.87,-1.64),x=rand(6.08,7.55)
 rock([x,-5.4,z],rand(.72,1.66),rand(3.65,5.28),rand(.8,1.42),.96)
}
for(let j=0;j<12;j++){
 let x=10.3+rand(-1.5,2.7)
 rock([x,-.4,-7.92],rand(.83,1.72),rand(2.38,4.18),rand(.82,1.21),.98)
}
for(let j=0;j<5;j++){
 let x=rand(-5,-3.3)
 rock([x,-5.19,4.75+j*1.36],rand(.92,1.56),rand(.94,2.14),rand(.84,1.58),.96)
}

const parentCount=triangles.length/9
function layer(){
const {PI,sin,cos,hypot,abs,min,max,round,floor,sqrt,atan2}=Math,tau=2*PI,cl=(x,a,b)=>max(a,min(b,x))
let seed=18893
const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),rand=(a,b)=>a+(b-a)*R()
const plus=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,n)=>a.map(x=>x*n),mix=(a,b,t)=>plus(a,mul(sub(b,a),t)),up=(p,h)=>[p[0],p[1]+h,p[2]],cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a],unit=a=>mul(a,1/(hypot(...a)||1)),at=(p,ax,u,bx,v)=>plus(plus(p,mul(ax,u)),mul(bx,v)),X=[1,0,0],Z=[0,0,1],Y=[0,1,0],dir=a=>[cos(a),0,sin(a)],side=d=>[-d[2],0,d[0]]
const triangles=[],tones=[],surfaces=[],blocks=[],areas={},queries=[],counts={},solid=[],bins=new Map()
let group='ground',grade=1,record=true
function tr(a,b,c,t=grade){
 triangles.push(...a,...b,...c);tones.push(t)
 if(record)solid.push([a,b,c,group])
}
function quad(a,b,c,d,t=grade){tr(a,b,c,t);tr(a,c,d,t)}
function band(r,s,t=grade,closed=true){for(let i=0;i<r.length-(closed?0:1);i++){let j=(i+1)%r.length;quad(r[i],r[j],s[j],s[i],t)}}
function cap(a,t=grade){for(let j=1;j<a.length-1;j++)tr(a[0],a[j],a[j+1],t)}
function rectangle(p,d,w,l){let n=side(d);return [[-1,-1],[-1,1],[1,1],[1,-1]].map(([x,z])=>at(p,d,x*w/2,n,z*l/2))}
function box(p,w,h,l,d=X,t=grade,b=.0){
 const foot=rectangle(p,d,w,l),top=foot.map(v=>up(v,h))
 if(b){const lip=top.map(v=>up(v,-b)),r=rectangle(up(p,h),d,w-2*b,l-2*b);band(foot,lip,t);band(lip,r,t);cap(r,t)}
 else{cap(top,t);band(foot,top,t)}
 cap(foot.slice().reverse(),t)
}
function detail(f){let old=record;record=false;f();record=old}
function ring(p,w,l,n=12,a=0){return Array.from({length:n},(_,i)=>[p[0]+w*cos(i*tau/n+a),p[1],p[2]+l*sin(i*tau/n+a)])}
function rod(a,b,w,v=w,n=8,t=grade){
 let d=unit(sub(b,a)),u=unit(cross(d,abs(d[1])>.91?X:Y)),r=cross(d,u)
 const loop=(p,s)=>Array.from({length:n},(_,i)=>at(p,u,s*cos(tau*i/n),r,s*sin(tau*i/n)))
 let q=loop(a,w),h=loop(b,v);band(q,h,t);cap(q,t);cap(h,t)
}
function beam(a,b,w,h=w,t=grade){
 const d=unit(sub(b,a)),n=unit(cross(d,Y)),k=cross(n,d),end=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>at(p,n,w*i/2,k,h*j/2))
 let r=end(a),s=end(b);band(r,s,t);cap(r,t);cap(s,t)
}
function obstacle(p,w,l,d=X,h=2){blocks.push({p,w,l,d,h,n:side(d)})}
function face(points,kind='walk'){
 let [a,b,c,d]=points,normal=cross(sub(b,a),sub(c,a))
 if(normal[1]<0)points=[...points].reverse()
 const surface={points,kind,group,id:group+'/'+(counts[group]=(counts[group]||0)+1)}
 surfaces.push(surface)
 areas[group]=(areas[group]||0)+hypot(...normal)*(d?1:.5)
 return surface
}
function deck(p,d,w,l,depth=.35,t=grade){
 const a=rectangle(p,d,w,l);face(a)
 let s=a.map(v=>up(v,-depth));band(a,s,t);cap(s,t)
 detail(()=>cap(a,t))
}
function plate(poly,y,depth,t=grade){
 let r=poly.map(([x,z])=>[x,y,z]),s=r.map(p=>up(p,-depth))
 const indices=T.ShapeUtils.triangulateShape(poly.map(p=>new T.Vector2(...p)),[])
 for(let ids of indices){const a=ids.map(i=>r[i]);detail(()=>tr(...a,t));tr(...ids.map(i=>s[i]),t)}
 // Slice along footprint vertices, then split each trapezoid into a receiver and edge wedges.
 const heights=[...new Set(poly.map(p=>p[1]))].sort((a,b)=>a-b)
 const wedge=(a,b,c)=>{if(hypot(...cross(sub(a,c),sub(b,c)))>1e-8)face([a,b,c])}
 for(let j=1;j<heights.length;j++){
  let a=heights[j-1],b=heights[j],z=(a+b)*.5,edges=[]
  poly.forEach(([x,u],i)=>{
   let [l,v]=poly[(i+1)%poly.length]
   if((u-z)*(v-z)<0)edges.push(t=>x+(l-x)*(t-u)/(v-u))
  })
  edges.sort((l,r)=>l(z)-r(z))
  for(let i=0;i<edges.length;i+=2){
   let l=edges[i],r=edges[i+1],x=max(l(a),l(b)),w=min(r(a),r(b))
   let u=[l(a),y,a],v=[l(b),y,b],p=[r(b),y,b],q=[r(a),y,a]
   if(w<=x+1e-6){wedge(u,v,p);wedge(p,q,u);continue}
   face([[x,y,a],[x,y,b],[w,y,b],[w,y,a]])
   wedge(u,v,[x,y,x===u[0]?b:a]);wedge(p,q,[w,y,w===q[0]?b:a])
  }
 }
 band(r,s,t)
}
function fence(a,b,h=.8,gap=1.65,th=.13){
 let n=Math.ceil(hypot(...sub(b,a))/gap)
 for(let i=0;i<=n;i++){
  let p=mix(a,b,i/n)
  box(p,th,h,th,X,.94);detail(()=>box(up(p,h),th*1.35,.075,th*1.35,X,1,.02))
 }
 beam(up(a,h-.09),up(b,h-.09),th*.68,th*.8,.97)
}
function rock(p,w,h,l,t=.91,N=8){
 let angle=rand(0,.9),base=ring(p,w,l,N,angle).map(q=>mix(p,q,rand(.82,1.16)))
 let prev
 for(let [y,k] of [[-.04,.74],[.21,1],[.74,.94],[.96,.69]]){
  let row=base.map(q=>up(mix(p,q,k*rand(.91,1.07)),h*(y+rand(-.059,.059))))
  if(prev)band(prev,row,t);else cap(row,t);prev=row
 }
 cap(prev,t)
}

group='scapeshift'
function realize(){
  const angle=i=>(-111+138*i/24)*PI/180
  const p=(i,r,y)=>at([18.48,y,4.30],dir(angle(i)),r,Y,0)
  // The two ends curl up. Four changing slopes turn the high throat
  // into a shallow tail over the back of the bench.
  const radii=[1.54,1.91,2.40,2.95,3.39]
  const roof=(i,j,h=0)=>p(i,radii[j],[3.56,3.08,2.78,2.61,2.55][j]+
    [1.19,1,.78,.61,.55][j]*((i-12)/12)**4+h)
  for(let i=0;i<24;i++){
    for(let j=0;j<4;j++){
      const a=roof(i,j),b=roof(i+1,j),c=roof(i+1,j+1),d=roof(i,j+1)
      const top=[a,b,c,d],base=top.map(q=>up(q,-.104))
      quad(...top,.87+.025*(i%3))
      quad(...base.slice().reverse(),1.03)
      for(let k=0;k<4;k++){
        if([j===0,i===23,j===3,i===0][k]){
          let l=(k+1)%4
          quad(top[k],base[k],base[l],top[l],.77)
        }
      }
      if(j===0||j===3){
        let k=j===0?0:4
        beam(roof(i,k,-.07),roof(i+1,k,-.07),.106,.19,.69)
        rod(roof(i,k,.04),roof(i+1,k,.04),.042,.042,6,1.24)
      }
    }
  }
  for(let i=0;i<=24;i++){
    for(let j=0;j<4;j++){
      const w=.039+.006*j
      rod(roof(i,j,.012),roof(i,j+1,.012),w,w+.006,6,1.08)
      if(i%3===0)beam(roof(i,j,-.145),roof(i,j+1,-.145),.107,.144,.82)
    }
  }
  for(let i=0;i<24;i++)
    beam(roof(i,3,-.23),roof(i+1,3,-.23),.17,.19,.73)

  for(let i of [3,9,15,21]){
    const d=dir(angle(i)),foot=p(i,2.95,0),head=roof(i,3,-.20)
    box(foot,.44,.18,.46,d,.8,.035)
    box(up(foot,.17),.34,.29,.35,d,1.05,.034)
    rod(up(foot,.43),head,.123,.10,10,.85)
    obstacle(foot,.44,.46,d,head[1])
    for(let y of [.46,1.68,1.81,head[1]-.21])
      rod(up(foot,y),up(foot,y+.065),.147,.147,10,1.16)
    for(let k of [-3,3])
      beam(up(foot,1.71),roof(i+k,3,-.23),.102,.124,.91)
    beam(up(foot,1.84),roof(i,1,-.13),.13,.155,.95)
    beam(up(foot,1.81),roof(i,4,-.14),.106,.124,.92)
  }

  // Two continuous rails under individually fitted radial seat boards.
  for(let i=3;i<21;i++){
    for(let r of [2.14,2.51])
      beam(p(i,r,.325),p(i+1,r,.325),.095,.125,.75)
    let q=[p(i+.021,2.04,.46),p(i+.021,2.61,.46),
           p(i+.979,2.61,.46),p(i+.979,2.04,.46)]
    let b=q.map(v=>up(v,-.085))
    band(q,b,.89);cap(q,1.06+.03*(i%3));cap(b,.75)
    obstacle(p(i+.5,2.325,0),.58,.262,dir(angle(i+.5)),.46)
  }
  for(let i of [3,6,9,12,15,18,21])
    box(p(i,2.325,0),.54,.30,.16,dir(angle(i)),.86,.034)

  // Turned sockets and open, thick-walled flared mouths.
  for(let [x,z,w,h] of [[18.72,3.34,.198,.37],[19.31,3.68,.327,.54],[19.58,4.46,.247,.42]]){
    let o=[x,0,z]
    obstacle(o,w*2,w*2,X,h)
    rod(o,up(o,.105),w*.85,w*.65,12,.8)
    rod(up(o,.10),up(o,h*.55),w*.43,w*.30,12,.97)
    let prev
    for(let [y,r,t] of [[.51,.32,.87],[.6,.64,.84],[.83,.93,.94],[.96,1,1.17],[1,.98,1.27],[1,.90,1.24],[.84,.82,.78],[.65,.48,.69]]){
      let row=ring(up(o,h*y),w*r,w*r,20)
      if(prev)band(prev,row,t)
      else cap(row,.76)
      prev=row
    }
    cap(prev,.67)
  }
}

realize()
return {solid,blocks,triangles,tones,surfaces}
}
const added=layer()
if(added.surfaces.length||added.solid.length!==added.tones.length||added.tones.length>atlas.triangleBudget||!added.tones.length)throw Error('SCAPESHIFT must emit only solid triangles within budget')
for(let [j,x] of added.triangles.entries()){
 const [low,high]=atlas.bounds[j%3]
 if(!Number.isFinite(x)||x<low-1e-6||x>high+1e-6)throw Error('outside plaza bounds '+[j%3,x])
}
for(let x of added.triangles)triangles.push(x)
for(let t of added.tones)tones.push(t)
for(let [a,b,c] of added.solid)solid.push([a,b,c,'scapeshift'])
for(let b of added.blocks)blocks.push(b)
const priorCount=triangles.length/9
function layerB(){
const {PI,sin,cos,hypot,abs,min,max,round,floor,sqrt,atan2}=Math,tau=2*PI,cl=(x,a,b)=>max(a,min(b,x))
let seed=18893
const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),rand=(a,b)=>a+(b-a)*R()
const plus=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,n)=>a.map(x=>x*n),mix=(a,b,t)=>plus(a,mul(sub(b,a),t)),up=(p,h)=>[p[0],p[1]+h,p[2]],cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a],unit=a=>mul(a,1/(hypot(...a)||1)),at=(p,ax,u,bx,v)=>plus(plus(p,mul(ax,u)),mul(bx,v)),X=[1,0,0],Z=[0,0,1],Y=[0,1,0],dir=a=>[cos(a),0,sin(a)],side=d=>[-d[2],0,d[0]]
const triangles=[],tones=[],surfaces=[],blocks=[],areas={},queries=[],counts={},solid=[],bins=new Map()
let group='ground',grade=1,record=true
function tr(a,b,c,t=grade){
 triangles.push(...a,...b,...c);tones.push(t)
 if(record)solid.push([a,b,c,group])
}
function quad(a,b,c,d,t=grade){tr(a,b,c,t);tr(a,c,d,t)}
function band(r,s,t=grade,closed=true){for(let i=0;i<r.length-(closed?0:1);i++){let j=(i+1)%r.length;quad(r[i],r[j],s[j],s[i],t)}}
function cap(a,t=grade){for(let j=1;j<a.length-1;j++)tr(a[0],a[j],a[j+1],t)}
function rectangle(p,d,w,l){let n=side(d);return [[-1,-1],[-1,1],[1,1],[1,-1]].map(([x,z])=>at(p,d,x*w/2,n,z*l/2))}
function box(p,w,h,l,d=X,t=grade,b=.0){
 const foot=rectangle(p,d,w,l),top=foot.map(v=>up(v,h))
 if(b){const lip=top.map(v=>up(v,-b)),r=rectangle(up(p,h),d,w-2*b,l-2*b);band(foot,lip,t);band(lip,r,t);cap(r,t)}
 else{cap(top,t);band(foot,top,t)}
 cap(foot.slice().reverse(),t)
}
function detail(f){let old=record;record=false;f();record=old}
function ring(p,w,l,n=12,a=0){return Array.from({length:n},(_,i)=>[p[0]+w*cos(i*tau/n+a),p[1],p[2]+l*sin(i*tau/n+a)])}
function rod(a,b,w,v=w,n=8,t=grade){
 let d=unit(sub(b,a)),u=unit(cross(d,abs(d[1])>.91?X:Y)),r=cross(d,u)
 const loop=(p,s)=>Array.from({length:n},(_,i)=>at(p,u,s*cos(tau*i/n),r,s*sin(tau*i/n)))
 let q=loop(a,w),h=loop(b,v);band(q,h,t);cap(q,t);cap(h,t)
}
function beam(a,b,w,h=w,t=grade){
 const d=unit(sub(b,a)),n=unit(cross(d,Y)),k=cross(n,d),end=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>at(p,n,w*i/2,k,h*j/2))
 let r=end(a),s=end(b);band(r,s,t);cap(r,t);cap(s,t)
}
function obstacle(p,w,l,d=X,h=2){blocks.push({p,w,l,d,h,n:side(d)})}
function face(points,kind='walk'){
 let [a,b,c,d]=points,normal=cross(sub(b,a),sub(c,a))
 if(normal[1]<0)points=[...points].reverse()
 const surface={points,kind,group,id:group+'/'+(counts[group]=(counts[group]||0)+1)}
 surfaces.push(surface)
 areas[group]=(areas[group]||0)+hypot(...normal)*(d?1:.5)
 return surface
}
function deck(p,d,w,l,depth=.35,t=grade){
 const a=rectangle(p,d,w,l);face(a)
 let s=a.map(v=>up(v,-depth));band(a,s,t);cap(s,t)
 detail(()=>cap(a,t))
}
function plate(poly,y,depth,t=grade){
 let r=poly.map(([x,z])=>[x,y,z]),s=r.map(p=>up(p,-depth))
 const indices=T.ShapeUtils.triangulateShape(poly.map(p=>new T.Vector2(...p)),[])
 for(let ids of indices){const a=ids.map(i=>r[i]);detail(()=>tr(...a,t));tr(...ids.map(i=>s[i]),t)}
 // Slice along footprint vertices, then split each trapezoid into a receiver and edge wedges.
 const heights=[...new Set(poly.map(p=>p[1]))].sort((a,b)=>a-b)
 const wedge=(a,b,c)=>{if(hypot(...cross(sub(a,c),sub(b,c)))>1e-8)face([a,b,c])}
 for(let j=1;j<heights.length;j++){
  let a=heights[j-1],b=heights[j],z=(a+b)*.5,edges=[]
  poly.forEach(([x,u],i)=>{
   let [l,v]=poly[(i+1)%poly.length]
   if((u-z)*(v-z)<0)edges.push(t=>x+(l-x)*(t-u)/(v-u))
  })
  edges.sort((l,r)=>l(z)-r(z))
  for(let i=0;i<edges.length;i+=2){
   let l=edges[i],r=edges[i+1],x=max(l(a),l(b)),w=min(r(a),r(b))
   let u=[l(a),y,a],v=[l(b),y,b],p=[r(b),y,b],q=[r(a),y,a]
   if(w<=x+1e-6){wedge(u,v,p);wedge(p,q,u);continue}
   face([[x,y,a],[x,y,b],[w,y,b],[w,y,a]])
   wedge(u,v,[x,y,x===u[0]?b:a]);wedge(p,q,[w,y,w===q[0]?b:a])
  }
 }
 band(r,s,t)
}
function fence(a,b,h=.8,gap=1.65,th=.13){
 let n=Math.ceil(hypot(...sub(b,a))/gap)
 for(let i=0;i<=n;i++){
  let p=mix(a,b,i/n)
  box(p,th,h,th,X,.94);detail(()=>box(up(p,h),th*1.35,.075,th*1.35,X,1,.02))
 }
 beam(up(a,h-.09),up(b,h-.09),th*.68,th*.8,.97)
}
function rock(p,w,h,l,t=.91,N=8){
 let angle=rand(0,.9),base=ring(p,w,l,N,angle).map(q=>mix(p,q,rand(.82,1.16)))
 let prev
 for(let [y,k] of [[-.04,.74],[.21,1],[.74,.94],[.96,.69]]){
  let row=base.map(q=>up(mix(p,q,k*rand(.91,1.07)),h*(y+rand(-.059,.059))))
  if(prev)band(prev,row,t);else cap(row,t);prev=row
 }
 cap(prev,t)
}

group='cultivation'
function realize(){
  // From the receiving cup to the high bell. The falling edge of each
  // bell is drawn out along the bearing of the previous centre.
  const cups=[
    [14.94,-4.96,.84,.52,.49],
    [16.18,-4.82,2.10,.64,.83],
    [17.50,-4.63,3.61,.75,1.08],
    [18.91,-4.37,5.40,.87,1.36]
  ]
  cups.forEach(([x,z,h,r,depth],i)=>{
    const o=[x,0,z],base=h-depth
    const prev=cups[max(0,i-1)]
    const angle=i?atan2(prev[1]-z,prev[0]-x):PI
    const offset=i?hypot(prev[0]-x,prev[1]-z)-.19-r:0
    const axis=dir(angle)
    const spindle=(a,b,u,v,t)=>rod(up(o,a),up(o,b),u,v,16,t)
    // Stepped stone foot and hollow-looking, tied bundle of struts.
    box(o,.71,.125,.71,axis,.76,.032)
    spindle(.105,.19,.34,.29,.97)
    spindle(.18,.275,.255,.222,.79)
    obstacle(o,.71,.71,axis,base+.05)
    if(i){
      spindle(.25,base+.05,.115,.087,.60)
      const leg=(j,f)=>at(up(o,.24+f*(base-.24)),dir(angle+j*PI/4),.202-.079*sin(PI*f),Y,0)
      for(let j=0;j<8;j++){
        for(let k=0;k<4;k++)rod(leg(j,k/4),leg(j,(k+1)/4),.034,.034,6,.93)
      }
      for(let f of [.06,.5,.94]){
        const y=.24+f*(base-.24),w=.239-.075*sin(PI*f)
        spindle(y-.033,y+.033,w,w,1.16)
      }
    }
    spindle(base-.09,base+.053,.222,.253,.73)
    spindle(base-.028,base+.015,.251,.251,1.23)

    // Each contour goes round the full shell, including the trough.
    // Flutes fade toward the throat. The lowest point lies on axis.
    const point=(j,s,f)=>{
      const a=tau*j/48,lip=max(0,cos(a))**22
      const flute=.5-.5*cos(12*a)
      const radius=r*s*(1-.05*flute*s)
      const y=base+depth*f+.046*flute*s*s-.135*lip*f*f*(i?1:0)
      return at([x,y,z],dir(angle+a),radius,axis,offset*lip*f**3)
    }
    let last
    for(let [s,f,t] of [
      [.25,0,.65],[.31,.10,.78],[.36,.37,.81],[.46,.60,.87],
      [.64,.79,.90],[.87,.91,.95],[1,.955,.74],[1,1,1.18],
      [.93,1,1.32],[.82,.94,1.06],[.58,.82,.90],[.39,.64,.78],
      [.30,.42,.68],[.26,.21,.59],[.16,.15,.53]
    ]){
      const row=Array.from({length:48},(_,j)=>point(j,s,f))
      if(last)band(last,row,t)
      else cap(row,t)
      last=row
    }
    cap(last.slice().reverse(),.49)
    for(let j=0;j<48;j+=4){
      let a=point(j,.31,.10)
      for(let [s,f] of [[.36,.37],[.46,.60],[.64,.79],[.87,.91],[1,.955]]){
        let b=point(j,s,f)
        rod(a,b,.016,.022,5,1.12)
        a=b
      }
    }
    if(i<2){
      obstacle(o,2*r+.05,2*r+.05,axis,h+.05)
      if(i)obstacle(plus(o,mul(axis,r+offset/2)),offset+.07,.54,axis,h+.05)
    }
  })
}

realize()
return {solid,blocks,triangles,tones,surfaces}
}
const growth=layerB()
if(growth.surfaces.length||growth.solid.length!==growth.tones.length||growth.tones.length>14000||!growth.tones.length)throw Error('SCAPESHIFT must emit only solid triangles within budget')
for(let [j,x] of growth.triangles.entries()){
 const [low,high]=[[6,22.8],[0,9],[-5.7,8.4]][j%3]
 if(!Number.isFinite(x)||x<low-1e-6||x>high+1e-6)throw Error('outside plaza bounds '+[j%3,x])
}
for(let x of growth.triangles)triangles.push(x)
for(let t of growth.tones)tones.push(t)
for(let [a,b,c] of growth.solid)solid.push([a,b,c,'cultivation'])
for(let b of growth.blocks)blocks.push(b)

// Insert this whole file in candidate.mjs after growth.blocks are merged,
// immediately before "const key=(x,z)=>floor(x)*10000+floor(z)".
// View Back: [17.848326898344215,1.35,4.868761015405029] to [20.573668483355647,1.05,2.4148524301676506]
// View Out: [20.207811719234943,1.18,2.744271340215654] to [13.55,1.62,6.6]
// Fourth board inner face: [20.540970111034643,1.25,2.4442941768474404].
function shelterBench(){
  const before=group
  group='bench back'
  const post=i=>plus([18.48,0,4.30],mul(dir((-111+5.75*i)*PI/180),2.95))
  const a=post(9),b=post(15),span=sub(b,a),along=unit(span)
  const width=hypot(...span)-.16, base=up(mix(a,b,.5),.558)
  // Five planks tenoned into the existing posts, 16 mm of daylight between them.
  for(let i=0;i<5;i++)
    box(up(base,i*.20),width,.184,.088,along,[.86,.93,.89,.96,.90][i],.012)
  obstacle(base,width,.088,along,.984)
  group=before
}
export const startOfScreen=triangles.length; shelterBench()

const key=(x,z)=>floor(x)*10000+floor(z)
function index(pts,walkable,tag){
 const [a,b,c]=pts,u=sub(b,a),v=sub(c,a),det=u[0]*v[2]-u[2]*v[0]
 if(abs(det)<1e-9)return
 let item={a,u,v,det,walkable,tag}
 let xs=pts.map(p=>p[0]),zs=pts.map(p=>p[2])
 for(let x=floor(min(...xs));x<=max(...xs);x++)for(let z=floor(min(...zs));z<=max(...zs);z++){
  const k=key(x,z);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(item)
 }
}
for(let s of surfaces)if(s.kind==='walk'){
 let p=s.points;index(p,true,s.group);if(p.length===4)index([p[0],p[2],p[3]],true,s.group)
}
for(let [a,b,c,g] of solid)index([a,b,c],false,g)
function sample(x,z,fn){
 for(let {a,u,v,det,walkable,tag} of bins.get(key(x,z))||[]){
  let i=((x-a[0])*v[2]-(z-a[2])*v[0])/det,j=(u[0]*(z-a[2])-u[2]*(x-a[0]))/det
  if(i>=-1e-7&&j>=-1e-7&&i+j<=1.0000001)fn(a[1]+i*u[1]+j*v[1],walkable,tag)
 }
}
function ground(x,z,y){let r=-Infinity;sample(x,z,(h,w)=>{if(w&&abs(h-y)<.207)r=max(r,h)});return r}
function ceiling(x,z,y){let r=100;sample(x,z,h=>{if(h>y+.215)r=min(h,r)});return r}
function valid(x,z,y){
 if(!isFinite(y))return false
 for(let {p,w,l,d,n,h,radius} of blocks){
  if(y>p[1]+h||y+1.76<p[1])continue
  let a=x-p[0],b=z-p[2]
  if(radius?hypot(a,b)<radius+.26:hypot(max(0,abs(a*d[0]+b*d[2])-w/2),max(0,abs(a*n[0]+b*n[2])-l/2))<.26)return false
 }
 for(let [u,v] of [[0,0],[.215,0],[-.215,0],[0,.215],[0,-.215]]){
  if(!isFinite(ground(x+u,z+v,y))||ceiling(x+u,z+v,y)<y+1.78)return false
 }
 return true
}
function step(p,x,z){let y=ground(x,z,p[1]);return valid(x,z,y)?[x,y,z]:null}
function physical(){
 const patches=[],ord={}
 function emit(points,tag,role,id){
 let a=points[0],u=sub(points[1],a),v=sub(points.at(-1),a),outward=unit(cross(u,v))
 if(!outward.every(Number.isFinite)||hypot(...outward)<.99)return
 let key='bellwater/'+tag.replaceAll(' ','-')+'/'+(ord[tag]=(ord[tag]||0)+1)
 patches.push({id:key,stateKey:key+'@'+newRev,parentClaim:tag,substrate:tag,materialRef:['market','bridge','plaza','ascent','terrace','water stair','trail','undercroft'].includes(tag)?'stone':tag,role,kind:'solidBoundary',origin:a,u,v,outward,corners:points,areaM2:hypot(...cross(u,v))*(points.length===4?1:.5)})
 }
 for(let s of surfaces)emit(s.points,s.group,s.points.length===4?'receiver':'occluder')
 for(let [a,b,c,g] of solid)emit([a,b,c],g,'occluder')
 return {schema:'sky.physical/1',physicalRevision:'bellwater/'+newRev,frame:{units:'m',axes:['east','up','south'],gravity:[0,-1,0],toEarth:'[x,-z,y]'},patches}
}

export {tones,newRev,growth,priorCount,finding,proposal,route,lower,areas,triangles,step,valid,ceiling,ground,physical,added,parentCount,atlas,packet,observations,revision};