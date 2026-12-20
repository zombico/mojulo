import os
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1600,'height':900})
 s=Path('../studies/s08/Sky-S08.html').read_text().replace('view===3?1.43','view===3?16/9')
 p.set_content(s)
 p.add_style_tag(content='main{padding:0}#stage{border-radius:0}')
 p.evaluate('()=>{choose(1);preset(3);az=-Math.PI/2;el=0;station=0;draw()}')
 p.locator('#stage').screenshot(path='Camera.png')
 d=json.loads(Path('Quay-Mandala.json').read_text())
 def project(x,y,z):
  return f'{800-800*(z-86.56)/(120-x):.2f},{450-800*(y-5.05)/(120-x):.2f}'
 svg='<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="1600" height="900" fill="#9ca5ac"/>'
 for i,f in enumerate(d['protected']['facades']):
  x,z,a,bh=f['xz']
  for u,h in [(x+a,[11.2,9.55,12.3,11][i])]:
   pts=[(x,3.4,84),(u,3.4,84),(u,h,84),(x+4,h+2.08,84),(x,h,84)]
   svg+='<polygon fill="#e29731" stroke="white" stroke-width="2" points="'+' '.join(project(*q) for q in pts)+'"/>'
 for x,z,a,bh in d['editable']['marketXZ']+[[80,85.56,39.9,2]]:
  pts=[(x,3.4,z),(x+a,3.4,z),(x+a,3.4,z+bh),(x,3.4,z+bh)]
  svg+='<polygon fill="'+('#00bb94' if x==80 else '#e29731')+'" points="'+' '.join(project(*q) for q in pts)+'"/>'
 x,y,z=d['protected']['portLightXYZ'];u,v=project(x,y,z).split(',')
 svg+=f'<rect x="{float(u)-23}" y="{float(v)-112}" width="46" height="112" fill="#313550"/></svg>'
 Path('Zones.svg').write_text(svg)
 p.set_content('<style>body{margin:0}</style>'+svg)
 p.screenshot(path='Zones.png')
