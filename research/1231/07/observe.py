"""Operator-only offline check of trusted outputs from run.mjs, after Node exits."""
import os,sys,json,time,io,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops
out=Path(sys.argv[1]).resolve()
rows=[]
def diff(a,b):
    r,g,b=ImageChops.difference(a,b).split()
    peak=ImageChops.lighter(ImageChops.lighter(r,g),b)
    return dict(changed=a.width*a.height-peak.histogram()[0],max=peak.getextrema()[1],
                over12=sum(peak.histogram()[13:]))
def snap(pw,name,label):
    src=out/(name+'.html')
    digest=hashlib.sha256(src.read_bytes()).hexdigest()
    start=time.monotonic()
    b=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],args=[
        '--disable-dev-shm-usage','--num-raster-threads=1','--use-gl=angle','--use-angle=swiftshader',
        '--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-watchdog'])
    try:
        p=b.new_page(viewport=dict(width=840,height=585),offline=True)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)[:180]))
        p.on('request',lambda r:errors.append(r.url[:80]) if r.url.startswith('http') else None)
        p.add_init_script("""window.__mojClock=500
        const get=URLSearchParams.prototype.get
        URLSearchParams.prototype.get=function(k){return k==='t'?'500':get.call(this,k)}
        document.addEventListener('DOMContentLoaded',()=>{
          const style=document.createElement('style')
          style.textContent='#wrap{width:840px!important;height:585px!important}iframe{position:fixed!important;inset:0!important;width:840px!important;height:585px!important;z-index:20000!important}'
          document.head.append(style)
        })""")
        p.goto(src.as_uri(),timeout=90000)
        p.wait_for_selector('body:not(.busy) [data-motion]',timeout=105000)
        pose=json.loads(p.locator('[data-motion]').get_attribute('data-motion'))
        assert [a['id'] for a in pose['actors']]==['Ira','Tavi'] and pose['index']==0
        p.frames[-1].evaluate("""()=>{window.dispatchEvent(new Event('resize'))
          const buttons=[...document.querySelectorAll('.hud button')]
          for(const name of ['tomb','spawn'])buttons.find(b=>b.textContent===name).click()}""")
        data=p.screenshot(path=str(out/(label+'.png')),timeout=90000)
        im=Image.open(io.BytesIO(data)).convert('RGB')
        assert im.size==(840,585) and im.getcolors(256) is None and not errors,errors
        elapsed=round(1000*(time.monotonic()-start))
        assert hashlib.sha256(src.read_bytes()).hexdigest()==digest
        rows.append(dict(label=label,ms=elapsed,sha256=digest))
        print(label,elapsed,flush=True)
        return im
    finally:b.close()
with sync_playwright() as pw:
    first=snap(pw,'export','before')
    repeat=snap(pw,'export','again')
    revised=snap(pw,'revisedExport','after')
assert rows[0]['sha256']==rows[1]['sha256']!=rows[2]['sha256']
report=dict(size=first.size,clock=500,frames=rows,repeat=diff(first,repeat),edit=diff(first,revised))
(out/'observation.json').write_text(json.dumps(report,indent=2)+'\n')
print(report['repeat'],report['edit'])
assert report['edit']['over12']>report['repeat']['over12']
