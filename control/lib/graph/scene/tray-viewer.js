import {WS_DARK} from '../materials/shore-moisture.js';

// Standalone tray instruments. The display reads the solver, never selects an outcome.
function instruments(walkers,stats,hud,delayed){
  const bar=document.createElement('section'),info=document.createElement('div');
  bar.id='tray';bar.style.display=hud?'':'none';
  const style=document.createElement('style');
  style.textContent=`#tray{position:fixed;bottom:14px;left:50%;transform:translateX(-50%);padding:10px 13px;background:#0d1a24f5;color:#eaf1f4;border-radius:12px;box-shadow:0 3px 24px #0004;font:600 12px/1.6 system-ui;width:max-content;text-align:center;max-width:94vw}
  #tray button{font:inherit;border:0;cursor:pointer;color:#edf6fb;background:#23394b;margin:2px;padding:5px 10px;border-radius:6px}
  #tray button:hover,#tray button.on{background:#ffbf69;color:#182633}
  #tray div{margin:5px 0 0;color:#a4def1;font-variant-numeric:tabular-nums} #tray b{margin:0 9px;letter-spacing:1px}`;
  document.head.append(style);
  document.querySelectorAll('#bar button:not([data-cam])').forEach(b=>b.hidden=true);
  const label=document.createElement('b');label.textContent=delayed?'02F  /  WEBGPU':'02E  /  RUPA';bar.append(label);
  function control(name,fn){
    const b=document.createElement('button');
    b.textContent=name;b.onclick=()=>{fn();b.blur();};bar.append(b);return b;
  }
  let restored=false,paused=delayed,choice=delayed?1:0,extra=0,testing=false;
  const presets=[['Fresh · loose',{}],['Sea · loose',{sea:true}],['Sea · bonded',{sea:true,bonded:true}],
    ['Sea · reinforced',{sea:true,reinforced:true}]];
  function replay(){
    restored=true;walkers.restart(presets[choice][1],extra);
    if(testing){
      walkers.walkTo(Math.round(+slider.value*60));
    }
    refresh();
  }
  function refresh(){
    buttons.forEach((b,k)=>b.classList.toggle('on',choice===k));
    test.classList.toggle('on',testing);
    slider.hidden=!testing;
    pause.textContent=paused?'Resume':'Pause';
  }
  if(delayed){
    const next=control('+1 tick',()=>walkers.walkTo(walkers.revision.tick+1));
    const finish=control('Finish walk',()=>walkers.walkTo(360));
    bar.updateWalk=()=>{next.hidden=finish.hidden=!paused||testing||walkers.revision.tick>=360;};
  }
  const buttons=presets.map(([name],i)=>control(name,()=>{
    choice=i;extra=0;paused=testing;replay();
  }));
  control('+20 mm',()=>{
    if(walkers.revision.report.head+.02>0.5)return;
    extra+=.02;replay();
  });
  const test=control('Walk test',()=>{
    testing=!testing;paused=testing;slider.value='6';replay();
  });
  const pause=control('Pause',()=>{paused=!paused;testing=false;refresh();});
  const slider=document.createElement('input');
  slider.type='range';slider.min='0';slider.max='6';slider.step='.1';slider.value='6';
  slider.setAttribute('aria-label','Seconds into the same walk');
  slider.style.cssText='vertical-align:middle;width:clamp(120px,21vw,280px);accent-color:#ffbf69';
  slider.oninput=replay;
  bar.append(info,slider);document.body.append(bar);
  refresh();
  return {takeRestore(){const r=restored;restored=false;return r;},get paused(){return paused;},update(){
    bar.updateWalk?.();
    stats.worldTick=walkers.revision.tick;
    const r=stats.apron=structuredClone(walkers.revision.report);
    const outcome=r.failed?r.failed+' / '+walkers.revision.panels.length+' '+r.breach.how:'Holding';
    info.textContent=[paused?'Tick '+stats.worldTick+' · '+r.time.toFixed(2)+' s':'Live',outcome,(r.head*1000).toFixed(1)+' mm loaded',Math.round(1000*r.downstream)+' L across',
        r.wetArea.toFixed(2)+' m² wet across',r.plants+' wet contacts',walkers.marks.filter(m=>m.kind==='wet').length+' prints'].join('   ·   ');
  }};
}

