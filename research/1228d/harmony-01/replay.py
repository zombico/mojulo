"""Capture the three independent page loads. Install Playwright and set CHROMIUM."""
from pathlib import Path
from tempfile import TemporaryDirectory
import os,sys,base64,json,time
from playwright.sync_api import sync_playwright
source=Path(__file__).resolve().parents[2]/'1228b'
slot="}catch(e){document.querySelector('#loading')"
take="""
if(capture){
 window.panelTake=async([k,u,light])=>{
   daylight.select(light)
   const before=performance.now()
   let jpg
   if(k<3)foundryPlate(k,k===0?2.3:48,u)
   else if(k===3){let {shot}=direct(19.48+u);present(shot)}
   else if(k===4){let {shot}=direct(47.3+u);present(shot)}
   else if(k===5)jpg=special(.34+u*1.73)
   else if(k===6)jpg=special(2.69+u*1.49)
   else if(k===7)jpg=show(2+u*.7)
   else if(k===8)jpg=show(71.6+u)
   if(!jpg)jpg=canvas.toDataURL('image/jpeg',.975).split(',')[1]
   await flightGPU.done()
   return {jpg,ms:performance.now()-before,...flightGPU.report(),
     state:k===5||k===6?JSON.stringify(run):null,light:daylight.index,pages:report.spent,
     limit:report.limit,art:treatment,
     bill:[...exhibits.values()].map(g=>[g.userData.craft,(g.drawRange.count-g.userData.ends[0])/3])}
 }
}
"""
def capture(page,root,arms,shots):
 html=page.read_text()
 assert html.count(slot)==1
 html=html.replace(slot,(source/'boost-reel.js').read_text()+take+slot)
 flags=['--disable-dev-shm-usage','--disable-accelerated-2d-canvas','--js-flags=--expose-gc']
 if os.getenv('USE_SWIFTSHADER'):
  flags+=['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
          '--enable-features=Vulkan','--disable-vulkan-surface','--use-vulkan=swiftshader']
 width,height=map(int,os.getenv('SIZE','960,540').split(','))
 root.mkdir(exist_ok=True,parents=True)
 traces={}
 with TemporaryDirectory() as tmp,sync_playwright() as pw:
  dest=Path(tmp)/'test.html'
  dest.write_text(html)
  for name in arms:
   out=root/name
   out.mkdir(exist_ok=True)
   b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=flags)
   p=b.new_page(viewport={'width':width,'height':height},offline=True)
   errors=[]
   p.on('pageerror',lambda e:errors.append(str(e)[:300]))
   p.on('console',lambda m:errors.append(m.text[:320]) if m.type=='error' else None)
   p.goto(dest.as_uri()+f'?webgpu&capture&w={width}&h={height}&art={name}')
   p.wait_for_function("window.ready||document.querySelector('#loading').textContent.includes('Unable')",timeout=60000)
   assert not errors and p.evaluate("flightGPU.backend==='WebGPU'"),errors
   log=[]
   for i,shot in enumerate(shots):
    q=p.evaluate('a=>panelTake(a)',shot)
    assert not errors and not q['faults'] and q['frames']==i+1 and q['pages']<=q['limit'],(errors,q['faults'])
    assert q['art']==['original','ship','harmony'].index(name)
    assert sum(a[1] for a in q['bill'])<=5760
    snapshot=q.pop('state')
    if snapshot:assert snapshot==traces.setdefault(i,snapshot),'simulation diverged'
    (out/f'{i:03}.jpg').write_bytes(base64.b64decode(q.pop('jpg')))
    log.append({**q,'shot':shot})
    if not i%12:
     p.evaluate('()=>window.gc?.()')
     print(name,i,q['triangles'],q['draws'],flush=True)
   (out/'log.json').write_text(json.dumps(log))
   b.close()
 if len(arms)>1:
  runs=[json.loads((root/n/'log.json').read_text()) for n in arms]
  for rows in zip(*runs):
   assert len(set((v['draws'],v['pages']) for v in rows))==1
   assert all(0<=v['triangles']-rows[0]['triangles']<=5760 for v in rows)
  print('Matched states',len(traces),'views',len(shots))
if __name__=='__main__':
 mode=sys.argv[3] if len(sys.argv)>3 else 'stills'
 arms=['original','ship','harmony']
 shots=[(i,.5,1) for i in range(9)]+[(i,.08,2) for i in [0,1,2,5,6]]
 if mode=='finish':arms=["original","harmony"]
 if mode=='motion':
  shots=[(i,k/14,2) for i in (0,1,2,5,6) for k in range(15)]
  arms=["original","harmony"]
 capture(Path(sys.argv[1]),Path(sys.argv[2]),arms,shots)
