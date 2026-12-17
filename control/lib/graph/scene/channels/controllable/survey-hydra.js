// Decorative shell and sensor states. The simulated body keeps its original bounds.
export function hydraFleet(T,meshes,type){
 if(!['gnat','kite','crawler','wasp'].includes(type))return
 const root=meshes[0],V=(...p)=>new T.Vector3(...p),pi=Math.PI
 const shell=0xedead9,ruby=0x2164da,ink=0x161c26,gun=0x424854,rim=0x9a9ca1,hot=0xffb52d,foil=0xd68742
 const current=new Map()
 let parent=root,pod=0
 function add(g,col,p,rotation,lit=false){
  const k=pod+':'+lit
  if(!current.has(k))current.set(k,{P:[],N:[],C:[],lit,pod})
  const {P,N,C}=current.get(k),c=new T.Color(col)
  if(rotation)g.applyQuaternion(rotation)
  g.translate(...p)
  const a=g.attributes.position,n=g.attributes.normal
  for(let i=0;i<(g.index?.count||a.count);i++){
   const j=g.index?g.index.getX(i):i
   P.push(a.getX(j),a.getY(j),a.getZ(j));N.push(n.getX(j),n.getY(j),n.getZ(j));C.push(c.r,c.g,c.b)
  }
  g.dispose()
 }
 function flush(){
  for(const {P,N,C,lit,pod} of current.values()){
   const geo=new T.BufferGeometry()
   for(const [name,buf] of [['position',P],['normal',N],['color',C]])geo.setAttribute(name,new T.Float32BufferAttribute(buf,3))
   const mat=lit?new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}):new T.MeshStandardMaterial({vertexColors:true,roughness:.54,metalness:.28,emissive:0x111219})
   const m=new T.Mesh(geo,mat);m.castShadow=m.receiveShadow=!lit;m.userData.pod=pod;m.userData.luminous=lit;m.raycast=()=>{};parent.add(m)
  }
  current.clear()
 }
 function hide(m){const off=v=>{const c=v.clone();c.visible=false;return c};m.material=Array.isArray(m.material)?m.material.map(off):off(m.material)}
 const box=(c,p,d)=>add(new T.BoxGeometry(...d),c,p)
 function hull(c,points,z,h,b=.075){
  const f=new T.Shape(points.map(p=>new T.Vector2(...p)))
  add(new T.ExtrudeGeometry(f,{depth:h,bevelSize:b,bevelThickness:b,bevelSegments:1}),c,[0,0,z])
 }
 function link(c,a,b,r,R=r,n=8,lit=false){
  const d=V(...b).sub(V(...a))
  add(new T.CylinderGeometry(R,r,d.length(),n),c,V(...b).lerp(V(...a),.5).toArray(),new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),lit)
 }
 function disc(c,x,y,z,r,len,lit=false){link(c,[x,y,z],[x,y+len,z],r,r,10,lit)}
 function eye(x,y,z,r){
  disc(ink,x,y,z,r,.25);disc(rim,x,y+.25,z,r*.78,.06);disc(ink,x,y+.31,z,r*.65,.09)
  disc(hot,x,y+.4,z,r*.42,.04,true);disc(0xffe1a1,x,y+.44,z,r*.19,.02,true)
 }
 function cell(x,y,z,r,L){
  const p=(u,v)=>[x+u*r,y+v*L]
  hull(ruby,[p(-.78,-.5),p(.78,-.5),p(1,-.22),p(.74,.43),p(0,.51),p(-.75,.43),p(-1,-.22)],z-.75*r,1.25*r)
  hull(shell,[p(-.76,-.47),p(.76,-.47),p(.9,-.18),p(.64,.36),p(0,.44),p(-.64,.36),p(-.9,-.18)],z+.35*r,.49*r)
  box(ruby,[x,y,z+.84*r+.08],[.27*r,L*.77,.032])
  // Raised aft radiator cowl and recessed copper slats.
  const side=Math.sign(x)||1
  hull(shell,[p(-.68,-.46),p(.68,-.46),p(.78,-.21),p(.53,-.09),p(-.64,-.09)],z+.78*r,.44*r,.045)
  box(ink,[x+side*r*.79,y-L*.29,z+.76*r],[.12,.34*L,.67*r])
  for(let i=-1;i<=1;i++)box(foil,[x+side*(r*.79+.07),y-L*(.29+.078*i),z+.76*r],[.034,.034*L,.51*r])
  for(let s of [-1,1]){
   const Y=y+s*.45*L
   disc(gun,x,Y,z,r*.8,s*.24);disc(rim,x,Y+s*.24,z,r*.71,s*.05);disc(ink,x,Y+s*.29,z,r*.6,s*.05)
   disc(gun,x,Y+s*.34,z,r*.31,s*.018)
  }
 }
 if(type==='gnat'){
  for(const s of [-1,1]){
   pod=s;cell(4.52*s,-1.48,2.39,1.03,3.85)
   pod=0
   hull(shell,[[1.28,.65],[1.64,-1.62],[2.1,-1.45],[2.29,.33]].map(([x,y])=>[s*x,y]),2.61,.33)
   box(gun,[s*.91,3.12,2.33],[.52,.9,1.03])
   eye(s*.98,3.49,2.39,.36)
  }
  box(ink,[0,3.3,2.84],[1.68,.69,.22])
  flush();return
 }
 hide(root)
 if(type==='wasp'){
  for(const s of [-1,1]){
   const mirror=a=>a.map(([x,y])=>[x*s,y])
   hull(ruby,mirror([[.45,1.09],[3.52,-2.04],[3.24,-2.62],[.45,-1.64]]),.79,.23)
   hull(shell,mirror([[.63,.99],[3.15,-1.36],[2.92,-1.69],[.62,-.86]]),1.08,.12,.05)
   cell(2.79*s,-1.88,1.15,.52,2.32)
  }
  hull(ink,[[-.38,3.03],[-.92,-1],[-.52,-2.47],[.52,-2.47],[.92,-1],[.38,3.03]],.6,.61)
  hull(shell,[[-.29,2.74],[-.83,-.62],[-.35,-2],[.35,-2],[.83,-.62],[.29,2.74]],1.22,.36)
  hull(ruby,[[-.11,1.89],[-.32,-1.26],[.32,-1.26],[.11,1.89]],1.63,.12,.04)
  eye(0,2.92,1.06,.49)
 }else if(type==='kite'){
  for(const s of [-1,1]){
   link(gun,[.6*s,0,1.74],[3.03*s,-.4,2.1],.36)
   cell(3.03*s,-.4,2.12,.85,3.32)
   link(shell,[s*2.28,-.55,1.29],[s*2.28,-.55,4.32],.39,.52,6)
   link(ruby,[s*2.28,-.55,3.91],[s*2.28,-.55,4.4],.53,.55,6)
   for(let i=0;i<3;i++)box(ink,[s*2.28,-.08,2.96+i*.2],[.54,.11,.095])
  }
  link(ruby,[0,0,.83],[0,0,2.71],1.04,1.62)
  link(shell,[0,0,2.62],[0,0,3.18],1.68,1.29)
  link(gun,[0,0,3.18],[0,0,3.44],.96,.85)
  link(ink,[0,.28,.25],[0,.28,1.65],.58,.99)
  for(let s of [-1,1]){
   link(gun,[2.28*s,-.55,1.63],[2.28*s,-.55,.34],.44,.57)
   link(rim,[2.28*s,-.55,.36],[2.28*s,-.55,.19],.6,.61)
   link(ink,[2.28*s,-.55,.19],[2.28*s,-.55,.15],.44,.44)
  }
  eye(0,1.33,2.12,.69);eye(0,.91,.94,.34)
 }else if(type==='crawler'){
  link(gun,[0,-3.89,2.52],[0,3.2,2.52],1.11,1.46)
  for(let s of [-1,1]){
   for(let i=0;i<3;i++){
    let y=2.2-i*2.32
    hull(i===1?ruby:shell,[[.12,1.15],[1.52,.93],[1.96,.34],[1.82,-1.17],[.12,-.81]].map(([x,v])=>[s*x,y+v]),3.1,.94-i*.13,.12)
   }
   eye(s*.82,3.18,2.47,.36)
  }
  hull(gun,[[-1.27,3.12],[-.72,3.8],[.72,3.8],[1.27,3.12]],3.24,.21)
  for(let i=-1;i<=1;i++)box(ink,[0,i*.37+.25,3.98],[1.44,.18,.07])
  eye(0,3.17,2.6,.79)
  cell(0,-3.48,2.59,.96,2.23)
  flush()
  for(let i=0;i<6;i++){
   parent=meshes[i+1];hide(parent)
   const s=i%2?1:-1,k=i>>1
   const a=[s*[1.55,1.75,1.55][k],[1.5,.375,-.75][k],2.625],b=[s*[3.63,4.25,3.63][k],[3.37,.5,-2.5][k],4.55],c=[s*[5.38,6.25,5.25][k],[4.88,.62,-4.13][k],.31]
   link(gun,a,b,.44,.37);link(ink,b,c,.32,.2)
   link(shell,b,V(...b).lerp(V(...c),.55).toArray(),.47,.34,6)
   link(ruby,b,V(...b).lerp(V(...c),.2).toArray(),.53,.49)
   add(new T.DodecahedronGeometry(.59),gun,b)
   link(ink,c,[c[0],c[1],0],.34,.54)
   flush()
  }
 }
 flush()
}

