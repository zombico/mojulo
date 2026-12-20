from pathlib import Path as P
import json,base64,math
read=lambda f:P(f).read_text()
inputs=['Quay-Guide.png','Camera.png','Zones.png']
names=['Text alone','Overhead plan','Plan + camera','Plan + camera + zones']
md='# S09 · Ochre Sound\n\nOne independent image request per condition. All submitted text is reproduced below. No seed supplied. Only the listed PNGs were attached in the order shown. The JSON plan and annotated plan were for the analyst.\n'
# manual points on resized A/B 640x360 and C/D native. Blue and red canopy horizontal extents.
marks=[[640,360,108,157,365,449,304,346],[640,360,107,161,345,417,293,327],[1672,941,353,379,999,1207,885,978],[1672,941,361,376,1033,1276,905,990]]
# reference from 800 x 450 view and S08 deployed canvas
target=[376,358]
def band(x):return [800+800*1.05/(120-x+2.3),800+800*2.33/(120-x-2.3)]
ref=[target,band(102),band(91)]
rows=[]
for i,c in enumerate('ABCD'):
 prompt=read(c+'.txt').strip()
 md+=f'\n## {c} · {names[i]}\n\nAttached in order — '+(', '.join(inputs[:i]) or 'none')+'\n\n```text\n'+prompt+'\n```\n'
 w,h,x,y,l,r,a,b=marks[i]
 pt=[round(x*1600/w),round(y*900/h)]
 bands=[[round(v*1600/w) for v in pair] for pair in [[l,r],[a,b]]]
 offsets=[round((sum(u)-sum(v))/2) for u,v in zip(bands,ref[1:])]
 audit=json.loads(read(c+'/review.json'))
 rows.append(dict(id=c,name=names[i],prompt=prompt,inputs=inputs[:i],point=pt,bands=bands,drift=round(math.dist(pt,target)),offsets=offsets,tri=sum(audit['counts'].values()),audit=audit))
P('Sky-S09-Prompts.md').write_text(md)
d=dict(rows=rows,ref=ref,manual=marks,plan=json.loads(read('Quay-Mandala.json')),fits=json.loads(read('fits.json')))
P('observations.json').write_text(json.dumps(d,indent=2))
print([(r['id'],r['drift'],r['offsets']) for r in rows])
d['pics']={n:'data:image/png;base64,'+base64.b64encode(P(n).read_bytes()).decode() for n in inputs+['Quay-Plan.png']+[c+s for c in 'ABCD' for s in ['.png','/fit.png']]}
P('Sky-S09.html').write_text(read('template').replace('DATA_HERE',json.dumps(d)))
d['walk']={c:read(c+'/walk.html').replace(d['pics'][c+'.png'],'INSERT_IMAGE') for c in 'ABCD'}
P('Sky-S09.html').write_text(read('template').replace('DATA_HERE',json.dumps(d).replace('</','<\\/')))
