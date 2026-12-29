from pathlib import Path
from playwright.sync_api import sync_playwright
import base64
with sync_playwright() as p:
 b=p.chromium.launch(executable_path="/tmp/chromium",args=["--js-flags=--max-old-space-size=100 --max-semi-space-size=2 --optimize-for-size","--num-raster-threads=1","--disable-gpu-compositing","--disable-dev-shm-usage","--no-sandbox","--single-process","--no-zygote","--in-process-gpu","--enable-unsafe-swiftshader","--use-angle=swiftshader"])
 t=b.new_page(viewport={'width':640,'height':584})
 t.on('pageerror',lambda e: print(e,flush=True))
 t.goto(Path('Iris-Vesper-18B.html').resolve().as_uri()+'?capture')
 t.wait_for_function('!!window.show',timeout=30000)
 t.evaluate("""()=>{
 const c=document.createElement('canvas'),g=c.getContext('2d'),o=document.querySelector('#stage canvas:last-child')
 c.width=1280;c.height=664
 window.shot=(f)=>{
 const settings={track:'spar',t:f/240,side:'new',tilt:2,light:-37,panels:false,mood:'focus',take:'iris',style:'iris'}
 show({...settings,mode:'cross',angle:-44,zoom:1.1})
 g.drawImage(o,0,80)
 show({...settings,mode:'portrait',angle:-7,zoom:1.08})
 g.drawImage(o,640,80)
 g.fillStyle='#291c37';g.fillRect(0,0,1280,80)
 g.textAlign='left';g.font='bold 13px Arial';g.fillStyle='#c9aedc';g.fillText('I R I S   V E S P E R     /     M O D E R N   A N I M E   1 8 B     ×     H U M A N J I',31,26)
 g.fillStyle='#fff8fa';g.font='italic bold 30px Georgia,serif';g.fillText('On the Return',30,60)
 g.textAlign='right';g.font='bold 22px Arial';g.fillStyle='#b0f0d8'
 g.fillText(f<74?'Notice':f<=78?'Load':f<87?'Drive':f<93?'Reach':f<103?'Return':'Settle',1165,47)
 g.font='17px monospace';g.fillStyle='#d4c6e3';g.fillText('F '+String(f).padStart(3,'0'),1250,46)
 g.fillStyle='#b0f0d8';g.fillRect(0,77,1280*(f-71)/36,3)
 g.fillStyle='#d7d0e1';g.fillRect(639,80,2,584)
 return c.toDataURL('image/png').split(',')[1]
 }
 }""")
 Path('wide').mkdir(exist_ok=True)
 for f in [90,100,107,77,81]+list(range(71,108)):
  dest=Path('wide')/f'{f}.png'
  if not dest.exists():
   dest.write_bytes(base64.b64decode(t.evaluate('shot('+str(f)+')')))
   print(f,flush=True)
