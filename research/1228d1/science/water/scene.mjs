import * as T from 'three'
import {detail} from './binding.mjs'
import {sky,river,falls,spray} from './optics.mjs'

const V=(...p)=>new T.Vector3(...p)
const pi=Math.PI
const steel=0x465864, dark=0x182b35, zinc=0x9ab3b8, brass=0xf2a142, copper=0xc15b30, red=0xc83623
const paint=0x196978, cement=0x89918d, ivory=0xd7dad0
const cams={
  spillway:[[15,5.3,42],[-1,8.25,2],39],
  dam:[[-36,34,43],[1,6,-5],43],
  plant:[[38,20,44],[6,5,5],43],
  penstock:[[13,12,31],[4.6,7,0],39],
  turbine:[[15,11,22],[1.9,6.4,0],36],
  generator:[[14,21,15],[0,6.2,0],37]
}
export function station(view,day,high,zoom,clock) {
  const scene=new T.Scene(),id=view.id
  const outside=['dam','plant','spillway'].includes(id)
  const plan=detail(id,high,zoom)
  let seed=3887
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const ctx={scene,day,high,view,clock,plan,random}
  const materials=new Map(),geos=new Map(),batches=new Map(),moves=[]
  const dummy=new T.Object3D()
  const tex=document.createElement('canvas')
  tex.width=tex.height=512
  const dye=tex.getContext('2d')
  dye.fillStyle='#efefef'
  dye.fillRect(0,0,512,512)
  for(let i=0;i<27000;i++) {
    dye.fillStyle='rgba(10,22,30,'+(random()*.145)+')'
    dye.fillRect(random()*512,random()*512,random()*2,i<800?random()*112:random()*4)
  }
  const grain=new T.CanvasTexture(tex)
  grain.wrapS=grain.wrapT=T.RepeatWrapping
  const glow=(color)=>'!'+color.toString(16)
  const bulb=glow(0xffdb84)
  const metal=new Set([steel,dark,zinc,brass,copper,red,paint])
  function mat(c){
    if(!materials.has(c)) materials.set(c,typeof c==='string'?
      new T.MeshBasicMaterial({color:parseInt(c.slice(1),16)}):
      new T.MeshStandardMaterial({color:c,map:grain,metalness:metal.has(c)?.48:.06,
        roughness:metal.has(c)?.32:.84,side:T.DoubleSide}))
    return materials.get(c)
  }
  const group=(parent=scene,...p)=>{
    const o=new T.Group()
    parent.add(o)
    if(p.length)o.position.set(...p)
    return o
  }
  function draw(key,build,pos,size,c,parent=scene,rot=null) {
    if(!geos.has(key))geos.set(key,build())
    const k=key+'/'+c+'/'+parent.id
    if(!batches.has(k))batches.set(k,{geo:geos.get(key),mat:mat(c),parent,ms:[]})
    dummy.position.set(...pos)
    dummy.scale.set(...size)
    if(rot?.isQuaternion)dummy.quaternion.copy(rot)
    else dummy.rotation.set(...(rot||[0,0,0]))
    dummy.updateMatrix()
    batches.get(k).ms.push(dummy.matrix.clone())
  }
  const box=(p,s,c,o,r)=>draw('box',()=>new T.BoxGeometry(),p,s,c,o,r)
  function rod(a,b,r,c,o,n=16,r2=r) {
    const d=V(...b).sub(V(...a)),len=d.length()
    const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize())
    draw('rod'+n+'/'+(r2/r),()=>new T.CylinderGeometry(r2/r,1,1,n),
      V(...a).lerp(V(...b),.5).toArray(),[r,len,r],c,o,q)
  }
  const wheel=(z,r,h,c,o,n=64)=>rod([0,0,z-h/2],[0,0,z+h/2],r,c,o,n)
  function torus(p,r,t,c,o,axis='z',part='rim'){
    const [major,minor]=plan.dims[part]
    draw('ring'+part+'-'+t/r,()=>new T.TorusGeometry(1,t/r,minor,major),p,[r,r,r],c,o,
      axis==='y'?[pi/2,0,0]:axis==='x'?[0,pi/2,0]:null)
  }
  function repeat(n,fn){for(let i=0;i<n;i++)fn(i*2*pi/n,i)}
  function lamp(p,intensity,dist,color=0xffac50){
    const l=new T.PointLight(color,intensity,dist)
    l.position.set(...p)
    scene.add(l)
  }
  function rail(x,y,z,w,n=16) {
    for(let i=0;i<=n;i++)box([x-w/2+w*i/n,y+.51,z],[.07,1.02,.07],brass)
    for(const h of [.5,1])box([x,y+h,z],[w,.072,.07],brass)
  }
  function boltRow(o,r,z,n,size=.11){
    repeat(n,a=>wheelBolt([r*Math.cos(a),r*Math.sin(a),z],size,o))
  }
  function wheelBolt([x,y,z],r,o){rod([x,y,z],[x,y,z+r*1.3],r,zinc,o,6)}
  function jet(a,b,scale=1) {
    if(!view.runner.flow)return
    const radius=scale*.42*Math.sqrt(view.runner.flow/40*33.44/view.runner.jet)
    rod(a,b,radius,glow(0x58d1d8),scene,28)
    const drops=group()
    for(let j=0;j<32;j++){
      const f=j/32,angle=j*2.4
      box([f,Math.sin(angle)*radius,Math.cos(angle)*radius],[.016,.035,.035],glow(0xd2ffff),drops)
    }
    drops.scale.x=(b[0]-a[0])*.96
    moves.push(t=>drops.position.set(a[0]+(b[0]-a[0])*.031*((t*view.runner.jet*.65)%1),a[1],a[2]))
  }
  function hall() {
    scene.background=new T.Color(0x112331)
    scene.fog=new T.FogExp2(0x18323e,.014)
    box([0,-.38,0],[86,.6,70],dark)
    for(let i=-17;i<18;i++){
      box([i*2.5,-.07,0],[2.46,.12,46],i%3?0x40505a:0x394d59)
      box([0,.002,i*2],[85,.014,.026],dark)
    }
    for(let i=-6;i<=6;i++){
      const x=i*5
      box([x,10,-12],[5,26,1],steel)
      box([x,10,-11.25],[.58,25,.7],dark)
      for(let j=0;j<4;j++) {
        box([x+2.5,9+j*2.2,-11.45],[4.2,2.05,.24],glow(day?0x89c1d1:0x305263))
        box([x+2.5,9+j*2.2,-11.27],[.11,2.05,.1],dark)
      }
      box([x+2.5,6.1,-10.32],[3.2,.13,.2],bulb)
      box([x+2.5,6.34,-10.32],[3.6,.32,.48],dark)
      rod([x+.78,0,-10.7],[x+.78,6,-10.7],.19,red)
    }
    for(let j=0;j<3;j++)rod([-36,2+j*.8,-10],[36,2+j*.8,-10],.31,j===1?copper:zinc)
    box([0,6.7,-10],[67,.36,3.4],steel)
    rail(0,6.9,-8.5,64,40)
    for(const z of [-6,7]){
      box([0,.014,z],[50,.025,.11],brass)
      for(let i=-70;i<70;i++)box([i*.35,.02,z+.46],[.19,.04,.65],dark)
    }
    lamp([-7,10,4],225,25,0x77dbff)
    lamp([7,9,3],262,22)
    lamp([0,12,-7],620,30,0xb7faff)
  }
  function landscape() {
    sky(scene,clock,day)
    scene.fog=new T.FogExp2(day?0xe0bb95:0x263854,.009)
    const geo=new T.PlaneGeometry(300,202,155,114)
    geo.rotateX(-pi/2)
    const p=geo.attributes.position,colors=[]
    function height(x,z) {
      const coast=31+Math.cos(.12*z)*2+Math.sin(.35*z)
      const dist=Math.max(Math.abs(x)-coast,-z-45)
      const u=Math.max(0,dist)
      const ripple=Math.sin(x*.16+z*.09)+.56*Math.cos(x*.38-z*.19)+.31*Math.sin(x*.7+z*.61)
      return (z<-2?5:-2)+Math.min(1,u*.085)*(9+Math.sin(z*.23)*3+ripple*3)+
        u*(.22+.08*Math.sin(x*.13)+.16*Math.cos(z*.12))+Math.max(0,-z-56)*(.15+.085*ripple)
    }
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i)-46,y=height(x,z)+random()*1.65
      p.setXYZ(i,x,y,z)
      const color=new T.Color(y>29+random()*5?0xc8d1cf:y>13?0x303c44:0x263636)
      colors.push(...color.multiplyScalar(.72+random()*.52).toArray())
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.computeVertexNormals()
    const hills=new T.Mesh(geo,new T.MeshStandardMaterial({flatShading:true,vertexColors:true,side:T.DoubleSide}))
    hills.receiveShadow=true
    scene.add(hills)
    for(let i=0;i<2700;i++) {
      const x=random()*170-85,z=random()*122-89,y=height(x,z)
      if(y<9||y>28||Math.abs(x)<31&&z>-44)continue
      const h=1.9+random()*4.8
      for(let j=0;j<3;j++){
        const b=y-.3+j*h*.23
        rod([x,b,z],[x,b+h*.65,z],h*(.24-j*.04),[0x132f2b,0x20403b,0x2e5040][i%3],scene,6,0)
      }
    }
    for(const side of [-1,1])for(let i=0;i<270;i++) {
      const z=random()*52-11,x=side*(29+random()*8+Math.sin(z*.31)*2)
      const y=height(x,z)
      draw('rock',()=>new T.DodecahedronGeometry(1),[x,y,z],[1+random()*3,2+random()*3,1+random()*3],
        [0x475050,0x5a6058,0x343f40][i%3],scene,[random(),random(),random()])
    }
  }
  function gatehouse(x,y,z,w,h,d) {
    box([x,y+h/2,z],[w,h,d],steel)
    box([x,y+h,z],[w+.7,.4,d+.8],dark)
    box([x,y+h-.28,z],[w+.32,.25,d+.38],copper)
    const n=Math.floor(w/1.2)
    for(let i=0;i<n;i++)box([x+w*((i+.5)/n-.5),y+.57*h,z+d/2+.02],[w/n-.14,.49*h,.07],i%4?bulb:glow(0x90caca))
    for(let i=0;i<5;i++)box([x+w/2+.02,y+.57*h,z+d*((i+.5)/5-.5)],[.07,.49*h,d/5-.14],bulb)
    rod([x-w*.3,y+h,z],[x-w*.3,y+h+3.8,z],.065,zinc)
    box([x-w*.3,y+h+3.83,z],[.17,.23,.17],glow(0xff5135))
  }
  function works() {
    landscape()
    river(ctx,true)
    river(ctx,false)
    const span=view.gates.at(-1).x*2+7.2
    const crest=11.6
    for(const side of [-1,1]){
      box([side*(span/2+9),5.3,0],[18,11.4,6],cement)
      for(let i=0;i<5;i++)box([side*(span/2+1.65+3.4*i),5.5,3],[3.34,11,.35],i%2?0x808989:cement)
    }
    gatehouse(-25.5,11,0,8.6,3.65,4.4)
    box([0,3,-1.32],[span,7,3.54],steel)
    box([0,11.2,-.36],[span+1,.8,4.75],cement)
    box([0,11.45,2.06],[span+.7,.22,.16],ivory)
    rail(0,crest,1.83,span,30)
    rail(0,crest,-2.4,span,30)
    for(let i=0;i<=7;i++) {
      const x=(i-3.5)*5.9
      box([x,5.25,-.2],[1.34,11,5.3],cement)
      box([x,3.4,2.67],[1.5,7.1,1.75],0x6d797b,scene,[-.245,0,0])
      box([x,9.54,2.46],[1.16,1.7,.5],ivory)
      for(let j=0;j<5;j++)box([x,1+j*1.38,3.25-(j-2)*.34],[1.54,.052,.2],steel)
      box([x,11.98,-.4],[1.45,.8,1.56],paint)
      rod([x,crest,1.45],[x,14.23,1.45],.068,dark)
      box([x,14.2,1.65],[.44,.14,.63],dark)
      box([x,14.09,1.83],[.37,.115,.39],bulb)
      box([x,9.76,2.74],[.5,.14,.1],bulb)
      if(!day&&i%2===1)lamp([x,10,3.7],48,10)
    }
    view.gates.forEach(({x,w,q},i)=>{
      const lift=Math.sqrt(q/14.286)*1.48
      box([x,8.4,-.51],[w+.27,4.55,.34],dark)
      box([x,8.66+lift/2,.15],[w+.26,4.2-lift,.62],paint)
      for(let j=0;j<4;j++)box([x,6.8+lift+j*(3.54-lift)/3,.52],[w+.22,.17,.24],dark)
      for(const side of [-1,1])box([x+side*1.78,8.63+lift/2,.72],[.15,3.92-lift,.18],brass)
      box([x,3.07,1.07],[w+.22,6.9,1.55],0x47555a,scene,[-.22,0,0])
      if(q)falls(ctx,view.outlets[i],i)
    })
    // Powerhouse and tailwater outlet sit beside the seven bypass gates.
    for(let i=0;i<7;i++) {
      const x=-33+i*1.6
      box([x,5.54,3.34],[.17,10.86,.22],steel)
      for(let j=0;j<6;j++)box([x+.8,j*1.83+.26,3.2],[1.6,.055,.14],steel)
    }
    const x=24.3
    const h=id==='plant'?view.design.extents.powerhouse[1][2]:7
    for(let i=0;i<9;i++)box([x-4+i,6.72,14.17],[.09,6.58,.17],dark)
    for(let j=0;j<4;j++)box([x,5.28+j*1.07,14.13],[8,.1,.18],dark)
    box([x,1.5,8],[8,3.7,13],cement)
    gatehouse(x,3.3,8,8,h,12)
    for(let i=0;i<4;i++)box([x-3+i*2,3.3+h+.4,8],[1.18,.64,4],zinc)
    for(const side of [-1,1]) {
      const a=x+side*1.82
      box([a,1.44,14.51],[3,2.75,.12],dark)
      rod([a,9.6,2.9],[a,4.65,6],.82,paint)
      if(view.runner.flow){
        const stream=group(scene,a,.16,15.94)
        for(let j=0;j<14;j++){
          const off=(j-6.5)*.175
          rod([off,.27,-1.42],[off,-.28,1.56+Math.sin(j)*.32],.29*Math.sqrt(view.runner.flow/40),j%2?0x48aeb5:0x519da4,stream,8)
        }
        spray(ctx,[a,.15,17],1.3,view.runner.flow/38,330)
      }
    }
    rail(x,3.35,14.3,8,7)
    for(let i=0;i<3;i++){
      const x=25+i*3
      rod([x,11,1],[x,15,1],.112,steel)
      for(let j=0;j<=9;j++)rod([x,14.1+j*.091,1],[x,14.16+j*.091,1],.26,dark)
      for(let j=0;j<12;j++){
        const p=k=>[x+2*k,15+.08*k*k-.56*k,1-k]
        rod(p(j),p(j+1),.033,dark)
      }
    }
  }
  function penstock(){
    const {nozzle,intake}=view.design.extents
    const start=[intake[1][0]-.6,13,0],bend=[6,3,0],end=[nozzle[0][0],2.2,0]
    const tip=[nozzle[1][0],2.2,0]
    const pipe=(a,b,n)=>{
      const at=f=>V(...a).lerp(V(...b),f).toArray()
      const d=V(...b).sub(V(...a)).normalize()
      const o=group(scene,...a)
      o.quaternion.setFromUnitVectors(V(0,0,1),d)
      const len=V(...b).distanceTo(V(...a))
      // Half shell exposes the bore and tracers. Z in the local frame follows the pipe.
      const [m,k]=plan.dims.shell
      const shell=new T.CylinderGeometry(1.52,1.52,len,m,k,true,0,pi)
      shell.rotateX(pi/2)
      const casing=new T.Mesh(shell,mat(paint))
      casing.position.z=len/2
      o.add(casing)
      wheel(len/2,1.21,len,view.runner.flow?0x148897:0x234856,o,48)
      for(let j=0;j<=n;j++){
        const z=len*j/n
        wheel(z,1.74,.3,steel,o)
        wheel(z+.15,1.65,.11,brass,o)
        boltRow(o,1.49,z+.2,16,.086)
      }
      if(view.runner.flow)for(let j=0;j<14;j++){
        const p=group(o)
        for(let i=-1;i<=1;i++)box([-1.25,i*.38,0],[.09,.083,.56],glow(0xbaffff),p)
        moves.push(t=>p.position.z=len*((j/14+t*view.runner.flow/(9*len))%1))
      }
      for(let j=1;j<n;j+=2){
        const [x,y]=at(j/n)
        box([x,y*.465,0],[1.7,y*.93,4],cement)
        box([x,.3,0],[2.4,.6,4.8],steel)
      }
    }
    pipe([-14,13,0],start,3)
    pipe(start,bend,5)
    pipe(bend,end,2)
    rod(end,tip,1.42,zinc,scene,48,.61)
    torus(end,1.41,.135,brass,scene,'x')
    torus(tip,.61,.12,brass,scene,'x','spindle')
    jet(tip,[25,2.2,0])
    torus([9,5.56,0],.93,.09,red)
    rod([9,3.6,0],[9,5.56,0],.14,zinc)
    repeat(6,a=>rod([9,5.56,0],[9+Math.cos(a)*.92,5.56+Math.sin(a)*.92,0],.046,red))
  }
  function turbine() {
    const y=view.design.pivots[0][2]
    const tip=view.design.extents.nozzle[0][0]
    const o=group(scene,0,y,0)
    moves.push(t=>o.rotation.z=-view.runner.omega*t)
    box([0,3.5,-3.5],[5,7,2.5],paint)
    box([0,.45,0],[8,.9,9],steel)
    wheel(0,4.32,1.05,dark,o)
    wheel(0,3.84,1.33,paint,o)
    wheel(0,2.76,1.45,steel,o)
    wheel(.75,1.85,.64,zinc,o)
    wheel(1.35,1.16,.72,dark,o)
    wheel(1.75,.82,.25,brass,o)
    torus([0,0,.62],3.91,.115,brass,o)
    torus([0,0,.75],2.85,.1,zinc,o,'z','shell')
    torus([0,0,1.82],.72,.09,zinc,o,'z','spindle')
    boltRow(o,3.48,.69,28,.115)
    boltRow(o,1.48,1.08,12,.135)
    repeat(14,a=>{
      const bucket=group(o)
      bucket.rotation.z=a
      box([4.34,0,0],[1.38,1.02,1.27],copper,bucket,[0,0,.28])
      for(const side of [-1,1]){
        const cup=group(bucket,4.94,0,side*.79)
        cup.rotation.x=.32*side
        cup.rotation.z=.33
        draw('cup',()=>new T.SphereGeometry(1,22,12,0,2*pi,pi/2,pi/2),
          [0,0,0],[.93,.72,.82],zinc,cup)
        torus([0,0,0],.86,.086,brass,cup,'y')
      }
      box([4.91,-.05,0],[1.84,.32,.16],ivory,bucket,[0,0,.34])
    })
    box([12,1,0],[4.4,2,3.5],cement)
    rod([9,2.3,0],[19,2.3,0],1.22,paint,scene,48)
    rod([tip,2.3,0],[9,2.3,0],.54,zinc,scene,48,1.26)
    for(const x of [9.1,10,13,16])rod([x,2.3,0],[x+.21,2.3,0],1.44,brass,scene,48)
    jet([tip,2.3,0],[.08,2.3,0])
    if(view.runner.flow)spray(ctx,[0,1.85,0],1.95,1.8,view.runner.flow*15)
  }
  function generator(){
    const y=view.design.pivots[0][2]
    const o=group(scene,0,y,0)
    moves.push(t=>o.rotation.y=view.runner.omega*t)
    const disc=(y,r,h,c,o)=>rod([0,y-h/2,0],[0,y+h/2,0],r,c,o,72)
    disc(1,7.4,2,steel)
    disc(2,6.9,.16,brass)
    disc(3,6.5,1.88,paint)
    disc(4.1,6.85,.3,zinc)
    disc(0,3.4,5.25,dark,o)
    disc(2.7,3.18,.28,zinc,o)
    disc(2.9,2.5,.25,paint,o)
    disc(3.2,1.14,.76,brass,o)
    disc(3.8,.82,.62,steel,o)
    torus([0,3.08,0],2.41,.13,dark,o,'y','spindle')
    torus([0,4.52,0],6.21,.31,steel,scene,'y')
    torus([0,9.41,0],6.46,.15,zinc,scene,'y','shell')
    repeat(12,(a,i)=>{
      const blade=group(o)
      blade.rotation.y=a
      box([3.42,0,0],[.35,5,1.43],i%2?red:paint,blade)
      box([1.85,3.09,0],[1.17,.14,.23],i===0?brass:dark,blade)
      rod([2.81,2.8,0],[2.81,3.02,0],.105,dark,blade,6)
    })
    repeat(18,(a,i)=>{
      const coil=group(scene)
      coil.rotation.y=a
      box([5.42,6.9,0],[1.31,5.41,1.09],steel,coil)
      box([5.42,9.6,0],[1.52,.3,1.32],dark,coil)
      for(let j=0;j<17;j++){
        const y=4.91+j*.267
        box([5.37,y,0],[1.87,.205,1.45],j%4?copper:brass,coil)
      }
      for(const x of [4.52,6.16])box([x,7,0],[.16,4.75,.142],dark,coil)
      rod([5.38,9.77,0],[5.38,10.11,0],.18,zinc,coil,6)
      const lit=i<Math.round(18*view.result.MW/19.123614)
      box([6.53,3,0],[.13,.33,1.51],lit?glow(0x67ffdb):dark,coil)
    })
    if(view.result.MW)lamp([0,11,0],view.result.MW*7,14,0x64ffeb)
  }
  if(outside)works()
  else {
    hall()
    ;({generator,turbine,penstock})[id]()
  }
  for(const {geo,mat,parent,ms} of batches.values()){
    const inst=new T.InstancedMesh(geo,mat,ms.length)
    ms.forEach((m,i)=>inst.setMatrixAt(i,m))
    inst.castShadow=!mat.isMeshBasicMaterial
    inst.receiveShadow=true
    parent.add(inst)
  }
  const hemi=new T.HemisphereLight(day?0xade0ff:0x6d9ffa,0x827767,day?1.25:.86)
  scene.add(hemi)
  const sun=new T.DirectionalLight(day?0xffc386:0xa5ceff,day?3.05:1.12)
  sun.position.set(-40,25,18)
  sun.castShadow=true
  const d=outside?36:19
  Object.assign(sun.shadow.camera,{left:-d,right:d,bottom:-d,top:d,near:1,far:125})
  sun.shadow.mapSize.setScalar(high?2048:1024)
  sun.shadow.normalBias=.043
  sun.shadow.bias=-.00025
  scene.add(sun)
  const rim=new T.DirectionalLight(0x99e5ff,day?1.25:1.1)
  rim.position.set(8,12,-22)
  scene.add(rim)
  const [eye,aim,fov]=cams[id]
  const camera=new T.PerspectiveCamera(fov,1,.2,550)
  function frame(aspect,yaw,pitch,mag){
    const offset=new T.Spherical().setFromVector3(V(...eye).sub(V(...aim)))
    offset.theta+=yaw
    offset.phi=T.MathUtils.clamp(offset.phi-pitch,.16,1.59)
    offset.radius/=mag
    camera.position.copy(V(...aim).add(V().setFromSpherical(offset)))
    camera.aspect=aspect
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(fov*pi/360)*Math.max(1,1.48/aspect)))
    camera.lookAt(...aim)
    camera.updateProjectionMatrix()
  }
  const tick=t=>{clock.value=t;for(const fn of moves)fn(t)}
  function dispose(){
    sun.shadow.dispose()
    grain.dispose()
    const resources=new Set()
    scene.traverse(m=>{
      if(m.geometry)resources.add(m.geometry)
      if(m.material)resources.add(m.material)
      if(m.isInstancedMesh)m.dispose()
    })
    for(const item of resources)item.dispose()
  }
  return {scene,camera,frame,tick,dispose,plan}
}
