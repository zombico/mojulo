from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 for i in range(7):
  b=p.chromium.launch(executable_path='/tmp/chromium' if Path('/tmp/chromium').exists() else None,args=['--js-flags=--expose-gc','--disable-software-rasterizer','--disable-accelerated-2d-canvas','--no-sandbox','--single-process','--no-zygote','--disable-gpu','--disable-dev-shm-usage','--disable-background-networking','--disable-extensions','--disable-gpu-compositing','--disable-smooth-scrolling','--disable-features=PaintHolding'])
  t=b.new_page(viewport={'width':810,'height':800})
  errors=[]
  t.on('pageerror',lambda x:errors.append(str(x)))
  t.goto(Path('Built-to-Be-Used.html').resolve().as_uri())
  print(i,flush=True)
  t.evaluate('i=>document.querySelectorAll("#views button")[i].click()',i)
  for j in range(4):
   t.evaluate('window.gc?.()')
   t.evaluate('j=>document.querySelectorAll("#modes button")[j].click()',j)
   t.evaluate("Promise.all([...document.images].map(i=>i.decode()))")
   assert t.evaluate('[view,mode,...[...document.images].map(i=>i.naturalWidth)]')==[i,j,1280,1280]
   t.locator('input').press('ArrowRight')
  assert t.evaluate("document.querySelector('input').value")=='47'
  t.set_viewport_size({'width':375,'height':800})
  assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
  assert not errors
  t.evaluate('window.gc?.()')
  b.close()
 print('7 views × 4 comparisons passed. Slider and 375 px viewport passed.')
