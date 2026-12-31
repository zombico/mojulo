"""Replay the same browser callbacks and examine every submitted pose."""
import os,sys,base64,hashlib,json
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops
out=Path(sys.argv[1]).resolve()
# Use one known simulation clock. The stage retains its real live branch.
# Delay only the child frame callbacks, allowing microtasks between them.
harness="""
if (parent!==window){
  const queue=new Map()
  let serial=0,t=500
  window.requestAnimationFrame=fn=>{queue.set(++serial,fn);return serial}
  window.cancelAnimationFrame=id=>queue.delete(id)
  window.step=async()=>{
    t+=1000/60
    window.__mojClock=t
    for(const [id,fn] of [...queue]){
      if(queue.delete(id))fn(t)
      await Promise.resolve()
    }
  }
  window.log=[]
  const gl=WebGL2RenderingContext.prototype
  let count=0,bytes=0
  for(const k of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','bufferSubData']){
    const original=gl[k]
    gl[k]=function(...a){
      if(k==='bufferSubData')bytes+=a[4]?a[4]*a[2].BYTES_PER_ELEMENT:a[2].byteLength
      else count++
      return original.apply(this,a)
    }
  }
  const encode=a=>{
    const b=new Uint8Array(a.buffer,a.byteOffset,a.byteLength)
    let s=''
    for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192))
    return btoa(s)
  }
  window.begin=capture=>{
    const {renderer,scene}=__mojCast.dbg
    const original=renderer.render.bind(renderer)
    const ctx=renderer.getContext()
    renderer.render=(s,c)=>{
      if(s!==scene)return original(s,c)
      const start=performance.now(),n=count,b=bytes
      original(s,c)
      const row={draws:count-n,bytes:bytes-b,t}
      if(capture){
        const pixels=new Uint8Array(ctx.drawingBufferWidth*ctx.drawingBufferHeight*4)
        ctx.readPixels(0,0,ctx.drawingBufferWidth,ctx.drawingBufferHeight,ctx.RGBA,ctx.UNSIGNED_BYTE,pixels)
        row.rgba=encode(pixels)
        row.parts=[]
        scene.traverse(o=>{
          if(!o.userData.g?.startsWith('actor:'))return
          const g=o.geometry
          row.parts.push([o.userData.g,o.userData.key,o.visible&&o.parent.visible,o.matrixWorld.toArray(),
            encode(g.attributes.position.data.array),encode(g.attributes.color.array),g.index?encode(g.index.array):''])
        })
      }else{
        ctx.readPixels(0,0,1,1,ctx.RGBA,ctx.UNSIGNED_BYTE,new Uint8Array(4))
        row.ms=performance.now()-start
      }
      log.push(row)
    }
  }
}
document.addEventListener('DOMContentLoaded',()=>{
 const sheet=document.createElement('style')
 sheet.textContent='#wrap{width:448px!important;height:312px!important}iframe{position:fixed!important;inset:0!important;width:448px!important;height:312px!important;z-index:20000!important}'
 document.head.append(sheet)
})
"""
def run(pw,name,capture=True):
    browser=pw.chromium.launch(executable_path=os.environ['MOJULO_CHROMIUM'],args=[
        '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-watchdog','--disable-dev-shm-usage'])
    p=browser.new_page(viewport={'width':448,'height':312},offline=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:150]))
    p.on('console',lambda m:errors.append(m.text[:150]) if m.type=='error' else None)
    p.add_init_script(harness)
    p.goto((out/name/'player.html').as_uri(),timeout=90000)
    p.wait_for_selector('iframe',timeout=90000)
    f=p.frames[-1]
    def until(expr):
        for _ in range(900):
            if f.evaluate(expr):return
            p.wait_for_timeout(100)
        raise RuntimeError((expr,errors))
    until('!!(window.__mojCast?.dbg && window.step)')
    for _ in range(4):
        f.evaluate('step()')
        p.wait_for_timeout(60)
    p.wait_for_selector('body:not(.busy) [data-motion]',timeout=60000)
    f.evaluate('v=>begin(v)',capture)
    iterations=[]
    for tick in range(1,2 if capture else 4):
        p.get_by_role('button',name='Wait one turn',exact=True).evaluate('b=>b.click()')
        until('log.length>0')
        for _ in range(5):f.evaluate('step()')
        p.wait_for_selector('body:not(.busy) [data-motion]',timeout=60000)
        receipt=json.loads(p.locator('[data-motion]').get_attribute('data-motion'))
        assert receipt['index']==tick*6 and len(receipt['actors'])==2
        rows=[]
        while f.evaluate('log.length'):
            row=f.evaluate('log.shift()')
            if capture:
                data=base64.b64decode(row.pop('rgba'))
                assert len(data)==448*312*4
                im=Image.frombytes('RGBA',(448,312),data).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
                im.save(out/name/('draw-%02d.png'%len(rows)))
                parts=row.pop('parts')
                assert len(parts)==4 and all(a[2] for a in parts)
                row['mesh']=hashlib.sha256(json.dumps(parts).encode()).hexdigest()
            rows.append(row)
        report={'turn':tick,'receipt':receipt,'renders':len(rows),'draws':sum(r['draws'] for r in rows),
          'bytes':sum(r['bytes'] for r in rows),'rows':rows}
        iterations.append(report)
        print(name,tick,report['renders'],report['draws'],report['bytes'],flush=True)
    assert not errors,errors
    browser.close()
    (out/name/('trace.json' if capture else 'timing.json')).write_text(json.dumps(iterations,indent=2)+'\n')
if __name__=='__main__':
    with sync_playwright() as pw:
        for arg in sys.argv[2:]:run(pw,arg.split(':')[0],':' not in arg)
