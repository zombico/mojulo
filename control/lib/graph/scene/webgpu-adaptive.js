// Coarse visibility query against the immutable fine pack, never the active
// GPU index ranges. Its depth and ownership buffers are private to the viewer.
export function visibilityProbe(scene,bytes,slots){
  const source=new Float32Array(bytes,0,scene.vertexBytes/4);
  const indices=new Uint32Array(bytes,scene.vertexBytes,scene.indexBytes/4);
  const meshes=scene.meshes;
  const xyz=new Float64Array(3*Math.max(...meshes.map(m=>m.vertices)));
  const tray=scene.participantWorld?.apron;
  const height=72,near=.1;
  let width,depth,owner;
  function raster(ax,ay,az,bx,by,bz,cx,cy,cz,role){
    az=1/az;bz=1/bz;cz=1/cz;
    ax=ax*az+width/2;ay=ay*az+height/2;
    bx=bx*bz+width/2;by=by*bz+height/2;
    cx=cx*cz+width/2;cy=cy*cz+height/2;
    const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5));
    const x1=Math.min(width-1,Math.floor(Math.max(ax,bx,cx)-.5));
    if(x0>x1)return;
    const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5));
    const y1=Math.min(height-1,Math.floor(Math.max(ay,by,cy)-.5));
    if(y0>y1)return;
    bx-=ax;by-=ay;cx-=ax;cy-=ay;
    const area=bx*cy-by*cx;
    if(Math.abs(area)<1e-10)return;
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const dx=x+.5-ax,dy=y+.5-ay;
      const u=(dx*cy-dy*cx)/area,v=(dy*bx-dx*by)/area;
      if(u<0||v<0||u+v>1)continue;
      const inv=az+u*(bz-az)+v*(cz-az),p=y*width+x;
      if(inv>depth[p]){depth[p]=inv;owner[p]=role;}
    }
  }
  // A floor or wall can span the near plane even with no corner on screen.
  function clip(a,b,c,role){
    const poly=[];
    let i=c;
    for(const j of [a,b,c]){
      const z=xyz[i+2],w=xyz[j+2];
      if((z>=near)!==(w>=near)){
        const t=(near-z)/(w-z);
        poly.push(xyz[i]+(xyz[j]-xyz[i])*t,xyz[i+1]+(xyz[j+1]-xyz[i+1])*t,near);
      }
      if(w>=near)poly.push(xyz[j],xyz[j+1],w);
      i=j;
    }
    for(let k=6;k<poly.length;k+=3)
      raster(poly[0],poly[1],poly[2],poly[k-3],poly[k-2],poly[k-1],poly[k],poly[k+1],poly[k+2],role);
  }
  return ({eye,f,r,up,t,aspect},rows,water,hidden)=>{
    const cols=Math.max(8,Math.min(128,Math.round(height*aspect)));
    if(cols!==width){
      width=cols;
      depth=new Float64Array(width*height);owner=new Uint8Array(depth.length);
    }
    depth.fill(0);owner.fill(3);
    const fy=height/(2*t),fx=width/(2*t*aspect);
    for(const draw of scene.draws){
      if(hidden.has(draw.first))continue;
      const m=meshes[draw.mesh],role=slots[m.material];
      const liquid=m.name==='tray-water';
      for(let row=draw.first;row<draw.first+draw.count;row++){
        const j=row*12,qx=rows[j+4],qy=rows[j+5],qz=rows[j+6],qw=rows[j+7];
        for(let n=0;n<m.vertices;n++){
          const p=(m.baseVertex+n)*7;
          const a=source[p]*rows[j+8],b=source[p+1]*rows[j+9],c=source[p+2]*rows[j+10];
          const dx=2*(qy*c-qz*b),dy=2*(qz*a-qx*c),dz=2*(qx*b-qy*a);
          const wx=rows[j]+a+qw*dx+qy*dz-qz*dy,wy=rows[j+1]+b+qw*dy+qz*dx-qx*dz;
          const wz=liquid?water[Math.round((tray.north-wy)/tray.cell)*tray.nx+Math.round((wx-tray.west)/tray.cell)]
            :rows[j+2]+c+qw*dz+qx*dy-qy*dx;
          const x=wx-eye[0],y=wy-eye[1],z=wz-eye[2];
          xyz[3*n]=(x*r[0]+y*r[1]+z*r[2])*fx;
          xyz[3*n+1]=(x*up[0]+y*up[1]+z*up[2])*fy;
          xyz[3*n+2]=x*f[0]+y*f[1]+z*f[2];
        }
        for(let k=m.firstIndex;k<m.firstIndex+m.indexCount;k+=3){
          const a=3*indices[k],b=3*indices[k+1],c=3*indices[k+2];
          const z=xyz[a+2],w=xyz[b+2],v=xyz[c+2];
          if(z<near&&w<near&&v<near)continue;
          if(z<near||w<near||v<near)clip(a,b,c,role);
          else raster(xyz[a],xyz[a+1],z,xyz[b],xyz[b+1],w,xyz[c],xyz[c+1],v,role);
        }
      }
    }
    // Average projected size across visible samples. Averaging inverse
    // depths avoids percentile jumps as a nearer object enters the frame.
    const count=[0,0,0,0],sum=[0,0,0,0];
    for(let i=0;i<depth.length;i++){count[owner[i]]++;sum[owner[i]]+=depth[i];}
    return count.map((hits,role)=>{
      const inv=hits?sum[role]/hits:0;
      return {role,hits,coverage:hits/depth.length,depth:inv?1/inv:null,scale:inv/(2*t)};
    });
  };
}

