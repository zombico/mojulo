"""Render the real 60 Hz exhibition at 15 fps using the built offline page."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,base64,subprocess,time,tempfile
with tempfile.TemporaryDirectory(dir='.') as tmp,sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ['CHROMIUM'],args=['--disable-extensions','--disable-background-networking','--no-zygote','--disable-dev-tools','--disable-gpu-shader-disk-cache','--js-flags=--optimize-for-size','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':832,'height':468})
 p.add_init_script("const r=requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==='loop'?0:r(cb)")
 p.context.set_offline(True);p.on('pageerror',lambda e:print(str(e)[:300],flush=True))
 p.goto(Path('Artesia-09CD.html').resolve().as_uri(),timeout=120000)
 p.wait_for_function('!!window.crossing',timeout=120000)
 start=time.time()
 for i in range(165):
  result=p.evaluate("""i=>{
   crossing.yard.lesson.film(i*4,+(i>=71))
   return document.getElementById('view').toDataURL('image/jpeg',.97).split(',')[1]
  }""",i)
  (Path(tmp)/f'{i:04}.jpg').write_bytes(base64.b64decode(result))
  if i%12==0:print(i,round(time.time()-start,2),flush=True)
 b.close()
 subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','15','-i',tmp+'/%04d.jpg','-c:v','libx264','-pix_fmt','yuv420p','-crf','16','-movflags','+faststart','-an','Artesia-Tideguard.mp4'],check=True)
