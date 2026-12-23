from pathlib import Path as P
import json
from html import escape
s=P('base').read_text()+'<nav>'+''.join(f'<button onclick="readPart({i})">{t}</button>' for i,t in enumerate(['I','II','III','Compare']))+'</nav>'
for i,w in enumerate(P('works').read_text().strip().split('\n~\n')):
 title,sub,body=w.split('\n',2)
 s+=f'<article><h2>{title}</h2><small>{sub}</small>'
 for p in body.split('\n\n'):
  s+='<p>'+('<i>'+escape(p[1:-1])+'</i>' if p[0]=='*' else escape(p))+'</p>'
 s+=f'''<details><summary>Keep a first impression</summary><textarea aria-label="First impression of {title}" placeholder="Which moment stayed with you?"></textarea><small>Kept on this page until you close or reload it.</small></details><button class=next onclick="readPart({i+1})">{"Next performance" if i<2 else "Compare the three"} →</button></article>'''
s+='<article>'+P('notes').read_text()+'</article><footer>'+json.load(open('../M08/Iva.json'))['fiction']['notice']+'''</footer></main><script>
function readPart(n){
 document.querySelectorAll('article').forEach((el,i)=>el.hidden=i!==n)
 document.querySelectorAll('nav button').forEach((el,i)=>el.setAttribute('aria-pressed',i===n))
 if(n===3){
 const out=document.getElementById('responses');out.replaceChildren()
 document.querySelectorAll('textarea').forEach((el,i)=>{if(el.value.trim()){
 const h=document.createElement('h3'),p=document.createElement('p')
 h.textContent='Your reading · '+document.querySelectorAll('h2')[i].textContent;p.textContent=el.value;out.append(h,p)}})}
 window.scrollTo(0,0)
}readPart(0)
</script></html>'''
assert s.count('<article>')==4 and s.count('<textarea')==3
P('Humanji-03.html').write_text(s)
