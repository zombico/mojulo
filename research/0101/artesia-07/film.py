"""Short silent edit of WebGL frames from the game's own replay controls."""
from playwright.sync_api import sync_playwright
import os,base64,time,subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
with TemporaryDirectory(dir='.') as tmp, sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':864,'height':486})
 p.context.set_offline(True)
 p.add_init_script("const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==='loop'?0:raf(cb)")
 p.goto(Path('Artesia-07.html').resolve().as_uri(),timeout=120000)
 p.wait_for_function('!!window.crossing',timeout=60000)
 i=0;start=time.time()
 for name,first,count in [('Water',0,18),('Wing',370,20),('Water',495,22),('Sail',380,21),('Wing',660,56),('Wing',919,14)]:
  p.evaluate('name=>crossing.watch(name)',name)
  for t in range(first,first+count*4,4):
   result=p.evaluate("""t=>{
    while(crossing.cursor<t&&!crossing.state.lit)crossing.step()
    crossing.paint()
    return document.getElementById('view').toDataURL('image/jpeg',.95).split(',')[1]
   }""",t)
   (Path(tmp)/f'{i:04}.jpg').write_bytes(base64.b64decode(result));i+=1
   if i%10==0:print(i,round(time.time()-start,2),flush=True)
 b.close()
 subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','15','-i',tmp+'/%04d.jpg','-c:v','libx264','-pix_fmt','yuv420p','-crf','17','-movflags','+faststart','-an','Wings-of-Lagoona.mp4'],check=True)
