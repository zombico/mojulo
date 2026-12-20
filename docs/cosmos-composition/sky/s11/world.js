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
 for(let p of (G.zones)){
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
const titles=['Sealed','Shell','Passage','Fit-out','Cargo']
let cut=true,bays=4,ledgers=[],claims=[]
const unit=(name,x,z,w,d,c)=>({name,x,z,w,d,c,area:w*d})
function allocate(){
 const ring=[unit('West wall',109,78,.18,6,5),unit('East wall',116.82,78,.18,6,5)]
 for(let z of [78,83.82])for(let x of [109.18,114])ring.push(unit('Portal wall',x,z,2.82,.18,5))
 const route=unit('Through passage',112,78,2,6,3)
 const fixtures=[unit('Three-tier rack',109.38,81-bays/2,1,bays,7),unit('Packing bench',115.62,81-bays/2,1,bays,1)]
 const thresholds=[unit('Street threshold',112,78,2,.18,3),unit('Quay threshold',112,83.82,2,.18,3)]
 const posts=4*(bays+1)*.072**2;const wall=ring.reduce((a,r)=>a+r.area,0),inside=48-wall-.72,free=48-wall-route.area
 claims=step===0?[unit('Solid mass',109,78,8,6,5)]:[...ring,...(step===1?thresholds:[route]),...(step>=3?fixtures:[])]
 ledgers=[
 ['The inherited block','Warehouse 04 · footprint',48,[['Solid block',48,5]],'The east warehouse has a clear approach on both sides. The market stalls occupy the other two central doorways. This is the sealed S10 control.'],
 ['Hollow the block','Warehouse 04 · footprint',48,[['18 cm perimeter walls',wall,5],['Two thresholds',.72,3],['Usable inside floor',inside,0]],'Two 2 m openings replace the recessed doors. The floor stays level with the street. The 7.64 × 5.64 m interior has open rafters and a single storey.'],
 ['Protect the crossing','Warehouse 04 · footprint',48,[['Wall footprint',wall,5],['2 × 6 m passage',route.area,3],['Two side bays',free,0]],'The route includes both thresholds. The 2.82 m strip on either side can accommodate fixtures and working space. The passage is a reservation on the existing floor.'],
 ['Furnish the bays','Combined side bays',free,[['Storage rack',bays,7],['Packing bench',bays,1],['Open floor',free-2*bays,0]],'Each metre of rack supports three shelf levels. Each metre of bench has one worktop. Together they create '+4*bays+' m² of usable horizontal surface.'],
 ['Load the shelves','Shelves + bench tops',4*bays,[['Crates × '+3*bays,3*bays*.49,6],['Sorting trays × '+bays,bays*.25,4],['Uprights on lower tiers',posts,5],['Clear surfaces',4*bays-1.72*bays-posts,0]],'Each crate occupies 0.70 × 0.70 m. Each tray occupies 0.50 × 0.50 m. Change the module count to see the floor and shelf budgets update together.']
 ]
}
function insideHouse(x,H){
 const ring=claims.slice(0,6)
 for(let a of [...ring,...(step>=3?claims.slice(7):[])])blocks.push([a.x,a.z,a.x+a.w,a.z+a.d])
 set('Interior floor · 43.09 m²',0)
 box('#d6ba98',113,3.40,81,7.64,.012,5.64)
 for(let a of claims){
 set(a.name+' · '+fmt(a.area)+' m²',a.c)
 if(a.c===3&&step>=2)box('#bca991',113,3.401,81,a.w,.014,a.d)
 if(a.name.includes('threshold'))box(stone,113,3.401,a.z+.09,2,.014,.18)
 if(cut&&a.c===5){box(clay,a.x+a.w/2,base,a.z+a.d/2,a.w,1.02,a.d);box(edge,a.x+a.w/2,base+1.02,a.z+a.d/2,a.w,.06,a.d)}
 }
 if(step>=2){
 set('Passage edge · 2 m clear',3)
 for(let u of [112.03,113.97])box(edge,u,3.415,81,.055,.004,6)}
 if(!cut){
 set('Roof frame · overhead',2)
 for(let z of [78.45,81,83.55]){
 box(dark,113,base+H-.32,z,7.7,.25,.2)
 box(mid,113,base+H-.08,z,.18,1.92,.18)
 for(let s of [-1,1]){
 box(mid,113+s*2,base+H+.66,z,4.32,.2,.23,0,0,-s*Math.atan(.52))
 box(mid,113+s*.86,base+H+.39,z,2.12,.16,.16,0,0,s*.53)
 }}
 }
 if(step<3)return
 for(let side of [-1,1]){
 let X=113+side*3.12,west=side===-1
 set(west?'Rack uprights':'Bench frame',west?5:1)
 for(let j=0;j<=bays;j++)for(let dx of [-.462,.462]){
 let z=81+(j-bays/2)*(1-.08/bays)
 box(dark,X+dx,base,z,.072,west?1.89:.91,.072)}
 for(let h of west?[.19,1.04,1.89]:[.91]){
 set((west?'Shelf':'Worktop')+' · '+bays+' m²',step===4?0:west?7:1)
 box(west?mid:edge,X,base+h,81,1,.09,bays)
 for(let j=0;j<bays&&step===4;j++){
 let z=81+j-(bays-1)*.5,y=base+h+.09
 if(west){
 set('Storage crate · 0.49 m²',6)
 box(j%2?roof:stone,X,y,z,.68,.5,.68)
 for(let t of [0,.415])box(mid,X,y+t,z,.70,.085,.70)
 for(let a of [-.302,.302])box(edge,X+.344,y,z+a,.012,.5,.064)
 box(dark,X+.344,y+.33,z,.01,.055,.18)
 }else{
 set('Sorting tray · 0.25 m²',4)
 box(mid,X,y,z,.5,.06,.5)
 for(let a of [-1,1]){box(roof,X+.23*a,y+.06,z,.04,.11,.5);box(roof,X,y+.06,z+.23*a,.42,.11,.04)}
 for(let a of [-1,0,1])for(let b of [-1,0,1])shape(rock,j%2?edge:roof,X+.135*a,y+.135,z+b*.135,.072,.082,.072)
 }
 }}
 }
}

function house(x,i){
 let H=G.heights[i],Y=base+H,n='Warehouse '+(i+1)+' · ',f=(u,v,w,h,d,z,c)=>box(c,x+u,base+v,z,w,h,d)
 const open=i===3&&step>0
 if(open){insideHouse(x,H);if(cut)return}
 else {blocks.push([x-4,78,x+4,84]);set(n+'48 m² footprint',5)
 box(mid,x,base,81,7.66,H,5.66)}
 for(let side=0;side<4;side++){
 let a=side*PI/2,l=side%2?6:8,D=side%2?4:3,face=n+['quay','east','street','west'][side]
 const block=(c,u,y,w,h,t=.18,off=0)=>box(c,x+cos(a)*u+sin(a)*(D-t/2+off),base+y,81-sin(a)*u+cos(a)*(D-t/2+off),w,h,t,a)
 set(face+' · '+fmt(l*H)+' m²',0)
 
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
 if(!open)block(dark,u,v,b,h,.025,-.15)
 block(edge,u,v+h-.01,b+.19,.105,.26,.08)
 if(v){block(edge,u,v-.07,b+.24,.09,.32,.14);block(mid,u,v,.055,h,.06,-.09)}
 else if(!open)for(let s of [-1,1])block(mid,u+s*.94,0,.11,h,.21,.045)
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
 {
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
 for(let j=-2;j<=2;j++){
 let u=x+j*.68;set(n+' · tray '+(j+3)+' · 0.36 m²',6)
 box(mid,u,4.4,84.75,.6,.13,.6)
 for(let a of [-1,0,1])for(let b of [-1,0,1])shape(rock,(j+k)%2?roof:edge,u+a*.17,4.58,84.75+b*.17,.093,.095,.095)
 }
}
function light(){
 set('Port light · 32-sided base',5);cyl(edge,55,2.76,121,2.16,1.48,6.12,32);cyl(mid,55,8.66,121,1.68,2.34,.43,32);cyl(stone,55,9.09,121,2.34,2.34,.3,32);cyl(dark,55,9.39,121,1.26,1.26,1.53,16)
 cyl(edge,55,10.92,121,1.56,1.56,.23,16);cyl(roof,55,11.15,121,1.64,0,1.38,16)
 for(let i=0;i<16;i++){let a=i*PI/8;cyl(edge,55+1.26*cos(a),9.39,121+1.26*sin(a),.082,.08,1.54,6)}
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
 allocate();ground();surroundings()
 {G.xs.forEach(house);light()}
 {market(91,0);market(102,1)}
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.computeVertexNormals()
 city=new T.Mesh(geo,mat);city.castShadow=city.receiveShadow=true;scene.add(city);renderer.shadowMap.needsUpdate=true;dirty=true
}
