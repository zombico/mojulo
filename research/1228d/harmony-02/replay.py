"""Capture the independent page loads. Install Playwright and set CHROMIUM."""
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
   if(k<3)quarryPlate(k,u)
   else if(k===3){let {shot}=direct(19.48+u);present(shot)}
   else if(k===4){let {shot}=direct(47.3+u);present(shot)}
   else if(k===5)jpg=special(.34+u*1.73)
   else if(k===6)jpg=special(2.69+u*1.49)
   else if(k===7)jpg=show(2+u*.7)
   else if(k===8)jpg=show(71.6+u)
   if(!jpg)jpg=canvas.toDataURL('image/jpeg',.975).split(',')[1]
   await flightGPU.done()
   const view=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
   const chunks=rubble.map(({m})=>m.visible&&view.intersectsObject(m)?m.geometry.index.count/3:0)
   return {jpg,chunks,ms:performance.now()-before,...flightGPU.report(),
     state:k===5||k===6?JSON.stringify(run):null,light:daylight.index,pages:report.spent,
     limit:report.limit,art:treatment,rock:rockStats,enabled:highRung,
     bill:[...exhibits.values()].map(g=>[g.userData.craft,(g.drawRange.count-g.userData.ends[0])/3])}
 }
}
"""
def capture(page,root,arms,shots):
 flags=['--disable-dev-shm-usage','--disable-accelerated-2d-canvas','--js-flags=--expose-gc --max-old-space-size=360']
 if os.getenv('USE_SWIFTSHADER'):
  flags+=['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
          '--enable-features=Vulkan','--disable-vulkan-surface','--use-vulkan=swiftshader']
 width,height=map(int,os.getenv('SIZE','960,540').split(','))
 root.mkdir(exist_ok=True,parents=True)
 traces={}
 with TemporaryDirectory() as tmp,sync_playwright() as pw:
  dest=Path(tmp)/'test.html'
  for name in arms:
   html=(page/((arms[-1] if name=='old' else name)+'.html')).read_text()
   assert html.count(slot)==1
   dest.write_text(html.replace(slot,(source/'boost-reel.js').read_text()+take+slot))
   out=root/name
   out.mkdir(exist_ok=True)
   b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=flags)
   p=b.new_page(viewport={'width':width,'height':height},offline=True)
   errors=[]
   p.on('pageerror',lambda e:errors.append(str(e)[:300]))
   p.on('console',lambda m:errors.append(m.text[:320]) if m.type=='error' else None)
   p.on('console',lambda m:print(m.text[:900],flush=True) if m.type=='error' else None)
   p.on('pageerror',lambda e:print(str(e)[:450],flush=True))
   p.goto(dest.as_uri()+f'?webgpu&capture&w={width}&h={height}&rock={name}')
   p.wait_for_function("window.ready||document.querySelector('#loading').textContent.includes('Unable')",timeout=60000)
   assert not errors and p.evaluate("flightGPU.backend==='WebGPU'"),errors
   log=[]
   for i,shot in enumerate(shots):
    q=p.evaluate('a=>panelTake(a)',shot)
    assert not errors and not q['faults'] and q['frames']==i+1 and q['pages']<=q['limit'],(errors,q['faults'])
    assert q['art']==2 and q['enabled']==(name!='old') and q['rock']['added']==5760
    assert sum(a[1] for a in q['bill'])<=5760
    snapshot=q.pop('state')
    if snapshot:assert snapshot==traces.setdefault(i,snapshot),'simulation diverged'
    (out/f'{i:03}.jpg').write_bytes(base64.b64decode(q.pop('jpg')))
    log.append({**q,'shot':shot})
    if not i%4:
     p.evaluate('()=>window.gc?.()')
     print(name,i,q['triangles'],q['draws'],flush=True)
   (out/'log.json').write_text(json.dumps(log))
   b.close()
 if len(arms)>1:
  runs=[json.loads((root/n/'log.json').read_text()) for n in arms]
  for rows in zip(*runs):
   # Changed bounds may cull a whole batch. Verify the exact count and geometry.
   assert len(set(v['pages'] for v in rows))==1
   assert len(set(v['draws']-sum(n>0 for n in v['chunks']) for v in rows))==1
   assert len(set(v['triangles']-sum(v['chunks']) for v in rows))==1
   for v in rows:
    assert v['draws']<=rows[0]['draws']
    assert sum(n-7000 for n in v['chunks'] if n)<=5760
    assert v['triangles']<=rows[0]['triangles']+5760
    if v['draws']!=rows[0]['draws']:print('Culling',v['shot'],rows[0]['chunks'],v['chunks'])
  print('Matched states',len(traces),'views',len(shots))
if __name__=='__main__':
 mode=sys.argv[3] if len(sys.argv)>3 else 'stills'
 arms=['old','slate','ochre','iron']
 shots=[(i,.5,2) for i in range(3)]+[(0,.5,1),(1,.5,3),(4,.5,2),(5,.5,1),(5,.08,2),(6,.5,1),(3,.5,1),(2,.5,1),(7,.3,2)]
 if mode=='finish':arms=['old','final']
 if mode=='motion':
  arms=['old',sys.argv[4]]
  shots=[(i,k/23,light) for i,light in [(0,2),(1,2),(2,1),(5,2)] for k in range(24)]
 if mode=='bounds':
  arms=['old','final']
  shots=[(1,k/23,2) for k in (1,2,3)]
 capture(Path(sys.argv[1]),Path(sys.argv[2]),arms,shots)
