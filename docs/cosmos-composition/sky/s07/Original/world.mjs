// Tide Gate, all lengths in metres.
export function build(edit={}){
 const forms=[], bins=new Map(),bounds=[[Infinity,Infinity,Infinity],[-Infinity,-Infinity,-Infinity]]
 let group,seed=391773
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),S=Math.sin,C=Math.cos,T=2*Math.PI,
 arr=(n,f)=>Array.from({length:n},(_,i)=>f(i)),mix=(a,b,t)=>a+(b-a)*t,
 pow=x=>Math.sign(x)*Math.abs(x)**.57
 function tri(c,a,b,d,role='solid'){
   const id=group+'-'+role+'-'+c
   if(!bins.has(id)){
    const form={id,group,decision:group,role,color:'#'+c,xyz:[]}
    bins.set(id,form);forms.push(form)
   }
   const out=bins.get(id).xyz
   for(const p of [a,b,d]) for(let j=0;j<3;j++){
    const x=Math.round(p[j]*10000)/10000
    bounds[0][j]=Math.min(bounds[0][j],x);bounds[1][j]=Math.max(bounds[1][j],x)
    out.push(x)
   }
 }
 function q(c,a,b,d,e,r){tri(c,a,b,d,r);tri(c,a,d,e,r)}
 function seam(a,b,c,r){
  a.forEach((p,i)=>{let j=(i+1)%a.length;q(typeof c==='function'?c(i):c,p,a[j],b[j],b[i],r)})
 }
 function cap(a,c,r){for(let i=1;i<a.length-1;i++)tri(c,a[0],a[i],a[i+1],r)}
 const rect=(x,y,z,w,d)=>[[x-w,y,z-d],[x+w,y,z-d],[x+w,y,z+d],[x-w,y,z+d]]
 function brick(x,y,z,w,h,d,c,r){
  let a=rect(x,y,z,w,d),b=rect(x,y+h,z,w,d);seam(a,b,c);cap(a,c);cap(b,c,r)
 }
 group='bridge'
 const chalk='d9be9d',stone='bea085',trim='ecd7b5',iron='63534b'
 brick(0,11.48,0,72,.52,1.95,trim,'walk')
 for(let k=0;k<=9;k++){
  let x=-72+k*16
  seam(rect(x,-1,0,1.86,2.48),rect(x,3.3,0,1.31,1.87),'9c8069')
  brick(x,3.3,0,1.45,.45,2,chalk)
  brick(x,3.75,0,1.25,7.73,1.8,stone)
  if(k===9)break
  const arc=(i,r,z)=>[x+8-r*C(Math.PI*i/19),3.75+r*S(Math.PI*i/19),z]
  for(let i=0;i<19;i++){
   q(stone,arc(i,6.75,-1.8),arc(i+1,6.75,-1.8),arc(i+1,6.75,1.8),arc(i,6.75,1.8))
   for(let side of [-1,1]){
    let a=arc(i,6.75,side*1.8),b=arc(i+1,6.75,side*1.8)
    q(i%4===1?'d1b294':chalk,a,b,[b[0],11.48,b[2]],[a[0],11.48,a[2]])
    let v=(j,r)=>arc(j,r,side*1.83)
    q(i%2?trim:'d4b68e',v(i+.025,6.75),v(i+.975,6.75),v(i+.975,i===9?7.65:7.35),v(i+.025,i===9?7.65:7.35))
   }
  }
 }
 for(const z of [-1.68,1.68]){
  for(let i=-72;i<=72;i+=4){
   if(i%8)brick(i,12,z,.055,.89,.055,iron)
   else {brick(i,12,z,.23,1.01,.23,chalk);brick(i,13.01,z,.29,.14,.29,trim)}
  }
  for(let y of [12.4,12.87])brick(0,y,z,72,.065,.04,iron)
  brick(0,12,z,72,.17,.18,chalk)
 }
 // Each station pairs the exposed outer rim with a point along the intrados.
 group='arch'
 const rim=[
 [-89,-4,-27,-4,-54,30],[-84,17,-31,10,-55,29],[-77,33,-31,18,-56,27],
 [-75,49,-28,26,-59,25],[-71,61,-24,34,-62,23],[-64,65,-19,39,-63,22],
 [-54,67,-15,41,-64,21],[-43,66.7,-11,43,-65,19],[-30,64,-8,44,-66,16],
 [-19,62,-5,45,-66,14],[-10,60,-1,46,-66,13],[1,59,4,48,-66,12],
 [12,58,12,46,-65,11],[22,55,19,45,-64,11],[32,51,26,41,-63,11],
 [43,47,31,37,-62,12],[53,43,34,31,-61,14],[65,36,37,24,-59,16],
 [75,32,38,17,-57,19],[90,26,37,10,-54,22],[97,19,33,5,-52,24],[100,-4,29,-4,-51,25]]
 let prev
 const grain=arr(56,()=>rnd()-.5)
 for(let k=0;k<=(rim.length-1)*5;k++){
   let j=Math.min(rim.length-2,Math.floor(k/5)),t=k/5-j
   let [x,y,u,v,z,d]=rim[j].map((f,i)=>mix(f,rim[j+1][i],t))
   let ledge=[.5,.2,-.9,-.4,.55][k%5], offset=rnd()-.5
   const row=grain.map((g,i)=>{
    let a=T*i/56, h=pow(C(a)),w=pow(S(a)),b=g*1.5+ledge+offset+.35*S(k*.55+i)+rnd()*.85
    return [mix(x,u,.5-h*.5)+b*h*Math.sign(x-u),mix(y,v,.5-h*.5)+h*(b-.3)+.66*S(k*.56+2*a),z+w*(d+b*1.2)+1.45*S(k*.31+a)]
   })
   if(prev)seam(prev,row,i=>{
    let h=C(T*(i+.5)/56)
    if(h>.94&&k>=24&&k<=89)return k%9<4?'a38541':'b9974d'
    if(h<-.7)return k%5===2?'a55336':'b35b3a'
    if(k%17===5 || k%23===1)return 'd78658'
    return ['ba5938','c66642','bc5a39','c86a41','c0603d'][(Math.floor(k/3)+Math.floor(i/6))%5]
   })
   prev=row
 }
 // Erosion terraces. Angular radial faults run uninterrupted through the strata.
 function crag(x,z,w,d,h,g=true,n=15,base=-3,dip=0){
  const faults=arr(n,i=>[T*(i+rnd()*.4)/n,.86+rnd()*.27,rnd()-.5])
  const layers=[[0,1.22,'60524a'],[.18,1.07,'735546'],[.24,1.08,'91543b'],[.47,.95,'a74a30'],[.51,.91,'d58351'],[.56,.92,'c16a42'],[.83,.85,'b35535'],[.95,.84,'c6683e'],[1,.75,g?'96763e':'da8452']]
  let last
  for(let [t,r,c] of layers){
    const ring=faults.map(([a,m,f])=>{
     let s=r*m+.065*rnd()
     return [x+w*pow(C(a))*s,mix(base,h,t)+(h-base)*(.09*f+.023*S(a*3)+dip*C(a))*t,z+d*pow(S(a))*s]
    })
    if(last)seam(last,ring,i=>t===.83&&i%3===0?'a84b31':c)
    last=ring
  }
  last.forEach((p,i)=>tri(g?(i%3?'c79b4b':'ac853c'):'c87346',p,last[(i+1)%n],[x,h+.05,z]))
 }
 crag(-65,-41,10,14,52,true,22,-3,.07)
 crag(-55,-37,10,11,48,true,18,-3,.075)
 crag(-48,-35,10,11,40,true,16,-3,.08)
 crag(-62,-26,13,11,36,true,18)
 crag(-58,-19,11,10,28,true,20)
 crag(-49,-21,9,9,24,true)
 crag(-38,-35,8,13,14,true)
 crag(-31,-51,6,13,7,false)
 crag(63,-48,18,13,25,true,19,-3,-.21)
 crag(50,-43,12,10,15,false,16,-3,.21)
 crag(74,-44,15,12,24,true,18,-3,-.27)
 group='beacon'
 const beacon=[-44,67.7,-63]
 function drum(y,Y,r,R,c,n=32){
  const ring=(h,s)=>arr(n,i=>[-44+s*C(T*i/n),h,-63+s*S(T*i/n)])
  seam(ring(y,r),ring(Y,R),c);cap(ring(Y,R),typeof c==='string'?c:iron)
 }
 drum(63,67.7,5,4.4,'967650')
 drum(67.7,75.8,3.8,3.07,'fff2d8')
 drum(75.8,76.4,3.25,3.82,'a48f79')
 drum(76.4,76.62,3.85,3.85,iron)
 drum(76.62,77.9,2.48,2.48,'fff2d8')
 drum(77.9,80,2.23,2.23,i=>i%3===0?iron:i%2?'e7b96d':'8ba7b2',24)
 drum(80,80.16,2.57,2.57,'753a2e')
 drum(80.16,82.35,2.57,.15,'d34823')
 drum(82.35,83.3,.13,.06,iron,8)
 drum(77.63,77.74,3.7,3.7,iron)
 for(let i=0;i<20;i++)brick(-44+3.65*C(i*T/20),76.6,-63+3.65*S(i*T/20),.047,1.1,.047,iron)
 for(let i=0;i<4;i++){
  let x=C(i*T/4),z=S(i*T/4)
  for(let j=0;j<2;j++)brick(-44+x*(3.6-j*.32),68+j*4,-63+z*(3.6-j*.32),.38,1.43,.38,'493b38')
 }
 group='shore';seed=52782
 for(let s of [-1,1]){
   crag(s*115,-43,37,75,22,true,26,-3,.22*s)
   crag(s*99,22,25,43,18,true,22,-3,.1*s)
   crag(s*78,-19,18,12,14,true)
   crag(s*79,0,9,11,11.1,true,20)
   brick(s*79,11,0,7,1,2.7,'dabc8e')
   crag(s*73,14,11,10,11,true)
 }
 crag(-73,50,30,24,14,true,22,-3,-.21)
 crag(-59,27,10,12,12,true)
 crag(-55,40,9,12,10,true)
 crag(-49,51,8,10,7,true)
 crag(-55,77,33,15,7,true,26,-3,-.48)
 crag(80,-31,26,12,14,true)
 crag(64,-26,12,11,10,true)
 crag(57,-31,8,9,8,false)
 // Curved wind rows along the nearest lip
 for(let i=0;i<600;i++){
  let x=-63+rnd()*34,z=68+rnd()*13,y=7-(x+55)*.135
  for(let j=0;j<4;j++){
    let X=x+rnd()*.51,a=.32+rnd()*1.23
    tri(j%2?'e5b252':'bf8732',[X-.09,y-.58,z],[X+.09,y-.58,z],[X+a*.48,y+a,z+rnd()*.4],'decor')
  }
 }
 group='stacks';seed=348384
 crag(23,39,8,6,2,false)
 crag(21,38,3.7,3.5,8.4,true,17)
 crag(27,41,2.8,3,4.2,true)
 crag(-13,-169,19,15,12,true,20)
 crag(-10,-163,4.7,5,24,false)
 crag(40,-178,6,6,7,false)
 crag(57,-237,10,11,4,false)
 for(let [x,z,w,d,n] of [[23,39,9,6,24],[-42,59,13,7,19],[60,14,10,5,15],[-33,-33,11,17,18],[42,-44,14,9,18],[40,-178,6,6,7],[-56,28,8,9,8]]){
   for(let i=0;i<n;i++){
    let a=rnd()*T,r=.74+rnd()*.65,f=.6+rnd()*1.7
    crag(x+w*r*C(a),z+d*r*S(a),f,f*.87,f*rnd()*1.42,false,7,-1)
   }
 }
 group='sea';seed=73281
 const water=['175865','176674','177484','16838a','238f92','409f9b']
 brick(0,-2,-300,1250,2,600,'367b87')
 for(let j=0;j<88;j++){
  let z=-260+4*j
  for(let i=0;i<68;i++){
   let x=-130+5*i
   let p=(u,v)=>[u+1.3*S(u*8+v),.013,v+.86*C(v*731+u)]
   let k=Math.max(0,Math.min(5,Math.floor(2.24+S(.14*x+.19*z)+.71*C(z*.35)+rnd()*1.4)))
   q(water[k],p(x,z),p(x+5,z),p(x+5,z+4),p(x,z+4),'decor')
  }
 }
 function surf(x,z,w,d,n){
  for(let i=0;i<n;i++){
   let t=rnd()*T,r=1+rnd()*.69,l=.07+rnd()*.39,h=.06+rnd()*.085
   let p=(a,f)=>[x+w*C(a)*r+f*C(a),h,z+d*S(a)*r+f*S(a)]
   for(let j=0;j<3;j++){
    let a=t+l*j/3,b=a+l/3
    q(i%3?'d4eade':'80c7bf',p(a,0),p(a,.025+rnd()*.44),p(b,.16+rnd()*.22),p(b,0),'decor')
   }
  }
 }
 for(let x=-72;x<=72;x+=16)surf(x,0,2.9,3.9,38)
 for(let a of [[23,39,10,7,110],[-36,58,8,6,51],[40,-178,8,8,41],[-13,-169,18,15,51],[60,14,12,8,72],[46,-45,16,14,76],[-46,-28,18,18,92],[-43,34,11,14,52]])surf(...a)
 group='far';seed=22392
 for(let [x,z,w,d,h] of [[157,-205,118,46,32],[226,-285,173,44,51],[287,-334,227,65,66],[-159,-144,120,75,57],[-203,-260,161,97,68],[-194,-415,170,60,54],[282,-495,248,85,68]]){
  let prior
  for(let i=0;i<=64;i++){
   let u=i/64,X=x+(u*2-1)*w,H=h*(.2+.82*S(u*Math.PI)**.62+.067*S(u*31)+.1*rnd()),Z=z+d*(.43*S(13*u)+.24*S(u*28)+.23*rnd())
   let line=[[X,-2,Z+9],[X,H*.45,Z+4],[X,H*.58,Z],[X,H*.67,Z-15],[X,H,Z-d],[X,-2,z-d*2]]
   if(prior)for(let j=0;j<5;j++)q(['695e57','827462','aa905d','726749','675e54'][j],prior[j],line[j],line[j+1],prior[j+1])
   prior=line
  }
 }
 const anchors={west:[-72,12,0],east:[72,12,0],beacon}
 const decisions=[
 ['bridge','inherited',[],'Keep the route at grade with nine round vaults','Locked span and source pier rhythm'],
 ['arch','authored',['bridge'],'Leave open water under a rising west shoulder','Silhouette in painting and footprint ratio on board'],
 ['beacon','authored',['arch'],'Fix a single white tower to the crest','Source skyline'],
 ['shore','authored',['bridge','arch'],'Frame the crossing with gold shelves','Painting has a high left foreground'],
 ['stacks','propagated',['shore'],'Repeat the eroded strata in isolated stacks','Paired foreground rocks and distant needle'],
 ['sea','propagated',['bridge','stacks'],'Scatter surf around hard contacts','Foam curls in source'],
 ['far','authored',['arch'],'Stagger inland headlands','Opening reveals several planes'],
 ['weather','delegated',['far','sea'],'Rendering owns haze and sky. Sand may animate the foam','Painted atmosphere'],
 ['stability','deferred',['arch'],'Earth to evaluate rock strength before simulation','No subsurface evidence']
 ].map(([id,kind,depends,intent,evidence])=>({id,kind,depends,intent,evidence}))
 return {version:'sky/0.1',place:'The Tide Gate',revision:'tide-01',parent:null,status:'accepted',reason:'Baseline',seed:391773,bounds,anchors,locked:Object.keys(anchors),camera:{eye:[-26,31,145],target:[0,23,-18]},route:arr(145,i=>[i-72,12,0]),forms,decisions,change:{bounds:null,changed:[],preserved:forms.map(f=>f.id),review:[]},capabilities:['Triangle queries','Deck traversal','Open arch passage'],limits:['Baseline only','No hydrodynamics or structural analysis','Rear contours inferred']}
}
