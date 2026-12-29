from snap import *
from subprocess import run
Path('frames').mkdir(exist_ok=True)
shots=[(82,0,.45,5.35,-.125,.18,.135,.215,1.04),
       (77,1,.94,5.65,-.72,-.29,.46,.21,1.08),
       (65,2,.88,4.71,.35,-.23,.13,.06,1.1),
       (86,3,1.18,6.3,-.23,.22,.11,.26,1.08),
       (110,4,.72,7.27,.61,-.28,.51,.10,1.03)]
with sync_playwright() as a:
 b=launch(a);p=load(b,960,540);i=0
 for n,score,start,end,y0,y1,e0,e1,z in shots:
  p.evaluate(f'pick({score});camera(0)')
  for k in range(n):
   u=k/(n-1);v=start+(end-start)*u
   js=f't={v};yaw={y0+(y1-y0)*u};elev={e0+(e1-e0)*u};zoom={z+.045*u}'
   snap(p,'frames/%03d'%i,js)
   i+=1
 b.close()
run(['ffmpeg','-loglevel','error','-y','-framerate','24','-i','frames/%03d.jpg','-frames:v',str(i),'-vf',f'fade=in:0:6,fade=out:{i-14}:14','-c:v','libx264','-threads','4','-crf','15','-pix_fmt','yuv420p','-movflags','faststart','Inheritance-of-Motion.mp4'],check=True)
