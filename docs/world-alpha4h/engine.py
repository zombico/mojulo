"""Snapshot-in, snapshot-out. A duty may outlive many separate incidents."""
import math,copy

def check(rules):
    for key in ('id','priority'):
        if len({r[key] for r in rules})!=len(rules): raise ValueError(key)
    for r in rules:
        if not (0<=r['release']<r['open'] and math.isfinite(r['open'])):raise ValueError('bounds')
        if not r['scope'] or r['authority'] not in ('auto','review'):raise ValueError('scope/authority')
        if not all(k in r for k in 'meaning source exceptions reach parent revision intent uncertainty'.split()):raise ValueError('contract')
        if not set(r['scope'])<={v+str(i) for v in ('market','span','cut') for i in range(3)}:raise ValueError('frame')

def step(prior,rules,t,intent,values,policy='explicit',approvals=()):
    check(rules)
    if prior and t<=prior['tick']:raise ValueError('out of order')
    if policy not in ('explicit','hold','optimistic'):raise ValueError('policy')
    previous=prior.get('duties',{})
    events=[]
    duties={}
    for r in sorted(rules,key=lambda x:-x['priority']):
        k=r['id']
        old=previous.get(k,{})
        d=copy.deepcopy(old)
        current=values.get(k)
        incident=old.get('episode')
        if old.get('revision',0)>r['revision']:raise ValueError('rollback')
        if old and old['revision']!=r['revision']:
            d.pop('witness',None)
            events.append([k,'rule revised'])
        d.update(revision=r['revision'],episode=incident)
        if r['intent'] not in ('any',intent):
            d.update(status='expired',episode=None)
            d.pop('witness',None)
        elif current is None and policy!='optimistic':
            if policy=='explicit' or not old or old['status']=='expired':
                d['status']='unknown'
        else:
            if current is None:current=0
            if not math.isfinite(current) or current<0:raise ValueError('invalid score')
            d['witness']=dict(tick=t,value=current,revision=r['revision'])
            if incident and current<=r['release']:
                if r['authority']=='auto' or (k,incident,t,r['revision']) in approvals:
                    d.update(status='clear',episode=None)
                    events.append([k,'released'])
                else:d['status']='confirmation'
            elif incident or current>=r['open']:
                d['status']='active'
                if not incident:
                    d['episode']=f'{k}@{t}'
                    events.append([k,'opened'])
            else:d['status']='clear'
        if d['status']!=old.get('status'):events.append([k,d['status']])
        duties[k]=d
    if set(previous)-set(duties):raise ValueError('silent duty removal')
    queue=[k for k,v in duties.items() if v['status'] in ('active','unknown','confirmation')]
    return dict(tick=t,intent=intent,duties=duties,queue=queue,events=events,
                needs_direction=not any(r['intent']==intent for r in rules))
