import { unpack, decode, poseBuffer } from './wardrobe-skin.js';
import * as T from '../../public/vendor/three/three.module.min.js';

const data = JSON.parse(document.querySelector('#data').textContent);
const main = document.querySelector('main');
const renderer = new T.WebGLRenderer({antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
main.append(renderer.domElement);
const scene = new T.Scene(), camera = new T.OrthographicCamera(-1,1,1,-1,.01,10);
scene.add(new T.HemisphereLight(0xfff9f1,0xe6ecff,1.45));
for(const [x,y,z,p] of [[2,3,4,1.8],[-2,-3,3,2.1]]){
  const light=new T.DirectionalLight(0xfff9f2,p);
  light.position.set(x,y,z);
  scene.add(light);
}

function texture({size,pixels,light,dark,repeat}) {
  const a=new T.Color(light), b=new T.Color(dark), c=new T.Color();
  const rgba=new Uint8Array(size*size*4);
  unpack(pixels).forEach((v,i)=>{
    c.lerpColors(a,b,v/255).convertLinearToSRGB();
    rgba.set([Math.round(255*c.r),Math.round(255*c.g),Math.round(255*c.b),255],4*i);
  });
  const t=new T.DataTexture(rgba,size,size);
  t.colorSpace=T.SRGBColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;
  t.repeat.set(repeat,repeat);
  t.magFilter=T.LinearFilter;
  t.minFilter=T.LinearMipmapLinearFilter;
  t.generateMipmaps=true;
  t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  t.needsUpdate=true;
  return t;
}

const swatches=await Promise.all(data.swatches.map(decode));
const maps=swatches.map(texture);
const cloth=new T.MeshStandardMaterial({side:T.DoubleSide,map:maps[1],roughness:.89});
const body=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true});
function layer(p,frames,material) {
  const {pos,applyPose}=poseBuffer(p,frames);
  const g=new T.BufferGeometry();
  g.setIndex(new T.BufferAttribute(unpack(p.indices,Uint16Array),1));
  g.setAttribute('position',new T.BufferAttribute(pos,3));
  if(p.uv) g.setAttribute('uv',new T.Float32BufferAttribute(Float32Array.from(unpack(p.uv,Int16Array),x=>x/10000),2));
  if(p.rgb) {
    const colors=Float32Array.from(unpack(p.rgb),x=>x/255), color=new T.Color();
    for(let i=0;i<colors.length;i+=3) color.fromArray(colors,i).convertSRGBToLinear().toArray(colors,i);
    g.setAttribute('color',new T.BufferAttribute(colors,3));
  }
  const mesh=new T.Mesh(g,material);
  mesh.userData.pose=n=>{
    applyPose(n);
    g.attributes.position.needsUpdate=true;
    g.computeVertexNormals();
    g.computeBoundingSphere();
  };
  return mesh;
}

const models=await Promise.all(data.figures.map(async (f,i)=>{
  const frames=unpack(await decode(f.frames),Float32Array);
  const root=new T.Group();
  root.add(layer(await decode(f.body),frames,body),layer(await decode(f.tank),frames,cloth));
  root.position.z=i?-1.24:-1.16;
  scene.add(root);
  return root;
}));

let zoom=.53, angle=.2, pose=0, fabric=1;
function draw(){
  const w=main.clientWidth,h=main.clientHeight;
  if(!w || !h) return;
  renderer.setSize(w,h);
  camera.top=zoom*Math.max(1,1.48*h/w);
  camera.bottom=-camera.top;
  camera.right=camera.top*w/(2*h);
  camera.left=-camera.right;
  camera.up.set(0,0,1);
  camera.position.set(0,3,.14);
  camera.lookAt(0,0,0);
  camera.updateProjectionMatrix();
  renderer.setScissorTest(true);
  models.forEach((m,i)=>{
    models.forEach((other,j)=>other.visible=j===i);
    m.rotation.z=angle;
    renderer.setViewport(i*w/2,0,w/2,h);
    renderer.setScissor(i*w/2,0,w/2,h);
    renderer.render(scene,camera);
  });
}
function buttons(parent,labels,select) {
  const list=labels.map((label,i)=>{
    const b=document.createElement('button');
    b.textContent=label;
    b.onclick=()=>select(i);
    document.querySelector(parent).append(b);
    if(parent==='nav') {
      const dot=document.createElement('i');
      dot.style.background=swatches[i].dark;
      b.prepend(dot);
    }
    return b;
  });
  return n=>list.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
}
const fabrics=buttons('nav',swatches.map(s=>s.kind),i=>{
  fabric=i;
  cloth.map=maps[i];
  fabrics(i);
  draw();
});
const poses=buttons('footer',['Rest','65° raise','135° raise','Bend + twist'],i=>{
  pose=i;
  models.forEach(m=>m.children.forEach(c=>c.userData.pose(i)));
  poses(i);
  draw();
});
for(const [label,fn] of [['Turn',()=>angle+=Math.PI/2],['−',()=>zoom=Math.min(.95,zoom*1.2)],['+',()=>zoom=Math.max(.18,zoom/1.2)]]){
  const b=document.createElement('button');
  b.textContent=label;
  b.onclick=()=>{fn();draw()};
  document.querySelector('footer').append(b);
}
main.onpointerdown=e=>main.setPointerCapture(e.pointerId);
main.onpointermove=e=>{if(e.buttons){angle+=e.movementX*.012;draw()}};
main.onwheel=e=>{zoom=Math.max(.18,Math.min(.95,zoom+e.deltaY*.0005));draw()};
document.querySelector('#info').textContent='Drag to rotate　·　Scroll to inspect';
new ResizeObserver(draw).observe(main);
fabrics(fabric);
models.forEach(m=>m.children.forEach(c=>c.userData.pose(pose)));
poses(pose);
draw();
