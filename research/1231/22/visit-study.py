"""Run in a fresh kit directory with research/1228f/loop/visit.py. Scripted, no model."""
import json
import subprocess
import sys
from pathlib import Path
from hashlib import sha256

def trial(slot):
    slot=str(slot)
    log=Path('logs')/slot
    index=0
    def visit(*args):
        nonlocal index
        if '--replay' in sys.argv:
            if not args:
                return
            history=json.loads((log/'calls.json').read_text())
            assert history[index]['argv']==list(args)
            index+=1
            return json.JSONDecoder().raw_decode((log/f'reply-{index}').read_text().lstrip())[0]
        p=subprocess.run([sys.executable,'visit.py',slot,*args],capture_output=True,text=True,check=True)
        if args:
            assert 'Exit 0' in p.stdout, p.stdout[:500]
            return json.JSONDecoder().raw_decode(p.stdout.lstrip())[0]
    visit()
    def call(op,**fields):
        data=dict(op=op,**fields)
        if slot=='1':
            return visit('mojulo','call','prime_world','--json',json.dumps(data))
        return visit('call','pack_game',json.dumps(dict(tool='prime_world',args=data)))
    ref='crossing'
    w=call('create',ref=ref,template='harbour')
    assert w['tick']==w['revision']==0
    card=call('study',id='bundled:worlds:tram-night-market')
    assert card['entry']=='compose_world'
    design=dict(kind='greybox',title='Crossing at night',blocks=[
        dict(tone='floor',at=[0,0,-.25],size=[7,6,.25]),
        dict(tone='wall',at=[-2,1,0],size=[1,1,3]),
        dict(tone='prop',at=[2,1,0],size=[.5,.5,2])])
    change=dict(mode='interpret',concept='A crossing flanked by a tower and a lamp',
                proof='Keep the centre open and both sides distinct',sources=[card['id']],draft=design)
    args=dict(ref=ref,region='Quay',change=change)
    preview=call('previewStudy',**args)
    assert preview['pin']['study']['sources'][0]['digest']==card['digest']
    bound=call('adoptStudy',**args,**{k:preview[k] for k in ('digest','tick','revision')})
    assert (bound['tick'],bound['revision'])==(0,1)
    played=call('act',ref=ref,tick=0,revision=1,action=dict(op='learn',skill='signals',**{'from':'Ren'}))
    saved=call('inspect',ref=ref)
    pin=saved['definition']['recipes']['Quay']
    assert saved['state']==played['state'] and saved['tick']==1 and saved['revision']==1
    assert pin==preview['pin'] and pin['manifest']==design
    gas=[x['state']['gas'] for x in [w,bound,saved]]
    assert gas==[24,24,23] and 'signals' in saved['state']['context']['skills']
    calls=json.loads((log/'calls.json').read_text())
    assert len(calls)==6 and all(c['exit']==0 for c in calls)
    return dict(calls=6,gas=gas,tick=saved['tick'],revision=saved['revision'],source=card['digest'],study=pin['ref'],
                manifest=pin['digest'],state=sha256(json.dumps(saved['state'],sort_keys=True).encode()).hexdigest())

cli=trial(1)
mcp=trial(2)
assert cli==mcp
print(json.dumps(dict(cli=cli,packedMCP=mcp),indent=2))
