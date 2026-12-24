import json,os
from pathlib import Path
from playwright.sync_api import sync_playwright
rows=json.loads(Path('results.json').read_text())
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1150,'height':800})
 p.goto(Path('Gravity-26.html').resolve().as_uri())
 p.locator('main').screenshot(path='Gravity-26-Comparison.png')
 for width in (1150,390):
  p.set_viewport_size(dict(width=width,height=800))
  for i,r in enumerate(rows):
   p.locator('nav button').nth(i//4).click()
   p.locator('#order button').nth(i%4).click()
   assert p.inner_text('#before .paper')==r['s'] and r['reader']['why'] in p.inner_text('#before')
   if 'edit' in r:assert p.inner_text('#after .paper')==r['edit']['s']
   assert p.evaluate('document.documentElement.scrollWidth')<=width
   for button,mask in [('ticket',2),('berth',1)]:
    p.click('#'+button)
    assert p.inner_text('#before .paper')==rows[i^(mask*4)]['s']
    p.click('#'+button)
 print('32 views and 64 swaps checked')
