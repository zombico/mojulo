// The two actors use the page's own bone interpolation and camera. Keep the camera
// outside during prone so both performances stay visible through the transition.
export function comparison({ THREE, renderer, scene, camera, world, bodies, sync, course }, tracks) {
  const ui = document.createElement('div');
  ui.id = 'review';
  ui.innerHTML = `<style>
  body{margin:0;background:#08151b}body>*:not(canvas,#review,script,style){visibility:hidden}canvas{visibility:visible}
  #review{position:fixed;inset:0;pointer-events:none;color:#edfaf6;font:600 13px monospace;letter-spacing:.08em}
  #review header,#review footer{pointer-events:auto;display:flex;gap:10px;align-items:center;padding:12px 3%;background:#071419ef}
  #review footer{position:absolute;bottom:0;left:0;right:0}
  #review button{cursor:pointer;color:#caf2e9;font:inherit;background:#17323a;border:1px solid #426166;padding:8px}
  #review button.active{color:#101c20;background:#ffbd6a}
  #review input{min-width:40px;flex:1;accent-color:#ffbd6a}
  #review strong{margin-right:auto}#review b{position:absolute;top:74px;padding:8px;background:#091a21e0}
  #review i{position:absolute;top:60px;bottom:50px;left:50%;border-left:1px solid #adcfc7}
  @media(max-width:680px){#review{font-size:10px}#review header,#review footer{padding:8px;gap:4px}#review strong{font-size:0}#review strong:after{content:"CORAL";font-size:11px}#review b{top:54px}}
  </style><header><strong>STEEL SERPENTS　 /　 CORAL</strong><button class="active">Close-up</button><button>Gameplay</button><button>1×</button></header>
  <i></i><b style="left:2%">01　 BEFORE</b><b style="left:52%;color:#ffbe70">02　 AFTER</b>
  <footer><button>Pause</button><input aria-label="Rehearsal time" type="range" min="0" max="719" value="0"><span></span></footer>`;
  document.body.append(ui);
  const [close, play, speed, pause] = ui.querySelectorAll('button'), slider = ui.querySelector('input');
  const box = (x, y, z, w, d, h, color) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,d,h), new THREE.MeshBasicMaterial({color}));
    mesh.position.set(x,y,z);
    scene.add(mesh);
    return mesh;
  };
  scene.background = new THREE.Color('#132530');
  box(5,0,-0.062,46,25,0.1,'#374e57');
  for (let x=-16; x<27; x++) {
    box(x,0,-0.007,0.016,24,0.01,'#233941');
    box(x,4,2,0.985,0.18,5,x%4 ? '#223842' : '#1b303b');
    box(x,3.89,0.45,0.98,0.08,0.055,'#b57946');
    box(x,3.87,2.3,0.94,0.05,0.038,'#82bcb7');
    box(x,-0.85,0,0.025,0.26,0.01,'#c9c5a2');
  }
  for (let y=-10;y<5;y++) box(5,y,-0.006,46,0.014,0.01,'#25383f');
  const sets = course?.map(({min,max})=>{
    const x=(min[0]+max[0])/2, w=max[0]-min[0], h=max[2], parts=[];
    parts.push(box(x,0,(h-0.09)/2,w,4,h-0.09,'#415e6b'),box(x,0,h-0.045,w+0.01,4.01,0.09,'#f6b455'),box(x,0,h-0.012,w-0.14,3.87,0.032,'#5a7983'));
    for(let j=0;j<4;j++) parts.push(box(min[0]-0.005,j-1.5,h/2,0.015,0.04,h-0.2,'#203945'));
    for(let j=min[0]+0.12;j<max[0];j+=1) parts.push(box(j,-2,h/2,0.045,0.02,h-0.2,'#203945'));
    return parts;
  });
  const actors = ['before','after'];
  let wide=false, rate=1, running=true, time=0, last=0, frame=-1;
  const station = n => n < 180 ? 0 : n < 420 ? 1 : 2;
  function seek(n) {
    const index = station(n);
    if (sets) sets.forEach((set,i)=>set.forEach(mesh=>mesh.visible=i===index));
    let start=frame+1;
    if(n<frame || n-frame>32 || (course && station(frame)!==index)) {
      start=Math.max(course ? [0,180,420][index] : 0,n-32);
      for(const id of actors) bodies[id].userData.rigFig.mix={};
    }
    for(let k=start;k<=n;k++) actors.forEach((id,i)=>{
      const [x,y,h,mode,u,blend,a,rise,z]= tracks[i][k], e=world.byId[id];
      e.transform={pos:[x,y,z],heading:h};
      e.moving=mode!=='idle'; e.grounded=true; e.locomotion=mode;
      e.gaitPhase=u; e.gaitBlend=blend;
      e.tumble=a ? {axis:[-Math.sin(h),Math.cos(h),0],angle:a,rise,at:0.5} : null;
      sync(e,1/60);
    });
    frame=n; slider.value=n;
    const phase=course ? [0,["Vault","Climb","Shimmy / pull"][index]] : [[165,'Run / stop'],[292,'Reversal'],[428,'Crouch'],[556,'Crawl'],[636,'Recover'],[720,'Roll']].find(([end])=>n<end);
    ui.querySelector('span').textContent=phase[1]+' · '+(n/60).toFixed(1)+'s';
    const W=innerWidth/2,H=innerHeight;
    if(renderer.domElement.clientHeight!==H || renderer.domElement.clientWidth!==innerWidth) renderer.setSize(innerWidth,H);
    camera.aspect=W/H;camera.fov=38;camera.updateProjectionMatrix();
    renderer.setScissorTest(true);
    actors.forEach((id,i)=>{
      actors.forEach(key=>bodies[key].visible=key===id);
      const [x,y]=tracks[i][n], d=Math.max(1,0.84/camera.aspect);
      camera.position.set(x+(wide?-3.6:0.55)*d,y-(wide?4.8:3.85)*d,0.88+(wide?4.7:0.65)*d);
      if (course) {
        const z = tracks[i][n][8], h = z+0.9;
        const dist = (wide ? 6.3 : index === 0 ? 4.8 : 5.25)*d;
        camera.position.set(x-dist*(wide ? 0.65 : 0.33), y-dist*0.9, h+dist*(wide ? 0.8 : 0.24));
        camera.lookAt(x+0.15,y,h);
      } else camera.lookAt(x,y,0.86);
      renderer.setViewport(i*W,0,W,H);renderer.setScissor(i*W,0,W,H);
      renderer.render(scene,camera);
    });
    renderer.setScissorTest(false);
  }
  function tick(now) {
    if(running) time=(time+Math.min(0.1,(now-last)/1000)*rate)%12;
    last=now;
    if(frame!==Math.floor(time*60)) seek(Math.floor(time*60));
    requestAnimationFrame(tick);
  }
  close.onclick=play.onclick=e=>{wide=e.target===play;close.classList.toggle('active',!wide);play.classList.toggle('active',wide);seek(frame)};
  pause.onclick=()=>{running=!running;pause.textContent=running?'Pause':'Play'};
  speed.onclick=()=>{rate=rate===1?0.35:1;speed.textContent=rate+'×'};
  slider.oninput=()=>{if(running) pause.click();time=Number(slider.value)/60;seek(Number(slider.value))};
  addEventListener('resize',()=>seek(frame));
  requestAnimationFrame(tick);
}
