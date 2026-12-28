from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,json,os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/tmp/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':800,'height':550})
 p.on('pageerror',lambda e:print('ERROR',str(e)[:300],flush=True))
 p.on('console',lambda m:print(m.text[:500],flush=True) if m.type=='error' else None)
 p.add_init_script('window.requestAnimationFrame=f=>window.once=f')
 p.goto(Path(sys.argv[1]).resolve().as_uri()+'#'+sys.argv[2])
 p.wait_for_timeout(500)
 data=p.evaluate('()=>study.run(480,270,3)')
 print(data,flush=True);Path(sys.argv[2]+'.json').write_text(json.dumps(data,indent=2))
