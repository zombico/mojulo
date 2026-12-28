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
  report=p.evaluate(Path('trials.js').read_text())
  Path(village+'.json').write_text(json.dumps(report,indent=1))
  print(village,report['guards'],[(r['name'],r['ok'],r['seen'],r['relit'],r['collision']) for r in report['results']],flush=True)
  assert all(report['guards'].values()) and all(r['ok'] for r in report['results'])
  if errors:raise RuntimeError(errors)
  p.close()
 b.close()
