"""Short silent edit of WebGL frames from the game's own replay controls."""
from playwright.sync_api import sync_playwright
import os,base64,time,subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
with TemporaryDirectory(dir='.') as tmp, sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':488,'height':590})
 p.context.set_offline(True)
 p.add_init_script("const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==='loop'?0:raf(cb)")
 p.goto(Path('Artesia-09CD.html').resolve().as_uri(),timeout=120000)
 p.wait_for_function('!!window.crossing',timeout=150000)
 p.evaluate("crossing.yard.exit()")
 start=time.time()
 p.evaluate("""()=>{
   const film=document.createElement('canvas');film.width=976;film.height=590
   const ctx=film.getContext('2d')
   window.record=i=>{
    const run=i>=80,t=run?(i-80)/20:i/20,angle=run?-.32+.48*t:-.25+.11*t
    for(let k=0;k<2;k++){
     crossing.studio.film(k,t,angle,run?'run':'salute',!run)
     ctx.drawImage(document.getElementById('view'),488*k,0)
    }
    ctx.fillStyle='#0b182cca';ctx.fillRect(0,548,976,42)
    ctx.fillStyle='#ffdf99';ctx.fillRect(487,0,2,590)
    ctx.textAlign='center';ctx.font='bold 14px sans-serif'
    ctx.fillText('W A Y F I N D E R',244,574);ctx.fillText('J I G S A W   K N I G H T',732,574)
    return film.toDataURL('image/jpeg',.97).split(',')[1]
   }
 }""")
 for i in range(140):
  result=p.evaluate('i=>record(i)',i)
  (Path(tmp)/f'{i:04}.jpg').write_bytes(base64.b64decode(result))
  if i%10==0:print(i,round(time.time()-start,2),flush=True)
 b.close()
 subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','20','-i',tmp+'/%04d.jpg','-c:v','libx264','-pix_fmt','yuv420p','-crf','16','-movflags','+faststart','-an','Artesia-Motion.mp4'],check=True)
