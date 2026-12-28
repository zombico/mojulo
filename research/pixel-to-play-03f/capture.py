from pathlib import Path
import os,json,base64,sys
from playwright.sync_api import sync_playwright
def save(path,raw):
 Path(path).write_bytes(base64.b64decode(raw.split(',')[1]))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 for village in sys.argv[1:]:
  p=b.new_page(viewport={'width':768,'height':432})
  errors=[]
  p.on('console',lambda m:errors.append(m.text[:550]) if m.type=='error' else None)
  p.on('pageerror',lambda e:errors.append(str(e)[:350]))
  p.add_init_script('window.requestAnimationFrame=f=>{window.once=f;return 0}')
  p.goto(Path(os.getenv('PAGE','Kurotani-03F.html')).resolve().as_uri()+'#'+village)
  p.wait_for_function('!!window.study',polling=100)
  movie=os.getenv('MOVIE')
  p.evaluate(Path('capture.js').read_text(),[village,512,288] if movie else [village,640,360])
  if movie:
   Path('frames').mkdir(exist_ok=True)
   for j in range(72):
    save('frames/'+village+str(j).zfill(3)+'.jpg',p.evaluate('i=>window.frame(i)',j))
  else:
   m=p.evaluate('window.measure()')
   print(m,flush=True)
   Path(village+'.json').write_text(json.dumps(m,indent=2))
   save(village+'.png',p.evaluate('window.frame(37,true)'))
  if errors:raise RuntimeError(errors)
  p.close()
 b.close()
