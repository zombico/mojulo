"""Operator-run adapter for Mojulo's local speak.py or speak.mjs worker."""
import argparse, hashlib, json, subprocess, sys, tempfile, wave
from pathlib import Path
import numpy as np

def render(args,code,voice,lines):
    root=Path('takes')/code
    root.mkdir(exist_ok=True,parents=True)
    worker=args.worker.resolve()
    command=['node' if worker.suffix=='.mjs' else args.python,str(worker)]
    takes=[]
    for i,(start,end,text) in enumerate(lines):
        key=hashlib.sha256(worker.read_bytes()+json.dumps([voice,args.speed,text]).encode()).hexdigest()[:20]
        path=root/(key+'.wav')
        meta=path.with_suffix('.json')
        if not path.exists() or not meta.exists():
            with tempfile.TemporaryDirectory(dir=root) as tmp:
                out=Path(tmp).resolve()/'take.wav'
                result=subprocess.run([*command,'--voice',voice,'--speed',str(args.speed),'--text',text,'--out',str(out)],capture_output=True,text=True,timeout=180)
                if result.returncode:raise RuntimeError(result.stderr[-700:])
                info=json.loads(result.stdout.strip().splitlines()[-1])
                if not info.get('ok') or info['voice']!=voice or Path(info['path']).resolve()!=out:raise ValueError('Unexpected worker response')
                out.replace(path)
                meta.write_text(json.dumps({k:info[k] for k in ['voice','model','speed','seconds','sample_rate','rms']}))
        info=json.loads(meta.read_text())
        with wave.open(str(path)) as wav:
            if (wav.getsampwidth(),wav.getnchannels())!=(2,1) or wav.getframerate()!=info['sample_rate']:raise ValueError('Expected mono PCM16')
            data=np.frombuffer(wav.readframes(wav.getnframes()),'<i2').astype(float)/32768
            duration=len(data)/wav.getframerate()
            if not duration or abs(duration-info['seconds'])>.02 or np.sqrt(np.mean(data**2))<.001:raise ValueError('Invalid or silent recording')
        takes.append(dict(**info,path=str(path),id=f'line-{i+1:02}',text=text,start=start,end=end,sha256=hashlib.sha256(path.read_bytes()).hexdigest()))
        print(code,i+1,round(duration,2),round(end-start,2),flush=True)
    (root/'manifest.json').write_text(json.dumps(takes,ensure_ascii=False,indent=2))

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--worker',type=Path,required=True)
    p.add_argument('--python',default=sys.executable)
    p.add_argument('--locale',choices=['en','fr','es','all'],default='all')
    p.add_argument('--voice')
    p.add_argument('--speed',type=float,default=1.0)
    args=p.parse_args()
    if args.locale=='all' and args.voice:p.error('Select one locale with --voice')
    if args.worker.suffix=='.mjs' and args.locale!='en':p.error('Use --locale en or the multilingual Python worker')
    if not 0<args.speed<3:p.error('Invalid speed')
    cut=json.load(open('cut.json'))
    translated=json.load(open('locale.json'))['lines']
    for j,(code,voice) in enumerate([('en','af_heart'),('fr','ff_siwis'),('es','ef_dora')]):
        if args.locale not in (code,'all'):continue
        lines=[(a,b,([line]+translated[i])[j]) for i,(a,b,line) in enumerate(cut['lines'])]
        render(args,code,args.voice or voice,lines)
