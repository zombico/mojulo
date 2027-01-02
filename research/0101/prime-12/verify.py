"""Check reference identity, source immutability and the evidence each visitor read."""
from pathlib import Path
import sys,json,hashlib
load=lambda f:json.loads(f.read_text())
a,b,proof,*more=map(Path,sys.argv[1:])
baseline=load(proof/'proof.json')
for seat,name in [('1','dock'),('2','orchard')]:
    truth=baseline[name]['answer']
    pair=[load(a/seat/f'initial-reply{n}.txt')['from'] for n in [1,2]]
    for root in [a,b,*more]:
        d=root/seat
        bodies={f.name:f.read_bytes() for f in (d/'work-v1').glob('*/work_*')}
        assert sorted(bodies)==sorted(pair)
        for ident,body in bodies.items():
            assert ident=='work_'+hashlib.sha256(body).hexdigest()
        src,rev=[json.loads(bodies[k]) for k in pair]
        assert [load(d/f'initial-reply{n}.txt')['from'] for n in [1,2]]==pair
        assert rev['evidence']['parent']==pair[0]
        assert rev['evidence']['changed']==truth['changed']
        assert all(rev['evidence']['effects'][k]==v for k,v in truth['effects'].items())
        calls=load(d/'log.json')
        assert len(calls)<=6
        verified=False
        explained=False
        for c in calls:
            assert c['exit']==0 and c['characters']==c['uncapped']
            q=json.loads(c['argv'][-1])
            if 'manual' in q:continue
            w=q.get('args',q)['work']
            assert set(w)<=set(['from','read','ask']) and w['from'] in pair
            path=d/('reply%d.txt'%c['n'])
            r=load(path)
            if 'ask' in w:
                assert len(path.read_bytes())<=w['ask']['bytes']
                if r['form']=='page':
                    assert r['nextOffset'] is None
                    r=json.loads(r['json'])
                if r['form']=='full':
                    assert r['result']==rev['result']['measured']
                if 'rules' in r:
                    assert r['rules']==truth['rules']
                    explained=True
            if w.get('read')=='recipe':
                assert json.loads(r['json'])==json.loads(bodies[w['from']])['result']['recipe']
                explained=True
            if 'evidence' in r:r=r['evidence']
            if 'effects' in r:
                assert all(r['effects'][k]==v for k,v in truth['effects'].items())
                verified=True
        assert verified and (seat=='1' or explained)
        print(name,root.name,len(calls),'read-only calls verified')
