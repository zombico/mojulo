import {topCoordinates,finishAthletic} from './athletic-trim.js';
import { seamCoordinates,finishSeams } from './garment-seams.js';
import { finishTee, trimCoordinates } from './tee-trim.js';
import { printUV } from './wardrobe-layers.js';
import { unpack, decode, poseBuffer, decodeLayer } from './wardrobe-skin.js';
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
const navy=swatches.length;
swatches.push({kind:'navy',dark:'#34405a'});

const body=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true});
function layer(p,frames,material,anchors,folds,trim,seams,hideLoops,legs,athletic) {
  const coords=seams && seamCoordinates(p,seams,anchors[1]);
  const {pos,applyPose,relief,yoke}=poseBuffer(p,frames,folds,legs && {...legs,coords});
  const g=new T.BufferGeometry();
  g.setIndex(new T.BufferAttribute(p.indices,1));
  g.setAttribute('position',new T.BufferAttribute(pos,3));
  if(p.panels.length) {
    if(folds || legs || p.panels.includes(3)) {
      const tint=new Float32Array(p.panels.length*3).fill(1);
      p.panels.forEach((panel,i)=>{if(panel===3) tint.fill(1.55,i*3,i*3+3)});
      g.setAttribute('color',new T.BufferAttribute(tint,3));
      material.vertexColors=true;
    }
    const uv=new Float32Array(p.panels.length*2);
    const rig={joints:{hipR:{at:anchors[0]},shoulderR:{at:anchors[1]}}};
    p.panels.forEach((panel,i)=>{
      const j=3*i;
      uv.set(printUV([p.xyz[j]/10000,p.xyz[j+1]/10000,p.xyz[j+2]/10000],rig,panel),2*i);
    });
    g.setAttribute('uv',new T.BufferAttribute(uv,2));
  }
  const edges=trim && trimCoordinates(p,trim);
  if(edges) {
    g.setAttribute('edgeData',new T.BufferAttribute(edges.coords,4));
    finishTee(material,new T.Color(athletic?0x273247:swatches[1].dark));
  }
  if(seams) {
    if(yoke) g.setAttribute('yokeData',new T.BufferAttribute(yoke,3));
    g.setAttribute('seamData',new T.BufferAttribute(coords,4));
    if(hideLoops && seams.tailoring) g.setDrawRange(0,p.indices.length-seams.tailoring.loopIndices);
    finishSeams(material,!!trim,hideLoops?null:seams.tailoring,seams.band,!!yoke);
  }
  const binding=athletic && topCoordinates(p,athletic);
  if(athletic) {
    g.setAttribute('activeData',new T.BufferAttribute(binding.coords,4));
    finishAthletic(material,athletic.kind);
  }
  if(p.rgb.length) {
    const colors=Float32Array.from(p.rgb,x=>x/255), color=new T.Color();
    for(let i=0;i<colors.length;i+=3) color.fromArray(colors,i).convertSRGBToLinear().toArray(colors,i);
    g.setAttribute('color',new T.BufferAttribute(colors,3));
  }
  const mesh=new T.Mesh(g,material);
  // Track the moving joint from both sides of its ring for close-ups.
  const landmarks=legs && [
    [legs.knee[2],.009],[legs.ankle[2]+.08,.038]
  ].map(([z,w])=>Array.from(p.panels.keys()).filter(i=>p.panels[i]===2 &&
    p.xyz[3*i]>0 && Math.abs(p.xyz[3*i+2]/10000-z)<w));
  mesh.userData.pose=n=>{
    applyPose(n,legs?.cut);
    binding?.bind(pos);
    if(yoke) g.attributes.yokeData.needsUpdate=true;
    if(landmarks) mesh.userData.centres=landmarks.map(indices=>{
      const centre=new T.Vector3();
      for(const i of indices) centre.add(new T.Vector3().fromArray(pos,3*i));
      return centre.divideScalar(indices.length||1);
    });
    if(edges) { edges.refit(pos); g.attributes.edgeData.needsUpdate=true; }
    g.attributes.position.needsUpdate=true;
    if(relief) {
      // Darken recesses between raised folds using the neighbouring cloth.
      const color=g.attributes.color;
      const shade=new Float32Array(relief.length);
      for(let k=0;k<p.indices.length;k+=3) for(let j=0;j<3;j++) {
        const a=p.indices[k+j], b=p.indices[k+(j+1)%3];
        if(legs ? p.panels[a]!==2 || p.panels[b]!==2 : p.panels[a] || p.panels[b]) continue;
        shade[a]=Math.max(shade[a],relief[b]-relief[a]);
        shade[b]=Math.max(shade[b],relief[a]-relief[b]);
      }
      shade.forEach((v,i)=>{
        if(legs ? p.panels[i]!==2 : p.panels[i]) return;
        const t=1-Math.min(.28,8*v/(folds?.span??.19));
        color.setXYZ(i,t,t,t);
      });
      color.needsUpdate=true;
    }
    g.computeVertexNormals();
    g.computeBoundingSphere();
  };
  return mesh;
}

