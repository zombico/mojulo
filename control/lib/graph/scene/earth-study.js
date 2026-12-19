// Physical inputs only. All trials share the same liquid ID and optics.
export const trials=[
  {id:'base',label:'127 mm',options:{}},
  {id:'early',label:'+1.30 L',options:{},at:0},
  {id:'late',label:'+1.30 L at 4 s',options:{},at:240},
  {id:'bond',label:'Bonded',options:{bonded:true},at:0},
  {id:'heavy',label:'Reinforced',options:{reinforced:true},at:0},
  {id:'viscous',label:'High viscosity',options:{viscosity:.2},at:0}
];

export function earthInput(trial,tick){
  return {y:tick>=150?1:0,...(trial.at===tick?{addDepth:.0002}:{})};
}

// All trials repeat the same stride commands. Wait pauses mid-crossing
// without teleporting the actor. A drain at t runs before step t+1.
export const memoryTrials=[
  {id:'dry',label:'Never flooded',options:{depth:0}},
  {id:'during',label:'Drain at 4 s',options:{},drain:240},
  {id:'brief',label:'One tick',options:{},drain:1},
  {id:'before',label:'Drain at 2.5 s',options:{},drain:150},
  {id:'after',label:'Drain at 6 s',options:{},drain:360},
  {id:'wait',label:'4 s + pause',options:{},drain:240,pause:360}
];
export function memoryInput(trial,tick){
  const walkTick=tick-(trial.pause?Math.min(trial.pause,Math.max(0,tick-trial.drain)):0);
  const resting=trial.pause&&tick>=trial.drain&&tick<trial.drain+trial.pause;
  return {y:!resting&&walkTick>=150&&walkTick<360?1:0,
    ...(tick===trial.drain?{drainTray:true}:{})};
}

export const retentionTrials=[
  {id:'off',label:'Storage off',options:{retain:false},drain:240},
  {id:'hold',label:'Drain at 4 s',options:{},drain:240},
  {id:'short',label:'Drain at 1 s',options:{},drain:60},
  {id:'walk',label:'Walk at 7 s',options:{},drain:240,start:420},
  {id:'control',label:'Walk · storage off',options:{retain:false},drain:240,start:420}
];
export function retentionInput(trial,tick){
  return {y:tick>=trial.start&&tick<trial.start+210?1:0,
    ...(tick===trial.drain?{drainTray:true}:{})};
}

// Only the study panel writes trial inputs. The WebGPU materials, lights,
// geometry projection, shadows and footprint code are the existing paths.
function earthPanel(walkers,stats,hud,trials,command,memory){
  const tray=document.createElement('section');
  tray.id='tray';document.body.append(tray);
  const root=document.createElement('section');
  root.id='earth';
  const style=document.createElement('style');
  style.textContent=`
  #depiction,#bar button:not([data-cam]),#bar span{display:none!important}
  #earth{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:5;background:#101e2bf5;color:#e4edf1;box-shadow:0 4px 22px #0005;border:1px solid #ffffff29;border-radius:13px;padding:11px;width:min(94vw,700px);box-sizing:border-box;text-align:center;font:600 13px system-ui}
  #earth header,#earth nav,#earth label{display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap}
  #earth header{font:600 11px monospace;letter-spacing:.08em;color:#9ed8d2}
  #earth button{border:0;border-radius:6px;background:#263b4f;color:#edf3f9;cursor:pointer;font:inherit;padding:8px;flex:auto}
  #earth button[aria-pressed=true]{background:#ffc27e;color:#0c1724}
  #earth header button{flex:none;font-size:11px;padding:5px 8px}
  #earth nav{margin:6px 0 9px}
  #earth input{flex:1;min-width:80px;accent-color:#ffbf74}
  #earth output{display:block;margin-top:5px;color:#a1e0df;font:12px monospace}
  #earth.small{width:auto;padding:4px}
  #earth.small :is(nav,output,label,span){display:none}
  @media(max-width:620px){#earth{font-size:11px}#earth output{font-size:10px}#earth button{padding:6px}}
  `;
  document.head.append(style);
  root.innerHTML='<header><span>EARTH  /  02L · FRESH WATER</span><button>Hide</button></header><nav></nav><label>Time<input type="range" min="0" max="360" step="1" value="360"><strong></strong></label><output></output>';
  const hide=root.querySelector('button'),slider=root.querySelector('input');
  if(memory==='retention'){
    slider.max='2760';slider.value='600';
    root.querySelector('header span').textContent='EARTH  /  02N · RETAINED WATER';
  }else if(memory){
    slider.max='1320';slider.value='420';
    root.querySelector('header span').textContent='EARTH  /  02M · MATERIAL MEMORY';
  }
  hide.onclick=()=>{root.classList.toggle('small');hide.textContent=root.classList.contains('small')?'Earth ▴':'Hide';hide.blur();};
  const info=root.querySelector('output'),time=root.querySelector('strong');
  let current=trials[1],dirty=true;
  const buttons=trials.map(t=>{
    const b=document.createElement('button');
    b.textContent=t.label;b.dataset.trial=t.id;
    b.onclick=()=>{current=t;dirty=true;b.blur();};
    root.querySelector('nav').append(b);
    return b;
  });
  if(hud)document.body.append(root);
  slider.oninput=()=>{dirty=true;};
  // A trial is a controlled replay. Suppress manual gate and pilot commands.
  addEventListener('keydown',e=>{
    if(['KeyC','KeyL','Space'].includes(e.code))e.stopImmediatePropagation();
  },true);
  function reset(){
    walkers.restart({depth:memory ? .1272 : .127,...current.options});
    walkers.walkTo(+slider.value,i=>command(current,i));
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.trial===current.id)));
    stats.trial=current.id;
  }
  return {paused:true,takeRestore(){
    if(!dirty)return false;
    reset();dirty=false;return true;
  },update(){
    const {tick,report,marks}=walkers.revision;
    stats.worldTick=tick;stats.apron=structuredClone(report);
    time.textContent=(tick/60).toFixed(2)+' s';
    const label=memory==='retention'?
      (report.volume*1000).toFixed(1)+' L free · '+report.retained.map(r=>r.matter+' '+(r.volume*1000).toFixed(2)+' L').join(' · ')+
      ' · '+report.dampPlants+' damp steps · '+marks.length+' prints':memory?
      (report.volume*1000).toFixed(1)+' L free · '+((report.drained??0)*1000).toFixed(1)+' L drained · '+
      report.failed+' tipped · '+report.plants+' wet steps · '+marks.length+' prints':
      (report.head*1000).toFixed(1)+' mm · '+report.failed+' tipped · '+
      (report.downstream*1000).toFixed(2)+' L across · '+report.plants+' wet steps · '+marks.length+' prints';
    if(info.textContent!==label)info.textContent=label;
  }};
}

export function earthMeter(memory=false){
  if(memory==='retention')return `(${earthPanel})(walkers,stats,QS.get('hud')!=='0',${JSON.stringify(retentionTrials)},${retentionInput},'retention')`;
  return `(${earthPanel})(walkers,stats,QS.get('hud')!=='0',${JSON.stringify(memory?memoryTrials:trials)},${memory?memoryInput:earthInput},${memory})`;
}