export function withTray(viewer,meterSource,retain=false){
  function patch(k,v){
    if(!viewer.includes(k))throw Error('Missing tray hook '+k);
    viewer=viewer.replace(k,()=>v);
  }
  function after(k,v){patch(k,k+'\n'+v);}
  after('const meshL0 = device.createBindGroupLayout({ entries: [',
    '{binding:29,visibility:GPUShaderStage.FRAGMENT|GPUShaderStage.VERTEX,buffer:{type:"uniform"}},');
  after('const meshGroup = (uniform, reflection) => device.createBindGroup({ layout: meshL0, entries: [',
    '{binding:29,resource:B(trayBuffer)},');
  after('const traces=new Float32Array(67*4),traceB=buffer(traces,GPUBufferUsage.UNIFORM);',`
const trayPlan=SC.participantWorld.apron;
const samples=new Float32Array(4108);
samples.set([trayPlan.west,trayPlan.north,trayPlan.cell,trayPlan.nx]);
const trayBuffer=buffer(samples,GPUBufferUsage.UNIFORM);
function streamDepth(){
  const w=walkers.revision,look=trayPlan.liquids.find(l=>l.id===w.report.liquid).look;
  samples.set([...look.tint,look.rough],4);
  samples.set([.001,trayPlan.ny,0,0],8);
  samples.set(w.depth,12);
  device.queue.writeBuffer(trayBuffer,0,samples);
}`);
  after('const finishOf = m => {',"if(m.surface?.finish==='tray')return -3;");
  patch('isFloor(m) ? 1 : 0,',"(isFloor(m)||m.surface?.finish==='tray') ? 1 : 0,");
  patch('@vertex fn meshV(',`@group(0) @binding(29) var<uniform> basin: array<vec4f,1027>;
@vertex fn meshV(`);
  after('o.world = I.p.xyz + turn(I.q, p * I.s.xyz * nr);',`
  if(mat.finish.x == -3.){
    let frame=basin[0];
    let col=u32(clamp(round((o.world.x-frame.x)/frame.z),0.,frame.w-1.));
    let row=u32(clamp(round((frame.y-o.world.y)/frame.z),0.,basin[2].y-1.));
    let idx=row*u32(frame.w)+col;
    o.world.z=basin[3u+idx/4u][idx%4u];
  }`);
  patch('let wetFloor=ground && all(v.world.xy>extent.xz) && all(v.world.xy<extent.yw);',`
  let wetFloor=mat.finish.x == -3.;
  if(wetFloor && v.world.z<basin[2].x){discard;}`);
  patch('if (n.z>.85) {','if (n.z>.85 || wetFloor) {');
  const i=viewer.indexOf('      let wave=sin(xy.x'),j=viewer.indexOf('    for(var i=0u;i<u32(cursor.z)',i);
  if(i<0||j<0)throw Error('Missing tray material hook');
  viewer=viewer.slice(0,i)+`      let slope=cross(gx,gy);
      n=normalize(select(-slope,slope,slope.z>=0.)+vec3f(0.,0.,1e-10));
      a=mix(a,basin[1].xyz,smoothstep(.0,.05,v.world.z));
    }
`+viewer.slice(j);
  patch('if(wetFloor){rough=.16;}','if(wetFloor){rough=basin[1].w;}');
  if(retain){
    // A second plane in the existing uniform, distinct from free depth.
    patch('new Float32Array(4108)','new Float32Array(8204)');
    patch('basin: array<vec4f,1027>', 'basin: array<vec4f,2051>');
    after('samples.set(w.depth,12);','samples.set(w.held,4108);');
    after('var surfaceShift=0.;',`
  if(ground && !wetFloor){
    let cell=round((v.world.xy-basin[0].xy)*vec2f(1.,-1.)/basin[0].z);
    if(all(cell>=vec2f(0.)) && cell.x<basin[0].w && cell.y<basin[2].y){
      let k=u32(cell.y)*u32(basin[0].w)+u32(cell.x);
      let held=basin[1027u+k/4u][k%4u];
      let damp=held/(held+.00015);
      a*=1.-${WS_DARK}*damp;
      surfaceShift-=.25*damp;
    }
  }`);
  }
  patch('const advanceParticipants=',`const meter=${meterSource??`(${instruments})(walkers,stats,QS.get('hud')!=='0',delayed)`};
const advanceParticipants=`);
  patch('advanceParticipants(worldSeconds);','advanceParticipants(meter.paused?0:worldSeconds);');
  patch('if(changed){syncBodies();','if(meter.takeRestore()||changed){syncBodies();');
  after('device.queue.writeBuffer(traceB,0,traces);','streamDepth();meter.update();');
  return viewer;
}
