# Browser decodes RGB natively. Compare average colours per equal area tile.
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__('os').environ.get('CHROME','/tmp/chromium'),args=['--no-sandbox','--allow-file-access-from-files'])
 p=b.new_page()
 p.goto(Path('target.png').resolve().as_uri())
 def tiles(path):
  return p.evaluate("""async src=>{
   const img=new Image();img.src=src;await img.decode()
   const {width:w,height:h}=img,c=document.createElement('canvas')
   c.width=w;c.height=h;let g=c.getContext('2d')
   g.drawImage(img,0,0)
   const d=g.getImageData(0,0,w,h).data
   const means=[]
   for(let i=0;i<144;i++){
    let sum=[0,0,0],n=0
    for(let y=Math.floor(Math.floor(i/16)*h/9);y<Math.floor((Math.floor(i/16)+1)*h/9);y++)
     for(let x=Math.floor((i%16)*w/16);x<Math.floor((i%16+1)*w/16);x++){
      const off=(y*w+x)*4;n++
      for(let j=0;j<3;j++)sum[j]+=d[off+j]
     }
    means.push(...sum.map(a=>a/n))
   }
   return means
  }""",Path(path).resolve().as_uri())
 ref=tiles('target.png');out={}
 for name in ['cedar','slate']:
  out[name]={}
  for v in ['baseline','improved']:
   values=tiles(v+'/'+name+'-arrival.png')
   out[name][v]=round(sum(abs(a-b) for a,b in zip(values,ref))/len(ref),3)
 print(out)
 Path('colour.json').write_text(json.dumps(out,indent=2))
