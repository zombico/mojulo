// Scene coordinates are right, up, back. The controller uses forward, left, up.
const $=id=>document.getElementById(id), canvas=$('view');
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
const scene=new T.Scene(), camera=new T.PerspectiveCamera(46,1,.045,160);
const pi=Math.PI, tau=pi*2, sin=Math.sin, cos=Math.cos, clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
const vec=(...a)=>new T.Vector3(...a);
let seed=18375;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const pick=a=>a[Math.floor(random()*a.length)];
function group(parent,x=0,y=0,z=0){
 const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
}
const mats=new Map(),geos=new Map();
function material(color){
 if(color.isMaterial)return color;
 if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.84,side:T.DoubleSide}));
 return mats.get(color);
}
const unlit=c=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide});
const gold=0xd0a153, brass=0x86522c, wood=0x4c2423, black=0x111621, red=0xa02e1c;
function mesh(parent,geometry,m,x,y,z) {
 const o=new T.Mesh(geometry,material(m));o.position.set(x,y,z);parent.add(o);return o;
}
function geo(key,f){if(!geos.has(key))geos.set(key,f());return geos.get(key)}
function box(p,c,x,y,z,w,h,d){
 const o=mesh(p,geo('box',()=>new T.BoxGeometry()),c,x,y,z);o.scale.set(w,h,d);return o;
}
function tube(p,c,x,y,z,top,bottom,h,n=12){
 return mesh(p,geo([top,bottom,h,n].join(),()=>new T.CylinderGeometry(top,bottom,h,n)),c,x,y,z);
}
function oval(p,c,x,y,z,w,h,d,n=1){
 const o=mesh(p,geo('oval'+n,()=>new T.IcosahedronGeometry(1,n)),c,x,y,z);o.scale.set(w,h,d);return o;
}
const up=vec(0,1,0);
function beam(p,c,a,b,r,s=r,n=8){
 const d=vec(...b).sub(vec(...a)), m=vec(...a).addScaledVector(d,.5);
 const o=tube(p,c,m.x,m.y,m.z,s,r,d.length(),n);
 o.quaternion.setFromUnitVectors(up,d.normalize());return o;
}
// Bake the static parts into vertex-coloured meshes in their parent's space.
const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
function batch(g){
 const positions=[], normals=[], colors=[], v=vec(), normal=new T.Matrix3();
 g.updateWorldMatrix(true,true);
 const inv=g.matrixWorld.clone().invert();
 const remove=[];
 g.traverse(o=>{
   if(!o.isMesh||!o.material.isMeshStandardMaterial)return;
   const m=inv.clone().multiply(o.matrixWorld), a=o.geometry.attributes, idx=o.geometry.index;
   normal.getNormalMatrix(m);
   const c=o.material.color;
   for(let i=0;i<(idx?idx.count:a.position.count);i++){
     const j=idx?idx.getX(i):i;
     v.fromBufferAttribute(a.position,j).applyMatrix4(m);positions.push(v.x,v.y,v.z);
     v.fromBufferAttribute(a.normal,j).applyMatrix3(normal).normalize();normals.push(v.x,v.y,v.z);colors.push(c.r,c.g,c.b);
   }
   remove.push(o);
 });
 remove.forEach(o=>o.removeFromParent());
 const b=new T.BufferGeometry();
 for(const [k,a] of Object.entries({position:positions,normal:normals,color:colors}))b.setAttribute(k,new T.Float32BufferAttribute(a,3));
 return mesh(g,b,paint,0,0,0);
}
function flatGeo(p,verts,colors,lit=false){
 const b=new T.BufferGeometry();
 b.setAttribute('position',new T.Float32BufferAttribute(verts,3));b.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 if(lit)b.computeVertexNormals();
 return mesh(p,b,lit?paint:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),0,0,0);
}
function triangle(v,c,a,b,d,tint){
 v.push(...a,...b,...d);const col=new T.Color(tint);for(let j=0;j<3;j++)c.push(col.r,col.g,col.b);
}
function texture(draw,n=128) {
 const el=document.createElement('canvas');el.width=el.height=n;
 draw(el.getContext('2d'),n);const m=new T.CanvasTexture(el);m.colorSpace=T.SRGBColorSpace;return m;
}
const halo=texture((q,n)=>{
 const g=q.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);
 for(const [s,a] of [[0,1],[.16,.62],[.42,.21],[.76,.05],[1,0]])g.addColorStop(s,'rgba(255,255,255,'+a+')');
 q.fillStyle=g;q.fillRect(0,0,n,n);
});
function glow(p,x,y,z,c,r,a=1){
 const o=new T.Sprite(new T.SpriteMaterial({map:halo,color:c,opacity:a,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
 o.position.set(x,y,z);o.scale.setScalar(r);p.add(o);return o;
}
function pool(p,c,x,y,z,w,d,a,add=false){
 const o=mesh(p,geo('floor',()=>new T.PlaneGeometry()),new T.MeshBasicMaterial({map:halo,color:c,opacity:a,transparent:true,depthWrite:false,
 blending:add?T.AdditiveBlending:T.NormalBlending}),x,y,z);o.rotation.x=-pi/2;o.scale.set(w,d,1);return o;
}
