from pathlib import Path as P
from html import escape
import json
a=P('../H3/base').read_text().replace('Three Ivas','The space between notes').replace('03','04').replace('One commission, opened in three separate rooms.','Three possible next scenes for Iva and Jean. Read each as a separate future.')
a+='<nav>'+''.join(f'<button onclick="readPart({i})">{x}</button>' for i,x in enumerate(['I','II','III','Compare']))+'</nav>'
for i,key in enumerate(['ash','reed','oak']):
 title,*paras=P(key).read_text().strip().split('\n\n')
 a+=f'<article><h2>{title}</h2><small>Scene {i+1} of 3</small>'
 for p in paras:a+='<p>'+('<i>'+escape(p[1:-1])+'</i>' if p.startswith('*') else escape(p))+'</p>'
 a+=f'''<details><summary>Keep a first impression</summary><textarea aria-label="Impression {i+1}" placeholder="What changed between Iva and Jean?"></textarea><small>Local to this page until closed or reloaded</small></details><button class=next onclick="readPart({i+1})">{"Another version" if i<2 else "Compare the readings"} →</button></article>'''
orig=P('../H3/Humanji-03.html').read_text().split('<article>')[2].split('<details>')[0]
assert 'They’ll wait for you. I’ll see to that.' in orig
a+='<article>'+P('notes').read_text().replace('ORIGINAL',orig.replace('<h2>','<h3>').replace('</h2>','</h3>'))+'</article><footer>'+json.load(open('../M08/Iva.json'))['fiction']['notice']+'</footer></main><script>'+'''
function version(on){
 const el=id=>document.getElementById(id)
 el('short').setAttribute('aria-pressed',!on);el('full').setAttribute('aria-pressed',on)
 el('quote').textContent='Oh, however long you like.'+(on?' They’ll wait for you. I’ll see to that.':'')
 el('meaning').textContent=on?'Jean can now say, “I thought you were watching me.” Iva gave her a reason to take that second breath. A missed entrance can become a matter of trust.':'Jean could reasonably feel cut off. Iva offered her the choice of duration. They may still need to agree on a way to distinguish a breath from an ending.'
}version(true)
'''+P('../H3/Humanji-03.html').read_text().split('<script>')[-1]
assert a.count('<article>')==4
P('Humanji-04.html').write_text(a)
