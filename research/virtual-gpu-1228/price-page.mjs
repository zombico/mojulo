import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
const dir=process.argv[2]
const code=['merit-gpu','price'].map(n=>readFileSync(new URL('../../world/render/'+n+'.mjs',import.meta.url),'utf8')
  .replace(/^import .*$/gm,'').replaceAll('export ','')).join('\n')
const source=readFileSync(join(dir,'source')).toString('base64')
const frames=JSON.parse(readFileSync(join(dir,'tape.json'))).slice(-36)
writeFileSync(join(dir,'Shrine-10.html'),`<!doctype html><html lang="en"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>Shrine 10 · The price of remembering</title>
<style>
body{margin:0 auto;padding:4vw;max-width:1120px;background:#0d1b21;color:#f7f3e9;font:16px/1.5 system-ui}
header,b{color:#76decc}header{letter-spacing:2px;font-weight:700}h1{font-size:clamp(28px,4vw,44px);margin:10px 0}p{max-width:850px;color:#c6d6da}
select,button{color:inherit;background:#18323d;border:1px solid #546870;border-radius:6px;padding:10px;font:inherit;margin:6px 6px 6px 0}button{background:#76decc;color:#10191e;font-weight:bold;cursor:pointer}button:disabled{opacity:.5}
main{display:grid;grid-template-columns:1fr 1fr;gap:20px}canvas{width:100%;background:#122830}table{width:100%;font-variant-numeric:tabular-nums;text-align:right;border-collapse:collapse}th,td{padding:10px;border-bottom:1px solid #37525b}th:first-child,td:first-child{text-align:left}.pick{background:#203d41;color:#86efdb}#msg{min-height:24px;color:#f3c57b}@media(max-width:660px){main{display:block}table{font-size:13px}td,th{padding:4px}}
</style>
<header>MOJULO &nbsp; / &nbsp; VIRTUAL GPU 10</header>
<h1>When does remembering pay?</h1>
<p>Compare direct shading with selective rendering using one, four or eight views. The test chooses a path from four calibration frames and checks it on five later frames.</p>
<select id="kind" aria-label="Workload"><option value="1">Wood grain</option><option value="2">Soft shadow</option><option value="3">Rough reflection</option><option value="4">Surface relief</option></select>
<select id="samples" aria-label="Samples"><option value="0">No extra work</option><option>4</option><option selected>16</option><option>64</option><option>128</option></select>
<button id="go">Test this device</button>
<div id="msg" role="status">Runs locally in WebGPU. No upload.</div>
<p id="device"></p><table><thead><tr><th>Rendering path</th><th>Calibration ms</th><th>Test ms</th><th>Worst test error</th></tr></thead><tbody id="rows"></tbody></table>
<main><div><h3>Direct reference</h3><canvas width=512 height=288></canvas></div><div><h3 id="comparison">Selective comparison</h3><canvas width=512 height=288></canvas></div></main>
<p>Choose a faster path only if it saves at least 10% on calibration and its worst frame stays within 14.5 RGB error units. Lower error is better. The green row is the original choice, even if the test reveals a miss.</p>
<p>Times are medians. Error is the root mean square difference from the direct image at the same sample count. One view uses current data only. The other selective paths reuse prior background observations. These are offline shader measurements, excluding the recorded planning decisions and display.</p>
<script>
${code}
const tape=${JSON.stringify(frames)}
const source=Uint8Array.from(atob('${source}'),c=>c.charCodeAt(0))
const el=id=>document.getElementById(id),nameOf=h=>h===0?'Direct':h===1?'One view':h+' views'
el('go').onclick=async()=>{
  let d,g
  const k=+el('kind').value,n=+el('samples').value
  el('go').disabled=el('kind').disabled=el('samples').disabled=true
  el('msg').textContent='Preparing WebGPU…'
  el('rows').textContent=''
  try{
    const a=await navigator.gpu?.requestAdapter()
    if(!a)throw Error('No WebGPU adapter. Open in a WebGPU-enabled desktop browser.')
    d=await a.requestDevice({requiredFeatures:a.features.has('timestamp-query')?['timestamp-query']:[]})
    g=await openPrice(d,source)
    el('device').textContent=[a.info?.vendor,a.info?.architecture,a.info?.isFallbackAdapter?'Software fallback':'',g.timing?'Compute timestamps':'Wall time including readback'].filter(Boolean).join(' · ')
    const r=await sweepPrice(g,tape,k,n,i=>el('msg').textContent='Running frame '+(i+1)+' of 16')
    el('rows').innerHTML=r.test.map((x,i)=>'<tr class="'+(x.selected?'pick':'')+'"><td>'+nameOf(x.history)+'</td><td>'+r.training[i].ms.toFixed(2)+'</td><td>'+x.ms.toFixed(2)+'</td><td>'+x.worst.toFixed(2)+'</td></tr>').join('')
    const selected=r.test.find(x=>x.selected)
    const comparison=r.choice||8
    const rec=priced(tape[15],k,n,comparison)
    for(const [i,canvas] of Array.from(document.querySelectorAll('canvas')).entries()){
      const {rgba}=await g.draw(rec,{full:i===0,read:true})
      canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(rgba.buffer),512,288),0,0)
    }
    el('comparison').textContent=nameOf(comparison)+(r.choice?' · chosen':' · alternative')
    el('msg').textContent='Chose '+nameOf(r.choice)+' · '+(r.choice?((1-selected.ms/r.test[0].ms)*100).toFixed(1)+'% time saved vs direct':'no switch')+(selected.worst>14.5?' · test exceeded the error limit':' · within test tolerance')
  }catch(e){el('msg').textContent=e.message}
  finally{g?.destroy();d?.destroy();el('go').disabled=el('kind').disabled=el('samples').disabled=false}
}
</script></html>`)
