import {mountStride} from '../../rupa/material-memory.js';
import {safeJson} from '../emit-util.js';
import {earthField} from '../../materials/earth-field.js';

// The player already owns motion and collision. Commit only measured changes of support
// or travelled distance on the nominated plane. Orbit, redraw and air time cost no material.
export function earthStride(origin,press,strider=mountStride){
  const advance=strider();
  let touching=false;
  return (e,dt=1/30)=>{
    const point=e?.grounded&&!e.gone?e.transform.pos.map((v,i)=>v-origin[i]):null;
    const on=point&&Math.abs(point[2])<=.025&&Math.max(Math.abs(point[0]),Math.abs(point[1]))<=2.09;
    if(on&&!touching)press(point[0]-.086,point[1],0,1,-1);
    advance(on?point:null,dt,.64,.086,p=>press(p.x,p.y,Math.atan2(p.ux,p.uy),1,-p.side));
    touching=!!on;
    return touching;
  };
}

// The same physical cells drive the relief mesh, cast shadow, pigment and contact marks.
// Only the inspection view has camera controls. Course relief is compressed above its flat collision plane.
function earthView(THREE,scene,camera,controls,renderer,cfg,earthField,earthStride,strider){
  const {conditions,origin,pilot}=cfg, inspect=!pilot;
  const root=new THREE.Group();root.position.set(...origin);scene.add(root);
  const canvas=renderer.domElement, {min,max,sqrt,floor,abs,sin,cos}=Math;
  const N=768, M=inspect?208:96;
  const geo=new THREE.PlaneGeometry(4.2,4.2,M,M);
  const rgb=new Uint8Array(N*N*4);
  const tex=new THREE.DataTexture(rgb,N,N,THREE.RGBAFormat);
  tex.colorSpace=THREE.SRGBColorSpace;tex.minFilter=THREE.LinearMipmapLinearFilter;
  tex.magFilter=THREE.LinearFilter;tex.generateMipmaps=true;tex.anisotropy=4;
  const soil=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide,transparent:!inspect,depthWrite:inspect}));
  // Millimetre grain stays fixed in world space. Fade the subcell signal once
  // the pixel covers it to avoid sparkling in the chase camera.
  soil.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 cell = vMapUv * 2400.0;
      vec3 p = fract(floor(cell).xyx * vec3(0.1031,0.1030,0.0973));
      p += dot(p,p.yzx+33.33);
      float grain = fract((p.x+p.y)*p.z)-0.5;
      float local = 1.0 - smoothstep(1.4,5.0,length(fwidth(cell)));
      diffuseColor.rgb *= 1.0+grain*0.62*local;
    `);
  };
  root.add(soil);
  const stamps=[],shadow=new Float32Array(N*N),canopy=new Float32Array(N*N);
  let field,plants,active=[...conditions.history],sun=1,dirty=false,lastMs=0,showOriginal=false;
  const clamp=v=>max(0,min(255,v)),sat=v=>max(0,min(1,v));
  const z=h=>inspect?h:.002+.009*(.5+Math.atan(h*12)/Math.PI);
  function foliage(){
    if(plants){root.remove(plants);plants.geometry.dispose();plants.material.dispose()}
    const pos=[],colour=[];
    const triangle=(a,b,c,t,r,g,l)=>{
      pos.push(...a,...b,...c);
      for(const v of [.45,.77,1.16])colour.push(r*v*t,g*v*t,l*v*t);
    };
    const {height,plants:items,at,growth}=field;
    canopy.fill(0);
    for(const [x,y,kind,id] of items){
      const k=at(x,y),v=height[k],h=z(v);
      if(!kind&&growth[k]<.04)continue;
      for(let i=0;i<(kind?1:inspect?9:4);i++){
        const a=id*23.1+2.4*i,u=cos(a),w=sin(a),r=.5+.5*cos(id*.363+i*17.8);
        const l=kind===1?.028+r*.049:kind===2?.08:.016+.065*r;
        const b=kind===1?l*.175:kind===2?.002:.0013+.0019*r;
        const xx=x+u*l,yy=y+w*l;
        const top=kind?max(z(height[at(xx,yy)]),h)+.004:h+l*(.63+.7*r);
        const a0=[x,y,h+.001],left=[x+.5*l*u-b*w,y+.5*l*w+b*u,(h+top)*.5+.012],
          right=[x+.5*l*u+b*w,y+.5*l*w-b*u,(h+top)*.5+.008],tip=[xx,yy,top];
        const tone=kind?[.71,.11+.22*r,.021]:[.10+.14*r,.19+.21*r,.022+.027*r];
        const energy=(.54+.63*r)*(.93+.24*sin(a)*sun);
        triangle(a0,left,tip,energy,...tone);triangle(a0,right,tip,energy*.68,...tone);
        for(let j=0;j<12;j++){
          const t=j/12,p=at(x+u*l*t+1.18*(top-h)*t*sun,y+w*l*t);
          canopy[p]=max(canopy[p],.54);if(p+1<canopy.length)canopy[p+1]=max(canopy[p+1],.31);
        }
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(colour,3));
    plants=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
    root.add(plants);
  }
  function shade(rebuild){
    const started=performance.now();
    const {height:H,wet,red,green,blue,water,ds,at}=field;
    if(rebuild)foliage();
    const P=geo.attributes.position;
    for(let i=0;i<P.count;i++)P.setZ(i,z(H[at(P.getX(i),P.getY(i))]));
    P.needsUpdate=true;geo.computeBoundingSphere();
    // Revisit only rows intersecting the sole plus the six-cell cavity halo.
    // A taller horizon can change the entire downstream part of a row.
    const row=rebuild?0:Math.floor(at(0,stamps.at(-1).y)/N);
    const start=rebuild?0:max(0,row-41),end=rebuild?N:min(N,row+42);
    for(let j=start;j<end;j++){
      let horizon=-100;
      for(let a=0;a<N;a++){
        const i=sun===1?a:N-1-a,k=i+N*j;
        horizon=max(H[k],horizon-.74*ds);
        shadow[k]=1-.68*sat((horizon-H[k])/.019);
      }
    }
    const d=2*ds;
    for(let k=start*N;k<end*N;k++){
      const x=k%N,h=H[k],dx=H[x===N-1?k:k+1]-H[x?k-1:k],dy=H[min(k+N,N*N-1)]-H[max(0,k-N)];
      const dot=max(0,(.79*dx*sun+.22*dy+.575*d)/sqrt(dx*dx+dy*dy+d*d));
      const ao=sat(((H[max(0,k-6)]+H[min(N*N-1,k+6)]+H[max(0,k-6*N)]+H[min(N*N-1,k+6*N)])*.25-h)*32);
      const wetness=wet[k],lake=water[k];
      const beam=dot*shadow[k]*(1-canopy[k]);
      const l=(.43+1.01*beam)*(1-.5*ao)*(1-.34*wetness);
      const glint=wetness*32*beam**10,sky=lake*(.86+.13*sin(87*k/N+6*sin(.1*x)));
      const p=k*4;
      rgb[p]=clamp((red[k]*l*1.09+glint)*(1-sky)+sky*58);
      rgb[p+1]=clamp((green[k]*l+glint+4)*(1-sky)+sky*127);
      rgb[p+2]=clamp((blue[k]*l*.88+11+glint)*(1-sky)+sky*139);
      const edge=min(x,N-1-x,floor(k/N),N-1-floor(k/N));
      rgb[p+3]=inspect?255:clamp((edge+67*h+green[k]*.18-16)*5);
    }
    tex.needsUpdate=true;dirty=false;lastMs=performance.now()-started;
  }
  let refresh=()=>{};
  function rebuild(){
    field=earthField({...conditions,history:showOriginal?[]:active},N);
    for(const s of stamps)Object.assign(s,field.press(s.x,s.y,s.angle,s.load,s.side));
    shade(true);refresh();
  }
  function press(x,y,angle=0,load=1,side=1){
    if(![x,y,angle,load].every(Number.isFinite)||load<0||load>1||abs(x)>2.1||abs(y)>2.1||stamps.length>=256)return;
    const hit=field.press(x,y,angle,load,side);
    stamps.push(hit);dirty=true;refresh();return hit;
  }
  // Count only advances of the live pilot. Inspection stamps and draws are separate.
  let steps=0,contact=null;
  const snapshot=()=>({steps,contact,conditions,applied:showOriginal?[]:[...active],sun,marks:stamps.length,last:stamps.at(-1),lastShadeMs:lastMs});
  window.__mojEarth={snapshot,balance:()=>field.balance(),read(x,y){
    const k=field.at(x,y);return {height:field.height[k],wet:field.wet[k],hard:field.hard[k]};
  }};
  rebuild();
  if(!inspect){
    const stride=earthStride(origin,press,strider);
    return (world,dt)=>{
      const actor=world?.byId?.[pilot];
      contact=actor?stride(actor,dt):null;
      steps++;
      if(dirty)shade(false);
    };
  }
  controls.maxPolarAngle=1.33;controls.minDistance=.42;controls.maxDistance=5;
  camera.near=.025;camera.updateProjectionMatrix();
  const panel=document.createElement('div');
  canvas.parentElement.style.cssText+=';width:100vw;height:100dvh;max-width:none;aspect-ratio:auto;';
  window.dispatchEvent(new Event('resize'));
  panel.id='earthView';
  panel.innerHTML=`<style>
