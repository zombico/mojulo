"""Lay out two editions of the in-engine lighting board. Use the Afterlight column from each."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,base64,os
def data(path):
 return 'data:image/jpeg;base64,'+base64.b64encode(Path(path).read_bytes()).decode()
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ['CHROMIUM'],args=['--disable-accelerated-2d-canvas','--disable-gpu-compositing','--disable-dev-shm-usage','--no-zygote','--disable-background-networking','--disable-extensions','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=b.new_page()
 p.context.set_offline(True)
 jpg=p.evaluate("""async sources=>{
  const board=document.createElement('canvas'),g=board.getContext('2d')
  board.width=1552;board.height=959
  g.fillStyle='#081625';g.fillRect(0,0,1552,959)
  for(const [i,src] of sources.entries()){
   const img=new Image();img.src=src;await img.decode()
   if(img.width!==1552||img.height!==1816)throw Error('Run the two editions of check-story.py with --frames')
   const x=8+772*i
   g.fillStyle=i?'#a8f0f8':'#ffdc97';g.font='bold 18px sans-serif'
   g.textAlign='left';g.fillText(i?'A R 0 9 G     /     T H E    T I D E B O R N':'A R 0 9 F     /     A F T E R L I G H T',x+10,36)
   for(let j=0;j<2;j++)g.drawImage(img,780,64+(2+j)*438,764,430,x,56+j*438,764,430)
  }
  g.fillStyle='#f3d69d';g.font='italic 17px Georgia';g.fillText('Storm Reef     /     The call and the release',18,948)
  g.textAlign='right';g.fillStyle='#f0ece3';g.fillText('Fable of Artesia',1532,948)
  return board.toDataURL('image/jpeg',.965).split(',')[1]
 }""",[data(sys.argv[1]),data('Artesia-Tideborn-Light.jpg')])
 Path('Artesia-Drake-Study.jpg').write_bytes(base64.b64decode(jpg))
 b.close()
