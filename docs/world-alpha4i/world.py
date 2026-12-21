"""Compile 4H evidence plus overlapping commissions into decision inputs."""
import json,sys
from pathlib import Path
src=Path(__file__).resolve().parent
prev=src.parent/'world-alpha4h'
sys.path.insert(0,str(prev))
from engine import step
def read(name):return json.loads((prev/name).read_text())
# Local requests are independent of the preference table in experiment.py.
sites=[
 ('South awning',133,302,'TFV',''),('Middle stall',191,271,'TF',''),
 ('North awning',231,245,'TFV','quiet'),('Arcade',78,380,'TFG',''),
 ('Quay rail',207,386,'TGV','route'),
 ('West gate',292,308,'TFG','route'),('First arch',365,298,'FGV',''),
 ('Keystone',454,290,'FGV','signal'),('East arch',544,298,'FGV',''),
 ('East gate',610,308,'FTG','route'),
 ('Orchard court',690,323,'TFV',''),('Maple bench',792,339,'FV','quiet'),
 ('Upper stair',882,370,'FGV','route'),('Lower stair',722,455,'FGV','quiet'),
 ('Boat pier',524,387,'TFGV','route')]
districts=['Market','Crossing','Landing']
actions={'T':'Stall amber','F':'Festival lantern','V':'Vigil shade','G':'Guide glow'}
def timeline():
    rules=read('concerns.json')
    values=read('measurements.json')['values']
    prior={}; result=[]
    for t,(_,mood,missing,event) in enumerate(read('timeline.json')):
        prior=step(prior,rules,t,mood,values[t])
        duty=prior['duties']
        flags={k:v['status'] for k,v in duty.items()}
        event={4:'The crossing joins',9:'Landing joins',10:'Market charter changes',
               18:'Dread replaces relief',21:'Relief returns',23:'Boat pier becomes quiet',
               24:'Pier restriction lifted'}.get(t,event)
        facts={'feed:'+v:v not in missing for v in ('market','span','cut')}
        facts.update({'trade':t not in (6,7,16,17,18,19,30),
                      'festival':t not in (0,6,9,17,25,30),
                      'vigil':t not in (3,4,12,27,30),
                      'guide':t>=3 and t not in (12,30),
                      'fog':t in (4,5,13,14,15,16,17,18,23,24),
                      'tower':flags['call'],'privacy':flags['hush'],
                      'pierQuiet':t==23,'charter:0':int(t>=10),
                      'charter:1':0,'charter:2':int(t>=18)+int(t>=21)})
        result.append(dict(t=t,event=event,mood=mood,limit=5+5*(t>=4)+5*(t>=9),facts=facts))
    return result

def local(i,get):
    name,x,y,possible,kind=sites[i]
    z=i//5
    epoch=get('charter:'+str(z))
    scope=f'{z}.{epoch}'
    feed=('market','span','cut')[z]
    if not get('feed:'+feed):
        return dict(scope=scope,eligible='',gate='Feed unavailable',floor='unknown')
    floor='required' if kind=='route' and get('fog') else 'none'
    quiet=kind=='quiet' or (i==14 and get('pierQuiet'))
    choices=''
    restrictions=[]
    for a in possible:
        if not get({'T':'trade','F':'festival','V':'vigil','G':'guide'}[a]):continue
        if a=='F':
            if quiet:restrictions.append('Quiet zone');continue
            if kind=='signal' and get('tower')!='clear':
                restrictions.append('Protect tower signal');continue
            if z==2 and get('privacy') not in ('clear','expired'):
                restrictions.append('Privacy unresolved');continue
        if a=='V' and floor=='required':
            restrictions.append('Keep route visible');continue
        choices+=a
    return dict(scope=scope,eligible=choices,gate=', '.join(restrictions),floor=floor)
