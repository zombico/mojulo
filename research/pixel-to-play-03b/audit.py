from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,base64,json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__('os').environ.get('CHROME','/tmp/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 for n in sys.argv[2:]:
  p=b.new_page(viewport={'width':1280,'height':720})
  p.on('pageerror',lambda e:print('ERROR',str(e)[:450],flush=True))
  p.on('console',lambda m: print('CONSOLE',m.text[:800],flush=True) if m.type=='error' else None)
  p.add_init_script("window.requestAnimationFrame=f=>{window.drawOnce=f;return 0}")
  p.goto(Path(sys.argv[1]).resolve().as_uri()+'#'+n)
  p.evaluate('document.body.classList.add("clean")')
  p.wait_for_timeout(500)
  print(n,p.evaluate(open(Path(__file__).resolve().parent/'routes.js').read()),flush=True)
  data=[]
  for j in range(7):
   v=p.evaluate('''j=>{
     const gl=study.renderer.getContext(),pixel=new Uint8Array(4)
     if(j===0)study.jump(0)
     if(j>=4)study.cam.position.z-=.25
     let t=performance.now()
     window.drawOnce(100+40*j)
     gl.readPixels(100,100,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
     return {...metrics,ms:Math.round(performance.now()-t),w:gl.drawingBufferWidth,h:gl.drawingBufferHeight,image:j===3?document.querySelector("canvas").toDataURL():null}
    }''',j)
   img=v.pop('image')
   if img:Path(n+'-arrival.png').write_bytes(base64.b64decode(img.split(',')[1]))
   print(j,v,flush=True);data.append(v)
   Path(n+'.json').write_text(json.dumps(data,indent=2))
  p.close()
