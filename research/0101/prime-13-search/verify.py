"""Read immutable records independently. No dispatch, no edits to the visits."""
import json,hashlib,sys
from pathlib import Path
here=Path(__file__).resolve().parent
def digest(data):return hashlib.sha256(data).hexdigest()
def check(home,arm):
    source=json.loads((home/'seed-reply1.txt').read_text())['from']
    records={}
    for path in (home/'work-v1').glob('*/*'):
        raw=path.read_bytes()
        assert path.name=='work_'+digest(raw)
        r=records[path.name]=json.loads(raw)
        if r['sums']:
            result=r['result']
            files=list(result['files'].values())+[result['map'][k] for k in ('image','painting')]
            assert [digest(Path(f).read_bytes()) for f in files]==r['sums']
    root=records[source]['result']
    out={'arm':arm,'seat':int(home.name),'originalVerified':True,'records':len(records)}
    if int(home.name)%2==0:
        original=json.loads((here.parent/'prime-11/queue.json').read_text())
        assert root['recipe']==original
        def trace(cap):
            wait,done=72,0
            answer=[]
            for step in range(19):
                answer.append([wait,done,12*step])
                moved=min(wait,cap)
                wait+=1-moved
                done+=moved
            return answer
        def actual(r):
            rows=r['measured']['trace']
            assert [row['step'] for row in rows]==list(range(19))
            return [[row['state'][k] for k in ['waiting','done','expense']] for row in rows]
        assert actual(root)==trace(4)
        original['model']['initial']['capacity']=6
        for row in records.values():
            ev=row.get('evidence',{})
            if ev.get('parent')!=source or row['result']['recipe']!=original:continue
            assert actual(row['result'])==trace(6)
            assert ev['checkedSteps']==19
            for i,k in enumerate(['waiting','done','expense']):
                a,b=trace(4),trace(6)
                f=next((dict(step=n,before=x[i],after=y[i]) for n,(x,y) in enumerate(zip(a,b)) if x[i]!=y[i]),None)
                effect=ev['effects'][k]
                assert (effect['first'],effect['before'],effect['after'])==(f,a[-1][i],b[-1][i])
            out['comparison']=ev['effects']
        return dict(out,complete='comparison' in out)
    rain=json.loads((here.parent/'prime-10/rain.json').read_text())['journey']
    assert root['recipe']['journey']==rain
    assert root['state']['tick']==303 and root['state']['hp']==60
    assert root['state']['discovery']=='Rainkeeper’s Bell' and root['state']['cleared']==['Reed the Toll Thief']
    parents={source:'rain'}
    for ref,row in records.items():
        r=row['result']
        if r['recipe']['journey']!={**rain,'season':'winter'}:continue
        assert row['evidence']['parent']==source and r['identity']==root['identity'] and r['state']==root['state']
        parents[ref]='winter'
    out['winter']='winter' in parents.values()
    out['trials']={}
    for row in records.values():
        ev=row.get('evidence',{})
        if ev.get('parent') not in parents or 'firstLoss' not in ev:continue
        season=parents[ev['parent']]
        r=row['result']
        cp=rain['checkpoint']
        expected={**rain,'season':season,'checkpoint':{**cp,'inputs':cp['inputs']+['W100','.35']}}
        if r['recipe']['journey']!=expected:continue
        assert r['state']['tick']==438 and r['state']['hp']==58
        assert ev['losses']==1 and ev['firstLoss']==dict(tick=429,before=60,after=58,opponent='One-Eye of the Ford')
        out['trials'][season]=ev['firstLoss']
    return dict(out,complete=len(out['trials'])==2)
rows=[]
for arm,d in zip('AHD',sys.argv[1:]):
    for seat in '1234':
        row=check(Path(d)/seat,arm)
        print(arm,seat,row['complete'],row['records'])
        rows.append(row)
assert len(rows)==12
(here/'records/checks.json').write_text(json.dumps(rows,indent=2)+'\n')
