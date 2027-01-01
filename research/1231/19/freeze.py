"""Paired times and a negative control on the byte-pinned archive room."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,os,hashlib,json,io,base64
from PIL import Image,ImageChops
root=Path(sys.argv[1]).resolve()
src=root/'isolated/architecture/world.html'
data=src.read_bytes()
prior=json.loads((Path(__file__).resolve().parent/'../18/results.json').read_text())
assert hashlib.sha256(data).hexdigest()==prior['files']['architecture']['sk_fdk5humub5/world.html']
pattern=b'} else if (_freeze !== null) {'
assert data.count(pattern)==1
new=root/'Archive.html'
new.write_bytes(data.replace(pattern,pattern+b'\n  window.__mojClock = _freeze;'))
def compare(a,b):
    diff=ImageChops.difference(a,b)
    r,g,b=diff.split()
    return a.width*a.height-ImageChops.lighter(r,ImageChops.lighter(g,b)).histogram()[0]
def fingerprint(im):return hashlib.sha256(im.tobytes()).hexdigest()
observed={}
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],args=['--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-watchdog'])
    for k,t in enumerate([500,500,1400]):
        p=b.new_page(viewport=dict(width=560,height=390),offline=True,service_workers='block')
        p.set_default_timeout(150000)
        url=new.as_uri()+f'?t={t}'
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)[:100]))
        p.on('request',lambda r:errors.append(r.url[:110]) if r.url!=url and not r.url.startswith(('data:','blob:')) else None)
        p.on('websocket',lambda w:errors.append(w.url[:100]))
        p.goto(url,wait_until='load')
        p.locator('.hud button').first.wait_for()
        p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')
        assert p.evaluate('window.__mojClock')==t
        pair=p.evaluate('''()=>{
          const canvas=document.querySelector('canvas')
          canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:120,bubbles:true,cancelable:true}))
          const zoom=canvas.toDataURL()
          document.querySelector('.hud button').click()
          return [canvas.toDataURL(),zoom]
        }''')
        assert not errors
        for i,x in enumerate(pair):
            im=Image.open(io.BytesIO(base64.b64decode(x.split(',')[1]))).convert('RGB')
            im.save(root/f'room-{k}-{i}.png')
        print(k,t,flush=True)
        p.close()
    b.close()
for idx,label in enumerate(['spawn','zoom']):
    old=[Image.open(root/f'isolated/architecture-{k}-{idx}.png').convert('RGB') for k in range(2)]
    a,b,c=[Image.open(root/f'room-{k}-{idx}.png').convert('RGB') for k in range(3)]
    observed[label]=dict(size=a.size,prior=compare(*old),after=compare(a,b),later=compare(a,c),rgb=list(map(fingerprint,[a,b,c])))
print(observed)
(root/'freeze.json').write_text(json.dumps(dict(views=observed,bytes=new.stat().st_size,sha256=hashlib.sha256(new.read_bytes()).hexdigest()),indent=2))
