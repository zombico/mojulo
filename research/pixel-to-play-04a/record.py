import os,sys,json,base64
from pathlib import Path as P
from playwright.sync_api import sync_playwright
folder=P('rotation');folder.mkdir(exist_ok=True)
with sync_playwright() as pw:
 for attempt in range(20):
  left=[j for j in range(144) if not (folder/f'{j:03}.jpg').exists()]
  if not left:break
  b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/tmp/chromium'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage','--single-process','--in-process-gpu','--no-zygote','--disable-gpu-compositing'])
  try:
   p=b.new_page()
   p.on('console',lambda m:print(m.text[:250]) if m.type=='error' else None)
   p.add_init_script('window.requestAnimationFrame=f=>window.once=f')
   p.goto(P('Kurotani-04A.html').resolve().as_uri())
   p.evaluate(P('turntable.js').read_text())
   for j in left:
    data=p.evaluate('i=>record(i)',j)
    (folder/f'{j:03}.jpg').write_bytes(base64.b64decode(data.split(',')[1]))
  except Exception as e:print(str(e)[:150],flush=True)
  finally:b.close()
 assert len(list(folder.glob('*.jpg')))==144
