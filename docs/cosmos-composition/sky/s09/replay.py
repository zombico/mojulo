import sys
from pathlib import Path as P
import json,subprocess,os
from playwright.sync_api import sync_playwright
src=P('../studies/s08')
fits={
'A':['dc9a50','2b5756','34508a','b74326',4,5,1.45,16],
'B':['ebba7d','553e34','334e86','bf603d',5,3,1.26,12],
'C':['e8ae67','203c37','526789','d84824',4,4,1.74,14],
'D':['f3ae62','173549','243f7c','dd5028',3,5,1.9,20]}
P('fits.json').write_text(json.dumps(dict(keys='limewash shutters blue red bollardSpacingM balconyPots groundPotScale canvasPanels'.split(),values=fits),indent=2))
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for id,(wall,deep,blue,red,step,n,k,bands) in fits.items():
  out=P(id);out.mkdir(exist_ok=True)
  s=(src/'harbour.mjs').read_text()
  for old,new in [('d99960',wall),('1a3639',deep),('324775',blue),('b74326',red),('k%4===1',f'k%{step}===1'),('let k=-2;k<=2;k++',f'let k=-{(n-1)/2};k<={(n-1)/2};k++'),('84.79,1.54',f'84.79,{k}'),('i<16;i++){\n let a=x-2.3+i*.2875,b=a+.288',f'i<{bands};i++){{\n let a=x-2.3+i*4.6/{bands},b=a+4.6/{bands}'),('85.5,.287,',f'85.5,4.6/{bands},'),('tide-08','sky-09-'+id)]:
   assert old in s,old
   s=s.replace(old,new)
  def put(name,s): (out/name).write_text(s.replace('../s07/','../../studies/s07/'))
  put('harbour.mjs',s);put('audit.mjs',(src/'audit.mjs').read_text().replace('Sky-S08-Review','review'))
  subprocess.run(['node','audit.mjs'],cwd=out,check=True)
  data=json.loads((out/'review.json').read_text())
  for name in ['page','viewer.js','gl.js']:
   t=(src/name).read_text().replace('39,172',format(sum(data['counts'].values()),',')).replace('Sky 08','Sky 09 '+id).replace('S08','S09 '+id).replace('view===3?1.43','view===3?16/9').replace('az=-1.44;el=-.075','az=-Math.PI/2;el=0').replace('choose(0);preset(0);','choose(0);preset(3);')
   put(name,t)
  put('prompt.txt',P(id+'.txt').read_text())
  put('pack.py',(src/'pack.py').read_text().replace('Sky-S08.html','walk.html').replace('vision.png','../'+id+'.png'))
  subprocess.run([sys.executable,'pack.py'],cwd=out,check=True)
  p=b.new_page(viewport={'width':1600,'height':900})
  p.goto((out/'walk.html').resolve().as_uri())
  p.add_style_tag(content='main{padding:0}#stage{border-radius:0}')
  p.evaluate('()=>{draw()}')
  p.locator('#stage').screenshot(path=str(out/'fit.png'))
  p.close()
