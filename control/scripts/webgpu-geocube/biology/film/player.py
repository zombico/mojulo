"""Build the localized film, chapter and caption tracks, and offline player."""
from pathlib import Path
from branding import show_watermark
import json, subprocess as sp, base64, tempfile
cut=json.load(open('cut.json'))
L=json.load(open('locale.json'))
codes=['en','fr','es']
iso=['eng','fra','spa']
dest=Path('access')
dest.mkdir(exist_ok=True)
def stamp(t):
 m,s=divmod(round(t*1000),60000)
 return f'00:{m:02}:{s//1000:02}.{s%1000:03}'
def ff(*args):
 sp.run(['ffmpeg','-v','error','-y',*map(str,args)],check=True)
def encode(p):
 return base64.b64encode(Path(p).read_bytes()).decode()
def track(cues):
 return 'WEBVTT\n\n'+''.join(f"{i+1}\n{stamp(a)} --> {stamp(b)}\n{text}\n\n" for i,(a,b,text) in enumerate(cues))
tracks=[]
guides={}
for code in codes:
 path=Path(f'guide-{code}.json')
 if path.exists():guides[code]=json.loads(path.read_text())
if 'en' not in guides:raise ValueError('Run mix.py before building the player')
for j,code in enumerate(codes):
 lines=[];script=[];captions=[];chapters=[];descriptions=[]
 meta=';FFMETADATA1\n'
 for i,shot in enumerate(cut['shots']):
  a=shot['at'];b=(cut['shots']+[{'at':cut['seconds']}])[i+1]['at']
  title=L['shots'][i][j]
  chapters.append([a,b,title]);descriptions.append([a,b,L['visual'][i][j]])
  meta+=f'[CHAPTER]\nTIMEBASE=1/1000\nSTART={a*1000}\nEND={b*1000}\ntitle={title}\n'
 for i,(a,b,en) in enumerate(cut['lines']):
  assert 0<=a<b<=cut['seconds'] and (not lines or lines[-1]['end']<=a)
  text=([en]+L['lines'][i])[j]
  sound=L['sound'].get(str(i),['']*3)[j]
  lines.append(dict(id=f'line-{i+1:02}',start=a,end=b,speaker='narrator',text=text,sound=sound,recording=f'voice/{i:02}.wav'))
  if code in guides:
   info=guides[code][i]
   if info['text']!=text or info['start']!=a or info['spokenEnd']>b:raise ValueError('Stale mix. Run mix.py again.')
   lines[-1]['narration']=info
   lines[-1]['recording']=f'voice/{code}/{i:02}.wav'
  captions.append([a,b,(sound+'\n' if sound else '')+text])
  script.append(f'{stamp(a)} – {stamp(b)}   ({b-a:.1f} s)\n{text}')
 record=dict(language=code,name=L['names'][j],title=L['title'][j],duration=cut['seconds'],fps=cut['fps'],timeUnit='seconds',cues=lines,chapters=chapters,descriptions=descriptions,script='\n\n'.join(script),vtt=track(captions))
 tracks.append(record)
 for ext,body in [('vtt',record['vtt']),('srt',''.join(f"{i+1}\n{stamp(a).replace('.',',')} --> {stamp(b).replace('.',',')}\n{text}\n\n" for i,(a,b,text) in enumerate(captions))),('chapters.vtt',track(chapters)),('descriptions.vtt',track(descriptions)),('txt',record['script']),('json',json.dumps(record,indent=2,ensure_ascii=False)),('ffmeta',meta)]:
  (dest/f'{code}.{ext}').write_text(body)
args=['-i','picture-en.mp4','-i','instrumental.wav']
for code in guides:args+=['-i',f'guide-{code}.wav']
chaptersIndex=len(guides)+2
args+=['-f','ffmetadata','-i','access/en.ffmeta']
for code in codes:args+=['-i',f'access/{code}.srt']
args+=['-map','0:v','-map_chapters',str(chaptersIndex),'-metadata','title=The Crossing','-metadata','artist=Astra','-metadata:s:v:0','language=eng']
for j,code in enumerate(guides):
 k=codes.index(code)
 args+=['-map',f'{2+j}:a',f'-metadata:s:a:{j}','handler_name='+L['names'][k]+' · '+guides[code][0]['voice'],f'-metadata:s:a:{j}','language='+iso[k],f'-disposition:a:{j}','default' if j==0 else '0']
args+=['-map','1:a',f'-metadata:s:a:{len(guides)}','handler_name=Score and sonification',f'-metadata:s:a:{len(guides)}','language=zxx']
for j,code in enumerate(codes):
 args+=['-map',f'{chaptersIndex+1+j}:s',f'-metadata:s:s:{j}',f'language={iso[j]}',f'-metadata:s:s:{j}','handler_name='+L['names'][j]+' CC',f'-disposition:s:{j}','default' if j==0 else '0']
ff(*args,'-c:v','copy','-c:a','aac','-b:a','192k','-c:s','mov_text','-movflags','+faststart','The-Crossing.mp4')
with tempfile.TemporaryDirectory() as tmp:
 p=Path(tmp)/'clip.mp4'
 movies=[]
 for code in codes:
  ff('-i',f'picture-{code}.mp4','-i','instrumental.wav','-af','volume=0.62','-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',p)
  movies.append(encode(p))
 voice=Path(tmp)/'voice.mp3'
 voices={}
 for code in guides:
  ff('-i',f'voice-{code}.wav','-ac','1','-b:a','112k',voice)
  voices[code]=encode(voice)
 payload=dict(watermark=show_watermark(cut),tracks=tracks,ui=L['ui'],movies=movies,voices=voices)
page=Path('watch.html').read_text().replace('/*DATA*/',json.dumps(payload,ensure_ascii=False).replace('</','<\\/'))
model=Path('../../../../lib/graph/views/bio/exchange.mjs').read_text()
model+=Path('../breath/draw-exchange.js').read_text()
Path('The-Crossing.html').write_text(page.replace('/*MODEL*/',model.replace('export function','function')))
