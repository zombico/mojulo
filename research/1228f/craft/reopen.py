"""Inspect a saved HTML page offline. This runs after the participant's call budget."""
import hashlib
import json
import os
from pathlib import Path
import sys
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def compare(a,b):
    diff=ImageChops.difference(Image.open(a).convert('RGB'),Image.open(b).convert('RGB'))
    if diff.size != Image.open(a).size:
        raise ValueError('viewport mismatch')
    pixels=diff.get_flattened_data() if hasattr(diff,'get_flattened_data') else diff.getdata()
    return sum(max(rgb)>12 for rgb in pixels)

def inspect(browser,path,mode):
    i=path.stem.split('-')[1]
    receipt=json.JSONDecoder().raw_decode((path.parent/f'reply-{i}').read_text().lstrip())[0]
    obs=receipt.get('observation',{})
    view=obs.get('viewport',dict(width=1120,height=780,deviceScaleFactor=.5))
    assert obs.get('sha256',digest(path))==digest(path)
    output=dict(page=digest(path),viewport=view,errors=[],requests=[],frames={})
    ctx=browser.new_context(viewport=dict(width=view['width'],height=view['height']),
                            device_scale_factor=view.get('deviceScaleFactor',1),offline=True)
    p=ctx.new_page()
    p.on('pageerror',lambda err: output['errors'].append(str(err)[:180]))
    p.on('request',lambda req: output['requests'].append(req.url[:90]) if req.url.startswith('http') else None)
    def frame(label):
        p.evaluate('() => new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))')
        f=path.with_name(path.stem+'-'+label+'.png')
        p.screenshot(path=str(f),timeout=90000)
        output['frames'][label]=digest(f)
        print(path,label,flush=True)
        return f
    p.goto(path.resolve().as_uri(),timeout=90000)
    p.wait_for_selector('canvas',timeout=60000)
    first=frame('open')
    expected=path.parent/f'frame-{i}.png'
    if expected.exists():
        output['openingDifference']=compare(first,expected)
    if mode=='river':
        output['sun']=p.evaluate('window.__mojSun')
        p.get_by_role('button',name='river',exact=True).click(timeout=45000)
        p.wait_for_timeout(1500)
        a=frame('river')
        p.wait_for_timeout(2200)
        output['changedInRiverView']=compare(a,frame('later'))
    elif mode=='face':
        p.get_by_role('button',name='Play',exact=True).click(timeout=10000)
        p.wait_for_timeout(1700)
        output['changedOnPlay']=compare(first,frame('play'))
    elif mode=='room':
        output['sun']=p.evaluate('window.__mojSun')
    ctx.close()
    assert not output['requests'] and not output['errors'],output
    path.with_suffix('.audit.json').write_text(json.dumps(output,indent=2)+'\n')
    print(json.dumps(output)[:280],flush=True)

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('MOJULO_CHROMIUM','/tmp/chromium'),
        args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-watchdog'])
    for spec in sys.argv[1:]:
        mode,file=spec.split('=',1)
        inspect(browser,Path(file),mode)
    browser.close()
