"""Embed the actual PNG receipts in a portable distribution report."""
import base64
import hashlib
import json
from pathlib import Path
import sys

root, output = map(Path,sys.argv[1:])
report = json.loads((Path(__file__).parent/'results.json').read_text())
pairs = {}
for n in ['7','10']:
    images = []
    for i in (4,6):
        blob = (root/'trial/logs'/n/f'frame-{i}.png').read_bytes()
        assert hashlib.sha256(blob).hexdigest()==report['visits'][n][i-1]['frame']
        images.append('data:image/png;base64,'+base64.b64encode(blob).decode())
    pairs[n] = images
html = """<!doctype html>
<html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>1231 × 09 · The Distribution</title>
<style>
*{box-sizing:border-box}body{background:#14191b;color:#f5f1e9;font:16px/1.5 system-ui,sans-serif;margin:0}main{max-width:1110px;margin:auto;padding:3vw}
header,nav,figcaption{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center}
header,button,small,figcaption,summary{font:550 12px/1.4 ui-monospace,monospace;letter-spacing:.035em}
header{border-bottom:1px solid #454d52;padding-bottom:14px;color:#f4c88b}
h1,h2{font:normal clamp(42px,6vw,77px)/1.1 Georgia,serif;letter-spacing:-.045em;margin:30px 0 12px}
h2{font-size:32px;letter-spacing:-.03em}p{max-width:79ch;color:#ccd0d0;margin:6px 0 18px}
button{background:transparent;color:#e6e2dc;border:1px solid #586065;padding:9px 12px;cursor:pointer;border-radius:3px}
button[aria-pressed=true],button:hover{background:#f5cd93;color:#131513;border-color:#f5cd93}
section{display:grid;grid-template-columns:minmax(0,1fr) 240px;gap:24px;margin-top:12px}
figure{margin:0}figcaption{color:#abc0bd;margin-top:10px}img{width:100%;display:block;background:#26292b}
aside{border-top:1px solid #777b7a;padding-top:12px}aside b{font:normal 32px Georgia;display:block;margin:12px 0 0}
aside small{color:#f0c38c}aside p{font-size:15px;margin-top:10px}#step{margin-top:20px;color:#95dbbd}
dl{margin:0}dl div{display:grid;grid-template-columns:24% 1fr;gap:14px;border-top:1px solid #465054;padding:14px 0}dt{color:#efc88e}dd{margin:0;color:#d1dad9}
pre{max-height:360px;overflow:auto;font-size:12px;padding:15px;background:#0e1010}details{margin-top:16px}summary{cursor:pointer;color:#9ed9bf}
@media(max-width:740px){main{padding:18px}section{grid-template-columns:1fr;gap:12px}dl div{grid-template-columns:1fr;gap:6px}nav div{display:flex;gap:4px}button{font-size:11px;padding:8px}aside b{font-size:25px}figcaption{font-size:11px}}
</style>
<main><header><span>MOJULO　/　1231 × 09</span><span>LOCAL CANDIDATE　·　31 DEC 2026</span></header>
<h1>The Distribution</h1>
<p>Can a fresh installation show a workshop, accept an edit and show it again in six calls? Both routes did. The CLI example also uses two settings that the creators in 08 had missed.</p>
<nav><div><button id=cli>CLI · adjusted</button> <button id=mcp>MCP · replay</button></div>
<div><button id=before>Before</button> <button id=after>After</button></div></nav>
<section><figure><img id=photo width=840 height=585 style="height:auto" alt="Workshop preview"><figcaption><span id=caption></span><span>840 × 585　/　studio capture</span></figcaption></figure>
<aside><small id=step></small><b id=fit></b><small>PRESS / NEAREST WALL</small>
<p id=readout></p><b id=duration></b><small>OBSERVED EXPORT</small><p id=call></p></aside></section>
<h2>What travelled with the kit</h2>
<dl>
<div><dt>Clean installation</dt><dd>All 10,012 files in the three packages matched the installed copies. The nine studio files supplied separately in 08 now install with the kit. The compiled dashboard is inherited from RC.3.</dd></div>
<div><dt>Workshop</dt><dd>Both edits reveal the workbench. In the CLI replay, reducing the press to 45% and letting the lantern cast its chosen colour gave the masonry a warm glow. The tool and bench still look alike. The scripted replay supplied these settings.</dd></div>
<div><dt>World runtime</dt><dd id=runtime></dd></div>
<div><dt>Remaining limits</dt><dd id=limits></dd></div>
<div><dt>Original plan</dt><dd>All nine phases have a recorded test. The fresh-creator result remains three visible revisions in ten visits. A scripted replay cannot raise that score.</dd></div>
</dl>
<p>Each pair uses the same saved reference. The two routes use different layouts and generated palette seeds. Compare before and after within each route. The times include authoring and capture on a Linux software renderer. They measure neither GPU time nor Mac performance.</p>
<details><summary>Inspect the package checks, timings and file hashes</summary><pre id=raw></pre></details>
</main>
<script>
const images=IMAGES, data=EVIDENCE, el=id=>document.getElementById(id)
let n='7',j=1
function show(){
 const i=j?6:4, c=data.visits[n][i-1], a=data.fit.find(v=>v.slot===n&&v.call===i)
 for (const [id,on] of Object.entries({cli:n==='7',mcp:n==='10',before:!j,after:!!j}))el(id).setAttribute('aria-pressed',String(on))
 el('photo').src=images[n][j]
 el('photo').alt=(n==='7'?'CLI':'MCP')+' workshop '+(j?'after':'before')+' the edit'
 el('caption').textContent=c.ref+'　/　call '+i
 el('step').textContent=(j?'REVISED VIEW':'OPENING VIEW')+'　·　0'+i+' / 06'
 el('fit').textContent=Math.abs(a.wallMm)+' mm '+(a.wallMm<0?'outside':'inside')
 el('readout').textContent=!j?'The press hides the lamp, overlaps the bench and extends above the ceiling.':n==='7'?'The smaller press clears the bench by '+a.benchMm+' mm. The wall now catches the colour of the flame.':'The view is clearer. The press still extends beyond the wall and rises 100 mm above the ceiling.'
 el('duration').textContent=c.seconds.toFixed(1)+' s'
 el('call').textContent=j?data.visits[n][5].over12.toLocaleString('en-US')+' pixels changed by more than 12 levels on at least one RGB channel.':'Two calls remain to edit this world and check the result.'
}
el('cli').onclick=()=>{n='7';show()};el('mcp').onclick=()=>{n='10';show()}
el('before').onclick=()=>{j=0;show()};el('after').onclick=()=>{j=1;show()}
el('runtime').textContent=data.findings.runtime
el('limits').textContent=data.findings.limits
el('raw').textContent=JSON.stringify(data,null,2)
show()
</script></html>"""
output.write_text(html.replace('EVIDENCE',json.dumps(report).replace('<','\\u003c')).replace('IMAGES',json.dumps(pairs)))
