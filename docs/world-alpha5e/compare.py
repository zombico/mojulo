"""Native pixel comparison. Run beside original Sky references and WebGL captures."""
from pathlib import Path
from PIL import Image
import numpy as np, json, base64
here=Path(__file__).resolve().parent
cal=json.loads(Path('calibration.json').read_text())
files=dict(A='Bellwater Cut After the Rain.png',B='Bellwater Cut as an ivory clay maquette.png',
 C='Bellwater Cut River Market Plan.png',D='Bellwater Cut four-pass environment breakdown.png')
files.update({k:k+'.png' for k in ['start','fit','rain','plan']})
def image(key):
    im=Image.open(files[key]).convert('RGB')
    if im.size!=(1536,1024):raise ValueError('native source dimensions required')
    return np.asarray(im,dtype=np.int16)
def measure(ref,test):
    delta=np.abs(ref-test)
    tiles=delta.reshape(8,128,12,128,3).mean(axis=(1,3,4))
    return dict(mae=round(float(delta.mean()),3),equal=int((delta==0).all(2).sum()),
                within16=int((delta<=16).all(2).sum()),tiles=tiles.round(2).tolist())
out=dict(landmarks={},comparisons={})
for k in ('start','fit'):
    e=np.array([np.linalg.norm(np.array(p[k])-p['target']) for p in cal['points']])
    out['landmarks'][k]=dict(fitMean=float(e[:cal['n']].mean()),checkMean=float(e[cal['n']:].mean()),errors=e.tolist())
for k in ['start','fit','rain','plan']:
    out['comparisons'][k]=measure(image('C' if k=='plan' else 'A'),image(k))
Path('results.json').write_text(json.dumps(out,indent=1)+'\n')
print({k:(s['mae'],s['equal'],s['within16']) for k,s in out['comparisons'].items()})
urls={k:'data:image/png;base64,'+base64.b64encode(Path(v).read_bytes()).decode() for k,v in files.items()}
payload=dict(out,cal=cal,urls=urls,paths=json.loads(Path('paths.json').read_text()))
Path('Sky-Registration.html').write_text((here/'viewer.html').read_text().replace('/*DATA*/',json.dumps(payload,separators=(',',':'))))
