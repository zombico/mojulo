"""Open a delivered page offline and retain two unprompted frames. Run from a scratch directory."""
import hashlib
import json
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops

def frames(chromium, filename, name, still):
    args = ['--no-sandbox','--enable-unsafe-webgpu','--enable-unsafe-swiftshader',
            '--disable-gpu-watchdog','--use-angle=swiftshader','--use-vulkan=swiftshader',
            '--enable-features=Vulkan','--disable-vulkan-surface']
    path = Path(filename).resolve()
    if "webgpu" not in path.name:
        args = args[:4] + ["--use-gl=angle", "--use-angle=swiftshader"]
    data = dict(source=path.name, sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
                still=still, errors=[], network=[], frames=[])
    query = "still" if still else ""
    if "--river" in sys.argv:
        query += ("&" if query else "")+"cam=river&hud=0"
    data["query"] = query
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=chromium, args=args)
        data['version'] = browser.version
        page = browser.new_page(viewport={'width':640,'height':820 if '--play' in sys.argv else 400})
        page.context.set_offline(True)
        page.on('pageerror', lambda e: data['errors'].append(str(e)[:220]))
        page.on('console', lambda m: data['errors'].append(m.text[:220]) if m.type=='error' else None)
        page.on('request', lambda r: data['network'].append(r.url[:100]) if r.url.startswith('http') else None)
        try:
            page.goto(path.as_uri()+('?' + query if query else ''), timeout=75000)
            if "webgpu" in path.name and page.evaluate("!!window.__stats"):
                page.wait_for_function("window.__stats.firstFrameMs > 0", timeout=90000)
                data["firstFrameMs"] = page.evaluate("window.__stats.firstFrameMs")
            if "--play" in sys.argv:
                page.get_by_role("button", name="Play", exact=True).click(timeout=5000)
                data["play"] = True
            for idx, ms in enumerate([200 if 'firstFrameMs' in data else 6200, 2400]):
                page.wait_for_timeout(ms)
                dest = f'{name}-{idx}.png'
                frame = page.screenshot(path=dest,timeout=75000)
                data['frames'].append(hashlib.sha256(frame).hexdigest())
            a, b = [Image.open(f'{name}-{idx}.png').convert('RGB') for idx in (0, 1)]
            delta = ImageChops.difference(a,b)
            data['pixelsChanged'] = sum(max(c)>4 for c in delta.get_flattened_data())
            data['body'] = page.locator('body').inner_text(timeout=3500)[:200]
        except Exception as e:
            data['errors'].append(str(e)[:250])
        finally:
            Path(name+'.json').write_text(json.dumps(data, indent=2)+'\n')
            browser.close()

if __name__ == '__main__':
    frames(*sys.argv[1:4], '--still' in sys.argv)
