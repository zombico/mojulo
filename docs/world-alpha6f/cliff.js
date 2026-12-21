// Earth. Metres along the track and above platform. Continuous across tiles.
window.cut=(()=>{
 const beds=[
  {name:'Ironstone',rgb:[126,86,71],resistance:.93,rough:.66},
  {name:'Shale',rgb:[65,62,79],resistance:.22,rough:.89},
  {name:'Sandstone',rgb:[129,108,99],resistance:.76,rough:.81},
  {name:'Siltstone',rgb:[101,89,93],resistance:.51,rough:.73}
 ]
 const strata=[0,2,1,3,2,1,0,3,2,3,1,2,0,1,2,3,2,1,3,2]
 const edges=[-2,-.5,.16,.44,.84,1.53,1.71,1.84,2.13,2.82,3.1,3.24,4,4.19,4.54,5,5.4,5.67,6.12,6.9,9]
 const faults=[23.5,25,26.1,28.6,29.2,30.7,32,33.32,34.5,36.9,37.4,39.7,41.4].map((d,i)=>({id:'J'+(i+1),d,slope:.39*sin(i*3.7+1)}))
 const clamp=t=>max(0,min(1,t)),smooth=t=>clamp(t)**2*(3-2*clamp(t))
 function hash(i,j){
  let k=Math.imul(i,374761393)+Math.imul(j,668265263)|0
  k=Math.imul(k^k>>>13,1274126177)
  return ((k^k>>>16)>>>0)/4294967296
 }
 function noise(x,y){
  const i=floor(x),j=floor(y),u=smooth(x-i),v=smooth(y-j)
  return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v-.5
 }
 function field(d,y){
  const grit=noise(d*67,y*77),chip=noise(d*14,y*16),mass=noise(d*2,y*3)
  const z=y+.15*sin(d*.81)+.085*sin(d*1.41)+.08*mass+.035*chip+.012*grit
  const i=edges.findIndex(h=>h>z)-1,b=beds[strata[i]]
  const gap=min(z-edges[i],edges[i+1]-z)
  let dist=10,joint
  for(const f of faults){
   const t=abs(d-f.d-f.slope*(y-1.7)+.13*mass+.047*chip+.03*sin(i*8))
   if(t<dist){dist=t;joint=f.id}
  }
  const seam=min(gap,dist*.8),lip=smooth(seam/.083),wet=clamp(.55-2*y+.86*noise(d*3,y*.53)+.68*exp(-dist*4))
  const line=noise(d*3,z*34),grain=chip*.5+grit*.46+mass*.41+line*.37
  const relief=.18*(b.resistance-.54)+.074*mass+.059*noise(d*1.3,z*7)+.028*grain-.082*(1-lip)-.03*wet
  const light=(.56+.44*smooth(seam/.034))*(1+.45*grain-.31*wet)
  const lichen=clamp((noise(d*2.3,y*2.1)+chip*.5+grit*.31-.33)*6)*lip
  return {bed:b.name,joint,relief,wet,rgba:[...mix(tone(b.rgb,light),[134,131,85],lichen*.7),255*(b.rough-.53*wet)]}
 }
 const macro=(d,y)=>wall(d)-.12+.18*sin(d*1.7)+.28*noise(d,y*.7)-.055*y-.9*max(0,y-4.1+sin(d)*.52)**2-1.5*max(0,23.5-d,d-40.5)**2
 // Coarse and fine triangles use the same diagonal. Linear interpolation
 // reproduces every coarse facet exactly at zero displacement.
 function interp(x,y,w,h,get){
  const i=min(w-1,floor(x)),j=min(h-1,floor(y)),a=x-i,b=y-j
  return get(i,j)*(1-max(a,b))+get(i+1,j+1)*min(a,b)+(a>b?get(i+1,j):get(i,j+1))*abs(a-b)
 }
 function base(d,y){
  return interp((d-22)*4,(y+.25)*4,80,24,(i,j)=>macro(22+i/4,j/4-.25))
 }
 const face=(d,y)=>base(d,y)+field(d,y).relief
 const touch=(d,y)=>interp((d-22)*16,(y+.25)*16,320,96,(i,j)=>face(22+i/16,j/16-.25))
 const tex=(data,w,h)=>{
  const t=new T.DataTexture(data,w,h)
  t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true
  return t
 }
 function bake(d0){
  const W=129,H=193,a=new Uint8ClampedArray(W*H*4),n=new Uint8ClampedArray(a.length)
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   const d=d0+i/32,y=j/32-.25,p=field(d,y),k=(i+j*W)*4,r=1/32
   a.set(p.rgba,k)
   const normal=unit([2*r,face(d,y-r)-face(d,y+r),face(d+r,y)-face(d-r,y)])
   n.set([...normal.map(v=>127.5*(v+1)),255],k)
  }
  return [a,n].map(q=>tex(new Uint8Array(q.buffer),W,H))
 }
 function grid(d0,s){
  const p=[],uv=[],offset=[],ix=[],w=4*s,h=6*s
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
   const d=d0+i/s,y=j/s-.25,k=j*(w+1)+i
   p.push(base(d,y),y,-d);offset.push(s===4?0:field(d,y).relief)
   uv.push((128*i/w+.5)/129,(192*j/h+.5)/193)
   if(i<w&&j<h)ix.push(k,k+1,k+w+2,k,k+w+2,k+w+1)
  }
  const g=new T.BufferGeometry()
  for(const [name,data,size] of [['position',p,3],['uv',uv,2],['rise',offset,1]])g.setAttribute(name,new T.Float32BufferAttribute(data,size))
  g.setIndex(ix);g.computeBoundingSphere();g.boundingSphere.radius+=.3
  return g
 }
 // Sky holds the distant silhouette quiet. The GPU blends by world point
 // so that both sides of a tile boundary agree during a transition.
 function material([pigment,slope]){
  return new T.ShaderMaterial({side:T.DoubleSide,uniforms:{pigment:{value:pigment},slope:{value:slope},mode:{value:0}},
   vertexShader:`
   attribute float rise;
   uniform float mode;
   varying vec2 coord; varying vec3 point;
   void main(){
    coord=uv;point=position;
    float delta=abs(cameraPosition.z-position.z);
    float amount=mode==4.?1.-smoothstep(1.7,3.4,delta):1.;
    point.x+=rise*amount;
    gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
   }`,
   fragmentShader:`
   varying vec2 coord; varying vec3 point;
   uniform sampler2D pigment,slope; uniform float mode;
   float grain(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
   }
   float stone(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(grain(i),grain(i+vec2(1,0)),f.x),
     mix(grain(i+vec2(0,1)),grain(i+1.),f.x),f.y)-.5;
   }
   void main(){
    vec2 st=vec2(-point.z,point.y);
    float small=1.-smoothstep(.002,.011,fwidth(st.x)+fwidth(st.y));
    float fleck=0.;
    vec2 uv=coord;
    if(small>0.){
     float grit=stone(st*258.);
     float crackle=stone(st*74.)+.5*grit;
     uv+=small*vec2(crackle,stone(st*97.))*vec2(.004,.002);
     fleck=small*(.36*grit+.31*crackle+.21*stone(st*vec2(32.,164.)+crackle));
    }
    vec4 c=texture2D(pigment,uv);
    vec3 view=normalize(cameraPosition-point);
    float range=distance(cameraPosition,point);
    float strength=mode==1.?0.:mode==4.?1.-smoothstep(8.,18.,range):1.;
    vec3 light=normalize(vec3(.47,.82,.34));
    float gain=.79;
    if(strength>0.){
     vec3 n=normalize(texture2D(slope,uv).rgb*2.-1.);
     float gloss=pow(max(0.,dot(n,normalize(light+view))),18.)*(1.-c.a);
     gain=mix(gain,.44+.75*max(0.,dot(n,light))+.65*gloss,strength);
    }
    vec3 col=c.rgb*gain*(1.+fleck)*vec3(.66,.67,.85)+vec3(.025,.034,.075);
    gl_FragColor=vec4(mix(col,vec3(.31,.29,.41),smoothstep(6.,48.,range)*.48),1.);
   }`})
 }
 const tiles=[],stats={builds:0,reuses:0},start=performance.now()
 for(let d=22;d<42;d+=4){
  const maps=bake(d),low=grid(d,4),mesh=new T.Mesh(low,material(maps))
  scene.add(mesh);tiles.push({d,mesh,low,maps})
 }
 const bakeMs=performance.now()-start
 let mode='E'
 // Set back the old foreground spruces that pierce the new face.
 const verts=scene.children.find(m=>m.geometry?.attributes.pigment).geometry.attributes.position
 const trees=cutTrees.map(([a,b])=>[a,verts.array.slice(a,b)])
 let setback=false
 function select(eye){
  if(setback!==(mode!=='A')){
   setback=!setback
   for(const [a,v] of trees)for(let k=0;k<v.length;k+=3)verts.array[a+k]=v[k]-(setback?2.2:0)
   verts.needsUpdate=true
  }
  for(const t of tiles){
   const far=max(0,abs(t.d+2-eye[1])-2)
   const high=mode==='D'||mode==='E'&&far<3.4
   if(high&&!t.high){t.high=grid(t.d,16);stats.builds++}
   else if(high)stats.reuses++
   t.mesh.geometry=high?t.high:t.low
   t.mesh.visible=mode!=='A'
   t.mesh.material.uniforms.mode.value='ABCDE'.indexOf(mode)
  }
 }
 const bytes=g=>g?g.index.array.byteLength+Object.values(g.attributes).reduce((s,a)=>s+a.array.byteLength,0):0
 function report(){
  return {bakeMs,...stats,geometryBytes:tiles.reduce((a,t)=>a+bytes(t.low)+bytes(t.high),0),
   mapBytes:tiles.reduce((a,t)=>a+t.maps.reduce((s,m)=>s+m.image.data.byteLength,0),0),
   levels:tiles.map(t=>!t.mesh.visible?'-':t.mesh.geometry===t.high?'H':'L').join('')}
 }
 return {beds,edges,strata,faults,field,touch,tiles,select,report,set:m=>{mode=m},resize:w=>renderer.setSize(w,w*2/3),renderer}
})()
