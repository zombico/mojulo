"""Deterministic observers. Pixel reads are restricted to the finding's rectangle."""
import hashlib,json,re,sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
src=Path(__file__).resolve().parent
load=lambda n:json.loads((src/n).read_text())
rules=load('rules.json')
# Trigger thresholds in native units. Diagnostic choices, not perceptual cutoffs.
units={'warmth':('Red minus blue','levels',18),
       'light':('Brightest 5% boundary','luma',24),
       'rhythm':('Repeating edge strength','%',12),
       'relief':('Fine-scale contrast','levels',2.5),
       'direction':('Axis concentration','%',18),
       'depth':('Broad tonal range','luma',28),
       'restraint':('Strong edge coverage','%',6)}
assert rules.keys()==units.keys()
def route(row,strict=True):
    text=' '.join([row['title'],row['observation'],*row['tags']]).lower()
    # Follow-up hygiene check. Keep the unmodified substring policy for comparison.
    return {k:m.group() for k,pattern in rules.items() if (m:=re.search(r'\b(?:'+pattern+r')' if strict else pattern,text))}
def patch(a,box):
    x,y,r,b=box
    assert 0<=x<r<=1536 and 0<=y<b<=1024
    return a[y:b,x:r]
def features(a,names):
    y=a@np.array([.2126,.7152,.0722],np.float32)
    out={}
    if 'warmth' in names:out['warmth']=(a[:,:,0]-a[:,:,2]).mean()
    if 'light' in names:out['light']=np.percentile(y,95)
    if 'depth' in names:out['depth']=np.ptp(np.percentile(gaussian_filter(y,5),[10,90]))
    if 'relief' in names:out['relief']=np.abs(y-gaussian_filter(y,1.6)).mean()
    if {'direction','restraint','rhythm'}.intersection(names):
        gy,gx=np.gradient(y)
        edge=np.hypot(gx,gy)
        if 'direction' in names:
            out['direction']=abs(((gx+1j*gy)**2/(edge+.001)).sum())/(edge.sum()+.001)*100
        if 'restraint' in names:out['restraint']=100*(edge>12).mean()
        if 'rhythm' in names:
            # Positive autocorrelation of edge profiles along the two image axes.
            values=[0.]
            for axis in [0,1]:
                p=edge.mean(axis);p=p-p.mean()
                corr=np.correlate(p,p,'full')[len(p)-1:]
                values.extend(corr[8:min(65,len(p)//3)]/(corr[0]+.00001))
            out['rhythm']=100*max(values)
    return {k:round(float(v),3) for k,v in out.items()}
def shifted(box):
    x,y,r,b=box
    return [1536-r,1024-b,1536-x,1024-y]
def inspect(rows,frames,control=False,strict=True):
    results=[]
    for row in rows:
        box=(shifted if control else list)(row['region'])
        cues=route(row,strict)
        obs={letter:features(patch(frames[letter],box),cues) for letter in ['R','F']}
        checks=[]
        for key,cue in cues.items():
            ref=obs['R'][key];base=obs['F'][key]
            difference=abs(ref-base);threshold=units[key][2]
            check=dict(key=key,cue=cue,target=ref,current=base,gap=round(difference,3))
            if difference>=threshold:
                # Permission to inspect cached alternatives only when the gap warrants it.
                if len(obs)==2:
                    obs.update({k:features(patch(frames[k],box),cues) for k in 'ABCDE'})
                gains={k:round(difference-abs(v[key]-ref),3) for k,v in obs.items() if k!='R'}
                best=max(gains,key=gains.get)
                check.update(gains=gains,best=best,verdict='candidate' if gains[best]>=difference*.25 else 'unresolved')
            else:check.update(verdict='hold')
            checks.append(check)
        results.append(dict(id=row['id'],box=box,checks=checks))
    return results
def summary(results):
    allchecks=[c for row in results for c in row['checks']]
    counts={v:sum(c['verdict']==v for c in allchecks) for v in ['candidate','unresolved','hold']}
    return dict(total=len(allchecks),routes=len(set(c['key'] for c in allchecks)),matched=sum(bool(r['checks']) for r in results),
        probes=sum(any('gains' in c for c in r['checks']) for r in results),**counts)
def run():
    for line in (src/'frozen.sha256').read_text().splitlines():
        digest,name=line.split()
        assert hashlib.sha256((src/name).read_bytes()).hexdigest()==digest
    assert hashlib.sha256(Path('reference.png').read_bytes()).hexdigest()=='9e27d470c0d5f30a41cc72347d4a4153ae033b81ed842aa619c967b28cff194e'
    rows=load('findings.json')
    assert len(set(r['id'] for r in rows))==len(rows)
    frames={k:np.asarray(Image.open('reference.png' if k=='R' else k+'0.png').convert('RGB'),dtype=np.float32) for k in 'RABCDEF'}
    assert all(a.shape==(1024,1536,3) for a in frames.values())
    main=inspect(rows,frames);control=inspect(rows,frames,True)
    assert not route(dict(title='',tags=[],observation='',inference='stone lamp'))
    same=inspect(rows,{'R':frames['F'],'F':frames['F']})
    assert summary(same)['probes']==0
    raw=inspect(rows,frames,strict=False)
    data=dict(substring=summary(raw),units=units,summary=summary(main),results=main,opposite=summary(control),same=summary(same))
    Path('ledger.json').write_text(json.dumps(data,indent=1))
    print(data['summary'],data['opposite'])
    for r in main:print(r['id'],[(c['key'],c['gap'],c['verdict']) for c in r['checks']])
if __name__=='__main__':run()
