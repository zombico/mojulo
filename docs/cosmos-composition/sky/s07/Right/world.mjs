export function build(edit={}){
const forms=[], lookup=new Map(), decisions=[], bounds=[[Infinity,Infinity,Infinity],[-Infinity,-Infinity,-Infinity]],seed=61719
const {cos:C,sin:S,PI,abs:A,max:M,min:m,sqrt:Q}=Math,T=PI*2
const loop=(n,f)=>Array.from({length:n},(_,i)=>f(i)), mix=(a,b,t)=>a+(b-a)*t
let g,state=seed
function group(id,kind,depends,intent,evidence){
 g=id;state=seed;for(let c of id)state=Math.imul(33,state)+c.charCodeAt(0)
 decisions.push({id,kind,depends,intent,evidence})
}
const r=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296),j=n=>(r()-.5)*n,pick=a=>a[Math.floor(r()*a.length)]
let role='solid',part=''
function tri(c,a,b,d){
 let id=[g,part,role,c.slice(1)].filter(Boolean).join('-'),f=lookup.get(id)
 if(!f){f={id,decision:g,group:g,role,color:c,xyz:[]};forms.push(f);lookup.set(id,f)}
 for(let p of [a,b,d])for(let i=0;i<3;i++){let v=p[i];if(g==="shore"&&i===1&&A(p[2])<7&&A(p[0])<86)v=m(v,11.96);bounds[0][i]=m(v,bounds[0][i]);bounds[1][i]=M(v,bounds[1][i]);f.xyz.push(v)}
}
function quad(c,a,b,d,e){tri(c,a,b,d);tri(c,a,d,e)}
function join(a,b,c,close=true){for(let i=0;i<a.length-(close?0:1);i++){let k=(i+1)%a.length;quad(typeof c==='function'?c(i):c,a[i],a[k],b[k],b[i])}}
function cap(a,c){for(let i=2;i<a.length;i++)tri(c,a[0],a[i-1],a[i])}
function box(x,y,z,w,h,d,c,rot=0){
 let a=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+(u*w*C(rot)-v*d*S(rot))/2,y,z+(u*w*S(rot)+v*d*C(rot))/2]),b=a.map(([u,v,t])=>[u,y+h,t])
 join(a,b,c);cap(b,c);cap(a,c)
}
function ring(x,y,z,w,d,n=10,a=0){return loop(n,i=>[x+w*C(i*T/n+a),y,z+d*S(i*T/n+a)])}
function post(x,y,z,w,v,h,c,n=10){
 let a=ring(x,y,z,w,w,n)
 if(!v){a.forEach((p,i)=>tri(c,p,a[(i+1)%n],[x,y+h,z]));return}
 let b=ring(x,y+h,z,v,v,n);join(a,b,c);cap(b,c)
}
function beam(a,b,w,h,c){let dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz),u=w*dz/l/2,v=-w*dx/l/2
 const cross=([x,y,z])=>[[x-u,y,z+v],[x+u,y,z-v],[x+u,y+h,z-v],[x-u,y+h,z+v]]
 let p=cross(a),q=cross(b);join(p,q,c);cap(p,c);cap(q,c)}
const milk='#fff0cb',chalk='#e8ceaa',cream='#dcb791',sand='#cca078',stone='#ac8468',shadow='#54404a',tile='#bb5132',red='#96382a',gold='#e4ac46',pine='#233e31',leaf='#66712d',dark='#24323a',white='#fff7de',surf='#a5e1d5',rocks=['#ab5037','#c16340','#db7850','#a34c39','#813e37','#914537'],grass=['#b1a13a','#bdb049','#d2b04b','#9c9c38','#d4bb5b']
function rock(x,y,z,w,h,d,top=null,n=7,colors=rocks){
 let a=j(4),p=ring(x,y,z,w,d,n,a),q=ring(x+j(w*.28),y+h,z,w*.82,d*.82,n,a)
 q.forEach(v=>v[1]+=j(.16*h));join(p,q,()=>pick(colors));cap(q,top||pick(colors));return q}
