// Called before the standard page reads scene.bin or requests a GPU adapter.
// A deliberate stop at a tick makes GPU initialization time irrelevant.
export function beforeGraphics(clock,stats){
  const root=document.createElement('section');
  root.id='independent';
  root.innerHTML=`<style>
  #independent{position:fixed;inset:0;background:#0c131d;z-index:20;display:grid;place-items:center;font:16px system-ui;color:#e8eff6;overflow:auto}
  #independent article{width:min(580px,88vw);padding:28px 0}
  #independent header{font:600 12px monospace;letter-spacing:2px;color:#65e1ce}
  #independent h1{font:650 clamp(28px,5vw,46px)/1.1 system-ui;letter-spacing:-1.6px;margin:14px 0}
  #independent p{line-height:1.55;color:#b7c7d6;margin:12px 0 22px}
  #independent output{display:block;border-block:1px solid #344556;padding:16px 0;font:15px/1.7 monospace;color:#65e1ce}
  #independent input{display:block;width:100%;margin:12px 0 22px;accent-color:#65e1ce}
  #independent label{display:block;margin-top:24px;font-size:14px}
  #independent strong{float:right;font-variant-numeric:tabular-nums}
  #independent button{padding:12px 16px;font:600 14px system-ui;border:0;border-radius:6px;margin:0 8px 8px 0}
  #independent button:disabled{opacity:.45}
  #independent #attach{background:#ffb86c;color:#0c131d}
  </style><article><header>MOJULO  /  02F  ·  WORLD ONLY</header><h1>North Reach</h1>
  <p>Seawater loads the divider. Ash starts walking at tick 150. Advance the world without graphics, then attach WebGPU at the current tick.</p>
  <output></output><label>Advance to <strong></strong><input type="range" min="0" max="360" value="270"></label>
  <button id="advance">Advance world</button><button id="attach">Attach WebGPU</button></article>`;
  document.body.append(root);
  const slider=root.querySelector('input'),advance=root.querySelector('#advance'),attach=root.querySelector('#attach');
  const label=()=>{root.querySelector('strong').textContent=slider.value+' / 360    ·    '+(+slider.value/60).toFixed(2)+' s';};
  function refresh(){
    const r=clock.read();
    stats.worldTick=r.tick;
    root.querySelector('output').textContent='Tick '+r.tick+'   ·   '+r.report.failed+' tipped   ·   '+
      (1000*r.report.downstream).toFixed(2)+' L across   ·   '+r.report.plants+' wet steps';
    slider.min=String(r.tick);
    advance.disabled=r.tick>=360;
    label();
  }
  clock.restart({sea:true});
  slider.oninput=label;
  advance.onclick=()=>{
    clock.advance(+slider.value-clock.tick,i=>({y:i>=150?1:0}));
    slider.value='360';refresh();
  };
  refresh();
  return new Promise(resolve=>{
    attach.onclick=()=>{
      stats.attachedAt=clock.tick;
      root.remove();
      resolve();
    };
  });
}

// Only the controller sends commands. All graphics reads use a detached revision.
export function observeWorld(clock){
  let current=clock.read(),proxy=false,dirty=false;
  function publish(){current=clock.read();}
  return {
    get revision(){return current;},get people(){return current.people;},
    get gate(){return current.gate;},get marks(){return current.marks;},
    get pilot(){return current.pilot;},get time(){return current.time;},
    get proxy(){return proxy;},swap(){proxy=!proxy;},
    toggle(){clock.toggle();publish();},switch(){clock.switch();publish();},
    restart(options,extra){clock.restart(options,extra);proxy=false;publish();dirty=true;},
    walkTo(tick,commands){
      clock.advance(tick-clock.tick,commands??(i=>({y:i>=150?1:0})));
      publish();dirty=true;
    },
    step(dt,x,y){
      const changed=clock.elapsed(dt,()=>({x,y}))||dirty;
      if(current.tick!==clock.tick)publish();
      dirty=false;
      return changed;
    }
  };
}
