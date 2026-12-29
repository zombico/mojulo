from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 for v in range(6):
  b=p.chromium.launch(executable_path='/tmp/chromium' if Path('/tmp/chromium').exists() else None,args=['--disable-software-rasterizer','--disable-accelerated-2d-canvas','--no-sandbox','--single-process','--no-zygote','--disable-gpu'])
  t=b.new_page(viewport={'width':375 if v%2 else 1024,'height':930})
  errors=[]
  t.on('pageerror',lambda x:errors.append(str(x)))
  t.goto(Path('Where-the-Light-Lands.html').resolve().as_uri())
  t.locator('#views button').nth(v).click()
  for l in range(2):
   t.locator('#lights button').nth(l).click()
   for j in range(3):
    t.locator('#pairs button').nth(j).click()
    t.evaluate("Promise.all([...document.images].map(i=>i.decode()))")
    assert t.evaluate('[v,l,p,...[...document.images].map(i=>i.naturalWidth)]')==[v,l,j,960,960]
    t.locator('input').press('ArrowRight')
    assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
  assert t.evaluate("document.querySelector('input').value")=='47'
  assert not errors
  if v==0:
   t.locator('#guard').click()
   t.evaluate("Promise.all([...document.images].map(i=>i.decode()))")
   assert t.evaluate("p===3 && q('#b').textContent==='Protected'")
   t.locator('#lights button').nth(0).click()
   assert t.evaluate("p===0 && q('#guard').hidden")
   t.screenshot(path='work/sample.jpg',quality=88)
  print(v,'passed',flush=True)
  b.close()
