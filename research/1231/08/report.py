"""Create a local, offline report using only frames returned during the trial."""
import sys,base64,json,hashlib
from pathlib import Path
here=Path(__file__).resolve().parent
root=Path(sys.argv[1])
read=lambda p:json.loads(p.read_text())
data=read(here/'results.json')
briefs=read(here.parent.parent/'1228f/craft/briefs.json')
notes=read(here/'review.json')
plans=read(here/'fit.json')
visits=data['visits']
for n,v in visits.items():
    v.update(notes[n])
    v['pictures']=[]
    for i in v['frames']:
        png=(root/'logs'/n/f'frame-{i}.png').read_bytes()
        assert hashlib.sha256(png).hexdigest()==v['calls'][i-1]['image']
        v['pictures'].append('data:image/png;base64,'+base64.b64encode(png).decode())
template="""<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>The Return of Craft · 1231 / 08</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#15191d;color:#f5f0e7;font:16px/1.5 system-ui,sans-serif}main{max-width:1180px;margin:auto;padding:30px}header,nav,.row,.between,figcaption{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}header,small,figcaption,button,.mono,footer{font:550 12px/1.5 ui-monospace,monospace;letter-spacing:.04em}header{border-bottom:1px solid #454a4f;padding-bottom:16px;color:#efc484}h1{font:normal clamp(44px,6vw,80px)/1.05 Georgia,serif;letter-spacing:-.045em;margin:32px 0 14px}p{color:#c6cbd2;margin:6px 0 15px;max-width:80ch}section{display:grid;grid-template-columns:repeat(3,1fr);margin:24px 0;border-block:1px solid #454a4f;padding:20px 0;gap:20px}section b{font:normal 36px Georgia,serif;color:#f0c987}section small{color:#c3c9cf;margin-left:12px}section div{color:#b3bdc5}button{cursor:pointer;padding:8px 13px;background:transparent;border:1px solid #55616b;color:#f7eedd;border-radius:4px}button:hover,button.on{background:#f0c987;color:#15191d;border-color:#f0c987}nav{justify-content:start;gap:6px}article{display:grid;grid-template-columns:276px 1fr;gap:26px;margin-top:24px}aside button{display:block;width:100%;margin-bottom:6px;text-align:left;letter-spacing:0;padding:10px 12px;font-size:13px}aside span{opacity:.79;display:block;font-size:11px;margin-top:2px}article h2{font:normal 28px Georgia,serif;margin:0}figure{margin:14px 0}img{display:block;max-height:520px;max-width:100%;margin:0 auto}.mat{background:#0b0f11;padding:10px;border-radius:4px}figcaption{color:#c1c7ce;margin-top:9px}figcaption button{padding:5px 10px}#empty{padding:22px;border:1px dashed #606970;margin:14px 0;color:#c4ccd3}blockquote{margin:14px 0;color:#d0d6da;padding-left:16px;border-left:2px solid #e1bb7c;font:italic 18px/1.5 Georgia,serif}.step{border-top:1px solid #353e43;display:grid;grid-template-columns:26px 1fr auto;gap:10px;font:13px/1.5 ui-monospace,monospace;overflow-wrap:anywhere;padding:8px 0}.ok{color:#8edac2}.warn{color:#f2b59d}.muted,footer{color:#aab5bd}#plan{background:#20272d;padding:14px;display:flex;gap:18px;align-items:center;margin:16px 0;font-size:14px;flex-wrap:wrap}#plan[hidden]{display:none}#plan div{flex:1;min-width:165px}#plan p{margin:4px 0}#plan canvas{width:155px;height:155px;max-width:100%}p#change{font-size:14px;color:#c6c0ac}footer{border-top:1px solid #454a4f;margin-top:24px;padding-top:16px}footer p{max-width:98ch}.case{min-width:0}#framebuttons{display:flex;gap:5px}#finding{color:#e4e9ec}#caption{color:#edc282}details{margin-top:14px}summary{cursor:pointer;color:#bdc9d5}details p{font-size:14px}
@media(max-width:750px){main{padding:16px}article{grid-template-columns:1fr;gap:14px}aside{display:grid;grid-template-columns:repeat(2,1fr);column-gap:6px}aside button{font-size:11px;padding:7px}section{gap:8px}section b{font-size:28px}section small{display:block;margin:0;font-size:10px}section div{font-size:13px}header{font-size:10px}.step{font-size:11px;gap:3px}}
</style>
<main><header><span>MOJULO　 /　 1231 × 08</span><span>CREATOR TRIAL　·　31 DEC 2026</span></header>
<h1>The Return of Craft</h1>
<p>Ten fresh creators had six calls each to finish one of three commissions. What could they see, change and see again before the budget ran out?</p>
<section id=metrics></section>
<nav id=filters></nav>
<article><aside id=visits></aside><div class=case>
<div class=between><h2 id=title></h2><small id=caption></small></div>
<blockquote id=brief></blockquote>
<figure id=pic><div class=mat><img id=frame alt=""></div><figcaption><span id=source></span><div id=framebuttons></div></figcaption></figure>
<div id=empty>No opening image reached this agent.</div>
<p id=finding></p><p id=change></p><div id=plan hidden><canvas id=map width=360 height=360 aria-label="Top view of bench and press in the room"></canvas><div><small>ROOM PLAN　/　AFTER THE TRIAL</small><p id=layout></p><p id=scale></p></div></div><div id=steps></div>
<details><summary>How this visit was scored</summary><p id=score></p></details>
</div></article>
<footer><p>Images come directly from the studio replies. A page returned by the studio is counted separately from a returned image. A visible revision requires an observed first view, a successful edit of the same saved reference and a visibly different second view. A later operator inspection cannot earn a point. Seeing a frame alone does not establish motion or material quality.</p>
<p>F07C used the same ten visit assignments. The current kit uses the final guide for all ten, with separate homes, the same six-call adapter and a 150-second timeout. The queue is free. MCP initialization and shutdown can add time. The model sessions and host load can differ. These are local CLI and packed MCP trials.</p></footer></main>
<script>
const data=DATA, briefs=BRIEFS, plans=PLANS, el=id=>document.getElementById(id)
const all=Object.entries(data),title=s=>s[0].toUpperCase()+s.slice(1)
const page=d=>d.calls.some(c=>c.page)
const name=d=>d.visible?'Visible revision':d.frames.length?'First image':page(d)?'Page only':'No page'
function add(parent,tag,text,cls){const node=document.createElement(tag);node.textContent=text;node.className=cls||'';parent.append(node);return node}
for(const [label,prior,count] of [['Received HTML',5,all.filter(([i,d])=>page(d)).length],['Saw a first image',2,all.filter(([i,d])=>d.frames.length).length],['Saw a revision',0,all.filter(([i,d])=>d.visible).length]]){
 const cell=add(el('metrics'),'div','');add(cell,'b',count+' / 10');add(cell,'small','F07C '+prior+' / 10');add(cell,'div',label)
}
function plan(f){
 el('plan').hidden=!f
 if(!f)return
 const ctx=el('map').getContext('2d'),r=f.room,k=360/(Math.max(r.w,r.d)+2.6)
 ctx.clearRect(0,0,360,360)
 ctx.save()
 ctx.translate(180,180);ctx.scale(k,-k);ctx.translate(-r.x-r.w/2,-r.y-r.d/2)
 ctx.fillStyle='#11161c';ctx.fillRect(r.x,r.y,r.w,r.d)
 for(const [box,colour] of [[f.bench,'#8edac2'],[f.press,'#f0b364b5']]){
  ctx.fillStyle=colour;ctx.fillRect(box.min[0],box.min[1],box.max[0]-box.min[0],box.max[1]-box.min[1])
 }
 ctx.strokeStyle='#e4e9ec';ctx.lineWidth=2/k;ctx.strokeRect(r.x,r.y,r.w,r.d);ctx.restore()
 el('layout').textContent='The press (gold) and bench (green) share '+(f.sharedFloorCm2/10000).toFixed(3)+' m² of floor space. The press extends '+f.wallOverrunMm+' mm past the room edge and '+f.ceilingOverrunMm+' mm above the ceiling.'
 el('scale').textContent=(f.largestClearScale?'At '+Math.round(100*f.largestClearScale)+'% scale the press would clear the bench and fit inside the room. ':'No tested scale clears both. ')+'This checks dimensions only. Other props and the camera are outside this check.'
}
function show(n){
 const d=data[n];for(const b of el('visits').children)b.classList.toggle('on',b.dataset.n===n)
 el('title').textContent=title(d.brief)+' · '+n.toString().padStart(2,'0')+' / '+d.surface
 el('caption').textContent=name(d)
 el('brief').textContent=briefs[d.brief]
 el('finding').textContent=d.verdict
 const pair=d.pairs[0]
 el('change').hidden=!pair?.over12
 el('change').textContent=pair?.over12?pair.over12.toLocaleString('en-US')+' of '+pair.pixels.toLocaleString('en-US')+' pixels changed by more than 12 levels in at least one colour channel. That count measures how much changed. The images show whether the edit helped.':''
 el('score').textContent=d.evidence
 el('pic').hidden=!d.frames.length;el('empty').hidden=!!d.frames.length
 plan(null)
 const bar=el('framebuttons');bar.replaceChildren()
 function view(j){
  const c=d.calls[d.frames[j]-1]
  plan(plans[n+'-'+d.frames[j]]?.fit)
  el('frame').src=d.pictures[j];el('frame').alt=title(d.brief)+' at call '+d.frames[j]
  el('source').textContent='Call '+d.frames[j]+' · '+c.ref
  Array.from(bar.children).forEach((b,i)=>b.classList.toggle('on',i===j))
 }
 d.frames.forEach((step,i)=>{add(bar,'button',d.frames.length>1?(i?'After':'Before'):'Call '+step).onclick=()=>view(i)})
 if(d.frames.length)view(0)
 const panel=el('steps');panel.replaceChildren()
 d.calls.forEach((c,i)=>{
   const row=add(panel,'div','','step'),bad=c.exit!==0||c.error
   add(row,'span','0'+(i+1),'muted');add(row,'span',c.tool+(c.format?' · '+c.format:''))
   add(row,'span',c.observed?'Image':c.page?'Page only':c.exit===124?'Time limit':bad?'Failed':'Returned',c.observed?'ok':bad?'warn':'muted')
 })
}
function filter(k){
 const nav=el('visits');nav.replaceChildren()
 for(const b of el('filters').children)b.classList.toggle('on',b.dataset.filter===k)
 const chosen=all.filter(([n,d])=>k==='all'||d.brief===k)
 for(const [n,d] of chosen){
  const b=add(nav,'button',n.padStart(2,'0')+'  '+title(d.brief)+' / '+d.surface)
  add(b,'span',name(d));b.dataset.n=n;b.onclick=()=>show(n)
 }
 show((chosen.find(([n,d])=>d.visible)||chosen.find(([n,d])=>d.frames.length)||chosen[0])[0])
}
for(const k of ['all','workshop','portrait','river']){const b=add(el('filters'),'button',title(k));b.dataset.filter=k;b.onclick=()=>filter(k)}
filter('all')
</script></html>"""
def embed(x):return json.dumps(x,ensure_ascii=False).replace('<','\\u003c')
Path(sys.argv[2]).write_text(template.replace('BRIEFS',embed(briefs)).replace('PLANS',embed(plans)).replace('DATA',embed(visits)))
