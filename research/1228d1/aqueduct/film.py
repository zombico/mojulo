from snap import *
from subprocess import run
import json
Path('frames').mkdir(exist_ok=True)
shots=[([],66,.15,3.39,.31,.075,.218,.113,1),(['shore'],34,.10,1.99,-.52,-.235,.28,.18,1.06),(['west'],66,.86,4.19,-.19,.27,.12,.33,.96)]
with sync_playwright() as a:
 b=launch(a);p=load(b,800,450);i=0
 for order,n,start,end,h0,h1,a0,a1,z in shots:
  p.evaluate('plan=run('+json.dumps(order)+');camera(0)')
  for k in range(n):
   u=k/(n-1);time=start+(end-start)*u
   snap(p,'frames/%03d'%i,f't={time};angleX={h0+(h1-h0)*u};alt={a0+(a1-a0)*u};zoom={z+.061*u}')
   i+=1
 b.close()
run(['ffmpeg','-loglevel','error','-y','-framerate','20','-i','frames/%03d.jpg','-frames:v',str(i),'-vf',f'fade=in:0:4,fade=out:{i-10}:10','-c:v','libx264','-threads','3','-crf','17','-pix_fmt','yuv420p','-movflags','faststart','Hanging-Aqueduct.mp4'],check=True)