function tree(x,y,z,h,slim=true){
 let w=h*(slim?.12:.39),a=ring(x,y+h*.35,z,w,w,5),c=pick(slim?[pine,'#314328','#35472a']:[leaf,'#777b31','#4f672d'])
 a.forEach((p,i)=>{tri(c,p,a[(i+1)%5],[x,y+h,z]);tri(c,p,a[(i+1)%5],[x,y-.45,z])})}
group('sea','inherited',[],'Level strait with tonal shallows.','White threads mark water against rock. Sky owns colour and rendering owns reflections.')
function water(x,z){let t=M(0,m(1,(z+220)/180))
 return pick(z< -300?['#719bb5','#779fb8']:t<.7?['#367e9d','#4087a2','#508fab']:A(x)>49||A(z)<12?['#108890','#0d7983','#17858b']:['#086178','#0e697e','#096c80','#0c5f74'])}
let zs=[-950,-500,-320,-240,-185,...loop(43,i=>-145+i*8),295,500],rows=zs.map(z=>[-900,-400,-225,...loop(40,i=>-160+i*8),220,450,900].map(x=>[x+j(5),0,z+j(4)]))
role='decor';rows.slice(1).forEach((b,i)=>join(rows[i],b,k=>water(b[k][0],b[k][2]),false))
function foam(x,z,w,d,n=23){
 let a=ring(x,.13,z,w,d,n);a.forEach((p,i)=>{if(r()<.23)return;let b=a[(i+1)%n];tri(pick([surf,milk,'#53bcc0']),p,b,[p[0]+j(2.3),.15,p[2]+j(1.9)])})}
loop(2080,()=>{let x=j(220),z=j(310);tri(pick(['#6abaa9','#44adb1','#d4e7d8']),[x,.045,z],[x+1+r()*4,.045,z+j(.6)],[x+.7,.055,z+.12+r()*.24])})
role='solid'
group('far','authored',['sea'],'Stack receding ridges on both sides of a blue opening.','Distant peaks are hazier and bluer. Depth and unseen horizon are invented.')
for(let k=0;k<4;k++){
 let a
 for(let i=0;i<7;i++){
 let row=loop(79,l=>{let x=l*18-560,z=-710+125*k+i*14+j(12),h=(128-28*k+S(l*.38+k)*21+S(l*.88)*9+j(22))*(.74+.25*S(x*.006))*(1-i*.17)
 return [x,h*(.21+.79*m(1,A(x-32)/225))-3,z]})
 if(a)join(a,row,()=>pick([['#8096bb','#98a7c6','#91a3c2'],['#637fa4','#748cad','#859bb7'],['#5c7d90','#688190','#798c95'],['#698473','#8b935f','#718976']][k]),false);a=row
 }}
