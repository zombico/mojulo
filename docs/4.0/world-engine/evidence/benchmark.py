from controller import *
from collections import Counter
def testset(label,weather,readings):
    db=connect(':memory:');init(db)
    stats=[];truth=[]
    for j,w in enumerate(weather):
        for g in goals:
            v=readings[j]
            safe=[utility(x,g) for x in v if min(x[:3])>=94]
            truth.append(max(safe,default=None))
            calls=[]
            def tap(k):
                assert k not in calls
                calls.append(k)
                return v[k]
            a=interrupt(db,w,g,tap)
            assert len(calls)==a['checks']
            rec=dict(j=j,goal=g,adaptive=a,oracle=truth[-1])
            for lim in (8,16,32,64,256):
                rec[str(lim)]=search(db,w,g,v.__getitem__,lim,True)
            if label=='replay':
                orig=read('guardresults')['log'][len(stats)]
                assert orig==[j,g,orig[2],rec['8'].get('code')]
            stats.append(rec)
    cost=sum(t['adaptive']['checks']for t in stats)
    q,rem=divmod(cost,len(stats));ix=set(random.Random(39).sample(range(len(stats)),rem))
    for i,t in enumerate(stats):
        j=t['j'];t['matched']=search(db,weather[j],t['goal'],readings[j].__getitem__,q+int(i in ix),True)
    assert sum(t['matched']['checks']for t in stats)==cost
    out={}
    for m in ['8','matched','16','32','64','adaptive','256']:
        a=[t[m]for t in stats];issued=[i for i,z in enumerate(a)if z.get('code')]
        assert all(min(a[i]['rays'][:3])>=94 for i in issued)
        out[m]=dict(recommend=len(issued),opt=sum(abs(a[i]['score']-truth[i])<1e-8 for i in issued),miss=sum(x!=None for x in truth)-len(issued),checks=sum(x['checks']for x in a),pages=dict(Counter(x['checks']for x in a)),bytes=sum(x['payload']for x in a))
    for t in stats:
        assert bool(t['64'].get('code'))==bool(t['adaptive'].get('code'))
    Path(label+'.json').write_text(wire(stats))
    return out
if __name__=='__main__':
    out={k:testset(k,a,b)for k,a,b in [('replay',read('guardweather'),read('guarddata')),('fresh',read('weather')[:96],read('live')[:96])]}
    Path('summary.json').write_text(json.dumps(out,indent=1))
    for k,v in out.items():
        for m,r in v.items():print(k,m,*r.values())
