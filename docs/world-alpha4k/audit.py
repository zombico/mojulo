"""Retrospective checks, never used by a selector."""
from replay import *
import reviser

def counts(s):return [s[k] for k in ['right','wrong','open']]
def compare():
    verify()
    data=json.loads(Path('runs.json').read_text())
    run=data['Original']['4K']
    boards={ref.normalized(answer(q)):q for q in pool()}
    q=[boards[ref.normalized(x)] for x in run['questions']]
    h=teaching()+q
    cases=archive()
    s,oldrows=ref.assess(cases,h)
    with patch.object(ref,'steward',reviser):
        k,rows=ref.assess(cases,h)
        assert k['contests']==run['log'][-1]['contests']
        errors=[(r['ticket']['site'],r['ticket']['time'],r['ticket']['privacy'],r['pred']['allowed'],r['allowed'])
                for r in rows if not r['open'] and not r['right']]
        # Give the local rule only the missing release condition. Keep every answer fixed.
        local=reviser._local
        def release(places,t):
            return local(places,dict(t,privacy='clear') if t['privacy']=='expired' else t)
        with patch.object(reviser,'_local',release):
            corrected,_=ref.assess(cases,h)
        # Remove the fifth comparison and retain the sixth to separate the timing of the evidence.
        without,_=ref.assess(cases,teaching()+q[:4]+q[5:])
    print('J on K boards',counts(s['contests']))
    print('K choice errors',errors)
    print('K with privacy release supplied',counts(corrected['contests']))
    print('K without comparison five',counts(without['contests']))
    totals={}
    for tag in ('4J','4K','Uncertainty','Same replies'):
        totals[tag]=[sum(r[tag]['log'][-1]['contests'][k] for r in data.values()) for k in ('right','wrong','open')]
    print('Across fixed layouts',totals)
    return totals
if __name__=='__main__':compare()

def last_slot():
    """Optimistic envelope with hindsight, unavailable to the blind author."""
    chosen=json.loads(Path('runs.json').read_text())['Original']['4K']['questions'][:5]
    workload=archive()
    rows=[]
    for q in pool():
        label=answer(q)
        if label in chosen:continue
        predicted=reviser.predict(directory(),list(map(answer,teaching()))+chosen+[label],ref.public(workload))
        hits=errors=illegal=0
        for x,p in zip(workload,predicted):
            y=p['choice']
            illegal+=int(y in 'FGTV' and y not in x[2])
            if len(x[2])>1 and y!='?':
                if y==answer(x)['choice']:hits+=1
                else:errors+=1
        if errors<=5 and not illegal:rows.append((hits,-errors,label['site'],label['time'],label['requests']))
    print('Hindsight last slot, best admissible outcome',max(rows))
if __name__=='__main__':last_slot()
