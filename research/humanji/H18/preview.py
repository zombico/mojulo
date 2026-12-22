from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 t=b.new_page(viewport={'width':1240,'height':960})
 t.on('pageerror',lambda x:print(str(x)[:300]))
 t.on('console',lambda x:print(x.text[:200]) if x.type=='error' else None)
 t.goto(Path('Humanji-18.html').resolve().as_uri());t.wait_for_timeout(1300)
 print(t.locator('#status').inner_text())
 for id in ['body','portrait','side','rig']:
  t.locator('#'+id).click(timeout=4000);t.wait_for_timeout(500);t.locator('#stage').screenshot(path='/tmp/18'+id+'.png',timeout=6000)
 b.close()
