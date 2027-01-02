"""Short silent edit of WebGL frames from the game's own replay controls."""
from playwright.sync_api import sync_playwright
import os,base64,time,subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
with TemporaryDirectory(dir='.') as tmp, sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':752,'height':424})
 p.context.set_offline(True)
 p.add_init_script("const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==='loop'?0:raf(cb)")
 p.goto(Path('Artesia-07c.html').resolve().as_uri(),timeout=120000)
 p.wait_for_function('!!window.crossing',timeout=150000)
 i=0;start=time.time()
 p.evaluate("crossing.watch('Meadow')")
 for i in range(51):
  result=p.evaluate("""([t,style])=>{
   crossing.setLook(style)
   while(crossing.cursor<t&&!crossing.state.lit)crossing.step()
   crossing.paint()
   return document.getElementById('view').toDataURL('image/jpeg',.96).split(',')[1]
  }""",[24+i*5,i//17])
  (Path(tmp)/f'{i:04}.jpg').write_bytes(base64.b64decode(result))
  if i%5==0:print(i,round(time.time()-start,2),flush=True)
 b.close()
 subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','12','-i',tmp+'/%04d.jpg','-c:v','libx264','-pix_fmt','yuv420p','-crf','16','-movflags','+faststart','-an','Lagoona-Three-Meadows.mp4'],check=True)
