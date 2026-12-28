from see import *
import subprocess,os,traceback
root=pathlib.Path('takes');root.mkdir(exist_ok=True)
out=pathlib.Path('reels');out.mkdir(exist_ok=True)
w,h,fps=1280,600,24
def frame(i):return root/('f%04d.jpg'%i)
def film(start,end):
 with sync_playwright() as p:
  b,pg=openScene(p,w,h)
  for i in range(start,end):
   if frame(i).exists():continue
   if i%3==0:pg.evaluate('()=>{if (window.gc) gc()}')
   if i%60==0:print(i,'...',round(time.monotonic()-t0,1),flush=True)
   src=show(pg,i/fps)
   if len(src)<1500:raise ValueError(('short frame',i))
   frame(i).write_bytes(src)
  b.close()
t0=time.monotonic()
for j in range(10):
 f=out/('v%02d.mp4'%j)
 if f.exists():continue
 start=j*192;end=start+192
 for retry in range(9):
  if all(frame(i).exists() for i in range(start,end)):break
  try:film(start,end);break
  except Exception as e: print('retry',str(e)[:88],flush=True)
 assert all(frame(i).exists() for i in range(start,end))
 tmp=out/'encoding.mp4'
 subprocess.run(['ffmpeg','-y','-loglevel','error','-threads','2','-framerate','24','-start_number',str(start),'-i','takes/f%04d.jpg','-frames:v','192','-filter_threads','1','-vf','scale=in_range=full:out_range=tv,format=yuv420p','-c:v','libx264','-preset','fast','-threads','3','-crf','16','-pix_fmt','yuv420p','-an',str(tmp)],check=True)
 count=subprocess.check_output(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=nb_frames','-of','csv=p=0',str(tmp)]);assert int(count.split(b',')[0])==192
 tmp.rename(f)
 for i in range(start,end):
  if i%48==12:frame(i).rename(out/frame(i).name)
  else:frame(i).unlink()
 print('reel',j,'ok',round(time.monotonic()-t0,1),flush=True)
(out/'all.txt').write_text(''.join('file v%02d.mp4\n'%n for n in range(10)))
