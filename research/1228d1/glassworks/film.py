from snap import *
from subprocess import run
import json
for d in ['full','left','right']:Path(d).mkdir(exist_ok=True)
with sync_playwright() as a:
 b=launch(a);p=load(b,800,450)
 for i in range(74):
  u=i/73
  snap(p,'full/%03d'%i,f'camera(5);t={-.49+u*3.95};yaw={-.2+.34*u};elev={.085-.298*u};zoom={1.16-u*.16};vents=3')
 p.set_viewport_size(dict(width=400,height=450))
 p.evaluate('resize()')
 for name,gate in [('left',0),('right',3)]:
  for i in range(102):
   u=i/101
   snap(p,name+'/%03d'%i,f'camera(5);t={3.46+u*5.53};yaw={.14-.24*u};elev={-.213-.019*u};zoom=.78;vents={gate}')
 b.close()
label="drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf:fontcolor=white:fontsize=14:box=1:boxcolor=0x06151c@0.83:boxborderw=8"
fx="[1:v][2:v]hstack,"+label+":x=19:y=413:text='01   SEALED',"+label+":x=419:y=413:text='02   BOTH VENTS OPEN',drawbox=x=399:y=0:w=2:h=450:color=black:t=fill[ab];[0:v][ab]concat=n=2:v=1:a=0,fade=in:0:4,fade=out:166:10[out]"
run(['ffmpeg','-loglevel','error','-y',*[x for d in ['full','left','right'] for x in ['-framerate','20','-i',d+'/%03d.jpg']],'-filter_complex',fx,'-map','[out]','-c:v','libx264','-threads','4','-crf','17','-pix_fmt','yuv420p','-movflags','faststart','Breathing-Vault.mp4'],check=True)
