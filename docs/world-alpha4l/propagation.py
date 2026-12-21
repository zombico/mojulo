"""Cold checkpoint and incremental execution. The runtime never reads the creator key."""
from collections import defaultdict
from copy import deepcopy
import reviser

def applies(p,t):
    return t['site'] in p['sites'] and p['from']<=t['time']<=p['to']

def validate(patches,places):
    seen=set()
    for p in patches:
        f=p['field']
        assert f in ('rank','privacy','signal') and p['why']
        assert p['sites'] and set(p['sites'])<=set(places)
        assert 0<=p['from']<=p['to']<=30
        if f=='rank':
            assert p['order'] and set(p['order'])<=set('FGTV') and len(set(p['order']))==len(p['order'])
        else:
            assert set(p['block'])<=set(['active','confirmation','unknown','clear']+(['expired'] if f=='privacy' else []))
            for s in p['sites']:
                for t in range(p['from'],p['to']+1):
                    assert (f,s,t) not in seen
                    seen.add((f,s,t))

def checkpoint(places,history,tickets):
    idx=defaultdict(list)
    for i,t in enumerate(tickets):
        if t['online']:
            for a in t['requests']:
                idx[t['site']+a].append(i)
    rows=reviser.predict(places,history,tickets)
    return dict(places=places,history=history,tickets=tickets,index=dict(idx),
                outputs=[[p['allowed'],p['path'],p['choice']] for p in rows])

def menu(places,t,rules):
    # Clear only replaced predicates. Quiet, notice, route and availability retain precedence.
    redacted=t.copy()
    block=False
    for p in rules:
        f=p['field']
        if f!='rank' and applies(p,t):
            redacted[f]='clear'
            block |= t[f] in p['block']
    choices,path,_=reviser._local(places,redacted)
    return [choices.replace('F','') if block else choices,path]

def decide(cache,rules,output,indices):
    # The inherited predictor sees the effective menu, with the two replaceable gates consumed.
    if not indices:return
    tickets=cache['tickets']
    prepared=[dict(tickets[i],requests=output[i][0],privacy='clear',signal='clear') for i in indices]
    raw=reviser.predict(cache['places'],cache['history'],prepared)
    for i,p in zip(indices,raw):
        options,path=output[i][:2]
        assert (options,path)==(p['allowed'],p['path'])
        overrides={r['order'][0] for r in rules if r['field']=='rank' and applies(r,tickets[i])
                   and r['order'][0] in options and set(options)<=set(r['order'])}
        if len(overrides)>1:raise ValueError('conflicting winners')
        output[i][2]=next(iter(overrides),p['choice'])

def execute(cache,rules,mode='scoped'):
    validate(rules,cache['places'])
    tickets=cache['tickets']
    # Sparse replacement rows. Untouched values are shared with the immutable checkpoint.
    output=cache['outputs'].copy()
    gates=set();ranks=set()
    if mode=='full':
        gates=set(range(len(tickets)));ranks=gates.copy()
        output=[[None,None,None] for _ in tickets]
    elif mode in ('scoped','direct'):
        for r in rules:
            rank=r['field']=='rank'
            letter=r['order'][0] if rank else 'F'
            for s in r['sites']:
                for i in cache['index'].get(s+letter,[]):
                    if applies(r,tickets[i]):(ranks if rank else gates).add(i)
    elif mode!='keep':raise ValueError(mode)
    changed=set()
    for i in gates:
        pair=menu(cache['places'],tickets[i],rules)
        if pair!=cache['outputs'][i][:2]:changed.add(i)
        output[i]=pair+[output[i][2]]
    if mode=='scoped':ranks.update(changed)
    for i in ranks-gates:output[i]=output[i].copy()
    decide(cache,rules,output,sorted(ranks))
    return output,dict(gates=sorted(gates),ranks=sorted(ranks),changed=sorted(changed),untouched=len(tickets)-len(gates|ranks))
