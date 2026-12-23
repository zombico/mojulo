from controller import *
from collections import Counter
def verify(label,weather,d):
    db=connect(':memory:');init(db)
    out=[];bounds=read('bounds')[label];used=set()
    for j,w in enumerate(weather):
        def upper(key):
            assert key==w
            used.add(j)
            return bounds[j]
        for g in goals:
            seen=set()
            def probe(i):
                assert i not in seen
                seen.add(i)
                return d[j][i]
            result=interrupt(db,w,g,probe,upper=upper)
            assert result['checks']==len(seen)
            assert row(db)['phase']=='asleep'
            assert interrupt(db,w,g,probe,upper=upper)['status']=='SUPPRESSED'
            out.append([j,g,result])
    for j,g,r in out:
        assert all(all(x[i]<=bounds[j][i] for i in range(3)) for x in d[j])
        feasible=any(min(x[:3])>=94 for x in d[j])
        if r['status']=='INFEASIBLE':assert not feasible and min(r['proof'])<94
        if r['status']=='RECOMMEND':assert feasible and min(r['rays'][:3])>=94
    costs=sum(r['checks'] for _,_,r in out)
    counts=Counter(r['status'] for _,_,r in out)
    return dict(states=counts,checks=costs,weather_bounds=len(used),mask_inputs=25*len(used),events=out)
def faults():
    db=connect(':memory:');init(db)
    w=read('guardweather');data=read('guarddata')
    def fail():raise AssertionError('unexpected call')
    def rejected(fn,error):
        try:fn()
        except ValueError as e:assert str(e)==error
        else:raise AssertionError(error)
    none=lambda k:fail()
    assert interrupt(db,w[0],['listen','private'],none)['status']=='ASK_WIELDER'
    assert interrupt(db,w[0],'harbourwatch',none)['status']=='NEED_CAPABILITY'
    rejected(lambda:teach(db,'over',[100,100,0,0]),'weights')
    teach(db,'harbourwatch',[30,35,35,0])
    assert interrupt(db,w[0],'harbourwatch',data[0].__getitem__)['checks']>=8
    rejected(lambda:interrupt(db,w[0],'private',none,65),'limit')
    event(db,'wind',wire(w[1]));old=attach(db);attach(db)
    rejected(lambda:dispatch(db,old,'listen',none),'expired')
    event(db,'geometry',2)
    rejected(lambda:interrupt(db,w[1],'listen',none),'missing geometry')
    assert row(db)['screen']==START
    # A solvable original miss must remain undecided under a hard cap of eight.
    db=connect(':memory:');init(db)
    x=next(x for x in read('replay')if x['oracle'] is not None and not x['8'].get('code'))
    i=x['j'];g=x['goal']
    assert interrupt(db,w[i],g,data[i].__getitem__,8)['status']=='INSUFFICIENT_EVIDENCE'
    assert interrupt(db,w[i],g,data[i].__getitem__,16)['status']=='RECOMMEND'
    print('fault routes and budget escalation passed')
if __name__=='__main__':
    faults()
    for k,w,d in [('replay',read('guardweather'),read('guarddata')),('fresh',read('weather')[:96],read('live')[:96])]:
        out=verify(k,w,d)
        Path(k+'-routing.json').write_text(wire(out))
        del out['events'];print(k,out)
