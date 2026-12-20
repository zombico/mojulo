const $=id=>document.getElementById(id),{sin,cos,PI,hypot,max,min,abs}=Math,cl=(x,l,h)=>max(l,min(x,h)),fmt=x=>x.toFixed(2),V=(...a)=>new T.Vector3(...a)
const renderer=new T.WebGLRenderer({canvas:$('world'),antialias:true,preserveDrawingBuffer:true})
renderer.setPixelRatio(min(1.6,devicePixelRatio));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false
const scene=new T.Scene(),cam=new T.PerspectiveCamera(52,1,.06,650)
scene.background=new T.Color(0xe9ede9);scene.fog=new T.FogExp2(0xebece3,.0055)
const sun=new T.DirectionalLight(0xffecd5,2.23)
sun.position.set(53,68,127);sun.target.position.set(89,0,96);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-50,right:50,bottom:-46,top:46,near:1,far:175})
sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.021;sun.shadow.bias=-.00016;sun.shadow.radius=2.3
scene.add(sun,sun.target,new T.HemisphereLight(0xfffefa,0xe5cfb6,1.62))
const sea=new T.Mesh(new T.PlaneGeometry(960,960),new T.MeshStandardMaterial({color:0x779b9d,roughness:.78}))
sea.rotation.x=-PI/2;sea.receiveShadow=true;scene.add(sea)
let step=4,tint=false,city,blocks=[],labels=[],xyz=[],rgb=[],dirty=true
const colors=['#d8c6a9','#d38550','#9daab4','#589c96','#c19c4d','#ac614f','#79916b','#60778d'],clay='#e2ceb4',edge='#f1e0c8',dark='#997962',stone='#b4a28c',mid='#c7ac8e',roof='#c89573',base=3.4
const mat=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,roughness:1})
const cube=new T.BoxGeometry(),rock=new T.DodecahedronGeometry(1),vec=V(),matrix=new T.Matrix4(),quat=new T.Quaternion()
let tag='',hue=0,cc
function set(s,i){tag=s;hue=i}
function color(c){cc=new T.Color(tint&&hue>=0?colors[hue]:c)}
function tri(a,b,c){xyz.push(...a,...b,...c);labels.push(tag);for(let k=0;k<3;k++)rgb.push(cc.r,cc.g,cc.b)}
function quad(a,b,c,d){tri(a,b,c);tri(a,c,d)}
function shape(g,c,x,y,z,w,h,d,rot=0,rx=0,rz=0){
 color(c);matrix.compose(V(x,y,z),quat.setFromEuler(new T.Euler(rx,rot,rz,'YXZ')),V(w,h,d))
 const p=g.attributes.position
 for(let k=0;k<(g.index?g.index.count:p.count);k++){vec.fromBufferAttribute(p,g.index?g.index.getX(k):k).applyMatrix4(matrix);xyz.push(vec.x,vec.y,vec.z);rgb.push(cc.r,cc.g,cc.b);if(k%3===0)labels.push(tag)}
}
function box(c,x,y,z,w,h,d,r=0,rx=0,rz=0){shape(cube,c,x,y+h/2,z,w,h,d,r,rx,rz)}
function cyl(c,x,y,z,a,b,h,n=12){shape(new T.CylinderGeometry(b,a,h,n),c,x,y+h/2,z,1,1,1)}
const floor=z=>3.4-.64*cl((z-88)/9.5,0,1)
function ground(){
 for(let p of (step?G.zones:G.pieces)){
 set(p.name+' · '+fmt(p.area)+' m²',p.col);color(clay)
 for(let f of p.tri)tri(...f.map(([x,z])=>[x,floor(z),z]))
 }
 for(let ring of G.outline)for(let i=1;i<ring.length;i++){
 let [x,z]=ring[i-1],[u,v]=ring[i],ts=[0,1,...[88,97.5].map(y=>(y-z)/(v-z)).filter(t=>t>0&&t<1)].sort((a,b)=>a-b)
 set('Retaining wall · perimeter',-1)
 for(let j=1;j<ts.length;j++){
 const at=(t,h)=>[x+t*(u-x),h===null?-1:floor(z+t*(v-z))+h,z+t*(v-z)]
 let a=ts[j-1],b=ts[j]
 color(stone);quad(at(a,null),at(b,null),at(b,-.23),at(a,-.23))
 color(edge);quad(at(a,-.23),at(b,-.23),at(b,0),at(a,0))
 }}
}
function house(x,i){
 let H=G.heights[i],Y=base+H,n='Warehouse '+(i+1)+' · ',f=(u,v,w,h,d,z,c)=>box(c,x+u,base+v,z,w,h,d)
 blocks.push([x-4,78,x+4,84]);set(n+'48 m² footprint',5)
 box(mid,x,base,81,7.66,H,5.66)
 for(let side=0;side<4;side++){
 let a=side*PI/2,l=side%2?6:8,D=side%2?4:3,face=n+['quay','east','street','west'][side]
 const block=(c,u,y,w,h,t=.18,off=0)=>box(c,x+cos(a)*u+sin(a)*(D-t/2+off),base+y,81-sin(a)*u+cos(a)*(D-t/2+off),w,h,t,a)
 set(face+' · '+fmt(l*H)+' m²',0)
 if(step<2){block(clay,0,0,l,H);continue}
 let top=H*.61
 let slots=side%2?[-1.45,1.45].flatMap(u=>[[u,1,1,1.4],[u,top,1,1.4]]):[[0,0,2,2.6],...[-2.55,2.55].map(u=>[u,1,1,1.4]),...[-2.55,0,2.55].map(u=>[u,top,1,1.4])]
 let last=-l/2
 for(let u of [...new Set(slots.map(s=>s[0]))].sort((a,b)=>a-b)){
 let col=slots.filter(q=>q[0]===u),w=col[0][2],left=u-w/2
 set(face+' · wall field',0)
 if(left>last)block(clay,(last+left)/2,0,left-last,H)
 let bottom=0
 for(let [,v,b,h] of col){
 if(v>bottom)block(clay,u,bottom,w,v-bottom)
 if(w>b)for(let s of [-1,1])block(clay,u+s*(b+w)/4,v,(w-b)/2,h)
 set(face+(v?' · 1.40 m² window':' · 5.20 m² door'),v?7:1)
 block(dark,u,v,b,h,.025,-.15)
 block(edge,u,v+h-.01,b+.19,.105,.26,.08)
 if(v){block(edge,u,v-.07,b+.24,.09,.32,.14);block(mid,u,v,.055,h,.06,-.09)}
 else for(let s of [-1,1])block(mid,u+s*.94,0,.11,h,.21,.045)
 bottom=v+h;set(face+' · wall field',0)
 }
 block(clay,u,bottom,w,H-bottom);last=u+w/2
 }
 block(clay,(last+l/2)/2,0,l/2-last,H)
 block(edge,0,H-.17,l,.17,.27,.09)
 if(side%2)block(mid,0,0,l,.32,.22,.04)
 else for(let s of [-1,1])block(mid,s*2.55,0,2.9,.32,.22,.04)
 }
 set(n+'gable · 8.32 m²',0);color(clay)
 for(let z of [78,84])tri([x-4,Y,z],[x+4,Y,z],[x,Y+2.08,z])
 set(n+'roof · '+fmt(12*hypot(4,2.08))+' m²',2)
 for(let s of [-1,1]){
 const a=-s*Math.atan(.52)
 box(roof,x+s*2,Y+1.04-.075,81,hypot(4,2.08),.15,6,0,0,a)
 }
 if(step>=3){
 set(n+'balcony · 2.55 m²',6)
 let y=Y-H*.39-.2
 box(edge,x,y,84.425,3,.17,.85)
 box(mid,x,y+1,84.8,3,.085,.1)
 for(let j=-6;j<=6;j++)box(mid,x+j*.235,y+.16,84.8,.057,.85,.06)
 for(let s of [-1,1]){box(mid,x+s*1.44,y+1,84.4,.09,.085,.8);box(stone,x+s*1.07,y-.37,84.24,.22,.38,.48)}
 }
}
function market(x,k){
 let n=(k?'East':'West')+' market'
 set(n+' · 3.24 m² counter',1)
 blocks.push([x-1.8,84.3,x+1.8,85.2])
 box(mid,x,3.4,84.75,3.5,.9,.82);box(edge,x,4.30,84.75,3.6,.1,.9)
 set(n+' · overhead canopy',4)
 for(let j=0;j<12;j++){let u=x+(j-5.5)*.38
 box(j%2?edge:k?stone:roof,u,6.22,84.76,.38,.06,1.58,0,.32);box(j%2?edge:k?stone:roof,u,5.83,85.51,.38,.16,.04)}
 if(step===4)for(let j=-2;j<=2;j++){
 let u=x+j*.68;set(n+' · tray '+(j+3)+' · 0.36 m²',6)
 box(mid,u,4.4,84.75,.6,.13,.6)
 for(let a of [-1,0,1])for(let b of [-1,0,1])shape(rock,(j+k)%2?roof:edge,u+a*.17,4.58,84.75+b*.17,.093,.095,.095)
 }
}
function light(){
 set('Port light · 32-sided base',5);cyl(edge,55,2.76,121,2.16,1.48,6.12,32);cyl(mid,55,8.66,121,1.68,2.34,.43,32);cyl(stone,55,9.09,121,2.34,2.34,.3,32);cyl(dark,55,9.39,121,1.26,1.26,1.53,16)
 cyl(edge,55,10.92,121,1.56,1.56,.23,16);cyl(roof,55,11.15,121,1.64,0,1.38,16)
 if(step>=2)for(let i=0;i<16;i++){let a=i*PI/8;cyl(edge,55+1.26*cos(a),9.39,121+1.26*sin(a),.082,.08,1.54,6)}
}
function surroundings(){
 set('Basin · scenery',-1)
 let seed=77,rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<150;i++){
 let a=rnd()*1.45,t=4.8+rnd()*3,r=.5+rnd()*1.3
 shape(rock,i%3?stone:mid,55+(49+t)*sin(a),-.27,84+(37+t)*cos(a),r*1.23,r,r*1.35,rnd()*4,rnd())}
 for(let [x,z,w] of [[73,95,6],[83,99,6],[68,108,4],[84,108,5]]){
 set('Moored sailboat · scenery',-1)
 cyl(mid,x,.03,z,.68,1,.85,8)
 shape(rock,edge,x,.5,z,w*.55,.69,w*.19,.05)
 cyl(mid,x,.6,z,.086,.065,w*1.1)
 color(edge);tri([x,1.3,z],[x,w*1.16,z],[x+w*.36,1.3,z]);tri([x-.15,1.3,z],[x-.15,w*.95,z],[x-w*.41,1.3,z])}
}
function rebuild(){
 if(city){scene.remove(city);city.geometry.dispose()}
 xyz=[];rgb=[];labels=[];blocks=[]
 ground();surroundings()
 if(step){G.xs.forEach(house);light()}
 if(step>=3){market(91,0);market(102,1)}
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.computeVertexNormals()
 city=new T.Mesh(geo,mat);city.castShadow=city.receiveShadow=true;scene.add(city);renderer.shadowMap.needsUpdate=true;dirty=true
}
