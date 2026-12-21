import os
os.environ['OPENBLAS_NUM_THREADS']='1'
import csv
import hashlib
from pathlib import Path
import numpy as np
from patrons import generate, bases, families, test
from editor import acquire


def dominant(w):
    i=np.argmax(abs(w),axis=-1)
    return (i+1)*np.sign(np.take_along_axis(w,i[...,None],axis=-1)[...,0])


def threshold(curve,goal):
    return next((i for i in range(len(curve)-4) if min(curve[i:]) >= goal),'-')


def write(name,header,rows):
    with open(name+'.csv','w',newline='') as f:
        w=csv.writer(f,lineterminator='\n')
        w.writerow(header.split())
        w.writerows(rows)


def main():
    for line in Path('frozen.sha256').read_text().splitlines():
        h,name=line.split()
        assert hashlib.sha256(Path(name).read_bytes()).hexdigest()==h
    ((x,c,answers),(hold,contexts,y)),group,w=generate()
    n=len(group)
    stable=np.isin(group,list(bases))
    assert stable.sum()==240
    curves,summary,details=[],[],[]
    results={}
    for mode in ['random','active','context']:
        # No evaluation data passed to the learner.
        def query(idx):
            return answers[np.arange(n),idx].copy()
        directions,ties,trace=acquire(x,c,query,mode,934)
        assert all(len(set(t))==40 for t in trace.T)
        features = hold if mode!='context' else np.concatenate(
            [hold*(contexts==j)[...,None] for j in (0,1)],axis=2)
        margin=np.einsum('tnd,nkd->tnk',directions,features)
        defaults=np.random.default_rng(123).choice([-1,1],y.shape)
        pred=np.where(margin==0,defaults,np.sign(margin))
        pred[ties]=0
        acc=(pred==y).reshape(41,n,4,96).mean(axis=-1)
        per=acc.mean(axis=-1)
        results[mode]=per
        recovered=dominant(directions.reshape(41,n,-1,6).mean(axis=2))==dominant(w)
        for name in ['stable']+families:
            mask=stable if name=='stable' else group==name
            avg=per[:,mask].mean(axis=1)
            byjob=acc[:,mask].mean(axis=1)
            axes=recovered[:,mask].mean(axis=1)
            for i in range(41):
                q=np.quantile(per[i,mask],[.1,.5,.9])
                curves.append([mode,name,i,avg[i],*q,*byjob[i],
                               axes[i] if name in ['stable',*bases] else ''])
            summary.append([mode,name,threshold(avg,.80),threshold(avg,.90),
                            *avg[[0,1,5,10,20,40]],test[byjob[-1].argmin()],
                            byjob[-1].min(),axes[-1] if name in ['stable',*bases] else ''])
        for j in range(n):
            details.append([mode,j,group[j],threshold(per[:,j],.8),threshold(per[:,j],.9),
                            per[10,j],per[40,j],' '.join(map(str,trace[:,j]))])
    write('curves','method family budget mean p10 median p90 '+' '.join(test)+' signed_axis',curves)
    write('summary','method family sustained80 sustained90 b0 b1 b5 b10 b20 b40 worst40 min40 axis40',summary)
    write('patrons','method id family sustained80 sustained90 b10 b40 requests',details)
    diff=(results['active'][10]-results['random'][10])[stable]
    samples=np.random.default_rng(787).choice(diff,(10000,len(diff))).mean(axis=1)
    write('paired','budget n difference low high',[[10,len(diff),diff.mean(),*np.quantile(samples,[.025,.975])]])


if __name__=='__main__':
    main()
