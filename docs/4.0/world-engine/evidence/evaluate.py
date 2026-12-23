from addresses import *
from statistics import mean
def review(s,options,g):
    # Unassigned variant for this advisory trial. No world write.
    def assess(k):return -1 if k is None else utility(options[k],g)
    w=dict(name=WORLD,state=None,tick=0,rev=0,assess=assess,rank=float,
           propose=lambda _: (max(options,key=assess),len(options)))
    (_,run),_=host(w)[0](object(),ISA,4)
    return run(s,'review')
def run():
    future=read('unseen');forecast=read('predictions')
    db=connect(':memory:');setup(db)
    records=[]
    for j,w in enumerate(test):
        event(db,'wind',wire(w));lease=attach(db)
        with tx(db):
            r=row(db);require(lease==r['lease'],'stale');s=load(r['seed'])
            for a,g in enumerate(goals):
                for h,m in enumerate(methods):
                    f=fetch(db,w,g,m,j)
                    assert f==forecast[j][a][h]
                    idx=[k%256 for k in f['ids']]
                    options={codes[k]:future[j][k] for k in idx}
                    report=review(s,options,g)
                    best=report['candidate']
                    records.append(dict(j=j,g=g,m=m,best=best,blind=codes[idx[f['first']]],warn=any(danger(x)for x in options.values()),matched=any(danger(future[j][idx[i]]) for i in f['warnings']),**f))
            db.execute("UPDATE resident SET phase='asleep',seed=?,lease=lease+1 WHERE world=?",(wire(s),WORLD))
    assert load(row(db)['seed'])['runs']==780
    for z in records:
        obs=future[z['j']];g=z['g']
        us=[utility(x,g)for x in obs];opt=max(us)
        z.update(oracle=codes[us.index(opt)],loss=100*(opt-us[codes.index(z['best'])]),firstloss=100*(opt-us[codes.index(z['blind'])]),incident=any(map(danger,obs)))
    def summary(rows):
        return dict(n=len(rows),optimal=sum(x['loss']<1e-8 for x in rows),blind=sum(x['firstloss']<1e-8 for x in rows),gap=round(mean(x['loss']for x in rows),3),worst=round(max(x['loss']for x in rows),3),danger=sum(x['incident'] for x in rows),found=sum(x['warn']for x in rows),confirmed=sum(x['matched']for x in rows),probes=max(x['probes']for x in rows),bytes=max(x['bytes']for x in rows))
    report={}
    for m in methods:
        rs=[x for x in records if x['m']==m]
        report[m]=dict(all=summary(rs),within=summary(rs[:120]),outside=summary(rs[120:]),**{g:summary([x for x in rs if x['g']==g])for g in goals})
        print(m,report[m]['all'])
    Path('results.json').write_text(json.dumps(report,indent=2))
    Path('cases.json').write_text(wire(records))
if __name__=='__main__':run()
