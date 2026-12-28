from pathlib import Path
import os,json,base64,sys
from playwright.sync_api import sync_playwright
def save(path,raw):
 Path(path).write_bytes(base64.b64decode(raw.split(',')[1]))
Path('frames').mkdir(exist_ok=True)
with sync_playwright() as pw:
 for village in sys.argv[1:]:
  frames=[Path(f'frames/{village}{i:03}.jpg') for i in range(127)]
  for retry in range(9):
   if all(f.exists() and f.stat().st_size for f in frames):break
   b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
   try:
    p=b.new_page(viewport={'width':768,'height':432})
    p.add_init_script('window.requestAnimationFrame=f=>{window.once=f;return 0}')
    p.goto(Path('Kurotani-03G.html').resolve().as_uri()+'#'+village)
    p.wait_for_function('!!window.study',polling=100)
    p.evaluate(Path('film.js').read_text(),[448,252])
    n=0
    for i,f in enumerate(frames):
     if f.exists() and f.stat().st_size:continue
     m=p.evaluate('t=>snap(t,false)',i/15)
     save(f,m['data']);n+=1
     if n==40:break
   except Exception as e:print(str(e)[:200],flush=True)
   finally:b.close()
  assert all(f.exists() for f in frames)