#earthView{position:absolute;inset:0;pointer-events:none;color:#fff8e6;font:14px system-ui;z-index:12;display:flex;flex-direction:column;justify-content:space-between;background:linear-gradient(#101408af,transparent 24%,transparent 72%,#101408da)}
#earthView .summary{padding:22px 26px;text-shadow:0 2px 6px #101209}
#earthView .series{font:600 11px monospace;letter-spacing:2px;text-transform:uppercase;color:#f5d894}
#earthView h1{font:500 clamp(24px,3.2vw,43px) Georgia;margin:6px 0}
#earthView nav{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:10px}
#earthView .tools{padding:16px 26px;background:#101610b5;backdrop-filter:blur(8px)}
#earthView button,#earthView select{cursor:pointer;pointer-events:auto;color:inherit;font:500 13px system-ui;border:1px solid #ffffff42;border-radius:6px;padding:9px 12px;background:#1c241dda}
#earthView button[aria-pressed=true],#earthView button:hover{color:#172310;background:#e9d6a5}
#earthView output{font:13px monospace;color:#f5d894;display:block;margin-top:6px}
#earthView .help{font-size:13px}
@media(max-width:620px){#earthView .summary,#earthView .tools{padding:12px}#earthView button,#earthView select{padding:7px 9px}#earthView .help{font-size:12px}}
</style><div class="summary"><div class="series">Mojulo · 0101 / 24</div><h1>The Inheritance of Matter</h1><div class="events"></div><output aria-live="polite"></output></div>
<div class="tools"><div class="help">Click soil to step · Drag to orbit · Scroll or pinch to inspect · Right-drag to pan</div>
<nav><select aria-label="Apply event"><option value="">Add history…</option><option value="fall">Fallen branch</option><option value="rain">Rain channel</option><option value="wind">Sand drift</option><option value="retreat">Tide retreat</option><option value="dry">Drying silt</option><option value="colonize">New growth</option></select>
<button data-act="compare">Before history</button><button data-act="light">Reverse light</button><button data-act="stamp">Step</button><button data-act="undo">Undo step</button><button data-act="home">Reset</button></nav></div>`;
  canvas.parentElement.appendChild(panel);
  const q=s=>panel.querySelector(s),choose=q('select'),before=q('[data-act=compare]');
  const format=h=>h.toFixed(1);
  refresh=()=>{
    q('.events').textContent=(showOriginal?'Untouched history':active.map(k=>choose.querySelector('option[value="'+k+'"]').textContent).join(' → ')||'No events')+'  ·  4.2 m square';
    before.textContent=showOriginal?'After history':'Before history';before.setAttribute('aria-pressed',showOriginal);
    for(const opt of choose.options)opt.disabled=active.includes(opt.value);
    const hit=stamps.at(-1);
    q('output').textContent=stamps.length+(stamps.length===1?' step':' steps')+(hit?'  ·  '+format(hit.depthMM)+' mm depression  ·  '+format(hit.rimMM)+' mm rim'+(hit.left?'  ·  '+hit.left+' moisture units returned':''):'');
  };
  refresh();
  const step=(x,y)=>{showOriginal=false;press(x,y,0,1,stamps.length%2?1:-1);if(dirty)shade(false)};
  function stepOnView(x,y){if(showOriginal){showOriginal=false;rebuild()}step(x,y)}
  choose.onchange=()=>{if(!choose.value)return;active.push(choose.value);choose.value='';showOriginal=false;rebuild()};
  const pos=new THREE.Vector3(.13,-1.24,1.43),target=new THREE.Vector3(0,0,0);
  for(const b of panel.querySelectorAll('button'))b.onclick=()=>{
    switch(b.dataset.act){
      case 'compare':showOriginal=!showOriginal;rebuild();break;
      case 'light':sun*=-1;shade(true);break;
      case 'stamp':stepOnView(stamps.length%2?.09:-.09,-.45+.58*(stamps.length%3));break;
      case 'undo':stamps.pop();rebuild();break;
      case 'home':active=[...conditions.history];stamps.length=0;showOriginal=false;sun=1;
        camera.position.copy(pos);controls.target.copy(target);controls.update();rebuild();break;
    }
  };
  let down;
  canvas.addEventListener('pointerdown',e=>{down=e});
  canvas.addEventListener('pointerup',e=>{
    if(e.button!==0||!down||Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)>5)return;
    const box=canvas.getBoundingClientRect(),ray=new THREE.Raycaster();
    ray.setFromCamera({x:2*(e.clientX-box.left)/box.width-1,y:1-2*(e.clientY-box.top)/box.height},camera);
    const hit=ray.intersectObject(soil)[0];if(hit)stepOnView(hit.point.x,hit.point.y);
  });
  return ()=>{};
}

export function earthScript(cfg){
  return `
{
 const advanceEarth=(${earthView.toString()})(THREE,scene,camera,controls,renderer,${safeJson(cfg)},${earthField.toString()},${earthStride.toString()},${mountStride.toString()});
 ${cfg.pilot?`const advancePilot=stepControllable;
 stepControllable=(dt,input)=>{const result=advancePilot(dt,input);if(dt>0&&!window.__mojFreeze)advanceEarth(window.__mojCtrl?.world,dt);return result;};`:''}
}
`;
}
