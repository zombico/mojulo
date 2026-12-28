import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
const dir=process.argv[2]
const b64=file=>readFileSync(join(dir,file)).toString('base64')
const gpu=readFileSync(new URL('../../world/render/merit-gpu.mjs',import.meta.url),'utf8').replaceAll('export ','')
const tape=readFileSync(join(dir,'tape.json'),'utf8')
writeFileSync(join(dir,'Shrine-09.html'),`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Shrine 09 · Local WebGPU test</title>
<style>
*{box-sizing:border-box}body{background:#10191e;color:#f5f1e5;font:16px/1.5 system-ui;margin:auto;padding:4vw;max-width:1260px}header{font-size:14px;font-weight:700;letter-spacing:2px;color:#76decc}h1{margin:12px 0;font-size:clamp(28px,4vw,44px)}p{max-width:850px;color:#c4d2d5}button,select{padding:12px 18px;border-radius:6px;border:1px solid #54717b;background:#152b36;color:#fff;font:inherit;margin:4px 6px 0 0}button{background:#76decc;color:#10191e;font-weight:700;cursor:pointer}button:disabled{opacity:.5}main{display:grid;grid-template-columns:repeat(2,1fr);gap:16px}canvas{width:100%;aspect-ratio:16/9;background:#1c3039}table{width:100%;text-align:right;font-variant-numeric:tabular-nums;border-collapse:collapse}td,th{padding:10px;border-bottom:1px solid #37505b}td:first-child,th:first-child{text-align:left}#status{color:#76decc}h3{font-size:16px}small{color:#b8cad0}@media(max-width:650px){main{grid-template-columns:1fr}table{font-size:12px}td,th{padding:6px}}
</style>
<header>MOJULO &nbsp; / &nbsp; VIRTUAL GPU 09</header>
<h1>Which path is faster here?</h1>
<p>Both paths run on this browser's WebGPU adapter. Selective replays recorded sampling decisions and reconstructs detail from recent views. Direct shades all three layers at full resolution.</p>
<select id="scene" aria-label="Scene"><option>Still</option><option>Moving shadows</option><option>Camera turn</option><option>Sparring</option><option selected>Combined motion</option></select><button id="start">Run local test</button>
<p id="status" role="status">Ready. Nothing is uploaded.</p>
<main><div><h3>Selective · WebGPU</h3><canvas width="512" height="288"></canvas></div><div><h3>Direct · WebGPU</h3><canvas width="512" height="288"></canvas></div></main>
<p id="adapter"></p>
<table><thead><tr><th>Median, ms</th><th>Compute</th><th>Queue completion</th><th>With image readback</th></tr></thead><tbody id="results"></tbody></table>
<p id="accuracy"></p><small>36 frames per path in each timing pass. Compute uses optional timestamp queries. Queue completion includes upload, encoding, submission and waiting. Readback uses a separate run. Scene preparation, CPU planning, display and compilation are excluded. This is an offline test, not game FPS.</small>
<script>
${gpu}
const tape=${tape},source='${b64('source')}',checks=${JSON.stringify(Array.from({length:5},(_,i)=>b64('cpu'+i)))}
const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const el=id=>document.getElementById(id)
const median=a=>{if(!a.length)return '—';a.sort((a,b)=>a-b);return ((a[17]+a[18])/2).toFixed(3)}
el('start').onclick=async()=>{
  const section=el('scene').selectedIndex,seq=tape.slice(36*section,36*section+36)
  let g,d
  el('start').disabled=el('scene').disabled=true
  el('results').textContent=el('accuracy').textContent=''
  try{
    el('status').textContent='Preparing pipelines…'
    const a=await navigator.gpu?.requestAdapter()
    if(!a)throw Error('WebGPU unavailable. Open in a WebGPU-enabled browser on desktop.')
    const info=a.info||{}
    el('adapter').textContent=[info.vendor,info.architecture,info.description,info.isFallbackAdapter?'Software fallback':''].filter(Boolean).join(' · ')||'Adapter details unavailable'
    d=await a.requestDevice({requiredFeatures:a.features.has('timestamp-query')?['timestamp-query']:[]})
    g=await openMeritGPU(d,decode(source))
    const times=[0,1].map(()=>[[],[],[]])
    const canvas=document.querySelectorAll('canvas')
    let mismatch=0,worst=0
    for(const full of [true,false])await g.draw(seq[0],{full})
    for(let run=0;run<2;run++)for(let i=0;i<36;i++){
      el('status').textContent=(run?'Checking pixels ':'Measuring without readback ')+(i+1)+' / 36'
      for(const j of i%2?[1,0]:[0,1]){
        const t=performance.now()
        const {rgba,ms}=await g.draw(seq[i],{full:!!j,read:!!run,measure:!!run})
        times[j][run+1].push(performance.now()-t)
        if(ms!==undefined)times[j][0].push(ms)
        if(run&&i===18){
          canvas[j].getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(rgba.buffer),512,288),0,0)
          if(!j){
            const cpu=decode(checks[section])
            for(let k=0;k<cpu.length;k++){
              const diff=Math.abs(cpu[k]-rgba[k+Math.floor(k/3)])
              worst=Math.max(worst,diff)
              if(diff>1)mismatch++
            }
          }
        }
      }
    }
    el('results').innerHTML=times.map((r,i)=>'<tr><td>'+(i?'Direct':'Selective')+'</td>'+r.map(v=>'<td>'+median(v)+'</td>').join('')+'</tr>').join('')
    el('accuracy').textContent='Selective vs CPU, frame 19 · '+mismatch+' of 442,368 channels differ by more than one level. Maximum difference '+worst+'.'
    el('status').textContent='Complete · '+(Number(median(times[0][1]))<Number(median(times[1][1]))?'Selective':'Direct')+' has the shorter median queue time on this run.'
  }catch(e){el('status').textContent=e.message}
  finally{g?.destroy();d?.destroy();el('start').disabled=el('scene').disabled=false}
}
</script></html>`)
