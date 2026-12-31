"""Freeze the native renderer's clock for matched comparison. Keep the world clock live."""
import json, os, sys
from pathlib import Path
from PIL import Image,ImageChops
from playwright.sync_api import sync_playwright

out=Path(sys.argv[1]).resolve()
errors=[]
results={}
def snap(label):
    f=p.frames[-1]
    f.wait_for_selector("canvas")
    # Ask for a native redraw after texture decoding.
    f.evaluate("""async()=>{
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
      window.dispatchEvent(new Event('resize'))
      document.querySelector('canvas').dispatchEvent(new WheelEvent('wheel',{deltaY:100,bubbles:true,cancelable:true}))
      const buttons=[...document.querySelectorAll('.hud button')]
      for(const name of ['tomb','spawn'])buttons.find(b=>b.textContent===name)?.click()
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    }""")
    assert f.evaluate("()=>[document.querySelector('canvas').width,document.querySelector('canvas').height]")==[840,585]
    path=out/(label+'.png')
    p.screenshot(path=str(path))
    im=Image.open(path).convert('RGB')
    assert im.getcolors(2048) is None and path.stat().st_size>150000
    print(label,im.getpixel((420,292)),flush=True)
    return im

def diff(a,b):
    r,g,b=ImageChops.difference(a,b).split()
    peak=ImageChops.lighter(ImageChops.lighter(r,g),b)
    return dict(changed=a.width*a.height-peak.histogram()[0],maxChannel=peak.getextrema()[1])

def open_page(path):
    global p
    p=browser.new_page(viewport=dict(width=840,height=585),device_scale_factor=1,offline=True)
    p.set_default_timeout(125000)
    p.on('pageerror',lambda e:(print('error',str(e)[:140],flush=True),errors.append(str(e)[:140])))
    p.on('console',lambda m:errors.append(m.text[:180]) if m.type=='error' else None)
    p.on('request',lambda r:errors.append(r.url[:80]) if r.url.startswith('http') else None)
    p.add_init_script("""window.__mojClock=500
      const get=URLSearchParams.prototype.get
      URLSearchParams.prototype.get=function(k){return k==='t'?'500':get.call(this,k)}
      document.addEventListener('DOMContentLoaded',()=>{
        const style=document.createElement('style')
        style.textContent='#wrap{width:840px!important;height:585px!important}iframe{position:fixed!important;inset:0!important;width:840px!important;height:585px!important;z-index:20000!important}'
        document.head.append(style)
      })""")
    p.goto(path.as_uri())
    if not path.stem.endswith('-stage') and path.stem!='page-6':
        p.locator('body:not(.busy) #play:not([hidden]) iframe').wait_for()

def state(tick,mode):
    el=p.locator('body:not(.busy) section[data-motion][data-mode="'+mode+'"]')
    el.wait_for()
    obs=json.loads(el.get_attribute('data-motion'))
    assert obs['index']==tick*6 and len(obs['actors'])==2
    print(mode,tick,obs['bytes'],flush=True)
    return obs

def inspect(x,y):
    f=p.frames[-1]
    f.evaluate("""()=>{window.armed=new Promise(resolve=>{
      function arm(e){if(e.data?.inspect){removeEventListener('message',arm);resolve(true)}}
      addEventListener('message',arm)})}""")
    p.evaluate("""()=>{let r=document.querySelector('[data-mode]');delete r.dataset.pixel;r.querySelector('button').click()}""")
    assert f.evaluate('window.armed')
    p.mouse.click(x+.5,y+.5)
    v=json.loads(p.locator('[data-pixel]').first.get_attribute('data-pixel'))
    print('pixel',x,y,v.get('group'),v.get('face'),flush=True)
    assert (x,y)==(v['x'],v['y'])
    return v

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],
        args=['--disable-dev-shm-usage','--num-raster-threads=1','--use-gl=angle','--use-angle=swiftshader',
              '--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-watchdog'])
    if 'studio' in sys.argv:
        frames={}
        for label,file in [('studio',Path(sys.argv[2]).resolve()),('original',out/'original.html'),('finished',out/'finished.html')]:
            open_page(file)
            frames[label]=snap(label)
            p.close()
        results['preservation']=diff(frames['studio'],frames['original'])
        assert results["preservation"]["changed"]==0
        results['finishes']=diff(frames['original'],frames['finished'])
        print(results,flush=True)
    open_page(out/'player.html')
    start=state(0,'initiate')
    initial=snap('initial')
    pts={'oak':(420,329),'steel':(699,268),'drawers':(177,366),'wall':(438,142)}
    observed={k:inspect(*v) for k,v in pts.items()}
    (out/'hits.json').write_text(json.dumps(observed,indent=2)+'\n')
    def poses(s):
        return [{k:v for k,v in a.items() if k!='bytes'} for a in s['actors']]
    frame=p.frames[-1]
    p.get_by_role('button',name='Wait one turn',exact=True).evaluate('b=>b.click()')
    after=state(1,'motion')
    assert poses(start)!=poses(after) and after['bytes']>0
    moved=snap('moved')
    bench=inspect(*pts['oak'])
    p.locator('[aria-label="Lighting"]').select_option(index=1,force=True)
    lit=state(1,'relight')
    assert p.frames[-1]==frame and poses(lit)==poses(after) and lit['bytes']==0
    blue=snap('blue')
    changed=inspect(*pts['oak'])
    work=json.loads(p.locator('section[data-work]').get_attribute('data-work'))
    with p.expect_download() as download:
        p.evaluate("document.getElementById('html').click()")
    download.value.save_as(out/'saved.html')
    p.close()
    open_page(out/'saved.html')
    restored=state(1,'initiate')
    assert poses(restored)==poses(after)
    pin=p.evaluate('mojuloFile.checkpoint.definition.recipes.Quay')
    assert pin['manifest']['lights'][0]['color']=='#428fff'
    reopened=snap('reopened')
    again=inspect(*pts['oak'])
    p.locator('[aria-label="Lighting"]').select_option(index=2,force=True)
    fill=state(1,'relight')
    assert poses(fill)==poses(after) and fill['bytes']==0
    second=snap('second')
    results.update(turn=diff(initial,moved),key=diff(moved,blue),restored=diff(blue,reopened),
                   fill=diff(moved,second),work=work,poseBytes=after['bytes'],relightPoseBytes=lit['bytes'],
                   pixels=observed,bench=[bench,changed,again])
    print({k:v for k,v in results.items() if k not in ['pixels','bench']},errors,flush=True)
    (out/'offline.json').write_text(json.dumps(results,indent=2)+'\n')
    assert not errors
    for name,finish in [('oak','oak'),('steel','steel'),('drawers','kit')]:
        prop=observed[name]['cca']['prop']
        assert prop['id']==name and prop['finish']==finish and prop['ref']==pin['ref']
    assert 'prop' not in observed['wall']['cca']
    for v in [bench,changed,again]:
        assert v['cca']['prop']['id']=='oak' and v['face']==observed['oak']['face']
    assert changed['cca']['prop']['recipe']==pin['digest']!=bench['cca']['prop']['recipe']
    assert bench['rgba']!=changed['rgba']==again['rgba']
    assert results['restored']['changed']==0
    assert all(results[k]['changed']>500 for k in ['turn','key','fill'])
    browser.close()
