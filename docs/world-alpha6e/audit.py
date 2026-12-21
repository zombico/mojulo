"""Run the frozen observer and trace its evidence on untouched full-size renders."""
import json,hashlib,sys
from pathlib import Path
import numpy as np
from PIL import Image
import lookers as L
src=Path(__file__).resolve().parent
sys.path.insert(0,str(src.parent/'world-alpha6d'))
from observe import units,features,patch
def read(p):
    a=np.array(Image.open(p).convert('RGB'))
    assert a.shape==(1024,1536,3)
    a.setflags(write=False)
    return a
def evidence(im,values):
    t=im[930:991,700:1300]@np.array([.25,.60,.15])
    rails=[700+L._crown(t,55,215,.9),700+L._crown(t,320,540,1.68)]
    r,g,b=L.gaussian_filter(im[710:850,330:555].astype(float),(4,4,0)).transpose(2,0,1)
    hot=(r-b>90)&(g>95)
    # Horizontal runs for the exact area mask, end excluded.
    runs=[]
    for y,line in enumerate(hot):
        for x,z in np.flatnonzero(np.diff(np.r_[False,line,False])).reshape(-1,2):
            runs.append([int(x+330),y+710,int(z-x)])
    r,g,b=im[335:480,1240:1536].astype(float).transpose(2,0,1)
    peaks=(r==L.maximum_filter(r,5))&(r>130)&(r-b>25)&(r-L.gaussian_filter(r,3)>20)
    lights=[[int(x+1240),int(y+335)] for y,x in np.argwhere(peaks)[:5]]
    assert rails[1]-rails[0]==values['projected_gauge']
    assert sum(a[2] for a in runs)==values['amber_footprint']
    assert (np.median([p[1] for p in lights]) if lights else 480)==values['high_hamlet_y']
    return [rails,runs,lights]
def audit():
    for line in (src/'frozen.sha256').read_text().splitlines():
        digest,name=line.split()
        assert hashlib.sha256((src/name).read_bytes()).hexdigest()==digest
    assert hashlib.sha256(Path('reference.png').read_bytes()).hexdigest()=='9e27d470c0d5f30a41cc72347d4a4153ae033b81ed842aa619c967b28cff194e'
    ref=read('reference.png')
    assert np.array_equal(read('base.png'),read('F0.png'))
    specs=L.SPECS
    names=['rail','pool','town']
    ids=['reference','base','shift']+[k+j for k in names for j in ('Small','Large','Reverse')]
    rows={}
    for key in ids:
        a=read(key+'.png')
        v=L.measure(a)
        assert set(v)=={s['id'] for s in specs} and v==L.measure(a) and np.isfinite(list(v.values())).all()
        err=abs(a.astype(float)-ref)
        old=[features(patch(a,s['region']).astype('float32'),units) for s in specs]
        area=[round(float(patch(err,s['region']).mean()),4) for s in specs]
        rows[key]=dict(values=list(v[s['id']] for s in specs),area=area,mae=round(float(err.mean()),5),
                       evidence=evidence(a,v),old=old)
        print(key,rows[key]['values'],area,rows[key]['mae'])
    tests=[]
    for i,k in enumerate(names):
        def move(key):return rows[key]['values'][i]-rows['base']['values'][i]
        s,l,r=[move(k+j) for j in ('Small','Large','Reverse')]
        others=[abs(move(key)) for key in ids[3:] if not key.startswith(k)]
        triggers={key:[n for n in units if abs(rows[key]['old'][i][n]-rows['base']['old'][i][n])>=units[n][2]]
                  for key in ids[3:] if key.startswith(k)}
        tests.append(dict(small=s,large=l,reverse=r,directional=bool(0<s<l and r<0),cross=max(others),camera=move('shift'),previous=triggers))
    print(tests)
    print('blank',L.measure(np.zeros_like(ref)))
    output=dict(specs=specs,rows=rows,tests=tests,blank=L.measure(np.zeros_like(ref)))
    Path('audit.json').write_text(json.dumps(output,separators=(',',':')))
    for v in rows.values():del v['evidence']
    Path('scores.json').write_text(json.dumps(output,indent=1))
if __name__=='__main__':audit()
