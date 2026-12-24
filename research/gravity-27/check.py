from pathlib import Path
import os,json
from playwright.sync_api import sync_playwright
rows=json.loads(Path('results.json').read_text())
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1180,'height':850})
 p.goto(Path('Gravity-27.html').resolve().as_uri())
 p.locator('main').screenshot(path='Gravity-27-Comparison.png')
 for w in (1180,390):
  p.set_viewport_size(dict(width=w,height=850))
  for r in rows[:16]:
   for group in ['full','compact']:
    q=next(x for x in rows if x['tag']==group and x['world']==r['world'])
    result=p.evaluate("""([i,g])=>{document.querySelector('#pick').value=i;document.querySelector('#compare').value=g;return Array.from(document.querySelectorAll('nav button'),b=>{b.click();return [document.querySelector('#left p').textContent,document.querySelector('#right p').textContent,document.documentElement.scrollWidth<=innerWidth]})}""",[r['id'],group])
    assert result==[[a['answer']['reason'],z['answer']['reason'],True] for a,z in zip(r['tests'],q['tests'])]
 print('384 comparisons checked')
