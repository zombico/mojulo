"""Render the directed shots and a real 60 Hz combat input trace. No WebGL fallback."""
import base64,os,sys,time,json
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parent
out=Path(sys.argv[2]).resolve()
out.mkdir(exist_ok=True,parents=True)
slot="}catch(e){document.querySelector('#loading')"
reel="""
if(capture){
 const cinema=window.show
 window.take=function(t){
  if(t<2.25)return cinema(1.32+t)
  if(t>=4.5 && t<6.75)return cinema(46.78+t-4.5)
  if(t>=6.75 && t<13.25)return special(.25+t-6.75)
  if(t>=13.25)return cinema(71.46+t-13.25)
  const {shot}=direct(19.36+t-2.25)
  present(shot)
  return canvas.toDataURL('image/jpeg',.96).split(',')[1]
 }
}
"""
html=Path(sys.argv[1]).read_text()
assert html.count(slot)==1
html=html.replace(slot,(root/'boost-reel.js').read_text()+reel+'\n'+slot)
flags=['--disable-dev-shm-usage','--disable-accelerated-2d-canvas','--js-flags=--max-old-space-size=360 --expose-gc']
if os.getenv('USE_SWIFTSHADER'):
 flags+=['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
         '--enable-features=Vulkan','--disable-vulkan-surface','--use-vulkan=swiftshader']
width,height=map(int,os.getenv('SIZE','1152,648').split(','))
fps=int(os.getenv('FPS','24'))
frames=[int(x) for x in sys.argv[3:]] or list(range(16*fps))
with TemporaryDirectory() as tmp,sync_playwright() as pw:
 page=Path(tmp)/'demo.html'
 page.write_text(html)
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=flags)
 p=b.new_page(viewport={'width':width,'height':height},offline=True)
 errors=[]
 p.on('console',lambda m:errors.append(m.text[:560]) if m.type=='error' else None)
 p.on('pageerror',lambda m:errors.append(str(m)[:560]))
 p.goto(page.as_uri()+f'?webgpu&capture&w={width}&h={height}')
 p.wait_for_function('window.ready||document.querySelector("#loading").textContent.includes("Unable")',timeout=45000)
 assert not errors and p.evaluate('flightGPU.backend')=='WebGPU',errors
 p.evaluate('()=>{if(window.gc)gc()}')
 start=time.time()
 for step,i in enumerate(frames):
  jpeg=p.evaluate('t=>take(t)',i/fps)
  (out/f'f{i:04d}.jpg').write_bytes(base64.b64decode(jpeg))
  if step%24==0 or step==len(frames)-1:
   p.evaluate('flightGPU.done()')
   stats=p.evaluate('flightGPU.report()')
   assert not errors and not stats['faults'] and stats['frames']==step+1 and stats['triangles']>0,(stats,errors)
   print(i,round(time.time()-start,2),stats,flush=True)
   p.evaluate('()=>{if(window.gc)gc()}')
 (out/'passes.json').write_text(json.dumps(stats,indent=2))
 b.close()
