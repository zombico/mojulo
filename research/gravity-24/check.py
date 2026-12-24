from pathlib import Path
import json,os
from playwright.sync_api import sync_playwright
rows=json.loads(Path('results.json').read_text())
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1180,'height':860})
 p.goto(Path('Gravity-24.html').resolve().as_uri())
 p.screenshot(path='/tmp/cover24.png',full_page=True)
 for width in (1180,390):
  p.set_viewport_size(dict(width=width,height=850))
  for j,n in enumerate([640,320,160,80,1462,0]):
   p.locator('nav button').nth(j).click()
   for k,r in enumerate(sorted([v for v in rows if v['budget']==n],key=lambda v:v['i'])):
    p.locator('#choice button').nth(k).click()
    assert p.inner_text('#beat')==r['a']['beat']
    assert p.inner_text('#paper')==(r['seed'] or 'No inherited text.')
    assert p.evaluate('document.documentElement.scrollWidth')<=width
 print('30 views checked')
 p.set_viewport_size(dict(width=1160,height=850))
 p.evaluate("""()=>{
 document.querySelector('nav').remove()
 document.querySelector('.row:has(#choice)').remove()
 const r=document.querySelector('.cols')
 r.innerHTML=group(80).slice(0,2).map(v=>'<section><small>80 characters　/　Seed '+v.i.toUpperCase()+'</small><p>'+v.seed+'</p><small>New action</small><div style="font:21px/1.5 Georgia;margin-top:10px">'+v.a.beat+'</div></section>').join('')
 document.querySelector('footer').textContent='The table was in the reader’s commission. The wobble, boot and folded shim appeared independently in both continuations.'
 }""")
 p.locator('main').screenshot(path='Gravity-24-Comparison.png')