export function buildHydraDrone(THREE, root) {
  if (!root) return
  const hideShell = material => {
    const hidden = material.clone()
    hidden.visible = false
    return hidden
  }
  root.material = Array.isArray(root.material) ? root.material.map(hideShell) : hideShell(root.material)
  const mesh = (geometry, material, x, y, z) => {
    const part = new THREE.Mesh(geometry, material)
    part.position.set(x,y,z)
    part.castShadow = true
    part.receiveShadow = true
    part.raycast = () => {}
    root.add(part)
    return part
  }
  const material = (color, roughness, metalness = 0.25) =>
    new THREE.MeshStandardMaterial({color, roughness, metalness})
  const ceramic = material(0xeee4d0, 0.64)
  const graphite = material(0x2164da, 0.48)
  const steel = material(0x87939b, 0.42, 0.55)
  const black = material(0x11191e, 0.78)
  const lens = new THREE.MeshBasicMaterial({color:0xffb52d, toneMapped:false})
  const drive = new THREE.MeshBasicMaterial({color:0x70ccea, toneMapped:false})
  const box = (w,d,h,mat,x,y,z) => mesh(new THREE.BoxGeometry(w,d,h),mat,x,y,z)
  const shell = (outline, depth, mat, x,y,z, bevel = 0.22) => {
    const shape = new THREE.Shape()
    outline.forEach(([px,py],i)=> i ? shape.lineTo(px,py) : shape.moveTo(px,py))
    shape.closePath()
    const geo = new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,steps:1})
    return mesh(geo,mat,x,y,z)
  }
  shell([[-1.72,-2.8],[1.72,-2.8],[2.08,-1.1],[1.62,2.25],[0.86,3.32],[-0.86,3.32],[-1.62,2.25],[-2.08,-1.1]],1.04,graphite,0,0,1.75)
  shell([[-1.29,-1.7],[1.29,-1.7],[1.48,0.55],[0.81,2.37],[-0.81,2.37],[-1.48,0.55]],0.47,ceramic,0,0,2.97)
  const nose = box(1.75,0.67,0.65,black,0,3.30,2.37)
  const sensor = box(1.13,0.19,0.16,lens,0,3.67,2.38)
  box(0.18,0.22,0.28,lens,-0.68,3.64,2.37)
  box(0.18,0.22,0.28,lens,0.68,3.64,2.37)
  const lamps = []
  root.userData.hydra = { sensor, nose, lamps }
  nose.material = black.clone()
  for (const side of [-1,1]) {
    box(0.21,4.22,0.025,graphite,side*0.22,0.33,3.672)
    const pair = outline => outline.map(([x,y])=>[x*side,y])
    shell(pair([[1.6,0.7],[3.2,1.12],[4.83,-1.08],[4.15,-1.9],[2.55,-1.38]]),0.32,steel,0,0,2.04,0.13)
    const firstPodPart = root.children.length
    shell(pair([[-0.73,-1.36],[0.58,-1.35],[1.02,-0.42],[0.73,0.92],[-0.32,1.55],[-0.8,0.52]]),0.95,graphite,side*4.52,-1.48,1.59)
    shell(pair([[-0.56,-1.05],[0.46,-1.04],[0.68,-0.22],[0.52,0.64],[-0.34,1.15],[-0.6,0.28]]),0.33,ceramic,side*4.52,-1.48,2.76,0.13)
    const nozzle = mesh(new THREE.CylinderGeometry(0.55,0.44,0.55,8),black,side*4.52,-1.78,1.24)
    nozzle.rotation.x = Math.PI/2
    const glow = mesh(new THREE.CylinderGeometry(0.36,0.34,0.035,8),drive,side*4.52,-1.78,0.95)
    glow.rotation.x = Math.PI/2
    box(0.18,1.84,0.18,black,side*4.90,-1.33,3.11).rotation.z = -side*0.16
    box(0.18,2.06,0.035,graphite,side*4.52,-1.48,3.235)
    for (const part of root.children.slice(firstPodPart)) part.userData.pod = side
    lamps.push(glow)
    glow.userData.luminous = true
    box(0.26,1.75,0.22,steel,side*1.06,-2.37,2.98)
    box(0.13,0.13,0.32,steel,side*1.03,-2.69,3.69).rotation.x = -0.33
  }
  for (const part of root.children) if (part.material === lens) part.userData.luminous = true
}

export function trackHydra(world,bodies) {
  const clamp=x=>Math.max(0,Math.min(1,x))
    for (const e of world.entities) {
      if (e.body?.figure !== 'unit-gnat' || e.dormant || e.gone || e.downed) continue
      const root = bodies[e.id]?.userData.rigFig?.boneMeshes[0]
      const shell = root?.userData.hydra
      if (!shell) continue
      const shot = e.lastShot
      const heat = shot ? clamp(1 - (world.time - shot.t) / .15) : 0
      const cue = e.aiFire ? clamp(1 - (e.weapon?.cooldownT || 0) / .14) : clamp(1 - ((e.rule.burst ?? 1.1) + (e.rule.pause ?? .9) - (e.aiClock || 0) % ((e.rule.burst ?? 1.1) + (e.rule.pause ?? .9))) / .19)
      shell.sensor.scale.x = 1 - .69 * cue
      shell.sensor.material.color.setRGB(1, .46 + cue * .29 + heat * .24, .026 + heat * .55)
      shell.nose.material.emissive.setRGB(heat * .94, heat * .56, heat * .09)
      for (const lamp of shell.lamps) lamp.scale.setScalar(1 + heat * .6)
    }
}
