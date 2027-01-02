"""Lay out the raw in-game canvas captures from check-cast.py --frames."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,os
def source(name):
 return 'data:image/jpeg;base64,'+base64.b64encode(Path(name+'.jpg').read_bytes()).decode()

with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ['CHROMIUM'],args=['--no-zygote','--disable-dev-shm-usage','--disable-gpu'])
 p=b.new_page()
 p.context.set_offline(True)
 def layout(filename,panels):
  data=p.evaluate("""async panels=>{
   const canvas=document.createElement('canvas')
   canvas.width=1938;canvas.height=1202
   const g=canvas.getContext('2d')
   g.fillStyle='#09192b';g.fillRect(0,0,1938,1202)
   for(const [i,[src,name,role]] of panels.entries()){
    const pic=new Image();pic.src=src;await pic.decode()
    const x=6+966*(i%2),y=6+598*Math.floor(i/2)
    g.drawImage(pic,x,y,960,540)
    g.fillStyle='#fff3d8';g.font='italic 29px Georgia,serif'
    g.fillText(name,x+23,y+577)
    g.save()
    g.fillStyle='#ffce81';g.font='bold 16px system-ui';g.textAlign='right'
    g.letterSpacing='3px';g.fillText(role.toUpperCase(),x+942,y+574)
    g.restore()
   }
   return canvas.toDataURL('image/jpeg',.97).split(',')[1]
  }""",[[source(n),name,role] for n,name,role in panels])
  Path(filename+'.jpg').write_bytes(base64.b64decode(data))
 layout('Artesia-Cast',[('Artesia','Artesia','Wayfinder'),('Knight','Artesia','Jigsaw Knight'),('Carys','Carys','Ferry pilot'),('Morwen','Morwen','Shipwright')])
 layout('Artesia-in-Motion',[('Run','Artesia','Running stride'),('Salute','Artesia','Royal salute'),('Ferry','Carys','Wave'),('Shipwright','Morwen','At rest')])
 b.close()
