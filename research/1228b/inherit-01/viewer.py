from PIL import Image
import subprocess,io,base64,json,numpy as np
from pathlib import Path
def encode(im):
 b=io.BytesIO();im.save(b,'WEBP',quality=92);return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
s=np.loadtxt('passes.log',skiprows=1).reshape(8,4,5,-1)
t=np.vstack((s[:,:,:,2].mean((0,2)),s[:,:,:,3].mean(2)))*1000
im=[[None]*4 for _ in range(9)]
with subprocess.Popen('ffmpeg -loglevel error -i passes.mp4 -f rawvideo -pix_fmt rgb24 -'.split(),stdout=subprocess.PIPE) as p:
 for i in range(160):
  frame=p.stdout.read(1920*540*3)
  if i%5!=2:continue
  raw=Image.frombytes('RGB',(1920,540),frame);k=i//20+1;v=i//5%4
  if k==1: im[0][v]=encode(raw.crop((0,0,960,540)))
  im[k][v]=encode(raw.crop((960,0,1920,540)))
 assert p.wait()==0
assert all(all(a) for a in im)
Path('/mnt/data/Inheritance-01-Passes.html').write_text(Path('viewer.html').read_text().replace('FRAME_DATA',json.dumps(im)).replace('TIME_DATA',json.dumps(t.round(1).tolist())))
