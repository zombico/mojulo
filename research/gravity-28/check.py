from pathlib import Path
import os,json
from playwright.sync_api import sync_playwright
rows=json.loads(Path('results.json').read_text())
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1180,'height':860})
 p.goto(Path('Gravity-28.html').resolve().as_uri())
 p.locator('main').screenshot(path='Gravity-28-Comparison.png')
 for width in (1180,390):
  p.set_viewport_size(dict(width=width,height=850))
  for r in rows:
   results=p.evaluate("""i=>{document.querySelectorAll('#table button')[i].click();let sel=document.querySelector('#cases');return Array.from(sel.options,op=>{sel.value=op.value;sel.onchange();return [document.querySelector('#right .paper').textContent,document.querySelector('#right p').textContent,document.documentElement.scrollWidth<=innerWidth]})}""",r['i']*5+r['g'])
   assert results==[[r['seed'],t['a']['why'],True] for t in r['tests']]
 print('240 views checked')
