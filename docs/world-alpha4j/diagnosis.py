"""Exploratory checks after scoring. Hold the predictor fixed except for named interventions."""
from judge import *
from unittest.mock import patch

def run():
    cases=archive()
    replies=interview(cases)
    h=teaching()+replies
    original=steward._scope
    def fix_rail(t):
        return original(dict(t,site='K')) if t['site']=='X' else original(t)
    def oracle(t):
        return ticket(ids.index(t['site']),t['time'])[1]
    def show(label,history):
        scores,rows=assess(cases,history)
        c=scores['contests']
        print(label,c['right'],c['wrong'],c['open'],scores['all']['exact'])
        return rows
    rows=show('Frozen',h)
    for site in ids:
        group=[r for r in rows if r['ticket']['site']==site]
        errors=sum(r['contest'] and not (r['right'] or r['open']) for r in group)
        menus=sum(not r['menu'] for r in group)
        if errors or menus:print(site,'wrong',errors,'menu errors',menus)
    probe=next(x for x in pool() if x[0]['site']=='X' and x[0]['time']==9 and x[2]=='GT')
    print('Probe',answer(probe))
    alternate=h[:-1]+[probe]
    assert not steward._models(list(map(answer,alternate)))['crossing']
    show('Replace sixth with probe',alternate)
    with patch.object(steward,'_scope',fix_rail):
        show('Repair rail only, original replies',h)
        show('Repair rail, replace sixth with probe',alternate)
    with patch.object(steward,'_scope',oracle):
        show('Give true boundaries, original replies',h)
        show('Give true boundaries, reinterview',teaching()+interview(cases))
if __name__=='__main__':run()
