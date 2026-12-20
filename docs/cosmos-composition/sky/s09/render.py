import os
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox'])
 for n,dest,size in [('Quay-Guide','Quay-Guide',1600),('annotated','Quay-Plan',960)]:
  p=b.new_page(viewport={'width':size,'height':size*5//8})
  p.set_content('<style>body{margin:0}svg{width:100%;height:auto}</style>'+Path(n+'.svg').read_text())
  p.screenshot(path=dest+'.png')
