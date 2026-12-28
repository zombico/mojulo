// Three serviceable lanterns supplement the fixed scenic lamps.
const receivers=`
uniform vec4 posts[3];
vec3 streetLight(vec3 rgb,vec3 P,vec3 N,bool wet,float grain){
 for(int i=0;i<3;i++){
  vec3 d=posts[i].xyz-P;
  float h=dot(d,d);
  if(h>9.||posts[i].w<.01)continue;
  float a=(1.-smoothstep(3.,9.,h))*posts[i].w;
  float diffuse=(.12+max(0.,dot(N,normalize(d))))/(.54+h);
  float glint=0.;
  if(wet&&N.y>.65){
   vec3 m=posts[i].xyz;m.y=2.*P.y-m.y;
   vec2 v=normalize(m.xz-cameraPosition.xz+vec2(.0001));
   vec2 delta=P.xz-cameraPosition.xz;
   float x=(dot(delta,vec2(v.y,-v.x))+.081*(grain-.5))/.096;
   float z=dot(delta,v)-distance(m.xz,cameraPosition.xz)*max(0.,cameraPosition.y-P.y)/max(.12,cameraPosition.y-m.y);
   glint=(.18+grain)*1.92/((1.+x*x)*(1.+z*z));
  }
  rgb+=a*vec3(1.,.455,.125)*(diffuse*(.26+.84*rgb)+glint);
 }
 return rgb;
}
`
export function posts(T,scene,lamps){
 const values=lamps.map(l=>new T.Vector4(l.x,l.y,l.z,1))
 const materials=new Set()
 scene.traverse(o=>{
  const m=o.material
  if(!o.isInstancedMesh||!m.isShaderMaterial||materials.has(m))return
  materials.add(m);m.uniforms.posts={value:values}
  const src=m.fragmentShader
  m.fragmentShader=receivers+src.replace('if(walkerOn<.5)return rgb;','rgb=streetLight(rgb,P,N,wet,grain);if(walkerOn<.5)return rgb;')
  if(!m.fragmentShader.includes('rgb=streetLight'))throw Error('Missing street receiver')
 })
 const c=document.createElement('canvas');c.width=c.height=96
 const ctx=c.getContext('2d'),gr=ctx.createRadialGradient(48,48,0,48,48,48)
 for(const [t,a] of [[0,.63],[.33,.24],[.62,.065],[1,0]])gr.addColorStop(t,'rgba(255,153,57,'+a+')')
 ctx.fillStyle=gr;ctx.fillRect(0,0,96,96)
 const map=new T.CanvasTexture(c)
 const all=lamps.map(l=>{
  const g=new T.Group();scene.add(g);g.position.set(l.x,l.y-.99,l.z)
  const pos=[],col=[]
  function add(geo,x,y,z,c){
   const a=geo.toNonIndexed();a.translate(x,y,z)
   const color=new T.Color(c)
   for(let j=0;j<a.attributes.position.count;j++){
    const n=a.attributes.normal
    const k=.51+.32*n.getY(j)+.16*n.getX(j)
    pos.push(a.attributes.position.getX(j),a.attributes.position.getY(j),a.attributes.position.getZ(j))
    col.push(color.r*k,color.g*k,color.b*k)
   }
   a.dispose();geo.dispose()
  }
  const box=(x,y,z,w,h,d,c)=>add(new T.BoxGeometry(w,h,d),x,y,z,c)
  const top=(y,r,b,h,c)=>add(new T.CylinderGeometry(r,b,h,4).rotateY(Math.PI/4),0,y,0,c)
  box(0,.09,0,.42,.18,.42,0x676579)
  box(0,.21,0,.32,.07,.32,0x898798)
  box(0,.47,0,.154,.48,.154,0x654239)
  box(0,.67,0,.21,.053,.21,0x9a602b)
  top(.724,.302,.16,.09,0x864228)
  box(0,.785,0,.479,.05,.479,0x382020)
  for(const x of [-.179,.179])for(const z of [-.179,.179])box(x,1,z,.034,.42,.034,0x432422)
  for(const y of [.838,.884,1.12,1.166])box(0,y,0,.36,.012,.36,0x6a3518)
  for(const a of [-.085,.085])for(const b of [-.174,.174]){
   box(a,1,b,.008,.405,.009,0x844324);box(b,1,a,.009,.405,.008,0x844324)
  }
  box(0,1.21,0,.47,.049,.47,0x7a3621)
  top(1.246,.396,.435,.038,0xa5763d)
  top(1.329,.102,.438,.147,0x364456)
  top(1.42,.079,.112,.06,0x915f31)
  add(new T.SphereGeometry(.049,12,9),0,1.494,0,0xa57839)
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geom.setAttribute('color',new T.Float32BufferAttribute(col,3))
  const frame=new T.Mesh(geom,new T.MeshBasicMaterial({vertexColors:true}))
  const paper=new T.Mesh(new T.BoxGeometry(.343,.4,.343),new T.MeshBasicMaterial())
  paper.position.y=1
  const glow=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  glow.position.y=1;glow.scale.setScalar(1.57)
  g.add(frame,paper,glow)
  return {frame,paper,glow}
 })
 function sync(t){
  lamps.forEach((l,i)=>{
   const {frame,paper,glow}=all[i],level=l.lit?1+.025*Math.sin(t*9+i):0
   values[i].w=level
   paper.material.color.setRGB(.044+2.7*level,.051+1.11*level,.076+.23*level)
   frame.material.color.setRGB(.48+.95*level,.56+.39*level,.81-.12*level)
   glow.visible=l.lit
  })
 }
 sync(0)
 return {sync}
}
