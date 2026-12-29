// Generate the comparison graphic from a fresh run, one cell per observation.
import {catalog} from '../rulers/studies.mjs'
import {collect,matched,observe} from './experiment.mjs'
import {writeFileSync} from 'node:fs'
import {plan} from './protocol.mjs'
const studies=catalog(),r=matched(studies,collect(studies).pilot)
const trials=studies.map(t=>observe(t,1,Array.from({length:r.frames},(_,i)=>((i+1)*Math.SQRT2)%1-.5)))
const fmt=n=>n.toLocaleString('en-US')
const cards=['uniform','guarded'].map((key,idx)=>{
  const score=r[key]
  const rows=trials.map((trial,i)=>{
    const m=score.modes[i]
    const cells=trial.offers[m].map(x=>x.error===null||x.error>trial.tolerance?'<i class="miss"></i>':'<i></i>').join('')
    return '<div class="row'+(trial.id==='hydro'?' focus':'')+'"><span>'+trial.title+'</span><div class="cells">'+cells+'</div><b>'+plan.rows[m]+'</b></div>'
  }).join('')
  return '<section><h2>'+(idx?'Calibrated allocation':'Equal allocation')+'</h2><div class="score">'+fmt(score.hits)+' <em>/ '+fmt(score.total)+' within tolerance</em></div><p>'+
    (idx?r.upfront+' setup + '+r.perFrame+' blocks × 192':'16 blocks × 192')+' = '+fmt(r.cap)+' blocks</p><div class="row labels"><span>Study</span><span>192 grid positions</span><b>Rows</b></div>'+rows+
    '<div class="bottom"><span>Plot RMS error</span><strong>'+(score.rms*100).toFixed(3)+'%</strong></div></section>'
}).join('')
const page=`<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;width:1460px;background:#f6f5ef;color:#143431;font:18px/1.35 system-ui,sans-serif;padding:42px 49px; font-variant-numeric:tabular-nums}
header,.bottom,footer,.legend{display:flex;justify-content:space-between;align-items:center}
header,.labels{font:600 15px monospace;letter-spacing:1.8px;text-transform:uppercase;color:#31695e}
h1{font:normal 57px/1.05 Georgia,serif;margin:22px 0 9px;letter-spacing:-1.4px}
p{margin:0;color:#506860}main{display:grid;grid-template-columns:1fr 1fr;gap:28px;margin:28px 0 22px}
section{padding:23px 24px 17px;border:1px solid #c8d5cb;background:#fffffb;border-radius:8px}
section+section{background:#eaf3ed;border-color:#adcdc0}
h2{margin:0;font-size:23px;letter-spacing:-.5px}
.score{font:600 44px/1.28 system-ui;color:#106a56;letter-spacing:-1.2px}
em{font:normal 19px system-ui;color:#47605a;letter-spacing:0}
.row{display:grid;grid-template-columns:146px 1fr 56px;align-items:center;min-height:49px;border-top:1px solid #d6dfd7}
.labels{border-top:none;font-size:13px;margin-top:13px;min-height:37px}
.row b{text-align:right;font-weight:500}.cells{display:grid;grid-template-columns:repeat(48,1fr);gap:2px}
i{height:6px;border-radius:1px;background:#248872}.miss{background:#ed6735}
.focus span,.focus b{font-weight:720}
.bottom{border-top:1px solid #bdcec5;margin-top:6px;padding-top:14px}
footer{font-size:16px;color:#34554d;gap:30px}.legend{gap:12px;white-space:nowrap}.legend i{width:14px;height:14px}
</style><header><span>MOJULO &nbsp; / &nbsp; SCIENCE STUDIO</span><span>Virtual GPU &nbsp; / &nbsp; 1228d1</span></header>
<h1>The Price of Precision</h1>
<p>Same total raster budget. Moving 48 rows to the reservoir prevented all 52 misses in this run.</p>
<main>${cards}</main><footer><div class="legend"><i></i> Within tolerance &nbsp; <i class="miss"></i> Missed</div><span>Each mark represents one reading. Plot RMS measures vertical error relative to plot height.</span></footer>`
writeFileSync(process.argv[2]||'precision-plate.html',page)
