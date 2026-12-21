from playwright.sync_api import sync_playwright
import numpy as np,io,os
from pathlib import Path
from PIL import Image
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 shots=[]
 for stage in ['before','after','before','after']:
  p=b.new_page(viewport={'width':1280,'height':840},offline=True,reduced_motion='reduce')
  p.goto(Path('Control',stage,'index.html').resolve().as_uri())
  p.locator('input').fill('100')
  p.wait_for_timeout(650)
  shots.append(np.array(Image.open(io.BytesIO(p.locator('#art').screenshot())).convert('RGB'),dtype=int))
  p.close()
 for v in shots[1:]:
  d=abs(v-shots[0])
  print('Changed',np.any(d,axis=2).sum(),'max',d.max(),'mean',d.mean())
 b.close()
