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

// Only the study panel writes trial inputs. The WebGPU materials, lights,
// geometry projection, shadows and footprint code are the existing paths.
function earthPanel(walkers,stats,hud,trials,command){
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
    walkers.restart({depth:.127,...current.options});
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
    const label=(report.head*1000).toFixed(1)+' mm · '+report.failed+' tipped · '+
      (report.downstream*1000).toFixed(2)+' L across · '+report.plants+' wet steps · '+marks.length+' prints';
    if(info.textContent!==label)info.textContent=label;
  }};
}

export function earthMeter(){
  return `(${earthPanel})(walkers,stats,QS.get('hud')!=='0',${JSON.stringify(trials)},${earthInput})`;
}