for(let side of [-1,1])loop(12,i=>rock(side*(97+r()*185),-5,-155-r()*180,20+r()*39,10+r()*25,20+r()*25,'#94a056',9,['#89796a','#907767','#aa8878']))
group('arch','authored',['sea'],'Retain sky and sea through an asymmetric sandstone vault.','The high beacon shoulder drops in slabs to the right. Earth owns unverified stability.')
let last
for(let i=0;i<=40;i++){
 let t=PI*i/40,c=C(t),s=S(t),xi=-3-35*c,yi=48*s-3+j(2),xo=-5-109*c,yo=(60+29*c-14*m(0,-c)*-1)*s+3+j(3),front=-66+j(6)-5*S(t*6),back=-119+j(5)
 let rib=[[0,back+6],[0,-95],[0,front-5],[.12,front],[.35,front+2],[.69,front],[.94,front-2],[1,front-9],[1,back+7],[.88,back],[.34,back]].map(([u,z])=>[mix(xi,xo,u)+j(1.7),mix(yi,yo,u)+j(1.7)-(i===0||i===40?10:0),z+j(3)])
 if(last)join(last,rib,k=>k<2||k===10?pick(['#683539','#74383a','#56303a']):k===7&&r()<.52?pick(grass):pick(rocks))
 last=rib
}
for(let i=0;i<29;i++){
 let t=PI*(i+.5)/29,c=C(t),s=S(t),x=-3-37*c,y=48*s-2,z=-65-5*S(t*6)
 let a=loop(6,k=>{let u=C(k*T/6)*3.9,v=S(k*T/6)*4.4;return [x+u*s-v*c,y+u*c+v*s,z]})
 let b=a.map(([x,y,z])=>[x-c*(10+r()*6),y+s*(10+r()*5),z+j(4)-2]);join(a,b,()=>pick(rocks));cap(a,pick(rocks))
}
const shelves=[[-67,13,-40,26,18],[-72,23,-49,27,18],[-76,33,-57,25,18],[-71,44,-64,24,17],[-69,55,-72,20,15],[-59,63,-80,20,14],[-55,69,-89,20,14]]
for(let [x,h,z,w,d] of shelves){
 let a=ring(x,-4,z,w*1.1,d*1.1,14),b=ring(x,h,z,w,d,14);join(a,b,()=>pick(rocks));cap(b,pick(grass))
 loop(13,i=>{let t=PI*i/12;rock(x+w*C(t),-3,z+d*S(t),3+r()*4,h+1+j(3),3+r()*3,pick(grass))})
}
loop(26,i=>{let x=41+2.35*i;rock(x,-4,-55+j(11),7+r()*8,7+(i*.68)+j(5),9+r()*7,pick(grass))})
group('shore','authored',['sea','arch'],'Stepped pasture opposite the port terraces.','Walls trace low western paddocks. Roofs climb inland on the east.')
function edge(s,z){return s<0?-67+10*S(z*.09)+.09*z:70+.41*M(0,z)+6*S(z*.08)}
function ground(s,x,z){return s<0?12+M(0,-x-72)*.092+1.5*S(z*.09)*S((x+72)*.08):12+.32*m(108,x-72)-.20*M(-83,z)-18*m(1,M(0,z/34))}
function coast(s,z){let x=edge(s,z);return [x,ground(s,x,z),z]}
for(let s of [-1,1]){
 let prev
 for(let i=0;i<=66;i++){
 let z=-152+5*i,[x,h]=coast(s,z),a=[[x-s*3,-4,z],[x-s*2,h*.4,z],[x,h,z],...loop(21,k=>{let u=x+s*(k+1)*10;return [u,ground(s,u,z)+j(1.6),z]})]
 if(prev)join(prev,a,k=>k<2?pick(rocks):pick(grass),false);prev=a
 if(z<128&&z> -115){
 rock(x-s*.5,-3,z,2+r()*3,h+2,4,pick(grass))
 role='decor';foam(x,z,5,4,10);role='solid'}
 }
}
function field(s,x,z){return [x,ground(s,x,z),z]}
for(let i=0;i<10;i++){
 let a
 for(let k=0;k<18;k++){let b=field(-1,-158+5*k,-20+i*16+S(k*.53+i)*4)
 if(a)beam(a,b,.66,.77,pick([stone,sand,chalk]));a=b}
}
for(let s of [-1,1])loop(190,()=>{let z=j(225),x=edge(s,z)+s*(7+r()*103);if(s>0&&(z>17||A(x-road(z))<5))return;tree(x,ground(s,x,z)-.6,z,3+r()*8,r()<.55)})
loop(540,()=>{
 let z=-10+r()*160,x=edge(-1,z)-r()*63-1,y=ground(-1,x,z)
 let w=.24+r()*.74
 post(x,y-.34,z,w,0,.75+r()*.82,pick(['#eec24f','#b28132','#858530','#977595',leaf]),5)
})
group('bridge','inherited',['shore'],'Eight openings under one unbroken level path.','Both ends and clear width are fixed. The count follows the painted pier rhythm.')
role='walk';quad(chalk,[-72,12,-2.8],[72,12,-2.8],[72,12,2.8],[-72,12,2.8]);role='solid'
box(0,11.44,0,144,.55,5.6,cream)
for(let s of [-1,1]){
 box(0,11.49,2.82*s,144,.36,.4,milk)
 box(0,12,2.57*s,144,.72,.45,cream)
 box(0,12.72,2.57*s,144,.16,.56,milk)
 loop(33,i=>{box(-72+i*4.5,12,2.57*s,.6,1.12,.62,chalk);box(-72+i*4.5,13.12,2.57*s,.71,.16,.73,milk)})
}
loop(9,i=>{
 let x=-72+i*18
 box(x,-2,0,3.1,6.3,5.25,stone);box(x,4.3,0,3.08,7.18,5.19,cream);box(x,4,0,3.54,.58,5.68,chalk)
 for(let s of [-1,1]){post(x,-1,2.4*s,1.8,1.28,5,stone,7);post(x,4,2.4*s,1.41,0,1.6,cream,7)}
 role='decor';foam(x,0,2.6,4.8);role='solid'
 if(i===8)return
 function pt(t,z,u=0){return [x+9+(7.47+u)*C(t),4.3+(6.48+u)*S(t),z]}
 loop(18,k=>{let t=k*PI/18,v=(k+1)*PI/18
 quad(stone,pt(t,-2.6),pt(v,-2.6),pt(v,2.6),pt(t,2.6))
 for(let s of [-1,1]){
 let z=s*2.6,a=pt(t,z),b=pt(v,z)
 quad(pick([cream,sand,chalk]),a,b,[b[0],11.52,z],[a[0],11.52,z])
 z=s*2.67;quad(pick([milk,chalk,cream]),pt(t,z),pt(v,z),pt(v,z,.65),pt(t,z,.65))}
 })
})
for(let s of [-1,1]){
 loop(144,i=>{
 let x=i-71.5
 box(x,12.08,2.57*s,.98,.59,.47,pick([cream,sand,chalk]))
 box(x,11.53,2.82*s,.97,.27,.43,pick([milk,chalk]))
 })
 loop(8,i=>{let x=i*18-63
 loop(18,k=>{
 let t=PI*(k+.5)/18
 box(x+7.76*C(t),4.26+6.78*S(t),s*2.686,.048,.14,.05,stone)
 })
 })
}
group('trail','authored',['shore','arch','bridge'],'Wind a retaining path up successive ledges.','The pale switchbacks suggest multiple landings. Access beyond the crossing is visual.')
function path(points,w){
 points.slice(1).forEach((p,i)=>{let a=points[i];beam(a,p,w,.23,chalk)
 beam([a[0],a[1]-2,a[2]],[p[0],p[1]-2,p[2]],w+.07,2,stone)
 }) }
