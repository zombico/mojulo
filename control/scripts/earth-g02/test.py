from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os,sys
gpu='--gpu' in sys.argv
name='WebGPU' if gpu else 'Clay'
check=Path('src/check.py').read_text().split("'''")[1]
if gpu:check=check.replace('gl.getError()','0').replace('view(0);draw();','view(0);')
out=Path('replay');out.mkdir(exist_ok=True)
reference=json.load(open('src/shared.json'))
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-unsafe-webgpu','--use-vulkan=swiftshader','--enable-features=Vulkan','--disable-vulkan-surface'])
 for m in (['still','flood','reverse'] if gpu else ['still','flood','reverse','strong','suspended','passive']):
  p=b.new_page(offline=True,viewport={'width':1672,'height':941});errors=[]
  p.on('pageerror',lambda e:(print(e),errors.append(str(e))))
  p.on('console',lambda msg:print(msg.text[:400]) if msg.type=='error' else None)
  if gpu:p.add_init_script('const raf=window.requestAnimationFrame;window.requestAnimationFrame=f=>f.name==="tick"?0:raf(f)')
  p.goto(Path('River-'+name+'.html').resolve().as_uri()+'#'+m,timeout=120000)
  if gpu:p.wait_for_function('window.ready',polling=100,timeout=90000)
  assert p.evaluate('historyId')==m
  data=p.evaluate(check)
  support=p.evaluate(Path('support.js').read_text())
  assert p.evaluate('''()=>{let index=bedStart;for(let j=0;j<domain.ny;j++)for(let x=domain.left[j];x<=domain.right[j];x++){
   let z=j+domain.z0,y=-2+beds[historyId][j*domain.nx+x-domain.x0];
   if(Math.abs(buf[index+1]-y)>1e-6||!grid.get(floor(x/3)*1000+floor(z/3))?.includes(index))return false;
   index+=42}return index===bedStart+stats.riverBed*21}''')
  prefix=name+'-'+m
  (out/(prefix+'.json')).write_text(json.dumps(data))
  (out/(prefix+'-support.json')).write_text(json.dumps(support))
  print(prefix,'blocks',support['blockedAt'][:15],'missing',support['missing'][:5],data['result'],'wall',sum(t['wall'] for t in data['checks']),data['anchors']==reference['anchors'],flush=True)
  if m in ['still','flood','reverse']:
   p.keyboard.press('h')
   for j in (0,2):
    p.evaluate('view('+str(j)+');draw()')
    if gpu:p.evaluate('device.queue.onSubmittedWorkDone()')
    p.screenshot(path=str(out/(prefix+str(j)+'.png')),timeout=120000)
  assert not errors and not data['gl']
  if gpu:assert not p.evaluate('gpuErrors')
  p.close()
