# Diagnostic raster only. Project proxy retreat on the frozen surface so
# sampling is independent of the new normals. Never change either clay build.
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
s=Path('Gorge-Clay.html').read_text().replace('let cursor=0;', 'const scalar=new WeakMap();let cursor=0;')
s=s.replace('if(d)out=direction(kind,j).map((v,k)=>p[k]+v*d);','if(d)scalar.set(p,d/.03);')
s=s.replace('v[ptr++]=k}', 'v[ptr++]=scalar.get(p)||0}')
s=s.replace('gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.enable(gl.DEPTH_TEST);','gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.enable(gl.DEPTH_TEST);')
s=s.replace('col=vec4(n*.5+.5,K);','col=vec4(vec3(K),1.);')
s=s.replace('gl.drawArrays(gl.TRIANGLES,0,buf.length/7)}','gl.drawArrays(gl.TRIANGLES,0,buf.length/7);break}')
path=Path('replay/diagnostic.html')
path.write_text(s)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for mode in ['near','far']:
  p=b.new_page(offline=True,viewport={'width':1672,'height':941})
  p.goto(path.resolve().as_uri()+'#'+mode,timeout=90000)
  p.keyboard.press('h')
  for j in (0,2):
   p.evaluate(f'view({j});draw()')
   p.screenshot(path='replay/loss-'+mode+str(j)+'.png')
   assert p.evaluate('gl.getError()')==0
  p.close()
path.unlink()
