import os
import pathlib,json
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parent
def render(items):
 with sync_playwright() as w:
  b=w.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
  p=b.new_page(viewport={'width':1200,'height':720})
  p.set_content('<style>body{margin:0}</style><canvas width="1200" height="720"></canvas>')
  p.add_script_tag(path=str(root/'plate.js'))
  for path,a in items:
   p.evaluate("a=>draw(document.querySelector('canvas'),a)",a)
   p.screenshot(path=str(path))
  b.close()
if __name__=='__main__':
 render([('proof.png',json.loads(pathlib.Path('draft.json').read_text()))])
