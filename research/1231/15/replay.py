"""Real WebGL calls, held child display clock, matched turns and moving eyes."""
import sys,os,base64,json,hashlib
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'06'))
from compare import harness,out
# Reuse 06's clock and buffer counters, instrument the real shader and ranker.
setup=harness.split('  window.begin=')[0]+r"""
  let picks=0,eyeTime=500
  performance.now=()=>eyeTime
  const sort=Array.prototype.sort
  Array.prototype.sort=function(...args){
    if(this[0]?.[0]?.at?.isVector3 && this[0][0].key?.isVector3) picks++
    return sort.apply(this,args)
  }
  window.widths=[]
  const shader=gl.shaderSource
  gl.shaderSource=function(s,code){
    const loop=code.match(/for \( int i = 0; i < (\d+); i\+\+ \) \{\s*vec3 d = uFLp/)
    if(loop) widths.push(Number(loop[1]))
    return shader.call(this,s,code)
  }
  window.record=()=>{
    const {renderer,scene}=__mojCast.dbg, raw=renderer.render.bind(renderer),ctx=renderer.getContext()
    let cam
    renderer.render=(s,c)=>{
      if(s!==scene)return raw(s,c)
      if(!cam)cam=c
      const n=count,b=bytes
      raw(s,c)
      const w=ctx.drawingBufferWidth,h=ctx.drawingBufferHeight
      const pixels=new Uint8Array(w*h*4)
      ctx.readPixels(0,0,w,h,ctx.RGBA,ctx.UNSIGNED_BYTE,pixels)
      log.push({t,w,h,picks,draws:count-n,bytes:bytes-b,rgba:encode(pixels),on:__mojForm.on(),k:__mojForm.light.K})
    }
    window.look=(x)=>{
      eyeTime+=301
      const c=cam.clone()
      c.position.x=x
      c.lookAt(4,5.57,1.38)
      renderer.render(scene,c)
    }
  }
}
"""+'document.addEventListener'+harness.split('document.addEventListener')[1].replace('448px','840px').replace('312px','585px')
def run(b,name):
    root=out/name
    p=b.new_page(viewport=dict(width=840,height=585),offline=True)
    errors=[]
    p.set_default_timeout(100000)
    p.on('pageerror',lambda e:errors.append(str(e)[:180]))
    p.on('console',lambda m:errors.append(m.text[:180]) if m.type=='error' else None)
    p.on('request',lambda r:errors.append(r.url[:80]) if r.url.startswith('http') else None)
    p.add_init_script(setup)
    p.goto((root/'player.html').as_uri())
    print(name,'open',errors[:1],flush=True)
    p.wait_for_selector('iframe')
    f=p.frames[-1]
    def wait(expr):
        for _ in range(900):
            if errors:raise RuntimeError(errors[:2])
            if f.evaluate(expr):return
            p.wait_for_timeout(110)
        raise RuntimeError(expr)
    wait('!!(window.__mojCast?.dbg && window.step)')
    print(name,'scene',flush=True)
    for _ in range(5):
        f.evaluate('step()')
        p.wait_for_timeout(100)
    def ready():p.wait_for_selector('body:not(.busy) [data-motion]')
    ready()
    f.evaluate('record()')
    def collect(prefix):
        rows=[]
        while f.evaluate('log.length'):
            r=f.evaluate('log.shift()')
            raw=base64.b64decode(r.pop('rgba'))
            assert (r['w'],r['h'])==(840,585)
            im=Image.frombytes('RGBA',(840,585),raw).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
            assert im.getcolors(512) is None
            r['file']=prefix+'-'+str(len(rows))+'.png'
            im.save(root/r['file'])
            r['sha']=hashlib.sha256(raw).hexdigest()
            rows.append(r)
        print(name,prefix,len(rows),[r['picks'] for r in rows],flush=True)
        return rows
    f.evaluate('step()')
    result={'initial':collect('initial')}
    p.get_by_role('button',name='Wait one turn',exact=True).evaluate('b=>b.click()')
    wait('log.length>0')
    for _ in range(5):f.evaluate('step()')
    ready()
    result['motion']=collect('motion')
    result['turn']=json.loads(p.locator('[data-motion]').get_attribute('data-motion'))
    for x in [1.4,2.6,5.7,6.6,4]:f.evaluate('x=>look(x)',x)
    result['eyes']=collect('eyes')
    for i in [1,2,0]:
        p.locator('[aria-label="Lighting"]').select_option(index=i,force=True)
        wait('log.length>0')
        f.evaluate('step()')
        ready()
        wait('log.length>0')
        result['lamp'+str(i)]=collect('lamp'+str(i))
    result['widths']=f.evaluate('widths')
    print(name,'shader',result['widths'],errors[:2],flush=True)
    assert not errors
    (root/'trace.json').write_text(json.dumps(result,indent=2)+'\n')
    p.close()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],args=['--disable-dev-shm-usage',
        '--num-raster-threads=1','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
        '--disable-gpu-watchdog','--ignore-gpu-blocklist'])
    for arg in sys.argv[2:]:run(b,arg)
    b.close()
