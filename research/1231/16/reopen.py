"""Unscored offline replay on a reduced display. Never write to the original logs."""
import hashlib, json, os, sys
from pathlib import Path
from PIL import Image,ImageChops
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1]).resolve()
assert (root/'done').exists()
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def sample(browser,key,page,mode):
    out=root/'operator'/key
    out.mkdir(parents=True,exist_ok=True)
    view={'width':1120,'height':780}
    result=dict(page=sha(page),mode=mode,operatorOnly=True,viewport=view,scale=0.5,requests=[],errors=[],frames={})
    ctx=browser.new_context(viewport=view,device_scale_factor=result['scale'],offline=True)
    p=ctx.new_page()
    p.set_default_timeout(210000)
    p.on('pageerror',lambda e:result['errors'].append(str(e)[:160]))
    p.on('request',lambda r:result['requests'].append(r.url[:90]) if r.url.startswith('http') else None)
    def frame(label):
        p.evaluate('()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok())))')
        path=out/(label+'.png')
        p.screenshot(path=str(path))
        result['frames'][label]=sha(path)
        print(key,label,flush=True)
        return Image.open(path).convert('RGB')
    try:
        p.goto(page.as_uri())
        p.wait_for_selector('canvas')
        first=frame('open')
        if mode=='river':
            p.get_by_role('button',name='river',exact=True).click()
            p.wait_for_timeout(1500)
            first=frame('river')
        if mode in ['river','portrait']:
            if mode=='portrait':p.get_by_role('button',name='Play',exact=True).click(timeout=10000)
            p.wait_for_timeout(2200)
            later=frame('later')
            r,g,b=ImageChops.difference(first,later).split()
            result['pixels']=first.width*first.height
            result['over12']=sum(ImageChops.lighter(ImageChops.lighter(r,g),b).histogram()[13:])
    finally:
        ctx.close()
        (out/'audit.json').write_text(json.dumps(result,indent=2)+'\n')
    assert result['frames'] and not result['errors'] and not result['requests'],result
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('MOJULO_CHROMIUM','/tmp/chromium'),
        args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
              '--disable-dev-shm-usage','--ignore-gpu-blocklist','--disable-gpu-watchdog'])
    for key in sys.argv[2:]:
        if key=='portrait':
            sample(browser,key,root/'operator/2/portrait.html','portrait')
        else:
            n,i=key.split('-')
            data=json.loads((root/'observations.json').read_text())['visits'][n]
            page=root/'logs'/n/('page-'+i+'.html')
            assert sha(page)==data['calls'][int(i)-1]['page']
            sample(browser,key,page,data['brief'])
    browser.close()
