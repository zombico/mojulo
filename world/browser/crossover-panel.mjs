import {createShadowKnowledge} from '../render/shadow-knowledge.mjs'
import {stepsFor} from '../render/manifestation.mjs'
import {calibrateShadows,runAdaptive,runCrossover,levels} from '../render/crossover.mjs'
import {createMaterials} from '../render/frame.mjs'
import data from './stillwater.mjs'

const markup=`
<style>
.mjSweep{width:min(950px,96vw);max-height:94vh;overflow:auto;background:#0b1c24;border:1px solid #48727a;border-radius:16px;color:#edf6f1;font:15px/1.55 system-ui;padding:clamp(15px,3vw,35px)}
.mjSweep::backdrop{background:#030e15db}
.mjSweep h2{font:normal clamp(28px,4vw,42px) Georgia;margin:9px 0}
.mjSweep p{color:#b0cbd1;margin:10px 0 15px}
.mjSweep .bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.mjSweep button,.mjSweep select{border:1px solid #46717a;border-radius:7px;padding:9px 13px;background:#15303c;color:inherit;font:inherit;cursor:pointer}
.mjSweep button.go{background:#98e4ce;color:#082c2a;font-weight:650}
.mjSweep button:disabled{opacity:.45;cursor:default}
.mjSweep small,.mjSweep label{color:#a0ddce;font:600 13px/1.6 monospace}
.mjSweep table{width:100%;font-variant-numeric:tabular-nums;border-collapse:collapse;font-size:14px}
.mjSweep th,.mjSweep td{text-align:right;padding:9px 7px;border-bottom:1px solid #294955;white-space:nowrap}
.mjSweep th:first-child,.mjSweep td:first-child{text-align:left}
.mjSweep th{color:#a0c3ce;font-size:12px}
.mjSweep canvas{display:block;width:100%;height:auto;max-height:28vh;object-fit:contain;margin:16px auto;background:#071820;border-radius:7px}
.mjSweep [hidden]{display:none}
.mjSweep [role=status]{border-left:3px solid #ffbf76;background:#142e39;padding:12px;margin:16px 0;color:#fff2d7}
</style>
<div class="bar"><small style="flex:1">MOJULO &nbsp; / &nbsp; 24Z &nbsp; · &nbsp; WEBGPU</small><button data-x="close">Close</button></div>
<h2 id="sweepTitle">Harbour crossover</h2>
<p>Reliable shadow estimates stay in this browser for matching hardware and detail settings. Check missing or expired estimates, or flag one if performance has changed.</p>
<p data-x="knowledge"></p>
<p>After three quiet seconds, idle time can fund one expired or drifting comparison per minute. Set shadow and idle memory below 32 MiB to pause automatic checks. First calibration is manual.</p>
<div class="bar"><select aria-label="Shadow estimates to check" data-x="scope"><option value="">Only due estimates</option><option value="full.build">Recheck full · build</option><option value="full.retain">Recheck full · retain</option><option value="512.build">Recheck 512 · build</option><option value="512.retain">Recheck 512 · retain</option></select>
<button class="go" data-x="learn">Calibrate 24Z</button><button data-x="forget">Forget saved learning</button></div>
<p>Replay Iva’s slide, step and turn with a fixed 68-box harbour at 0, 4, 16 and 64 taps per selected effect, or vary geometry alone. Extended mode widens the sampling kernel at 256 and 512 taps and may be slow. A tap samples grain, local relief shading or procedural fibres. Each surface trial times full, scheduled, cached and cached + scheduled rendering. Savings compare the last path with full rendering. All four must agree after refinement. The benchmark has its own renderer and leaves your world untouched.</p>
<p>Compare 24V with 24U at the same combined limit for shadow evidence and idle memory. The 24U control reserves 16 MiB for shadows. Each capped pass has 512 gas. Adaptive can switch to unrestricted cached rendering. This comparison uses the selected pair count and a fixed cost.</p>
<div class="bar"><label>Shared memory (MiB) <select data-x="budget"><option>16</option><option>20</option><option selected>24</option><option>28</option><option>32</option></select></label><button data-x="compare64">Compare 24V · 64 taps</button><button data-x="compare256">Compare 24V · 256 taps</button></div>
<p>Audit cached full detail, adaptive scheduling and adaptive with saved estimates. Uses 64 taps and 32 MiB. Calibrate retained 64 taps first. No saved estimates are changed.</p>
<button data-x="audit">Audit saved learning · 64 taps</button>
<pre data-x="comparison" style="white-space:pre-wrap"></pre>
<div class="bar">
<label>Vary <select data-x="workload"><option value="combined">All three effects</option><option value="material">Material synthesis</option><option value="illumination">Relief illumination</option><option value="detail">Procedural detail</option><option value="extended">All three · extended</option><option value="geometry">Geometry only · 24L</option></select></label>
<label>Gas per pass <select data-x="gas"><option>256</option><option selected>512</option><option>1024</option></select></label>
<label>Pairs per level <select data-x="pairs"><option>6</option><option>10</option><option>20</option></select></label>
<button class="go" data-x="run">Run hardware test</button><button data-x="stop" hidden>Stop</button>
<button data-x="save" disabled>Save JSON</button></div>
<div role="status" data-x="message">Keep this tab visible. The test may take several minutes. Results stay on this device.</div>
<canvas hidden data-x="view" width="1200" height="620" aria-label="Isolated harbour replay"></canvas>
<div style="overflow:auto"><table><thead><tr><th data-x="axis">Taps</th><th>Boxes</th><th>Motion saved</th><th>Full ms</th><th>Schedule ms</th><th>Cache ms</th><th>Both ms</th><th>Settled saved</th><th>Wins</th><th>Parity</th></tr></thead><tbody data-x="body"></tbody></table></div>
<p data-x="diagnostic"></p>
<small>PASS RULE</small>
<p>Median paired time must drop by more than 20%, with wins in at least 80% of pairs and a matching final image. Payback uses the same rule with any median time saving. The improvement must hold at all higher levels, including at least one confirmation.</p>
<p>Motion may defer visible detail. Times cover the four views and final refinement, including GPU queue completion. Save the individual trials, motion-only results, adapter details and available GPU timestamps as JSON.</p>`