if(data.tops) for(const f of data.figures.slice(1)) f.layers={...data.figures[0].layers,...f.layers};
const comparing=!!data.figures[0].before;
const figures=comparing ? data.figures.flatMap(f=>[{...f,layers:f.before===true?f.layers:{...f.layers,...f.before},hideLoops:data.trousers&&!data.seat,seams:data.tension||data.trousers?(f.beforeSeams??f.seams):null,trim:data.tension||data.seams?f.trim:null,folds:data.trim?f.folds:null},f]) : data.figures;
const models=await Promise.all(figures.map(async (f,i)=>{
  const frames=unpack(await decode(f.frames),Float32Array);
  const root=new T.Group();
  for(const [key,value] of Object.entries(f.layers)) {
    const base=key==='body', style=data.tops ? navy : key==='bottom' ? (f.name==='skirt'?2:navy) :
      key==='top' && (f.layers.outer || f.name==='skirt') ? 0 : f.name==='dress'?2 : key==='outer'?3:1;
    const material=base ? body : new T.MeshStandardMaterial({
      side:T.DoubleSide, roughness:.89, color:style===navy?0x34405a:0xffffff, map:maps[style]??null,
    });
    const legs=key==='bottom' && f.legs && (!comparing || data.legs && (data.yoke || i%2)) ?
      { ...f.legs,band:data.activewear && (data.tops || i%2) ? f.seams.bottom.band : null,paths:f.seams.bottom.paths,poses:f.folds.poses,cut:data.activewear?'leggings':'tapered'} : null;
    const piece=layer(await decodeLayer(value,4),frames,material,f.anchors,key===f.folds?.layer?f.folds:null,key==='top'?f.trim:null,f.seams?.[key],f.hideLoops,legs,key==='top'?f.athletic:null);
    piece.userData.legs=legs;
    piece.userData.pose(0);
    piece.name=key;
    piece.userData.fabric=style;
    root.add(piece);
  }
  root.position.z=data.tailored ? (['skirt','dress'].includes(f.name)?-.82:-.87) : i?-1.24:-1.16;
  scene.add(root);
  return root;
}));

let focus=1.32,viewIndex=0;
let zoom=data.trim ? .26 : data.tension ? .325 : comparing ? .265 : data.tailored ? .95 : .53, angle=.2, pose=data.clearance?2:0, active=0, target='top';
function visibleModels() {
  if(comparing) return models.slice(active*2,active*2+2);
  return data.tailored?[models[active]]:models;
}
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
  for(let i=0;i<2;i++){
    const m=comparing ? models[active*2+i] : models[data.tailored?active:i];
    models.forEach(other=>other.visible=other===m);
    m.rotation.z=angle+(data.tailored&&!comparing?i*Math.PI:0);
    if(data.tailored) {
      const waist=['dress','skirt'].includes(data.figures[active].name) ? .82 : .87;
      m.position.z=-waist-Math.max(0,.95-zoom)*.68;
      if(data.tops) m.position.z=-focus;
      else if(data.seams) m.position.z=-focus;
      else if(data.trim) m.position.z=-waist-Math.max(0,.95-zoom)*.63;
      else if(data.tension) m.position.z=-waist-Math.max(0,.95-zoom)*.47;
      else if(comparing) m.position.z=-waist-Math.max(0,.95-zoom)*.74;
    }
    if(data.legs && !data.yoke) {
      m.position.x=0;
      if((viewIndex===1 || viewIndex===2) && (pose===1 || pose===2)) {
        const c=models[1].getObjectByName('bottom').userData.centres[viewIndex-1];
        m.position.x=c.y*Math.sin(angle)-c.x*Math.cos(angle);
        m.position.z=-c.z;
      }
    }
    renderer.setViewport(i*w/2,0,w/2,h);
    renderer.setScissor(i*w/2,0,w/2,h);
    renderer.render(scene,camera);
  }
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
  for(const m of visibleModels()) {
    const piece=m.getObjectByName(target);
    piece.material.color.set(i===navy?0x34405a:0xffffff);
    piece.material.userData.binding?.set(data.tops && i===navy?0x273247:swatches[i].dark);
    piece.material.map=maps[i]??null;
    piece.material.needsUpdate=true;
    piece.userData.fabric=i;
  }
  fabrics(i);
  draw();
});
function selectOutfit(i) {
  active=i;
  if(outfits) outfits(i);
  const selector='section[aria-label="Panel"]';
  document.querySelector(selector).replaceChildren();
  const f=data.figures[i];
  const keys=Object.keys(f.layers).filter(k=>k!=='body');
  const labels={top:data.tops?'Top':f.name==='dress'?'Dress':f.name==='skirt'?'Blouse':data.tailored?'Shirt':'Tank',
    outer:'Jacket',bottom:data.tops?'Leggings':f.name==='skirt'?'Skirt':'Trousers',waistcoat:'Waistcoat'};
  const select=j=>{
    target=keys[j];
    mark(j);
    fabrics(visibleModels()[0].getObjectByName(target).userData.fabric);
    draw();
  };
  const mark=buttons(selector,keys.map(k=>labels[k]),select);
  const primary=data.trousers?'bottom':keys.includes('outer')?'outer':f.name==='skirt'&&!comparing?'bottom':'top';
  select(Math.max(0,keys.indexOf(primary)));
}
const outfits=data.tailored && !data.seams && buttons('section[aria-label="Outfit"]',
  data.tops?['Sports bra','Fitted tank','Crop tee']:data.trim?['Crew tee']:['Casual','Blouse & skirt','Suit','Sundress'],selectOutfit);