let routeUp=[[-78,12,0],[-81,13,-16]]
shelves.forEach(([x,h,z,w,d],i)=>{let s=i%2?1:-1;routeUp.push([x+s*w*.56,h+.3,z+d+6],[x+s*w*.48,h+.3,z+d*.78]);tree(x-s*w*.59,h-.25,z+d*.5,6)})
path([...routeUp,[-56,69.2,-89]],2.8)
function road(z){return 92-.57*z+12*S(z*.115)}
path(loop(60,i=>{let z=34-i*2.5,x=road(z);return [x,ground(1,x,z)+.46,z]}),5)
function house(x,y,z,w,h,d,detail=1){
 let col=pick([chalk,milk,cream,'#e19761','#f0c18b']),roof=pick([tile,red,'#ce6337'])
 box(x,y-2,z,w,h+2,d,col)
 let a=[-1,1].map(s=>[[x-w*.56,y+h,z+s*d*.56],[x,y+h+w*.26,z+s*d*.56],[x+w*.56,y+h,z+s*d*.56]])
 join(...a,roof,false);a.forEach(b=>tri(col,...b))
 if(!detail)return
 let n=M(2,Math.floor(w/1.8)),l=M(1,Math.floor(h/2.8))
 for(let i=0;i<n;i++)for(let k=0;k<l;k++){
 let u=x+w*((i+.5)/n-.5),b=y+k*h/l+.43,t=z+d*.5+.05
 quad(dark,[u-.35,b,t],[u+.35,b,t],[u+.35,b+1.26,t],[u-.35,b+1.26,t])
 }
 for(let k of [-1,1]){let u=x-w*.501;quad(shadow,[u,y+1,z+k*d*.23],[u,y+1,z+k*d*.23+.8],[u,y+2.3,z+k*d*.23+.8],[u,y+2.3,z+k*d*.23])}
 box(x+w*.25,y+h,z-.7,.72,w*.28+.87,.74,chalk)
}
function light(x,y,z,h){
 post(x,y,z,h*.24,h*.164,h*.68,milk,16)
 for(let [u,w,v,b,c] of [[.65,.19,.26,.05,stone],[.70,.26,.26,.038,dark],[.738,.14,.14,.17,'#446278'],[.91,.18,.18,.03,dark],[.94,.18,0,.15,'#e43d20']])post(x,y+u*h,z,w*h,v*h,b*h,c,16)
 loop(12,i=>{let a=T*i/12;post(x+.14*h*C(a),y+.73*h,z+.14*h*S(a),.026*h,.023*h,.2*h,i%3?dark:gold,5)})
 for(let i=0;i<2;i++)box(x,y+h*(.09+i*.31),z+h*(.23-i*.04),h*.063,h*.15,.36,dark)
}
group('beacon','authored',['arch'],'White taper and vermilion lantern above the crown.','The summit is an inhabited platform. The far side is inferred.')
light(-55,69,-89,15);house(-66,69,-88,8,5,7);house(-49,69,-87,5,3,4)
group('stacks','authored',['sea','arch'],'Align the far tower with the aperture.','Sea stacks overlap at several depths.')
for(let [x,z,w,h] of [[-10,-179,17,8],[15,51,9,4],[-41,95,9,2.6],[-37,125,5,2.5],[-32,145,4,3],[29,-149,6,4]]){
 rock(x,-2,z,w,h+2,w*.7,pick(grass));rock(x,h-.55,z,w*.4,h*1.4,w*.39,pick(grass))
 loop(14,i=>rock(x+w*C(T*i/14),-1,z+w*.7*S(T*i/14),1+r()*3,1+r()*3,2))
 role='decor';foam(x,z,w+3,w*.7+3);role='solid'
}
group('town','propagated',['trail','shore'],'Terracotta gables and shuttered houses climb toward a campanile.','Road bends separate clusters. Building interiors are omitted.')
for(let i=0;i<10;i++)for(let k=0;k<11;k++){
 let z=24-i*13+j(4),x=85+k*12+j(4)
 if((z>10&&x<110)||A(x-road(z))<8||x<edge(1,z)+6||r()<.3||Math.hypot(x-161,z+59)<14)continue
 house(x,ground(1,x,z),z,6+r()*4,4+r()*5,6+r()*4)}
