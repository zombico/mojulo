import subprocess
from pathlib import Path
def still():
 subprocess.run(['ffmpeg','-loglevel','error','-y','-i','wide/90.png','-i','wide/100.png','-filter_complex',
 "[0:v]crop=638:584:642:80[a];[1:v]crop=638:584:642:80[b];[a][b]hstack,pad=1276:650:0:66:color=0x291c37,drawbox=x=637:y=66:w=2:h=584:color=0xd7d0e1:t=fill,drawtext=font='Liberation Sans Bold':text='90    /    Reach':fontsize=22:x=30:y=24:fontcolor=0xf5eaff,drawtext=font='Liberation Sans Bold':text='100    /    Return':fontsize=22:x=668:y=24:fontcolor=0xb0f0d8",
 '-frames:v','1','Iris-Vesper-18B-Return.png'],check=True)
def movie():
 p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-framerate','30','-i','-','-pix_fmt','yuv420p','-vcodec','libx264','-crf','14','-threads','3','-movflags','+faststart','Iris-Vesper-18B-Motion.mp4'],stdin=subprocess.PIPE)
 for n in [1,4]:
  for i in range(71,108):
   k=n+(14 if i==107 else 0)+(8 if i==71 else 0)+(18 if n==4 and i in [90,100] else 0)
   p.stdin.write(Path(f'wide/{i}.png').read_bytes()*k)
 p.stdin.close()
 assert p.wait()==0
if __name__=='__main__':
 still()
 movie()
