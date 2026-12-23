from html import escape
from pathlib import Path
import json
notice=json.load(open('../M08/Iva.json'))['fiction']['notice']
title,*parts=Path('source').read_text().strip().split('\n~\n')
html='''<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Humanji · The turn</title>
<style>
*{box-sizing:border-box}body{background:#f7f3e9;color:#202e34;margin:0;font:19px/1.56 Georgia,serif}main{max-width:770px;margin:auto;padding:36px 24px 70px}header,nav,.meta,small,button,summary,footer,b{font:600 12px/1.5 system-ui,sans-serif;letter-spacing:.07em}header{display:flex;justify-content:space-between;border-top:4px solid;padding-top:12px;text-transform:uppercase;color:#175663}h1{font-size:clamp(53px,10vw,88px);font-weight:400;line-height:1;margin:35px 0 12px;letter-spacing:-.05em}.deck{font-style:italic;margin:0 0 32px}nav{display:flex;flex-wrap:wrap;gap:6px;border-bottom:1px solid #bdb8aa;padding-bottom:12px}button{background:none;color:inherit;border:1px solid #bdb8aa;cursor:pointer;padding:10px 12px;border-radius:3px}button:hover,button[aria-pressed=true],.next{background:#175663;color:white;border-color:#175663}article{max-width:660px;margin:auto}h2{font-size:36px;font-weight:400;letter-spacing:-.025em;margin:28px 0 0}.meta,b{color:#955027;text-transform:uppercase}.meta{margin-bottom:28px}.shot{display:grid;grid-template-columns:75px 1fr;margin:22px 0;align-items:baseline}.shot p{margin:0}.shot strong{display:block;font-size:17px;margin-bottom:3px;color:#175663}.script{font:16px/1.5 'Courier New',monospace}.voice{margin:0 0 0 22%}.voice.start{margin-left:37%;font-weight:bold}h3{font-size:22px;line-height:1.25;margin:30px 0 10px}details{margin:36px 0 18px;border-top:1px solid #bdb8aa;padding:16px 0}summary{cursor:pointer;color:#175663}textarea{width:100%;min-height:125px;margin-top:12px;padding:12px;border:1px solid #bbb;background:#fffcf4;font:17px/1.4 Georgia}footer{margin-top:52px;border-top:1px solid #bdb8aa;padding-top:14px;color:#596462;font-weight:400;letter-spacing:.01em} @media(max-width:540px){main{padding:20px 16px}body{font-size:17px}.shot{grid-template-columns:54px 1fr}nav button{flex:1 0 42%}.script{font-size:15px}}@media print{nav,details,button{display:none}article[hidden]{display:block}article+article{break-before:page}main{padding:0}body{font-size:12pt;background:white}.shot{break-inside:avoid}}
</style><main><header><span>Humanji &nbsp; / &nbsp; 01</span><span>Midgard &nbsp; 09</span></header><h1>The turn</h1><p class=deck>Iva has just been promoted. She comes home alone.</p><nav aria-label="Choose a reading">'''
labels=['Silent cinema','Screenplay','Literary','Reading notes']
html+=''.join(f'<button onclick="show({i})">{i+1:02} &nbsp;{t}</button>' for i,t in enumerate(labels))+'</nav>'
md='# Humanji 01 · The turn\n\n*Midgard 09 · Iva has just been promoted. She comes home alone.*\n'
for i,part in enumerate(parts):
 name,sub,*lines=part.splitlines()
 html+=f'<article><h2 tabindex="-1">{name}</h2><div class=meta>{sub}</div><div class="{"script" if i==1 else "body"}">'
 md+=f'\n## {name}\n\n*{sub}*\n'
 for line in lines:
  l=escape(line)
  if '|' in l:
   a,b=l.split('|');html+=f'<div class=shot><b>{a}</b><p><strong>{b}</strong>';md+=f'\n**{a} · {b}**\n'
  elif l.startswith('@'):
   html+='<p class="voice'+(' start' if l=='@IVA' else '')+'">'+l[1:]+'</p>';md+='\n> '+line[1:]+'  '
  elif l.startswith('#'):html+='<h3>'+l[1:]+'</h3>';md+='\n### '+line[1:]+'\n'
  else:
   html+=l+'</p></div>' if i==0 else '<p>'+l+'</p>'
   md+='\n\n'+line+'\n'
 html+='</div>'
 if i<3:html+=f'''<details><summary>Jot down a first impression</summary><textarea aria-label="First impression of {name}" placeholder="What changed for Iva? Which detail gave it away? What remains unclear?"></textarea><small>Kept only while this page stays open.</small></details><button class=next onclick="show({i+1},true)">Next &nbsp; / &nbsp; {labels[i+1]} →</button>'''
 else:html+='<div id=review></div>'
 html+='</article>'
html+='<footer>'+notice+'''</footer></main><script>
function show(i,advance=false){
 document.querySelectorAll('article').forEach((e,j)=>e.hidden=i!==j);
 document.querySelectorAll('nav button').forEach((e,j)=>e.setAttribute('aria-pressed',i===j));
 if(i===3){const box=document.querySelector('#review');box.replaceChildren();document.querySelectorAll('textarea').forEach((t,j)=>{if(t.value.trim()){let h=document.createElement('h3'),p=document.createElement('p');h.textContent='Your reading · '+document.querySelectorAll('h2')[j].textContent;p.textContent=t.value;box.append(h,p)}})}
 if(advance){document.querySelectorAll('h2')[i].focus({preventScroll:true});window.scrollTo(0,0)}
}show(0)</script></html>'''
Path('Humanji-01.html').write_text(html)
Path('Midgard-09.md').write_text(md+'\n---\n\n*'+notice+'*\n')
