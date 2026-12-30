"""Independently reopen actual saved pages in offline Chromium. Run from the visit directory."""
import hashlib
import json
import os
from pathlib import Path
import sys
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def changed(a,b):
    diff = ImageChops.difference(Image.open(a).convert('RGB'), Image.open(b).convert('RGB'))
    # Allow small colour differences. Never use this count as a quality score.
    return sum(max(rgb)>12 for rgb in (diff.get_flattened_data() if hasattr(diff,"get_flattened_data") else diff.getdata()))

def check(browser, folder):
    output, previous = {}, None
    for frame in sorted(folder.glob('frame-*.png')):
        i = frame.stem.split('-')[1]
        path = folder/f'page-{i}.html'
        if not path.exists():
            continue
        text = (folder/f'reply-{i}').read_text()
        receipt, _ = json.JSONDecoder().raw_decode(text.lstrip())
        obs = receipt['observation']
        assert obs['captured'] and obs['sha256']==digest(path)
        assert Image.open(frame).size==(obs['width'],obs['height'])
        view = obs.get('viewport', obs)
        ctx = browser.new_context(viewport=dict(width=view['width'], height=view['height']),
                                  device_scale_factor=view.get('deviceScaleFactor',1),offline=True)
        page = ctx.new_page()
        errors, network = [], []
        page.on('pageerror',lambda e: errors.append(str(e)[:150]))
        page.on('request',lambda r: network.append(r.url[:80]) if r.url.startswith('http') else None)
        page.goto(path.resolve().as_uri(), timeout=90000)
        page.wait_for_selector('canvas',timeout=60000)
        page.evaluate('() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r())))')
        saved = folder/f'reopened-{i}.png'
        page.screenshot(path=str(saved),timeout=90000)
        ctx.close()
        info = dict(ref=receipt['ref'],kind=receipt['kind'],page=digest(path),image=digest(frame),
                    size=path.stat().st_size,errors=errors,network=network,
                    differentOnReopen=changed(frame,saved))
        if previous:
            info['differentFromPrevious']=changed(previous,frame)
        output[i]=info
        previous=frame
        print(folder.name,i,info['kind'],info['differentOnReopen'],info.get('differentFromPrevious'),len(errors),len(network),flush=True)
        assert not errors and not network
    (folder/'checks.json').write_text(json.dumps(output,indent=2)+'\n')

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('MOJULO_CHROMIUM','/tmp/chromium'),
        args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for slot in sys.argv[1:]:
        check(browser,Path('logs')/slot)
    browser.close()
