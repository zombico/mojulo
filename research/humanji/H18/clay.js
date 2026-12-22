import profiles from './profiles.json' with {type:'json'}
import headData from './head.json' with {type:'json'}
import * as T from './lib/three.module.min.js'
import {compileEnsoul} from './lib/ensoul.js'
import {groundfall} from './lib/groundfall.js'
const V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion(),pi=Math.PI,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x)),down=V(0,-1,0)
const dist=(a,b)=>V(...a).distanceTo(V(...b))
export function ensoul(t,episode=13){
 const exp=t.experiences.find(e=>e.id===episode)
 const caution=clamp(exp.spread/2)
 const guidance={tuck:.27+.6*caution,reserve:.16+.72*caution,shieldLead:.55,...t.craft}
 const soul=compileEnsoul({guidance,motion:t.motion,materials:t.materials})
 const r=t.rest,k=t.body.height/1.65,h=t.identity.hand
 const frame={upper:dist(r.shoulderR,r.elbowR)*k*t.body.armScale,fore:dist(r.elbowR,r.wristR)*k*t.body.armScale,shoulder:r.shoulderR[0]*.81*t.body.breadth*k,hip:r.hipR[0]*.61*k*t.body.breadth,y:(r.shoulderR[2]+.033)*k,palm:h.palmWidth*.001}
 return {physique:t.body.physique||'athletic',base:'shalla',identity:t.identity,fiction:t.fiction,body:t.body,frame,exp,guidance,soul}
}
function stance(t){
 const k=t.body.height/1.65,r=t.rest,x=r.hipR[0]*.61*t.body.breadth*k
 const p={pelvisHub:[0,0,(r.pelvisHub[2]+.033)*k*1000]}
 for(let side of ['L','R']){
 const s=side==='R'?1:-1
 for(let a of ['hip','knee','ankle']){
 const v=r[a+side]
 p[a+side]=[s*x*1000,(a==='hip'?.026:v[1])*k*1000,(v[2]+.033)*k*1000]
 }
 p['toe'+side]=[s*x*1000,Math.sqrt(135**2-45**2),0];p['heel'+side]=[s*x*1000,0,45]
 p['ankle'+side]=[s*x*1000,0,45]
 const h=V(...p['hip'+side]),a=V(...p['ankle'+side]),u=dist(r.hipR,r.kneeR)*k*1000,v=dist(r.kneeR,r.ankleR)*k*1000,d=h.distanceTo(a),axis=a.clone().sub(h).normalize(),along=(u*u-v*v+d*d)/(2*d)
 p['knee'+side]=h.addScaledVector(axis,along).addScaledVector(V(0,-axis.z,axis.y),Math.sqrt(u*u-along*along)).toArray()
 }
 const solved=groundfall(Array(240).fill(p),{travel:0})[90]
 return Object.fromEntries(Object.entries(solved.target).map(([id,[x,z,y]])=>[id,V(x,y,z).multiplyScalar(.001)]))
}
export function sculpt(t,episode=13){
 const record=ensoul(t,episode),{frame:f,soul}=record,k=t.body.height/1.65,B=t.body.breadth,g=stance(t)
 const bones=[],index={},joints={},rest={},parents=[],pos=[],normal=[],color=[],weights=[],indices=[],tri=[]
 function joint(name,parent,at){
 const b=new T.Bone();b.name=name;rest[name]=at.clone();b.position.copy(at)
 if(parent){joints[parent].add(b);b.position.sub(rest[parent])}
 index[name]=bones.length;joints[name]=b;bones.push(b);parents.push(parent?index[parent]:-1)
 }
 joint('Root',null,V());joint('Pelvis','Root',g.pelvisHub);joint('Chest','Pelvis',V(0,1.04*k,0));joint('Head','Chest',V(0,1.436*k,0));joint('Vessel','Root',V())
 const skin=0xca8e6c,light=0xf1ba88,shadow=0xb56750,lip=0x924635,ink=0x302a30,hair=0x43343a,streak=0xffdfbc,cloth=0x236667,deep=0x26474c,trim=0xb9b593,boot=0x633e33,copper=0xc47a44,gold=0xf2bc68
 let bone='Root',paint=skin
 function add(geo,at=V(),scale=V(1,1,1),rot=Q(),bind=bone,col=paint){
 const start=pos.length/3,c=new T.Color(col),v=V(),n=V()
 for(let i=0;i<geo.attributes.position.count;i++){
 v.fromBufferAttribute(geo.attributes.position,i).multiply(scale).applyQuaternion(rot).add(at)
 n.fromBufferAttribute(geo.attributes.normal,i).divide(scale).normalize().applyQuaternion(rot)
 pos.push(...v.toArray());normal.push(...n.toArray())
 const shade=.96+.04*n.y+.012*Math.sin(v.y*430+Math.sin(v.x*57)*2)
 color.push(c.r*shade,c.g*shade,c.b*shade)
 const [a,b,w]=typeof bind==='string'?[bind,bind,0]:bind(v)
 indices.push(index[a],index[b],0,0);weights.push(1-w,w,0,0)
 }
 if(geo.index)for(let i of geo.index.array)tri.push(start+i);else for(let i=0;i<geo.attributes.position.count;i++)tri.push(start+i)
 geo.dispose()
 }
 function oval(at,sz,col=paint,bind=bone,rot=Q(),n=20){add(new T.SphereGeometry(1,n,Math.ceil(n*.68)),at,V(...sz),rot,bind,col)}
 function line(points,width,col=paint,bind=bone){add(new T.TubeGeometry(new T.CatmullRomCurve3(points),Math.max(8,points.length+4),width,6,false),V(),V(1,1,1),Q(),bind,col)}
 function loft(rings,col=paint,bind=bone,n=36){
 const vs=[],ix=[]
 for(let [x,y,z,w,d] of rings)for(let i=0;i<n;i++){let a=i*2*pi/n;vs.push(x+w*Math.sin(a),y,z+d*Math.cos(a))}
 for(let r=0;r<rings.length-1;r++)for(let i=0;i<n;i++){
 const a=r*n+i,b=r*n+(i+1)%n;ix.push(a,b,a+n,b,b+n,a+n)
 }
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));geo.setIndex(ix);geo.computeVertexNormals();add(geo,V(),V(1,1,1),Q(),bind,col)
 }
 function ring(x,y,z,w,d,rad,col,bind=bone){
 const g=new T.TorusGeometry(1,rad/w,8,40)
 g.rotateX(pi/2);add(g,V(x,y,z),V(w,w,d),Q(),bind,col)
 }
 const back=v=>['Pelvis','Chest',smooth((v.y/k-1.0)/.19)]
 const body=profiles.profiles[record.physique]
 // Close a periodic cross-section lattice, retaining the bilateral asymmetry of each radial field.
 function patch(rows,n,fn,col,bind,reverse=false){
 const vs=[],ix=[]
 for(let row=0;row<=rows;row++)for(let i=0;i<n;i++){
 const v=fn(row/rows,2*pi*i/n)
 vs.push(v.x,v.y,v.z)
 if(row===rows)continue
 const a=row*n+i,b=row*n+(i+1)%n
 ix.push(a,b,a+n,b,b+n,a+n)
 }
 if(reverse)ix.reverse()
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));geo.setIndex(ix);geo.computeVertexNormals();add(geo,V(),V(1,1,1),Q(),bind,col)
 }
 function read(id,u,a){
 const rows=body[id],n=rows[0].length,l=clamp(u)*(rows.length-1),i=Math.floor(l),v=l-i
 const q=(a/(2*pi)%1+1)%1*n,j=Math.floor(q)%n,d=q-Math.floor(q)
 const value=r=>r[j]*(1-d)+r[(j+1)%n]*d
 return ((1-v)*value(rows[i])+v*value(rows[Math.min(i+1,rows.length-1)]))*.00001
 }
 const rise=.033
 function torsoAt(y,a,extra=0){
 const u=(y-.76)/.67
 const r=(read('torso',u,a)*.5+read('torso',u,a+.09)*.25+read('torso',u,a-.09)*.25)
 const fit=.011+.009*smooth((1.31-y)/.22)+.003*Math.sin(8*a+5*y)*smooth((1.31-y)/.22)
 return V(Math.sin(a)*(r+fit+extra)*B,y+rise,Math.cos(a)*(r+fit+extra)).multiplyScalar(k)
 }
 const curve=(n,fn,col,w,bind=back)=>line(Array.from({length:n+1},(_,i)=>fn(i/n)),w,col,bind)
 const rim=(y,extra,w,c)=>curve(80,u=>torsoAt(y,u*2*pi,extra),c,w)
 patch(46,64,(u,a)=>torsoAt(.934+u*.446,a),cloth,back)
 // Crossover front and turned collar.
 const wrap=(u,d=0)=>torsoAt(1.368-u*.374,-.56+1.47*u+d,.003)
 for(let i=0;i<3;i++)curve(54,u=>wrap(u,i*.041),i===2?gold:deep,i===2?.0023:.006)
 for(let i=0;i<5;i++){
 let p=wrap(.16+i*.148,.14);oval(p,[.006,.006,.006],gold,back)
 }
 bone='Chest'
 loft([[1.334,.082,.079],[1.386,.058,.061],[1.446,.051,.057],[1.505,.062,.064]].map(([y,w,d])=>[0,(y+rise)*k,-.008,w*k,d*k]),skin)
 patch(9,64,(u,a)=>torsoAt(1.343+.055*u,a,.004),deep,back)
 rim(1.397,.006,.003,gold)
 patch(4,64,(u,a)=>torsoAt(1.398,a,.004-u*.046),deep,back)
 // The skirt uses the actual hip and waist envelope and opens toward the shins.
 const maxHip=Math.max(...body.torso.slice(0,14).flat())*.00001
 const hemX=Math.max(.262,maxHip+.074)
 function skirt(y,a,extra=0){
 const r=torsoAt(Math.max(.84,y),a,.006)
 const amount=clamp((.86-y)/.47)
 const flare=smooth((.974-y)/.18)
 const pleats=amount*(.007*Math.cos(16*a+.35)+.004*Math.sin(8*a+.8))
 const x=(hemX-.036*(1-amount)+pleats+extra)*B,z=.168+.041*amount+pleats+extra
 const out=V(Math.sin(a)*x,y+rise+.009*amount*Math.cos(6*a),.043+.032*amount+Math.cos(a)*z).multiplyScalar(k)
 return r.lerp(out,flare)
 }
 patch(56,112,(u,a)=>skirt(.386+u*.603,a),cloth,back)
 const fade=new T.Color(cloth).lerp(new T.Color(trim),soul.materials.mantle.fade).getHex()
 for(let [y,w,c] of [[.39,.006,deep],[.403,.004,fade],[.424,.0022,gold]])curve(136,u=>skirt(y,u*2*pi,.002),c,w)
 for(let a of [-.47,.47,2.66,-2.66])curve(60,u=>skirt(.424+u*.422,a+.06*Math.sin(u*pi),.002),deep,.002)
 patch(10,72,(u,a)=>torsoAt(.953+u*.058,a,.013),boot,back)
 for(let y of [.956,1.009])rim(y,.014,.003,copper)
 const buckle=torsoAt(.984,0,.02)
 oval(buckle,[.035,.026,.008],gold,back)
 oval(buckle.clone().add(V(0,0,.008)),[.021,.017,.005],deep,back)
 oval(buckle.clone().add(V(0,0,.014)),[.009,.009,.004],gold,back)
 // The face is the cached Mojulo facial field, sampled independently of the arm rig.
 bone='Head'
 const headOrigin=V(0,1.411+rise,-.004).multiplyScalar(k)
 const hp=(x,y,z)=>headOrigin.clone().add(V(x,y,z).multiplyScalar(k))
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(headData.pos.map(v=>v*.00001),3));geo.setIndex(headData.tri);geo.computeVertexNormals()
 const start=pos.length
 add(geo,headOrigin,V(k,k,k),Q(),bone,skin)
 const skinC=new T.Color(skin),blush=new T.Color(0xb8604e),lipC=new T.Color(0x964338)
 for(let i=0;i<headData.colors.length;i++){
 const offset=i*3,tag=headData.colors[i]
 const [x,y,z]=[0,1,2].map(n=>headData.pos[offset+n]*.01)
 let c=skinC.clone()
 if(z>65){
 const taper=Math.max(0,1-(x/24)**2)
 const mouth=clamp((taper*6-Math.abs(y-41.4))*.75)
 c.lerp(blush,Math.exp(-(((Math.abs(x)-48)/22)**2+((y-89)/13)**2))*.44)
 c.lerp(lipC,mouth)
 if(tag!=='skin')c.set(({sclera:0xf3e8cd,iris:0x51402b,pupil:0x171415})[tag]??skin)
 }
 color[start+offset]=c.r;color[start+offset+1]=c.g;color[start+offset+2]=c.b
 }
 const ho=(x,y,z,w,h,d,c,rot=Q())=>oval(hp(x,y,z),[w*k,h*k,d*k],c,bone,rot,28)
 const hl=(ps,w,c)=>line(ps.map(v=>hp(...v)),w*k,c)
 for(let s of [-1,1]){
 hl([[s*.017,.13,.108],[s*.029,.135,.106],[s*.043,.137,.098],[s*.054,.134,.09],[s*.061,.13,.084]],.00215,hair)
 hl([[s*.019,.113,.099],[s*.032,.118,.102],[s*.042,.118,.1],[s*.053,.116,.096]],.0013,ink)
 ho(s*.083,.079,.003,.006,.007,.006,gold)
 ho(s*.032,.115,.101,.0015,.0015,.0015,0xfff3dc)
 ho(s*.083,.066,.003,.004,.009,.004,deep)
 }
 // Sculpted swept cap, with the temple strands read from the character.
 const cap=(u,a,d=0)=>{
 const limit=1.58-.73*Math.cos(a)+.065*Math.sin(3*a)+.068*Math.sin(2*a)
 const q=limit*(1-u)
 return hp((.085+d)*Math.sin(q)*Math.sin(a),.136+(.111+d)*Math.cos(q),-.001+(.113+d)*Math.sin(q)*Math.cos(a))
 }
 patch(36,100,(u,a)=>cap(u,a),hair,bone)
 for(let s of [-1,1]){
 for(let i=0;i<22;i++){
 const a=(.04+i*.14)*s
 curve(19,u=>cap(.013+.82*u,a+s*.39*u,.0008),i%4===0?0x53413c:0x382b29,.0011,bone)
 }
 for(let i=0;i<4;i++){
 const white=t.identity.face.temples==='white streaks'&&i<2
 const a=s*(1.3+.064*i)
 curve(21,u=>cap(.01+.46*u,a+s*u*.49,.002),white?streak:hair,.003,bone)
 }
 }
 // Locks swept across the forehead and tucked behind each ear.
 for(let s of [1,-1]){
 for(let i=0;i<8;i++){
 const a=i*.0018
 const ps=[[.024,.201+a,.079],[s*.024,.193+a,.092],[s*.052,.176+a,.079],[s*.074,.154+a,.053],[s*.081,.13+a,.018],[s*.076,.124+a,-.034],[s*.044,.142+a,-.088]]
 if(s===1){ps[1]=[.041,.19+a,.085];ps[2]=[.059,.172+a,.064]}
 hl(ps,.0056,i===2||i===5?0x4a3936:hair)
 }
 hl([[s*.066,.163,.065],[s*.075,.139,.049],[s*.079,.121,.027],[s*.079,.106,.021]],.0047,hair)
 if(t.identity.face.temples==='white streaks')hl([[s*.068,.165,.066],[s*.077,.148,.054],[s*.082,.125,.03]],.0026,streak)
 }
 ho(0,.148,-.11,.071,.072,.066,hair)
 ho(0,.152,-.133,.067,.068,.053,ink)
 for(let i=0;i<8;i++)curve(48,u=>hp(.066*Math.cos(2*pi*u),.149+.065*Math.sin(u*2*pi),-.127+.006*i+.014*Math.cos(u*2*pi+i*.18)),hair,.004,bone)
 hl([[-.096,.144,-.113],[.09,.186,-.114]],.004,gold)
 ho(.094,.187,-.114,.008,.008,.008,gold)
 const digits=Object.keys(t.identity.hand.fingers)
 for(let [s,id] of [[-1,'L'],[1,'R']]){
 const hip='Hip'+id,knee='Knee'+id,foot='Foot'+id
 joint(hip,'Pelvis',g['hip'+id]);joint(knee,hip,g['knee'+id]);joint(foot,knee,g['ankle'+id])
 const leg=v=>[knee,hip,smooth((v.y-rest[knee].y+.08)/.16)]
 const legAt=y=>{let a=y>rest[knee].y?knee:foot,b=a===knee?hip:knee;return rest[a].clone().lerp(rest[b],clamp((y-rest[a].y)/(rest[b].y-rest[a].y)))}
 patch(46,36,(u,a)=>{
 const y=.117*k+u*(rest[hip].y-.117*k),v=legAt(y)
 const w=(y<rest[knee].y?read('shank',(y-.045)/(rest[knee].y-.045),s*a):read('thigh',(y-rest[knee].y)/(rest[hip].y-rest[knee].y),s*a))*k
 return v.add(V(Math.sin(a)*(w+.003),0,Math.cos(a)*(w+.003)))
 },deep,leg)
 bone=foot
 const x=g['ankle'+id].x
 loft([[.003,.065,.124,.045],[.016,.065,.128,.045],[.036,.064,.123,.045],[.059,.062,.107,.035],[.092,.059,.076,.02],[.118,.059,.069,.017]].map(([y,w,d,z])=>[x,y*k,z*k,w*k,d*k]),boot)
 ring(x,.018*k,.045*k,.064*k,.127*k,.006*k,ink)
 const bootAt=(y,a)=>{
 const v=legAt(y)
 const w=Math.max(.058,read('shank',(y-.045)/(rest[knee].y-.045),a*s)+.011)
 return v.add(V(Math.sin(a)*w,0,Math.cos(a)*w))
 }
 patch(20,40,(u,a)=>bootAt(.085+u*.18,a),boot,foot)
 for(let y of [.256,.239])curve(52,u=>bootAt(y,u*2*pi),copper,.0045,foot)
 for(let i=0;i<4;i++)curve(8,u=>bootAt(.12+.022*i,(u-.5)*1.08),trim,.002,foot)
 const sh='Upper'+id,el='Fore'+id,h='Hand'+id,X=s*f.shoulder,Y=f.y,E=Y-f.upper,W=E-f.fore
 joint(sh,'Chest',V(X,Y,0));joint(el,sh,V(X,E,0));joint(h,el,V(X,W,0))
 const arm=v=>[el,sh,smooth((v.y-E+.054)/.108)]
 const radius=(part,u,a)=>read(part,u,s*a)*k*(1+.32*(B-1))
 const sleeve=(u,a,extra=0)=>{
 const w=radius('upperArm',u,a)+.011+.002*Math.sin(7*a+u*13)+extra
 return V(X+Math.sin(a)*w,E+u*(f.upper+.026),Math.cos(a)*w)
 }
 patch(32,40,(u,a)=>sleeve(.086+u*.914,a),cloth,arm)
 const capW=radius('upperArm',.82,0)+.01
 oval(V(X,Y-.018,0),[capW,capW,capW*1.14],cloth,sh)
 patch(22,32,(u,a)=>{
 const w=radius('foreArm',u,a)
 return V(X+Math.sin(a)*w,W+u*f.fore,Math.cos(a)*w)
 },skin,arm)
 oval(V(X,E,0),[.048*k,.054*k,.048*k],skin,arm)
 patch(6,40,(u,a)=>sleeve(.06+.135*u,a,.006),deep,arm)
 patch(4,40,(u,a)=>sleeve(.06,a,.006-u*.029),deep,arm)
 for(let y of [.068,.183])curve(56,u=>sleeve(y,u*2*pi,.008),gold,.0026,arm)
 const wr=radius('foreArm',.14,0)
 curve(42,u=>{const a=u*2*pi,w=radius('foreArm',.16,a)+.001;return V(X+w*Math.sin(a),W+.16*f.fore,w*Math.cos(a))},id==='R'?gold:boot,.004,el)
 // Hand in rest space extends along +Z. A child joint opens each digit.
 bone=h
 const palm=f.palm
 oval(V(X,W,0),[.035,.033,.036],skin)
 oval(V(X,W,.046),[.028,palm*.55,.059],skin)
 for(let [i,key] of digits.entries()){
 const thumb=i===0,L=t.identity.hand.fingers[key].reach/1000
 const base=V(X-(thumb?s*.016:0),W+(thumb?.028:(2.5-i)*palm*.245),thumb?.034:.082)
 const tip=base.clone().add(V(0,0,.53*L)),a=key+'1'+id,b=key+'2'+id
 joint(a,h,base);joint(b,a,tip)
 for(let [id1,o,n] of [[a,base,.53],[b,tip,.47]]){
 const R=thumb?.013:.0096
 oval(o.clone().add(V(0,0,L*n*.5)),[R,R,L*n*.5+.006],skin,id1,Q(),12)
 }
 }
 }
 // A lidded stoneware vessel with a fixed radius in world units.
 bone='Vessel'
 loft([[-.135,.001],[-.135,.074],[-.129,.079],[-.118,.081],[-.087,.11],[-.044,.127],[0,.13],[.038,.126],[.067,.104],[.08,.087],[.096,.09],[.096,.001]].map(([y,w])=>[0,y,0,w,w]),0x99452d)
 for(let [y,w] of [[-.111,.09],[-.071,.12],[.054,.118],[.065,.107],[.091,.092]])ring(0,y,0,w,w,.0035,gold)
 oval(V(0,.099,0),[.098,.022,.098],0xbd603b)
 oval(V(0,.127,0),[.023,.018,.023],gold)
 const glaze=new T.Color(copper).lerp(new T.Color(gold),soul.materials.grip.polish*.62).getHex()
 for(let i=0;i<22;i++){
 const a=i*2*pi/22;oval(V(.13*Math.sin(a),0,.13*Math.cos(a)),[.009,.022,.009],glaze,bone,Q(),10)
 }
 const meshGeo=new T.BufferGeometry()
 for(let [key,list,n] of [['position',pos,3],['normal',normal,3],['color',color,3],['skinWeight',weights,4]])meshGeo.setAttribute(key,new T.Float32BufferAttribute(list,n))
 meshGeo.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));meshGeo.setIndex(tri)
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide})
 const mesh=new T.SkinnedMesh(meshGeo,mat);mesh.name='Iva_clay'
 mesh.add(bones[0]);mesh.updateMatrixWorld(true);mesh.bind(new T.Skeleton(bones))
 mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false
 const rig={mesh,record,bones,joints,parents,rest,pose}
 function pose(time,distance=.56,style=rig.record.soul.motion){
 const u=(1-Math.cos(time*2*pi))*.5,reach=smooth((u-.09*style.reserve)/(.94-.09*style.reserve))
 const breath=Math.sin(time*2*pi)*.013
 joints.Chest.rotation.x=breath+.044*reach
 joints.Head.rotation.set(.093+.09*(1-reach)-breath,-.065*Math.sin(time*2*pi),.024)
 mesh.updateMatrixWorld(true)
 const local=b=>b.getWorldPosition(V()).applyMatrix4(mesh.matrixWorld.clone().invert())
 const target=V(0,1.078+.192*reach,.335+(distance-.335)*reach)
 const handX=.157,offset=.078
 const span=f.upper+f.fore-.010-style.reserve*.048
 let maxZ=Infinity
 for(let [s,id] of [[-1,'L'],[1,'R']]){
 const S=local(joints['Upper'+id])
 const n=span**2-(S.x-s*handX)**2-(S.y-target.y)**2
 maxZ=Math.min(maxZ,S.z+offset+Math.sqrt(Math.max(0,n)))
 }
 const requested=target.z;target.z=Math.min(maxZ,target.z)
 joints.Vessel.position.copy(target)
 for(let [s,id] of [[-1,'L'],[1,'R']]){
 const sh=joints['Upper'+id],el=joints['Fore'+id],hand=joints['Hand'+id],S=local(sh)
 const W=target.clone().add(V(s*handX,0,-offset))
 const axis=W.clone().sub(S),d=axis.length();axis.normalize()
 if(d>f.upper+f.fore+.000001||d<Math.abs(f.upper-f.fore))throw Error('Outside arm reach')
 const A=(d*d+f.upper*f.upper-f.fore*f.fore)/(2*d)
 const pole=V(s*(.75-.58*style.tuck),-1,s<0?style.shieldLead*.14:0)
 pole.addScaledVector(axis,-axis.dot(pole)).normalize()
 const E=S.clone().addScaledVector(axis,A).addScaledVector(pole,Math.sqrt(Math.max(0,f.upper**2-A**2)))
 const q1=Q().setFromUnitVectors(down,E.sub(S).normalize())
 const q2=Q().setFromUnitVectors(down,W.sub(S).addScaledVector(E,-f.upper).normalize())
 sh.quaternion.copy(joints.Chest.quaternion).invert().multiply(q1)
 el.quaternion.copy(q1).invert().multiply(q2);hand.quaternion.copy(q2).invert()
 for(let key of digits){
 const thumb=key==='T'
 joints[key+'1'+id].rotation.set(thumb?-.57:0,-s*(thumb?.68:.24),0)
 joints[key+'2'+id].rotation.y=-s*(thumb?.27:.29)
 }
 }
 mesh.updateMatrixWorld(true)
 return {requested,actual:target.z,height:target.y,shortfall:requested-target.z,reach,span}
 }
 return rig
}
