from pathlib import Path
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan','--disable-vulkan-surface'])
 from pathlib import Path
 import sys
 root=Path('final').resolve()
 p=b.new_page(viewport={'width':1536,'height':864},offline=True)
 p.on('pageerror',lambda e:print('ERROR',str(e)[:400],flush=True))
 p.on('console',lambda m:print(m.text[:250],flush=True) if m.type=='error' else None)
 p.add_init_script("""const make=GPUDevice.prototype.createShaderModule;GPUDevice.prototype.createShaderModule=function(d){const m=make.call(this,d);m.getCompilationInfo().then(i=>i.messages.forEach(x=>console.error(x.lineNum,x.message)));return m}""")
 p.goto((root/'Packing-House-D13.html').as_uri()+'?clean&still&readback&res=1536x864')
 p.wait_for_function('window.presented!==undefined',timeout=120000)
 p.evaluate('window.presented')
 import json
 history=json.loads((root/'history.json').read_text())
 gpu=[]
 def run(case,t,camera,mode,cut=True):
  p.evaluate('a=>window.studyD(...a)',[case,t,camera,mode,cut])
  assert not p.evaluate('window.__stats.gpuError'),p.evaluate('window.__stats.gpuError')
  assert p.evaluate('window.__stats.cam')==camera
  name=f'{camera}-{case}-{t}-{mode}-{int(cut)}'
  p.screenshot(path=str(root/(name+'.png')))
  values=p.evaluate('window.probeD()')
  expected=history['frames'][case*9+t]['samples']
  for j,s in enumerate(expected.values()):assert values[j*4:j*4+2]==[s['mm'],s['access']],(values,s)
  print(name,p.evaluate("window.__stats.reflect"),flush=True);gpu.append([name,values])
 for cam in ["Cargo","Window","Landing"]:
  for m in [0,5,6]:run(0,4,cam,m,False)
 run(1,4,'Landing',0,False)
 run(0,4,'Cargo',1,False)
 run(2,5,'Cargo',0,False)
 (root/'gpu.json').write_text(json.dumps(gpu))
