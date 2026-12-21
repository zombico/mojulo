import json
from PIL import Image
import numpy as np
with open('trace.json') as f:runs=json.load(f)
report=[]
for j,r in enumerate(runs):
    frames=r['frames']
    log=r['adaptive']['log']
    def compare(i,mask):
        def image(m):
            with Image.open(f'{j}-{i}-{m}.png') as im:return np.asarray(im.convert('RGB'),float)
        d=np.abs(image(mask)-image(r['truth'][i]))
        return dict(tick=i+1,mae=round(float(d.mean()),6),pixels=int(np.any(d>0,axis=2).sum()))
    checks=[compare(i,a['mask']) for i,a in enumerate(log) if a['mask']!=r['truth'][i]]
    assert len(checks)==r['adaptive']['wrong']
    idx=r['fixed']['worst']
    fixed=compare(idx,r['fixed']['log'][idx]['mask'])
    def summary(key):return {k:v for k,v in r[key].items() if k!='log'}
    report.append(dict(steps=len(log),adaptive=summary('adaptive'),fixed=summary('fixed'),movement=r['movement'],
        changes=checks,fixedPeakScoreFrame=fixed,meanError=round(sum(c['mae'] for c in checks)/len(log),7)))
    print(checks,fixed)
with open('results.json','w') as f:json.dump(report,f,indent=2)
