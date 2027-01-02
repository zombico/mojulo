"""Optional silent reel cut from actual WebGL frames of the first input recording."""
from playwright.sync_api import sync_playwright
import os,json,base64,time,subprocess
from pathlib import Path
source=Path('Artesia-06.html').read_text()
# Expose an external animation clock for deterministic offline frame stepping.
offline=source.replace('paint:render,tick,begin','paint(ts){now=ts;render()},tick,begin')
assert offline!=source
scratch=Path('capture-clock.html')
scratch.write_text(offline)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page(viewport={'width':896,'height':504})
 p.context.set_offline(True)
 p.add_init_script("const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==='loop'?0:raf(cb)")
 p.goto(scratch.resolve().as_uri(),timeout=90000)
 p.wait_for_function('!!window.review',timeout=60000)
 p.locator('#begin').click()
 rec=json.load(open('walk.json'));s=rec['stops']
 p.evaluate('a=>window.inputs=a.length && a',rec['record'])
 idx=0;start=time.time()
 frames=Path('footage')
 frames.mkdir(exist_ok=True)
 i=0
 for chapter,offset,count in [('stair',6,30),('mirror',-25,31),('archive',-54,20),('stun',-30,28),('counter',-35,32),('plate0',-59,25),('knot',-61,42)]:
  for j in range(count):
   target=min(s['calm']-2,s[chapter]+offset+4*j)
   result=p.evaluate("""([a,b,j])=>{
    while(a<b)review.tick(window.inputs[a++])
    review.paint(j*1000/15)
    return document.getElementById('view').toDataURL('image/jpeg',.94).split(',')[1]
   }""",[idx,target,i])
   (frames/f'{i:04}.jpg').write_bytes(base64.b64decode(result))
   idx=target;i+=1
   if i%12==0:print(i,round(time.time()-start,2),flush=True)
 b.close()
scratch.unlink()
subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','15','-i','footage/%04d.jpg','-c:v','libx264','-pix_fmt','yuv420p','-crf','17','-movflags','+faststart','-an','Storm-Reef.mp4'],check=True)
