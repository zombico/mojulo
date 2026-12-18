"""Render 48 kHz stems on the edit clock. Use worker takes when present."""
import hashlib,json,subprocess as sp
import numpy as np
from scipy import signal
from scipy.io.wavfile import write
from pathlib import Path
cut=json.load(open('cut.json'))
rows=json.loads(sp.check_output(['node','--input-type=module','-e',"import{transport}from '../../../../lib/graph/views/bio/transport.mjs';console.log(JSON.stringify(transport()))"]))
R=48000
N=R*cut['seconds']
t=np.arange(N)/R
rng=np.random.default_rng(77)
bus={k:np.zeros((N,2),dtype=np.float32) for k in cut['mix']}
def place(name,start,x,pan=0):
 i=round(start*R);x=x[:N-i]
 bus[name][i:i+len(x)]+=x[:,None]*np.sqrt([1-pan,1+pan])
def note(name,start,midi,duration,amp,pan,soft=False):
 x=t[:round(duration*R)]
 f=440*2**((midi-69)/12)
 env=np.sin(np.pi*x/duration)**1.4 if soft else (1-np.exp(-80*x))*np.exp(-5*x/duration)*(1-x/duration)
 a=2*np.pi*f*x+.09*np.sin(4*x)
 y=np.sin(a)+.33*np.sin(a*1.003)+.18*np.sin(a*2.001)+.08*np.sin(a*3.01)
 place(name,start,y*amp*env,pan)
for j,chord in enumerate([[38,45,52,57,64],[34,41,50,57,60],[41,48,55,57,64],[36,43,50,55,62],[38,45,53,60,64],[34,41,53,57,62],[41,48,55,60,69],[38,45,52,57,62]]):
 for k,n in enumerate(chord):
  note('score',j*5.6+k*.09,n,9.6,.13 if k<2 else .091,(-1)**k*.48,True)
 for k in range(3):
  note('score',j*5.6+.65+1.4*k,chord[[3,2,4][k]]+12,4,.104,[-.44,.32,.17][k])
for side in (-1,1):
 x=signal.sosfilt(signal.butter(2,[130,1300],fs=R,btype='band',output='sos'),rng.normal(size=N))
 env=.06+sum(.44*np.exp(-((t-a)/b)**2) for a,b in [(1.6,1.2),(6,1.4),(12,.74),(21,1.4),(31,1.3),(40,1.7)])
 place('air',0,x*env,side)
for s in np.arange(19.8,39,.84):
 for delay,hz,amp in [(0,57,.65),(.19,72,.39)]:
  x=t[:12000]
  place('pulse',s+delay,amp*np.sin(2*np.pi*(hz*x+2*(1-np.exp(-12*x))))*np.sin(np.pi*x/.25)**2*np.exp(-9*x))
# One chime for every half model unit of cumulative transfer.
for i,v in enumerate(np.arange(.5,rows[-1]['net'],.5)):
 when=np.interp(v,[r['net'] for r in rows],[r['time'] for r in rows])
 note('tones',21+when,[81,76,74,69][i%4],1.24,.23,(-1)**i*.63)
for k in ['score','tones']:
 for dt,level in [(.32,.23),(.67,.14),(1.13,.1)]:
  n=round(dt*R);bus[k][n:]+=bus[k][:-n,::-1]*level
def save(k,v):
 print(k,round(float(abs(v).max()),3))
 write(k+'.wav',R,(32767*np.clip(v,-1,1)).astype('<i2'))
for k in bus:
 if k=="voice":continue
 bus[k]*=cut['mix'][k]*np.clip(np.minimum(t/.4,(cut['seconds']-t)/.65),0,1)[:,None]
 save(k,bus[k])
bed=sum(v for k,v in bus.items() if k!='voice')
save('instrumental',np.tanh(bed*2.55))
translated=json.load(open('locale.json'))['lines']
for j,code in enumerate(['en','fr','es']):
 manifest=Path('takes')/code/'manifest.json'
 takes=json.loads(manifest.read_text()) if manifest.exists() else []
 if j and not takes:continue
 if takes and len(takes)!=len(cut['lines']):raise ValueError('Incomplete voice manifest')
 duck=np.ones(N)
 bus['voice'].fill(0)
 audit=[]
 for i,(a,b,en) in enumerate(cut['lines']):
  line=([en]+translated[i])[j]
  file=Path('voice')/code/f'{i:02}.wav'
  if not j and not file.exists():file=Path('voice')/f'{i:02}.wav'
  source={'voice':'recording'}
  if not file.exists() and takes:
   take=takes[i]
   file=Path(take['path'])
   if take['text']!=line or hashlib.sha256(file.read_bytes()).hexdigest()!=take['sha256']:
    raise ValueError(f'Stale take {code} {i+1}. Run narrate.py again.')
   source={k:take[k] for k in ['model','voice','speed','sha256']}
  if file.exists():args=['-i',str(file)]
  else:
   source={'voice':'slt','model':'Flite'}
   args=['-f','lavfi','-i','flite=textfile=speech.txt:voice=slt']
   Path('speech.txt').write_text(line)
  def render(factor):
   return np.frombuffer(sp.check_output(['ffmpeg','-loglevel','error',*args,'-af',f'atempo={factor},highpass=f=85,acompressor=threshold=0.08:ratio=3:attack=10:release=90','-ar',str(R),'-ac','1','-f','f32le','-']),dtype='<f4')
  x=render(1)
  if source.get('model')=='Flite':Path('speech.txt').unlink()
  factor=1
  if len(x)>R*(b-a):
   factor=len(x)/(R*(b-a))+.02
   if factor>1.32:raise ValueError(f'Revise long line {code} {i+1} ({factor:.2f}x)')
   x=render(factor)
  if not len(x) or len(x)>R*(b-a) or not np.isfinite(x).all() or abs(x).max()<.001:raise ValueError(f'Invalid line {code} {i+1}')
  gain=min(.83/abs(x).max(),.147/np.sqrt(np.mean(x**2)))
  place('voice',a,x*gain)
  duck=np.minimum(duck,1-.6*np.clip(np.minimum((t-a+.20)/.2,(a+len(x)/R+.34-t)/.34),0,1))
  audit.append(dict(**source,start=a,spokenEnd=round(a+len(x)/R,4),tempo=round(factor,4),text=line))
 bus['voice']*=cut['mix']['voice']
 save('voice-'+code,bus['voice'])
 save('guide-'+code,np.tanh(bed*1.95*duck[:,None]+bus['voice']*1.65))
 Path('guide-'+code+'.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2))