let high=ground(1,161,-59)
house(161,high,-59,13,10,14);box(171,high,-59,5,19,5,milk);post(171,high+19,-59,3.8,0,6,tile,4)
for(let x of [170,172])box(x,high+15,-56.5,1,2.8,.16,dark)
loop(190,i=>{
 let z=-110+r()*130,x=road(z)+(r()<.5?1:-1)*(4+r()*24)
 if(x<edge(1,z)+2)return
 tree(x,ground(1,x,z)-.6,z,3+r()*7,i%4===1)
})
group('harbour','authored',['shore','town','sea'],'Fold the eastern mole around sheltered berths.','The small light terminates a curved masonry arm. Moorings are visual.')
let arc=loop(22,i=>[55+49*S(i*1.47/21),2.4,35+37*C(i*1.47/21)])
arc.slice(1).forEach((p,i)=>{
 let a=arc[i],down=([x,y,z])=>[x,-2,z]
 beam(down(a),down(p),5.1,4.4,stone);beam(a,p,5.3,.36,chalk)
 loop(6,()=>rock(a[0]+j(6)+1,-2,a[2]+j(6)+2,1.8,3+r(),2,null,6,[stone,shadow,'#84635a']))
 role='decor';foam(a[0],a[2],5,6,10);role='solid'
})
light(55,2.76,72,9)
box(100,-2,34,43,5,10,stone);box(100,3,34,43,.4,10,chalk)
for(let x of [80,91,102,113]){house(x,3.4,32,8,5+r()*4,6);box(x,-.5,42,2,2.5,13,stone)}
for(let z of [21,25])box(85,-1,z,48,3.4,3,stone)
function ship(x,z,w){
 let a=ring(x,.14,z,w*.42,w*.15,8),b=ring(x,w*.136,z,w*.54,w*.18,8)
 join(a,b,'#803a24');cap(b,sand);post(x,0,z,.12,.08,w*1.27,stone,5)
 tri(milk,[x-.23,w*1.19,z],[x-.27,w*.24,z],[x-w*.42,w*.34,z+.66])
 tri(chalk,[x+.19,w*1.02,z],[x+.22,w*.23,z],[x+w*.31,w*.3,z+.42])}
