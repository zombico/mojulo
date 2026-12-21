import numpy as np, sys, os, io, re
from PIL import Image
from pathlib import Path
from playwright.sync_api import sync_playwright
case=sys.argv[1]
frames={}
def delta(a,b):
 if a.shape!=b.shape:return 'size change'
 return int(np.any(a!=b,axis=2).sum())
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for stage in ('before','after'):
  p=b.new_page(viewport={'width':1280,'height':840},offline=True,reduced_motion='reduce')
  p.set_default_timeout(3500)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
  p.goto(Path(case,stage,'index.html').resolve().as_uri())
  s=p.locator('input[type=range]').first
  art=p.locator('canvas,svg#art').first
  print(case,stage,s.input_value(),flush=True)
  for view in ('Greenhouse','Fruit detail'):
   p.get_by_role('button',name=view,exact=True).click()
   for i in (0,50,100):
    s.fill(str(i))
    for mode in (['original'] if stage=='before' else ['dusk','blue','return']):
     if mode in ("blue","return"):
      label="Blue Hour" if mode=="blue" else "Dusk"
      if case=="Mojulo": p.locator("select").select_option(label=label)
      else: p.get_by_role("button",name=label,exact=True).click()
     p.wait_for_timeout(220)
     assert s.input_value()==str(i)
     raw=art.screenshot(animations='disabled')
     arr=np.asarray(Image.open(io.BytesIO(raw)).convert('RGB'),dtype=float)
     frames[view,i,mode]=arr
     if mode=='blue':
      Path('captures').mkdir(exist_ok=True)
      Path('captures',case+view[:1]+str(i)+'.png').write_bytes(raw)
    if stage=='after':
     print(view,i,'changed vs original',delta(frames[view,i,'original'],frames[view,i,'dusk']),'on return',delta(frames[view,i,'dusk'],arr))
  print('errors',errors)
  assert not errors
  p.close()
 b.close()
for mode in ['original','blue']:
 a=frames['Greenhouse',0,mode]
 h,w,_=a.shape
 x,y,r=(700/1200,.5,58/1200) if case=='Mojulo' else (834/1320,365/660,54/1320)
 Y,X=np.ogrid[:h,:w]
 d=np.hypot(X-w*x,Y-h*y)/(w*r)
 fruit=a[d<.75].mean(0)
 surround=a[(d>1.15)&(d<1.7)].mean(0)
 print(mode,'fruit RGB',fruit.round(),'surround',surround.round(),'distance',round(np.linalg.norm(fruit-surround)))
 z=frames['Greenhouse',100,mode]
 q=int(.71*h)
 print(mode,'changed pixels upper 40%, lower 29%',delta(a[:int(.4*h)],z[:int(.4*h)]),delta(a[q:],z[q:]))
