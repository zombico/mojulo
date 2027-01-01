"""A separate diagnostic. Toggle the existing recorder in extracted copies only."""
import json,gzip,sys,os,base64,hashlib,io
from pathlib import Path
from PIL import Image,ImageChops
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1]).resolve()
meta=json.loads((root/'build/bake.json').read_text())
def sha(b):return hashlib.sha256(b).hexdigest()
def compare(a,b):
    images=[Image.open(root/(s+'.png')).convert('RGB') for s in (a,b)]
    d=ImageChops.difference(*images)
    return dict(rgb=[sha(im.tobytes()) for im in images],size=d.size,changed=d.width*d.height-ImageChops.lighter(ImageChops.lighter(*d.split()[:2]),d.split()[2]).histogram()[0])
stats={name:compare('visible-'+name,'lean-visible-'+name) for name in ('start','blocked','end','reopen')}
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],args=['--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-watchdog'])
    for key,title in [('gated','Orchard-Night'),('lean','Orchard-Lite')]:
        s=(root/('build/'+title+'.html')).read_text()
        data=gzip.decompress(base64.b64decode(s.split("atob('")[1].split("'")[0]))
        assert sha(data)==meta[key]['stage']
        assert data.count(b'const _capture = false;')==1
        probe=root/(key+'.html')
        probe.write_bytes(data.replace(b'const _capture = false;',b'const _capture = true;'))
        p=b.new_page(viewport=dict(width=840,height=510),offline=True,service_workers='block')
        p.set_default_timeout(180000)
        failures=[]
        p.on('pageerror',lambda e:failures.append(str(e)[:120]))
        p.on('request',lambda r:failures.append(r.url[:108]) if not r.url.startswith(('data:','blob:')) and r.url!=probe.as_uri() else None)
        p.goto(probe.as_uri(),wait_until='load')
        p.wait_for_function('window.__mojCapture?.ready')
        for tick in (1,45,90):
            raw=p.evaluate("""n=>{
                for(let i=1;i<=n;i++)window.__mojCapture.step({dt:1/30,input:{forward:1},draw:i===n})
                return document.querySelector("canvas").toDataURL()
            }""",tick-(0 if tick==1 else 1 if tick==45 else 45))
            png=base64.b64decode(raw.split(',')[1])
            assert len(png)>5000
            (root/f'{key}-{tick}.png').write_bytes(png)
            print(key,tick,len(png),failures,flush=True)
        assert not failures
        p.close()
    b.close()
for tick in (1,45,90):
    stats[str(tick)]=compare('gated-'+str(tick),'lean-'+str(tick))
print({k:v['changed'] for k,v in stats.items()})
(root/'frames.json').write_text(json.dumps(stats,indent=2))
