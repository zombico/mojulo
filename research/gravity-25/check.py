import json,os
from pathlib import Path
from playwright.sync_api import sync_playwright
rows=json.loads(Path('results.json').read_text())
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1180,'height':820})
 p.goto(Path('Gravity-25.html').resolve().as_uri())
 p.locator('main').screenshot(path='Gravity-25-Comparison.png')
 for width in (1180,390):
  p.set_viewport_size(dict(width=width,height=800))
  for i,r in enumerate(rows):
   p.locator('nav button').nth(i//4).click()
   p.locator('#order button').nth(i%4).click()
   for j,z in enumerate([r,rows[(0 if r['k'] in 'CF' else 20)+i%4]]):
    assert p.locator('.paper').nth(j).inner_text()==z['seed']
    assert p.locator('.read').nth(j).inner_text()==z['action']
    assert p.locator('.source').nth(j).text_content()==z['source']
   assert p.evaluate('document.documentElement.scrollWidth')<=width
 print('48 pairs checked')