// Mesh thresholds use projected viewport heights per metre. Sky has no
// finite depth, so its thresholds use the uncovered fraction of the view.
export function resolveView(samples,previous){
  const limits=[[.092,.056,.140],[.140,.070,.125],[.125,.074,.095],[.065,.015,.12]];
  const form=[],capture=[];
  for(const [i,{hits,coverage,scale}] of samples.entries()){
    const score=i===3?coverage:scale;
    const test=(level,last)=>hits>=2&&score>=level*(last==null?1:last ? .88 : 1.12);
    const [fine,fill,full]=limits[i];
    form.push(+test(fine,previous?.form[i]));
    const last=previous?.capture[i];
    capture.push(test(full,last==null?null:last===2)?2:test(fill,last==null?null:last>0)?1:0);
  }
  return {form,capture};
}

function cameraControl(probe,resolve,stats,bar,form,capture,roles,update,setDistance){
  let enabled=true,lastView,previous,bucket,cut=true;
  const strip=document.createElement('div');
  strip.className='camera-strip';
  strip.innerHTML='<button type="button" aria-pressed="true">Auto</button><label>Distance <input aria-label="Camera distance" type="range" min="55" max="400" value="100" step="5"></label><span>1.00×</span>';
  const toggle=strip.querySelector('button'),slider=strip.querySelector('input'),value=strip.querySelector('span');
  const style=document.createElement('style');
  style.textContent=`
  #depiction .camera-strip{flex:1 0 100%;display:flex;justify-content:center;align-items:center;gap:12px}
  #depiction .camera-strip button{background:#314559;min-width:80px;height:28px;margin:0}
  #depiction .camera-strip button[aria-pressed=true]{background:#85ddd3;color:#122335}
  #depiction .camera-strip label{display:flex;align-items:center;gap:10px}
  #depiction .camera-strip input{width:clamp(90px,34vw,320px);accent-color:#ffbe78;cursor:ew-resize}
  #depiction .camera-strip span{font:12px monospace;color:#ffce93}
  #depiction.small .camera-strip{display:none}
  #tray{bottom:218px}
  @media(max-width:790px){#tray{bottom:248px}}
  `;
  document.head.append(style);
  bar.prepend(strip);
  function enable(on){
    enabled=on;cut=true;
    toggle.textContent=on?'Auto':'Manual';
    toggle.setAttribute('aria-pressed',String(on));
    stats.adaptive={enabled};
  }
  toggle.onclick=()=>{enable(!enabled);toggle.blur();};
  slider.onkeydown=e=>e.stopPropagation();
  slider.oninput=()=>{
    const ratio=Number(slider.value)/100;
    value.textContent=ratio.toFixed(2)+'×';
    setDistance(ratio);
  };
  for(const b of document.querySelectorAll('button[data-cam]'))b.addEventListener('click',()=>{
    slider.value='100';value.textContent='1.00×';cut=true;
  });
  // Editing the form or capture rows pins the current choices. Style stays live.
  for(const r of roles)for(const el of [form[r],capture[r]])el.addEventListener('change',()=>enable(false));
  for(const b of bar.querySelectorAll('button'))if(['Reset','Mix','Ensemble'].includes(b.textContent))
    b.addEventListener('click',()=>enable(false));
  return (view,rows,water,hidden,proxy)=>{
    if(!enabled)return;
    const signature=[...view.eye,...view.f,view.t,view.aspect,proxy].join(',');
    const nextBucket=Math.floor(stats.worldTick/6);
    if(!cut&&lastView===signature&&nextBucket===bucket)return;
    const samples=probe(view,rows,water,hidden);
    const result=resolve(samples,cut?null:previous);
    stats.adaptive={enabled,samples,eye:[...view.eye],tick:stats.worldTick,range:Number(slider.value)/100};
    let dirty=false;
    for(const [i,r] of roles.entries()){
      const a=String(result.form[i]),b=String(result.capture[i]);
      if(form[r].value!==a||capture[r].value!==b)dirty=true;
      form[r].value=a;capture[r].value=b;
    }
    if(dirty)update();
    previous=result;lastView=signature;bucket=nextBucket;cut=false;
  };
}

export function addAdaptive(patch){
  patch("label.textContent='02J  /  WORLD'","label.textContent='02K  /  WORLD'");
  patch("'02J ▴'","'02K ▴'");
  patch('const describeFrame=',`
let adaptView;
const measureView=(${visibilityProbe})(SC,SBIN,roleSlots);
const describeFrame=`);
  patch('  }else set(selected);',`
    adaptView=(${cameraControl})(measureView,${resolveView},stats,bar,form,capture,roles,update,ratio=>{
      const c=CAMS[camName];
      eye=c.at.map((v,i)=>c.look[i]+(v-c.look[i])*ratio);
    });
  }else set(selected);`);
  patch('Uf[89] = stats.worldTick / 60;',`
  adaptView({eye,f,r,up,t,aspect:asp},ROWS,walkers.revision.depth,walkers.proxy?figureRows:blockRows,walkers.proxy);
  Uf[89] = stats.worldTick / 60;`);
}
