from pathlib import Path
import base64,json
from PIL import Image
frames={}
for v in ['cut','market','span']:
    for k in 'ABCDE':
        p=Path(v+k+'.webp')
        with Image.open(p) as im:
            assert im.size==(1920,1080)
            im.load()
        frames[v+k]='data:image/webp;base64,'+base64.b64encode(p.read_bytes()).decode()
assert len(set(frames.values()))==15
html="""<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>Bellwater · Study 3E.1</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#141918;color:#efece3;font:15px system-ui}main{max-width:1600px;margin:auto;padding:20px 3vw}
header,nav,footer,section{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
header{margin-bottom:16px}h1{font:normal 30px Georgia;margin:0}small{letter-spacing:2px;font:12px monospace;color:#ebbb7b}
button{color:#c5ceca;background:#242c2b;border:1px solid #36413e;cursor:pointer;border-radius:5px;padding:9px 14px;font:inherit}
button:hover{border-color:#e9b76f}button[aria-pressed=true]{background:#f3c58a;color:#191c19}
nav{gap:5px}figure{position:relative;margin:14px 0;overflow:hidden;aspect-ratio:16/9;background:#242c2b}
img{display:block;width:100%}figure img{position:absolute;inset:0}#line{position:absolute;top:0;bottom:0;width:2px;background:white;pointer-events:none}
#drag{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:ew-resize;margin:0}
#drag:focus-visible{opacity:.25}b{position:absolute;bottom:14px;background:#101514df;border-radius:5px;padding:7px 12px;pointer-events:none}
#left{left:14px}#right{right:14px}#grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin:14px 0}
#grid button{padding:0;text-align:left;overflow:hidden}#grid span{display:block;padding:8px 12px}
[hidden]{display:none!important}footer{margin-top:16px;color:#b5bcb6;font-size:14px}p{margin:9px 0;color:#eac592}
@media(max-width:720px){#grid{grid-template-columns:1fr}button{padding:7px 10px}h1{font-size:25px}main{padding:12px}}
</style>
<main><header><h1>Bellwater Cut</h1><small>MOJULO &nbsp; / &nbsp; 3E.1</small>
<nav id=views></nav></header>
<section><nav id=choices></nav><nav id=modes></nav></section>
<figure id=stage><img id=base alt="Selected Bellwater treatment"><img id=over alt="Comparison treatment">
<div id=line></div><input type=range id=drag min=0 max=100 value=50 aria-label="Comparison divider"><b id=left></b><b id=right></b></figure>
<div id=grid hidden></div>
<section><nav id=second></nav><button id=reveal>Reveal treatments</button></section>
<p id=key hidden></p><footer><span>Where did you look first? Where did your eye go next?</span><span>← → change treatment · 1–3 change view</span></footer></main>
<script>
const frames=FRAMES
const $=id=>document.getElementById(id), letters=[...'ABCDE'], views=['cut','market','span']
const names=['Compositional flow','Uniform','Flow with restraint','Procedural rhythm','Focal emphasis']
let view=0,a=0,b=1,mode=0,shown=false
function buttons(id,labels,set,active){
  $(id).replaceChildren(...labels.map((label,i)=>{
    const el=document.createElement('button')
    el.textContent=label
    el.setAttribute('aria-pressed',i===active)
    el.onclick=()=>{set(i); draw(); $(id).children[i]?.focus({preventScroll:true})}
    return el
  }))
}
function split(){
  $('over').style.clipPath='inset(0 0 0 '+$('drag').value+'%)'
  $('line').style.left=$('drag').value+'%'
}
function draw(){
  buttons('views',['Gorge','Market','Bridge'],i=>view=i,view)
  buttons('choices',letters,i=>{a=i;if(a===b)b=(a+1)%5},a)
  buttons('modes',['Single','Split','All five'],i=>mode=i,mode)
  buttons('second',letters.map(x=>'Right '+x),i=>{b=i;if(a===b)a=(b+4)%5},b)
  const src=i=>frames[views[view]+letters[i]]
  const title=i=>letters[i]+(shown?' · '+names[i]:'')
  $('stage').hidden=mode===2
  $('grid').hidden=mode!==2
  for(const id of ['over','drag','line','right','second'])$(id).hidden=mode!==1
  $('base').src=src(a)
  $('over').src=src(b)
  $('left').textContent=title(a)
  $('right').textContent=title(b)
  $('grid').replaceChildren()
  if(mode===2)letters.forEach((l,i)=>{
    const el=document.createElement('button'),im=new Image(),label=document.createElement('span')
    im.src=src(i); im.alt=l; label.textContent=title(i)
    el.append(im,label);el.onclick=()=>{a=i;b=(a+1)%5;mode=0;draw();window.scrollTo(0,0)}
    $('grid').append(el)
  })
  $('reveal').textContent=shown?'Hide treatments':'Reveal treatments'
  $('key').hidden=!shown
  $('key').textContent=letters.map((l,i)=>title(i)).join('   /   ')
  split()
}
$('drag').oninput=split
$('reveal').onclick=()=>{shown=!shown;draw()}
document.onkeydown=e=>{
  if(e.target===$('drag'))return
  if(['1','2','3'].includes(e.key)) view=Number(e.key)-1
  else if(['ArrowLeft','ArrowRight'].includes(e.key)){
    a=(a+(e.key==='ArrowRight'?1:4))%5
    if(a===b)b=(a+1)%5
  }else return
  e.preventDefault();draw()
}
draw()
</script></html>"""
Path('Bellwater-3E1.html').write_text(html.replace('FRAMES',json.dumps(frames)))
