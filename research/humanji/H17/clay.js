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
 const frame={upper:dist(r.shoulderR,r.elbowR)*k*t.body.armScale,fore:dist(r.elbowR,r.wristR)*k*t.body.armScale,shoulder:r.shoulderR[0]*.81*t.body.breadth*k,hip:r.hipR[0]*.61*k*t.body.breadth,y:r.shoulderR[2]*k,palm:h.palmWidth*.001}
 return {identity:t.identity,fiction:t.fiction,body:t.body,frame,exp,guidance,soul}
}
function stance(t){
 const k=t.body.height/1.65,r=t.rest,x=r.hipR[0]*.61*t.body.breadth*k
 const p={pelvisHub:[0,0,r.pelvisHub[2]*k*1000]}
 for(let side of ['L','R']){
 const s=side==='R'?1:-1
 for(let a of ['hip','knee','ankle']){
 const v=r[a+side]
 p[a+side]=[s*x*1000,v[1]*k*1000,v[2]*k*1000]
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
 joint('Root',null,V());joint('Pelvis','Root',g.pelvisHub);joint('Chest','Pelvis',V(0,1.04*k,0));joint('Head','Chest',V(0,1.40*k,0));joint('Vessel','Root',V())
 const skin=0xd89068,light=0xf1ba88,shadow=0xb56750,lip=0x924635,ink=0x302a30,hair=0x43343a,streak=0xffdfbc,cloth=0x32706e,deep=0x26474c,trim=0xb9b593,boot=0x633e33,copper=0xc47a44,gold=0xf2bc68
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
 function line(points,width,col=paint,bind=bone){add(new T.TubeGeometry(new T.CatmullRomCurve3(points),Math.max(8,points.length*3),width,7,false),V(),V(1,1,1),Q(),bind,col)}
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
 const back=v=>['Pelvis','Chest',smooth((v.y/k-.94)/.22)]
 const torso=(rows,c)=>loft(rows.map(([y,w,d,z=0])=>[0,y*k,z*k,w*k*B,d*k]),c,back)
 torso([[.74,.025,.03],[.76,.13,.08],[.815,.165,.103],[.89,.176,.115],[.96,.158,.122],[1.035,.138,.106],[1.095,.143,.112],[1.16,.166,.133,.008],[1.218,.186,.142,.014],[1.266,.191,.123,.008],[1.31,.206,.105],[1.342,.187,.092],[1.372,.099,.08],[1.381,.058,.058]],cloth)
 torso([[.938,.163,.128],[.947,.166,.131],[.995,.155,.12],[1.002,.151,.116]],boot)
 ring(0,.95*k,0,.165*k*B,.131*k,.004,copper,back)
 oval(V(0,.974,.127).multiplyScalar(k),[.033,.028,.009],gold,back)
 bone='Chest'
 oval(V(0,1.395,0).multiplyScalar(k),[.064*k,.121*k,.068*k],skin)
 torso([[1.334,.112,.088],[1.363,.099,.083],[1.403,.079,.072],[1.416,.071,.067]],deep)
 ring(0,1.403*k,0,.08*k,.073*k,.005*k,trim)
 for(let s of [-1,1]){
 const strap=[[.964,.089,.103],[1.08,.092,.091],[1.2,.102,.139],[1.25,.112,.117],[1.31,.134,.084],[1.35,.14,.047],[1.35,.14,-.04],[1.3,.111,-.09],[1.2,.065,-.117],[1,.04,-.116]].map(([y,x,z])=>V(s*x*B,y,z).multiplyScalar(k))
 line(strap,.014*k,boot,back);oval(strap[2].clone().add(V(0,0,.014)),[.011,.011,.005],gold)
 }
 for(let i=0;i<3;i++)oval(V(0,1.206-.043*i,.163-.017*i).multiplyScalar(k),[.007,.007,.006],gold)
 // Hand-modelled face and hair, in head-local proportions.
 bone='Head'
 const hp=(x,y,z)=>V(x,1.514+y,z).multiplyScalar(k)
 const ho=(x,y,z,w,h,d,c,rot=Q())=>oval(hp(x,y,z),[w*k,h*k,d*k],c,bone,rot,26)
 const hl=(points,w,c)=>line(points.map(p=>hp(...p)),w*k,c)
 const fw=t.identity.face.shape==='broad face'?1.07:1
 loft([[-.104,.019,.029,.048],[-.096,.043,.05,.035],[-.073,.068,.075,.016],[-.032,.087,.094,.004],[.008,.089,.097,0],[.055,.091,.096,-.004],[.089,.075,.079,-.005],[.115,.043,.05,-.005],[.126,.002,.003,0]].map(([y,w,d,z])=>[0,(1.514+y)*k,z*k,w*k*fw,d*k]),skin,bone,48)
 ho(0,.034,-.033,.104,.109,.095,hair)
 ho(0,.083,-.11,.073,.071,.068,hair)
 ho(0,.084,-.117,.069,.063,.066,ink)
 for(let s of [-1,1]){
 ho(s*.091,-.021,-.002,.018,.032,.018,skin)
 ho(s*.097,-.019,.01,.009,.018,.006,shadow)
 ho(s*.099,-.048,.008,.009,.011,.009,gold)
 const rz=ang=>Q().setFromAxisAngle(V(0,0,1),ang)
 ho(s*.036,-.006,.089,.022,.011,.006,0xfbe4c2,rz(s*.09))
 ho(s*.036,-.006,.094,.007,.008,.004,ink)
 ho(s*.035-.002,-.003,.098,.0021,.0021,.001,0xfff7d8)
 hl([[s*.015,-.007,.095],[s*.034,.003,.096],[s*.05,.002,.09],[s*.062,-.001,.079]],.0029,ink)
 hl([[s*.016,.018,.097],[s*.039,.025,.09],[s*.061,.018,.075]],.004,hair)
 hl([[s*.08,.063,.055],[s*.088,.04,.046],[s*.09,.013,.024],[s*.09,-.01,.016]],.012,hair)
 for(let i=0;i<4;i++)hl([[s*.018,.126,-.016+i*.014],[s*.062,.108,.027+i*.01],[s*.09,.065,.019+i*.009],[s*.098,.026,-.023+i*.011],[s*.08,.014,-.076+i*.009]],.009,i===3&&t.identity.face.temples==='white streaks'?streak:hair)
 }
 ho(-.026,.089,.061,.072,.036,.041,hair,Q().setFromAxisAngle(V(0,0,1),.36))
 ho(.055,.08,.058,.045,.031,.031,hair,Q().setFromAxisAngle(V(0,0,1),-.53))
 ho(0,-.017,.095,.012,.028,.013,skin);ho(0,-.032,.105,.014,.011,.014,skin)
 hl([[-.023,-.055,.089],[0,-.058,.096],[.023,-.054,.089]],.003,lip)
 hl([[-.014,-.061,.09],[0,-.063,.093],[.014,-.06,.09]],.0025,shadow)
 // Flared work tunic follows the leg roots and the belt.
 const fade=new T.Color(cloth).lerp(new T.Color(trim),soul.materials.mantle.fade).getHex()
 const hemWidth=.108*B+.116
 loft([[.684,hemWidth,.177,.066],[.72,hemWidth-.003,.173,.062],[.78,hemWidth-.006,.158,.046],[.846,hemWidth-.009,.147,.025],[.90,.189*B,.138,.007],[.948,.163*B,.124,0]].map(([y,w,d,z])=>[0,y*k,z*k,w*k,d*k]),cloth,back)
 for(let [y,w,c] of [[.697,.007,fade],[.716,.003,trim]])ring(0,y*k,.065*k,hemWidth*k,.177*k,w*k,c,back)
 const digits=Object.keys(t.identity.hand.fingers)
 for(let [s,id] of [[-1,'L'],[1,'R']]){
 const hip='Hip'+id,knee='Knee'+id,foot='Foot'+id
 joint(hip,'Pelvis',g['hip'+id]);joint(knee,hip,g['knee'+id]);joint(foot,knee,g['ankle'+id])
 const leg=v=>[knee,hip,smooth((v.y-rest[knee].y+.08)/.16)]
 const legAt=y=>{let a=y>rest[knee].y?knee:foot,b=a===knee?hip:knee;return rest[a].clone().lerp(rest[b],clamp((y-rest[a].y)/(rest[b].y-rest[a].y)))}
 let legRings=[[.12,.035],[.18,.045],[.225,.059],[.298,.074],[.36,.069],[.415,.063],[.49,.076],[.616,.084],[.642,.078],[.677,.068],[.70,.058],[.755,.043],[.81,.012]]
 loft(legRings.map(([y,w])=>{let q=legAt(y*k);return [q.x,y*k,q.z,w*k,w*k*1.08]}),deep,leg)
 bone=foot
 const x=g['ankle'+id].x
 loft([[.003,.073,.125,.042],[.016,.074,.129,.042],[.038,.073,.122,.04],[.066,.068,.115,.035],[.087,.062,.088,.024],[.125,.06,.068,.037],[.185,.068,.074,.071],[.201,.07,.076,.079],[.202,.046,.048,.079]].map(([y,w,d,z])=>[x,y*k,z*k,w*k,d*k]),boot)
 ring(x,.022*k,.04*k,.074*k,.129*k,.008*k,ink)
 ring(x,.192*k,.075*k,.07*k,.075*k,.009*k,copper)
 for(let i=0;i<3;i++)line([-1,0,1].map(a=>V(x+.036*a*k,(.112+.019*i)*k,(.09-.009*a*a)*k)),.003*k,trim)
 const sh='Upper'+id,el='Fore'+id,h='Hand'+id,X=s*f.shoulder,Y=f.y,E=Y-f.upper,W=E-f.fore
 joint(sh,'Chest',V(X,Y,0));joint(el,sh,V(X,E,0));joint(h,el,V(X,W,0))
 const arm=v=>[el,sh,smooth((v.y-E+.052)/.104)]
 const upper=[[.01,.049],[.12,.058],[.44,.067],[.77,.076],[.94,.074],[1,.066],[1.12,.041],[1.153,.012]]
 loft(upper.map(([u,w])=>[X,E+u*f.upper,0,w*k,w*k*1.06]),cloth,arm)
 oval(V(X,Y-.015,0),[.072*k,.07*k,.078*k],cloth,sh)
 loft([[0,.034],[.18,.04],[.48,.05],[.73,.061],[.91,.056],[1,.05],[1.08,.036],[1.14,.008]].map(([u,w])=>[X,W+u*f.fore,0,w*k,w*k*.95]),skin,arm)
 oval(V(X,E,0),[.052*k,.056*k,.05*k],skin,arm)
 for(let i=0;i<3;i++)ring(X,E+.036*k+i*.016*k,0,.058*k,.061*k,.012*k,i===1?trim:0xe3ca99,sh)
 ring(X,W+.043*k,0,.04*k,.041*k,.006*k,id==='R'?gold:boot,el)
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
 function pose(time,distance=.56,style=soul.motion){
 const u=(1-Math.cos(time*2*pi))*.5,reach=smooth((u-.09*style.reserve)/(.94-.09*style.reserve))
 const breath=Math.sin(time*2*pi)*.013
 joints.Chest.rotation.x=breath+.044*reach
 joints.Head.rotation.set(.14+.10*(1-reach)-breath,-.065*Math.sin(time*2*pi),.024)
 mesh.updateMatrixWorld(true)
 const local=b=>b.getWorldPosition(V()).applyMatrix4(mesh.matrixWorld.clone().invert())
 const target=V(0,1.045+.192*reach,.335+(distance-.335)*reach)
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
