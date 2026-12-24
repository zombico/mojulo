from pathlib import Path
import json,os
from playwright.sync_api import sync_playwright
rows=json.loads(Path('results.json').read_text())
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1180,'height':860})
 p.goto(Path('Gravity-23.html').resolve().as_uri())
 p.screenshot(path='/tmp/cover23.png',full_page=True)
 for width in (1180,390):
  p.set_viewport_size(dict(width=width,height=850))
  for i,r in enumerate(rows):
   p.locator('nav button').nth(i//2).click()
   p.locator('.pair button').nth(i%2).click()
   assert p.inner_text('#shot')==r['shot'] and p.inner_text('#log')==r['log']
   assert p.inner_text('#paper')==r['packet']
   if r['i'] in 'edij':
    assert json.loads(Path('mnop'['edij'.index(r['i'])],'ticket.json').read_text())['basis'] in p.inner_text('#dawn')
   assert p.evaluate('document.documentElement.scrollWidth')<=width
 print('24 views checked')
