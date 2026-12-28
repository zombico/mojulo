from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json
with sync_playwright() as pw:
 for name in ('reed','flint'):
  b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/tmp/chromium'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage','--single-process','--in-process-gpu','--no-zygote','--disable-gpu-compositing'])
  p=b.new_page(viewport={'width':1000,'height':690})
  p.on('pageerror',lambda e:print(str(e)[:200]))
  p.goto(Path('Kurotani-04C.html').resolve().as_uri())
  p.evaluate("document.querySelector('#"+name+"').click();document.querySelector('#benchmark').click()")
  p.wait_for_function('!!window.lastBenchmark',timeout=105000)
  results=p.evaluate('window.lastBenchmark')
  print(results,flush=True)
  Path(name+'-720.json').write_text(json.dumps(results,indent=2))
  b.close()
