"""Replay the emitted rooms offline. Activate the emitter's camera driver
in test copies and inspect the live Three.js scene with an independent ray."""
from pathlib import Path
import json,os,sys,time
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops
out=Path(sys.argv[1]).resolve()
plans=json.loads((out/'predictions.json').read_text())['plans']
driver="""
window.survey = function(shot) {
  window.__mojCapture.frame({...shot.camera,t:500})
  const w=canvas.width,h=canvas.height,gl=renderer.getContext()
  const hits=shot.objects.map(({sample:{x,y},id})=>{
    if(!Number.isFinite(x))return {id}
    const ray=new THREE.Raycaster()
    ray.setFromCamera(new THREE.Vector2((x+.5)*2/w-1,1-(y+.5)*2/h),camera)
    const hit=ray.intersectObjects(scene.children,true).find(({object:o})=>
      o.visible&&o.parent?.visible&&o.userData.g&&o.material.visible&&o.material.opacity>0)
    const bytes=new Uint8Array(4)
    gl.readPixels(x,h-y-1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
    return {id,x,y,group:hit?.object.userData.g,face:hit?.faceIndex,point:hit?.point.toArray(),rgba:[...bytes]}
  })
  return {hits,w,h,eye:camera.position.toArray(),on:__mojForm.on(),lamps:__mojForm.lamps,live:__mojForm.live}
}
"""
def changed(im,other):
    r,g,b=ImageChops.difference(im,other).split()
    return im.width*im.height-ImageChops.lighter(r,ImageChops.lighter(g,b)).histogram()[0]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],
      args=['--disable-dev-shm-usage','--num-raster-threads=1','--use-gl=angle','--use-angle=swiftshader',
            '--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-watchdog'])
    for name,plan in plans.items():
        if len(sys.argv)>2 and name not in sys.argv[2:]:continue
        for _ in range(160):
            if (out/(name+'.json')).exists():break
            time.sleep(1)
        src=(out/(name+'-stage.html')).read_text()
        assert src.count('const _capture = false;')==1
        code=src.replace('const _capture = false;','const _capture = true;').replace('</head>','<style>#wrap{width:840px;height:585px}.hud{display:none!important}</style></head>')
        k=code.rindex('</script>')
        file=out/(name+'-test.html')
        file.write_text(code[:k]+'\n;'+driver+code[k:])
        p=browser.new_page(viewport={'width':840,'height':585},device_scale_factor=1,offline=True)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)[:180]))
        p.on('request',lambda r:errors.append(r.url[:80]) if r.url.startswith('http') else None)
        p.add_init_script('window.__mojClock=500')
        p.goto(file.as_uri(),timeout=90000)
        if errors:raise RuntimeError(errors)
        p.wait_for_function('window.survey && window.__mojCapture?.ready')
        def shoot(shot):return p.evaluate('shot=>window.survey(shot)',plan[shot])
        a=shoot('spawn')
        for _ in range(7):
            b=shoot('review')
            if sorted(b['on'])==sorted(plan['review']['resources']['live']):break
            p.wait_for_timeout(150)
        p.screenshot(path=str(out/(name+'.png')))
        im=Image.open(out/(name+'.png')).convert('RGB')
        assert im.size==(840,585) and im.getcolors(2048) is None
        for hit in b['hits']:
            if 'x' in hit:assert list(im.getpixel((hit['x'],hit['y'])))==hit['rgba'][:3]
        delta=changed(im,Image.open(out/'control.png').convert('RGB'))
        observation=dict(spawn=a,review=b,changed=delta,errors=errors)
        print(name,delta,b['on'],[h.get('group') for h in b['hits']],errors,flush=True)
        (out/(name+'-view.json')).write_text(json.dumps(observation,indent=2)+'\n')
        assert not errors
        p.close()
    browser.close()
