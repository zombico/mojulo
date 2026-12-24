from pathlib import Path
import os,json
from playwright.sync_api import sync_playwright
source=Path('../gravity-15/plate.js').read_text().replace("if(p.escort==='dog')",Path('art.js').read_text()+"\nif(p.escort==='dog')")
base=dict(boatX=505,boatY=518,homeX=900,reach=170,drop=75,moonX=600,houses=0,tower=0,ridge=65,zoom=1.12,birds=0,escort='none')
def render(items):
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/tmp/chromium'),args=['--no-sandbox'])
  p=b.new_page(viewport={'width':1200,'height':720})
  p.set_content('<style>body{margin:0}</style><canvas width=1200 height=720></canvas>')
  p.add_script_tag(content=source)
  for i,o in items:
   p.evaluate("a=>draw(document.querySelector('canvas'),a)",base|o['finish']|dict(marks=o['marks'],hold=o.get('hold',False)))
   p.screenshot(path=i+'.png')
if __name__=='__main__':render([('start',dict(marks=['iva_pier','pennant_pier','scarf_rail'],finish={}))])
