import json
from pathlib import Path
root=Path(__file__).resolve().parent
crossing='WHLCR'
names=['Inherited evening','Privacy at the pier','Privacy released','Welcome on the crossing',
       'Fog settles','Gate exception','Privacy restored','Exception expires','Welcome expires',
       'Fog clears','A second welcome','Second welcome expires','Quiet revision']
def read(n):return json.loads((root/n).read_text())

def event(n,control=False):
    if n==1:
        rule={'block':['active','confirmation','unknown']} if control else read('r1.json')
        return dict(id='pier',sites='P',lo=0,hi=30,field='privacy',end=999,**rule)
    if n in (3,10):
        rule={'sites':crossing,'prefer':'F'} if control else read('r2.json')
        return dict(id='welcome' if n==3 else 'encore',lo=0,hi=30,field='rank',end=7 if n==3 else 10,**rule)
    if n==5:
        rule={'sites':'WR','prefer':'G'} if control else read('r3.json')
        return dict(id='escort',lo=18,hi=24,field='rank',end=6,**rule)
    # These deltas change readings. Restore means remove this overlay, not invert its value.
    if n in (2,6):
        return dict(id='release',sites='P',lo=10,hi=16,field='reading',name='privacy',value='expired',end=5) if n==2 else None
    if n==4:return dict(id='mist',sites=crossing,lo=19,hi=24,field='reading',name='fog',value=True,end=8)
    return None