export function showCrossover({work,context,knowledge=createShadowKnowledge(),apply=()=>false}={}){
  const dialog=document.createElement('dialog')
  dialog.className='mjSweep'
  dialog.innerHTML=markup
  dialog.setAttribute('aria-labelledby','sweepTitle')
  const el=k=>dialog.querySelector('[data-x="'+k+'"]')
  const status=text=>{el('message').textContent=text}
  let controller,report
  const stop=()=>controller?.abort()
  const hidden=()=>{if(document.hidden)stop()}
  function table(rows){
    el('body').replaceChildren()
    const geometry=el('workload').value==='geometry'
    el('axis').textContent=geometry?'Faces':'Taps'
    for(const level of geometry?levels:stepsFor(el('workload').value)){
      const bays=geometry?level:0
      const r=rows.find(row=>geometry?row.bays===bays:row.taps===level)
      const tr=document.createElement('tr'),boxes=68+5*bays
      const values=r?[r.total.full.toFixed(1),
        (r.cacheUnderBudget?.total.full??r.total.limited).toFixed(1),r.cacheOnly?.total.limited.toFixed(1)??'—',
        geometry?'—':r.total.limited.toFixed(1),
        ((1-r.total.ratio)*100).toFixed(1)+'%',r.total.wins+'/'+r.samples.length,r.valid?'Match':'Failed']:['—','—','—','—','—','—','—']
      for(const v of [geometry?boxes*5:level,boxes,r?((1-r.motion.ratio)*100).toFixed(1)+'%':'—',...values]){
        const td=document.createElement('td')
        td.textContent=v
        tr.append(td)
      }
      if(r)tr.style.color=r.valid&&r.total.pass?'#94f0d1':'#ffcc98'
      el('body').append(tr)
    }
  }
  el('close').onclick=()=>dialog.close()
  el('stop').onclick=stop
  dialog.onclose=()=>{stop();dialog.remove()}
  el('save').onclick=()=>{
    if(!report)return
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}))
    link.download='Mojulo-24Z-'+(report.workload??'adaptive')+'-'+report.device+'-'+(report.gas??report.taps)+'.json'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),30000)
  }
  function describe(){
    el('scope').disabled=!context
    if(!context){el('knowledge').textContent='Open a WebGPU view to use saved estimates.';return}
    const state=knowledge.inspect(context)
    const names=xs=>xs.map(x=>x.replace('.', ' ')).join(', ')||'none'
    el('knowledge').textContent=!state.eligible?'Hardware identity unavailable. Diagnostic replay only.':
      (state.durable?'Local storage':'Session only')+' · '+(work?.n??0)+' taps · current '+names(state.current)+' · due '+names(state.due)+(state.drift.length?' · drift '+names(state.drift):'')
    return state
  }
  describe()
  el('learn').onclick=()=>{
    if(context&&el('scope').value){
      knowledge.forget(context,el('scope').value)
      el('scope').value=''
      apply(knowledge.inspect(context).profile)
    }
    const state=describe()
    if(state&&!state.due.length){
      apply(state.profile)
      status('All four estimates are current. No draws needed.')
      return
    }
    start('learn')
  }
  el('forget').onclick=()=>{
    const durable=knowledge.forget()
    apply(null)
    describe()
    el('comparison').textContent=''
    el('save').disabled=true
    report=null
    status(durable?'Saved shadow estimates cleared.':'Session reset. Browser storage unavailable.')
  }
  el('run').onclick=()=>start()
  el('audit').onclick=()=>start('audit')
  el('compare64').onclick=()=>start(64)
  el('compare256').onclick=()=>start(256)
  async function start(taps){
    el('comparison').textContent=''
    controller=new AbortController()
    document.addEventListener('visibilitychange',hidden)
    report=null
    el('save').disabled=true
    el('diagnostic').textContent=''
    for(const k of ['workload','gas','pairs','budget','scope','learn','forget','run','compare64','compare256','audit'])el(k).disabled=true
    el('stop').hidden=false
    el('view').hidden=false
    table([])
    status('Checking the WebGPU adapter…')
    try{
      const materials=createMaterials(Uint8Array.from(atob(data),c=>c.charCodeAt(0)))
      if(taps==='learn'){
        report=await calibrateShadows({knowledge,materials:{...materials,work},canvas:el('view'),pairs:Number(el('pairs').value),
          signal:controller.signal,visible:()=>!document.hidden,
          yieldFrame:()=>new Promise(resolve=>setTimeout(resolve,24)),
          progress:({mode,pair,pairs})=>status('Calibrating · '+mode+' · '+pair+' of '+pairs)})
        const lines=['Median queue completion in ms · '+(work?.n??0)+' taps · '+report.device]
        for(const [mode,rows] of Object.entries(report.samples)){
          const mid=rows.length/2
          const times=['direct','build','retain','release'].filter(name=>rows[0][name]).map(name=>{
            const t=rows.map(r=>r[name].ms).sort((a,b)=>a-b)
            return name+' '+((t[mid-1]+t[mid])/2).toFixed(2)
          })
          lines.push(mode+' · '+times.join(' · '))
          const rule=report.profile?.rules[mode]
          lines.push(rule?'Build × '+rule.build.factor.toFixed(2)+' · retain × '+rule.retain.factor.toFixed(2):'No change')
        }
        el('comparison').textContent=lines.join('\n')
        el('diagnostic').textContent=report.timestampQueries?'GPU pass timings included in JSON when resolved.':'Queue timings only.'
        const installed=report.valid&&report.profile&&apply(report.profile)
        describe()
        status(!report.valid?'Validation failed. No change.':!report.profile?'No reliable hardware update. Existing estimates unchanged.':
          installed?'Active estimates '+report.knowledge.current.length+'/4 · '+report.reused.length+' reused.':'No matching live renderer. Results available in JSON.')
        el('save').disabled=false
        return
      }
      if(taps==='audit'){
        report=await runAdaptive({audit:knowledge,materials,canvas:el('view'),pairs:Number(el('pairs').value),
          signal:controller.signal,visible:()=>!document.hidden,
          yieldFrame:()=>new Promise(resolve=>setTimeout(resolve,24)),
          progress:({pair,pairs})=>status('Hardware audit · '+pair+' of '+pairs)})
        const a=report.audit
        const row=(title,m)=>title+' · '+m.full.toFixed(2)+' → '+m.limited.toFixed(2)+' ms · '+
          ((1-m.ratio)*100).toFixed(1)+'% saved · '+m.wins+'/'+report.pairs+' wins'
        el('comparison').textContent=['Median queue completion · 64 taps · 32 MiB',
          row('Full → adaptive, settled',report.adaptive.total),
          row('Adaptive → learned, motion',a.motion),row('Adaptive → learned, settled',a.total),
          row('Full → learned, settled',report.learned.total),
          'Pairs using evidence '+a.influenced+' · changed decisions '+a.changed].join('\n')
        status('Learning · '+a.verdict)
        el('diagnostic').textContent='Excludes calibration and background checks. Save JSON for per-draw costs.'
        el('save').disabled=false
        return
      }
      if(taps){
        report=await runAdaptive({unified:true,idleBudget:Number(el('budget').value)*1048576,materials,canvas:el('view'),taps,pairs:Number(el('pairs').value),
          signal:controller.signal,visible:()=>!document.hidden,
          yieldFrame:()=>new Promise(resolve=>setTimeout(resolve,24)),
          progress:({pair,pairs})=>status('Adaptive · '+taps+' taps · trial '+pair+' of '+pairs)})
        const lines=['Settled median at '+taps+' taps · cached full '+report.adaptive.total.full.toFixed(1)+' ms']
        for(const [key,name] of [['aware','512 grants'],['adaptive','Adaptive']]){
          const m=report[key].vsSeparate.total
          lines.push(name+' · '+m.full.toFixed(1)+' → '+m.limited.toFixed(1)+' ms · '+((1-m.ratio)*100).toFixed(1)+'% saved · '+m.wins+'/'+report.pairs+' wins')
        }
        const first=report.samples[0]
        const draws=first.aware.draws
        const sum=rows=>rows.reduce((n,d)=>n+d.submissions,0)
        const volume=rows=>(rows.reduce((n,d)=>n+d.pool.allocatedBytes,0)/1048576).toFixed(2)
        const over=rows=>rows.filter(d=>d.collection==='overflow').length
        const created=rows=>rows.reduce((n,d)=>n+d.pool.created,0)
        const mean=rows=>Math.round(rows.reduce((n,d)=>n+d.pool.idleBytes+d.shadow.bytes,0)/rows.length)
        lines.push('First 512-grant trial · 24U → 24V · submissions '+sum(first.prior.draws)+' → '+sum(draws)+
          ' · overflows '+over(first.prior.draws)+' → '+over(draws)+
          ' · allocations '+created(first.prior.draws)+' → '+created(draws)+
          ' · allocation volume (MiB) '+volume(first.prior.draws)+' → '+volume(draws)+
          ' · mean shadow and idle bytes '+mean(first.prior.draws)+' → '+mean(draws))
        lines.push('First fixed trial · shadow decisions')
        lines.push(draws.map(d=>d.view+' '+d.shadow.action).join(' → '))
        el('comparison').textContent=lines.join('\n')
        status(!report.valid?'Image validation failed. Discard the timings.':report.device!=='hardware'?
          'Images matched. No verified hardware result.':'Images matched. Savings are relative to the matching 24U draw.')
        el('save').disabled=false
        return
      }
      report=await runCrossover({materials,reuse:el('workload').value!=='geometry',workload:el('workload').value,canvas:el('view'),gas:Number(el('gas').value),
        pairs:Number(el('pairs').value),signal:controller.signal,visible:()=>!document.hidden,
        yieldFrame:()=>new Promise(resolve=>setTimeout(resolve,24)),
        progress({rows,bays,level,phase,pair,pairs}){
          table(rows)
          status((el('workload').value==='geometry'?(68+5*bays)+' boxes':level+' taps')+' · '+(phase==='building'?'preparing and validating':'pair '+pair+' of '+pairs))
        }})
      table(report.rows)
      const t=report.hardwareCrossover
      const verdict=report.device!=='hardware'?'Adapter is '+report.device+'. No hardware conclusion.':
        report.rows.some(r=>!r.valid)?'Image validation failed. Inspect the exported results.':
        report.workload!=='geometry'?(t?'Sustained settled win from '+t.firstTaps+' taps per effect.':'No sustained settled crossover through '+stepsFor(report.workload).at(-1)+' taps per effect.'):
        t?(t.aboveBoxes?'Crossover above '+t.aboveBoxes+' boxes, confirmed from '+t.firstBoxes+' boxes.':'Already ahead at the smallest level tested.'):
        'No sustained crossover through 388 boxes.'
      const paid=report.payback?.settled
      const summary=report.device==='hardware'&&paid&&!t?
        'Settled time improves from '+paid.firstTaps+' taps per effect. The sustained 20% target was missed.':verdict
      if(report.reuse&&report.device==='hardware'&&report.rows.every(row=>row.valid)){
        const cache=report.reuse.cacheOnly.payback.settled
        const extra=report.reuse.scheduleAfterCache.payback.settled
        status('Both vs full · '+summary+' '+
          (cache?'Caching alone pays from '+cache.firstTaps+' taps. ':'No sustained gain for caching alone. ')+
          (extra?'Scheduling also improves on caching alone from '+extra.firstTaps+' taps.':
            'Scheduling has no confirmed additional saving over caching alone.'))
      }else status(summary)
      const a=report.adapter
      el('diagnostic').textContent=[a.vendor,a.architecture,a.description,
        report.timestampQueries?'GPU probes recorded':'Queue timing only'].filter(Boolean).join(' · ')
      el('save').disabled=false
    }catch(e){
      status(controller.signal.aborted?'Stopped. No crossover recorded.':'Test unavailable. '+e.message+' No hardware result was recorded.')
    }finally{
      document.removeEventListener('visibilitychange',hidden)
      el('stop').hidden=true
      for(const k of ['workload','gas','pairs','budget','scope','learn','forget','run','compare64','compare256','audit'])el(k).disabled=false
      describe()
    }
  }
  el('workload').onchange=()=>{
    report=null
    el('save').disabled=true
    el('diagnostic').textContent=''
    el('comparison').textContent=''
    el('view').hidden=true
    table([])
    if(navigator.gpu)status('Ready. Keep this tab visible during the test.')
  }
  table([])
  document.body.append(dialog)
  dialog.showModal()
  if(!navigator.gpu){
    status('WebGPU is unavailable here. Open this file in a WebGPU-enabled browser on the device you want to measure.')
    for(const key of ['learn','run','compare64','compare256','audit'])el(key).disabled=true
  }
}