for(let a of [[24,84,6],[-9,44,5],[73,46,7],[83,50,6],[68,59,4],[84,59,5],[-18,-73,4],[9,-87,5]])ship(...a)
loop(36,i=>{let a=T*i/36;role='decor';foam(15+10*C(a),51+7*S(a),2.2,1.6,9);role='solid'})
loop(16,i=>{
 let x=60+i*2.35
 box(x,2.38,22.8,.32,1,.32,shadow)
 if(i%3===0)box(x,2.38,22,1,1,1,sand)
})
group('ruin','authored',['shore'],'Keep broken masonry above the foreground pasture.','A roofless shell with openings and an uneven crown. Ruin access untested.')
let ry=ground(-1,-71,105)
loop(18,i=>{
 let a=T*i/18,x=-71+3.4*C(a),z=105+3.4*S(a),h=7+j(1.65)+S(2*a)
 if(i!==6)box(x,ry-.8,z,1.3,5,.96,stone,a+PI/2)
 if(i%4!==2)box(x,ry+4.2,z,1.3,1.64,.96,sand,a+PI/2)
 box(x,ry+5.84,z,1.3,M(.3,h-5.84),.96,pick([sand,cream,stone]),a+PI/2)
})
loop(48,i=>{
 let a=T*i/48,x=-71+7*C(a),z=105+6*S(a)
 rock(x,ground(-1,x,z)-.6,z,.79,1.3+j(.5),.7,null,5,[sand,cream,stone])
})
let anchors={west:[-72,12,0],east:[72,12,0],beacon:[-55,69,-89],harbour:[55,2.76,72],town:[161,high,-59],ruin:[-71,ry,105]}
return {version:'sky/0.1',place:'Ochre Sound',revision:'ochre-1',parent:null,status:'accepted',reason:'Baseline',seed,bounds,anchors,locked:['west','east'],camera:{eye:[-32,63,253],target:[6,15,-20]},route:loop(145,i=>[i-72,12,0]),forms,decisions,change:{bounds:null,changed:[],preserved:forms.map(f=>f.id),review:[]},capabilities:['Bridge centreline','Landmark anchors','Baked triangles'],limits:['Visual coast paths','No structural or marine simulation','Baseline only']}
}
