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
  p.goto(Path(os.getenv('PAGE','Kurotani-03G.html')).resolve().as_uri()+'#'+village)
  p.wait_for_function('!!window.study',polling=100)
  movie=os.getenv('MOVIE')
  p.evaluate(Path('film.js').read_text(),[448,252] if movie else [768,432])
  Path('frames').mkdir(exist_ok=True)
  log=[]
  for j,t in enumerate([i/15 for i in range(127)] if movie else [.3,1.5,3,4,6.95,8]):
   m=p.evaluate('([t,still])=>snap(t,still)',[t,not movie])
   save('frames/'+village+str(j).zfill(3)+('.jpg' if movie else '.png'),m.pop('data'))
   if errors:raise RuntimeError(errors)
   log.append([t,m['mode'],m['lit'],m['builds']])
  Path(village+('-motion' if movie else '-stills')+'.json').write_text(json.dumps([log,m['events']],indent=1))
  print(village,m['events'],flush=True)
  p.close()
 b.close()
