"""Independent single/overflow lamp tests, actual CCA scenes from 14."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops
import os,json,sys,hashlib
root=Path(sys.argv[1]).resolve()
driver="""
let time=500
performance.now=()=>time
window.measure=(x)=>{
  time+=301
  window.__mojCapture.frame({pos:[x,.38,1.62],target:[3,4.6,1.14],vfov:63,t:500})
  return {slots:__mojForm.on(),width:__mojForm.light.K}
}
"""
observations={}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],args=['--disable-dev-shm-usage',
         '--num-raster-threads=1','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-watchdog'])
    for name in ['one','plain','overflow']:
        observations[name]=[]
        for suffix in ['', '-auto']:
            src=(root/(name+suffix+'.html')).read_text()
            src=src.replace('const _capture = false;','const _capture = true;').replace('</head>','<style>#wrap{width:840px;height:585px}.hud{display:none!important}</style></head>')
            end=src.rindex('</script>')
            file=root/'test.html'
            file.write_text(src[:end]+driver+src[end:])
            p=browser.new_page(viewport=dict(width=840,height=585),offline=True)
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)[:140]))
            p.add_init_script('window.__mojClock=500')
            p.goto(file.as_uri(),timeout=120000)
            p.wait_for_function('window.measure && window.__mojCapture?.ready',timeout=90000)
            captures=[]
            for i,x in enumerate([3,.62,5.22]):
                # Let the native slot fades settle even when the camera crosses the room.
                for _ in range(7 if name=='overflow' else 1):
                    probe=p.evaluate('x=>measure(x)',x)
                path=root/(name+suffix+str(i)+'.png')
                p.screenshot(path=str(path))
                im=Image.open(path).convert('RGB')
                assert im.size==(840,585) and im.getcolors(512) is None
                probe['sha']=hashlib.sha256(im.tobytes()).hexdigest()
                if suffix:
                    ref=Image.open(root/(name+str(i)+'.png')).convert('RGB')
                    bands=ImageChops.difference(ref,im).split()
                    peak=ImageChops.lighter(ImageChops.lighter(*bands[:2]),bands[2])
                    probe['diff']=840*585-peak.histogram()[0]
                    probe['max']=peak.getextrema()[1]
                    assert probe['slots']==observations[name][0][i]['slots']
                captures.append(probe)
            print(name,suffix,[(x['slots'],x['width'],x.get('diff')) for x in captures],errors,flush=True)
            assert not errors
            observations[name].append(captures)
            p.close()
    browser.close()
(root/'views.json').write_text(json.dumps(observations,indent=2)+'\n')
