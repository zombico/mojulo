"""Study 25. One shock at a time, starting from the same home allocation."""
import itertools, json, csv
import numpy as np
from scipy.optimize import linear_sum_assignment
from pathlib import Path
from collections import defaultdict
N,M,SEEDS=10,48,128
names=['rain','support','terrain','blockage','arrivals']
arms='ABCDR'
bits=np.array(list(itertools.product([0,1],repeat=5)),dtype=bool)
# capacity, accessibility, pets, charging, group kitchen
# water level, floor load, approach grade, route distance, open status
def scene(seed,j):
    rng=np.random.default_rng(seed)
    r=lambda *shape:rng.random(shape)
    req=r(N,5)<np.array([.45,.35,.4,.45,.4])
    supply=r(M,5)<.68
    xy=r(M,2); origin=r(N,2)
    water=r(M); strength=r(M); grade=r(M); opened=r(M)
    mass=.12+.22*r(N); ability=.86-.16*r(N)
    distance=np.abs(origin[:,None,:]-xy).sum(axis=2)
    # Reserve occupancy is verified only at the door, never available to ranking.
    occupied=r(M)<.12
    rain=.11+.2*(j==0)
    load=strength-.27*((xy[:,0]<.7)&(j==1))
    slope=grade+.24*((xy[:,1]>.35)&(j==2))
    path=distance+.55*((origin[:,None,0]>.5)!=(xy[:,0]>.5))*(j==3)
    op=opened>.08+.22*(j==4)
    S=(~req[:,None,:])|supply[None,:,:]
    P=np.stack(np.broadcast_arrays(water>rain,load>=mass[:,None],slope<=ability[:,None],
                                   path<=1.12,op,np.zeros((N,M),bool))[:5],axis=-1)
    # Separate direct eligibility calculation for the scorer.
    valid=np.empty((N,M),bool)
    for i in range(N):
        valid[i]=(supply[:,req[i]].all(axis=1)&(water>rain)&(load>=mass[i])&
                  (slope<=ability[i])&(path[i]<=1.12)&op&~occupied)
    assert np.array_equal(valid,S.all(2)&P.all(2)&~occupied)
    return S,P,valid,r(N,M),rng.permutation(M),rng.permutation(N)

def solve(valid,local):
    # Cost 0 for preserving an assignment, 1 for an external assignment or move.
    cost=np.where(valid,1,1000)
    placed=np.flatnonzero(local>=0)
    cost[placed,local[placed]]=0
    i,k=linear_sum_assignment(cost)
    if not valid[i,k].all():return None
    assert len(set(k))==N and np.count_nonzero(local!=k)==cost[i,k].sum()
    return k

def place(rank,valid,order,limit=3):
    local=np.full(N,-1);taken=set(); probes=0
    for i in order:
        for k in rank[i,:limit]:
            probes+=1
            if k not in taken and valid[i,k]:
                local[i]=k;taken.add(k);break
    return local,probes

def score(S,P,perm,mask,arm):
    u=S[:,:,mask].sum(2,dtype=np.int16) if arm in 'BDR' else 0
    v=P[:,:,mask].sum(2,dtype=np.int16) if arm in 'CDR' else 0
    return (u+v)[:,perm] if arm=='R' else u+v

def trial(valid,tie,order,s,limit=3):
    ranks=np.argsort(tie-s,axis=1)
    local,probes=place(ranks,valid,order,limit)
    fixed=solve(valid,local)
    assert fixed is not None
    changes=int((fixed!=local).sum())
    return [changes,int((local<0).sum()),probes,int(changes==0)],local,fixed
def run():
    records=[];examples=[];infeasible=[];opportunities=[];costControl=[];stale=[]
    for seed in range(SEEDS):
        for j,shock in enumerate(names):
            S,P,V,tie,perm,order=scene(seed,j)
            if solve(V,np.full(N,-1)) is None:
                infeasible.append([seed,shock]);continue
            opportunities.append([seed,shock,int(V.sum()),int(V.sum(1).min())])
            # Extra control bypasses rank construction and scans as far as needed.
            full=trial(V,tie,order,0,M)[0]
            costControl.append([seed,shock,*full])
            # Physical relations from before the shock.
            old=scene(seed,-1)[1]
            stale.append([seed,shock,*trial(V,tie,order,score(S,old,perm,bits[-1],'D'))[0]])
            base=trial(V,tie,order,0)[0]
            for m,mask in enumerate(bits):
                for a in arms:
                    if a=='A' or not m: out=base
                    else:
                        s=score(S,P,perm,mask,a)
                        out,local,fixed=trial(V,tie,order,s)
                        if a=='R':
                            assert np.array_equal(np.sort(s,axis=1),np.sort(score(S,P,perm,mask,'D'),axis=1))
                        if m==31 and seed==0:
                            examples.append(dict(arm=a,shock=shock,eligible=[np.flatnonzero(v).tolist() for v in V],
                                 local=local.tolist(),final=fixed.tolist()))
                    layers=int(mask.sum())*((a in 'BDR')+(a in 'CDR'))
                    records.append([seed,shock,m,int(mask.sum()),a,layers*N*M,*out])
    for file,header,rows in [
        ('trials','seed shock mask depth arm predicateChecks edits missing probes unattended',records),
        ('choices','seed shock validPairs leastOptions',opportunities),
        ('scan','seed shock edits missing probes unattended',costControl),
        ('stale','seed shock edits missing probes unattended',stale)]:
        with open(file+'.csv','w') as f:
            w=csv.writer(f,lineterminator='\n');w.writerow(header.split());w.writerows(rows)
    Path('audit.json').write_text(json.dumps(dict(infeasible=infeasible,examples=examples),indent=2)+'\n')
    print(len(records),len(infeasible))
if __name__=='__main__':run()