if(data.tops) {
  const views=[['Torso',1.167,.296],['Trim',1.26,.192],['Full figure',.85,.94]];
  const mark=buttons('#views',views.map(v=>v[0]),i=>{
    [,focus,zoom]=views[i];mark(i);draw();
  });
  mark(0); [,focus,zoom]=views[0]; angle=.12;
}
if(data.seams) {
  const views=data.yoke?
    [['Rear yoke',.88,.213,Math.PI],['Three-quarter',.877,.219,2.46],['Side',.88,.23,1.52],['Front',.88,.218,.04],['Full legs',.52,.57,.57]]:data.legs?
    [['Legs',.52,.57,.57],['Knee',.46,.24,2.18],['Ankle',.165,.21,.72],['Back',.52,.57,Math.PI],['Full figure',.85,.94,.35]]:data.seat?
    [['Front',.82,.232,.08],['Three-quarter',.82,.24,.75],['Back',.82,.235,Math.PI],['Side',.82,.245,1.48],['Full figure',.85,.94,.35]]:data.trousers?
    [['Front',.93,.235,.12],['Pocket',.93,.22,.68],['Back',.94,.235,Math.PI],['Side',.94,.245,1.35],['Full figure',.85,.94,.35]]:
    [['Shoulders',1.32,.26,.45],['Shirt hem',1.04,.21,.54],['Trouser seams',.73,.34,1.26],['Cuffs',.24,.23,1.32],['Full figure',.85,.94,.35]];
  const mark=buttons('section[aria-label="Outfit"]',views.map(v=>v[0]),i=>{
    viewIndex=i;
    [,focus,zoom,angle]=views[i];
    mark(i);
    const label=data.trousers||i===2||i===3?'Trousers':'Shirt';
    const buttons=document.querySelectorAll('section[aria-label="Panel"] button');
    Array.from(buttons).find(b=>b.textContent===label).click();
    draw();
  });
  mark(0);
  [,focus,zoom,angle]=views[0];
}
const poses=buttons('footer',data.seat?['Rest','45° hip','80° hip','Bend + twist']:['Rest','65° raise','135° raise','Bend + twist'],i=>{
  pose=i;
  models.forEach(m=>m.children.forEach(c=>c.userData.pose(i)));
  poses(i);
  draw();
});
for(const [label,fn] of [['Turn',()=>angle+=Math.PI/2],['−',()=>zoom=Math.min(1.3,zoom*1.2)],['+',()=>zoom=Math.max(.18,zoom/1.2)]]){
  const b=document.createElement('button');
  b.textContent=label;
  b.onclick=()=>{fn();draw()};
  document.querySelector('footer').append(b);
}
main.onpointerdown=e=>main.setPointerCapture(e.pointerId);
main.onpointermove=e=>{if(e.buttons){angle+=e.movementX*.012;draw()}};
main.onwheel=e=>{zoom=Math.max(.18,Math.min(1.3,zoom+e.deltaY*.0005));draw()};
document.querySelector('#info').textContent='Drag to rotate　·　Scroll to inspect';
new ResizeObserver(draw).observe(main);
if(comparing) {
  for(const label of data.legs?['Before','Fit']:data.seat?['Before','Joined']:data.trousers?['Before','Tailored']:data.seams?['Before','Stitched']:data.trim?['Before','Rib knit + twin needle']:data.tension?['Before','Tension']:['Before','Fitted']) {
    const tag=document.createElement('strong');
    tag.textContent=label;
    tag.style.cssText='position:absolute;top:10px;left:'+(label==='Before'?2:52)+'%;background:#12222bdd;padding:5px 10px;border-radius:5px;pointer-events:none';
    main.append(tag);
  }
}
selectOutfit(data.tension||data.clearance?3:data.collars?2:0);
if(data.legs) {
  const cuts=data.activewear?['leggings','training','jogger']:['tapered','straight','relaxed'];
  const selectCut=i=>{
    for(const m of data.yoke?models:[models[1]]) {
      const piece=m.getObjectByName('bottom');
      piece.userData.legs.cut=cuts[i];
      piece.userData.pose(pose);
    }
    main.querySelector('strong:last-of-type').textContent=cuts[i][0].toUpperCase()+cuts[i].slice(1);
    markCut(i);
    draw();
  };
  const markCut=buttons('section[aria-label="Panel"]',cuts,selectCut);
  selectCut(0);
  visibleModels().forEach(m=>{
    const top=m.getObjectByName('top');
    top.material.map=maps[0]; top.material.needsUpdate=true; top.userData.fabric=0;
  });
}
if(data.trim || data.collars || data.tension) document.querySelector('nav button:last-child').click();

models.forEach(m=>m.children.forEach(c=>c.userData.pose(pose)));
poses(pose);
draw();
