"""Exercise a real CLI and packed MCP kit. Run here via absolute path from the staged directory."""
from pathlib import Path
from hashlib import sha256
import json
import re
import subprocess
import sys

def run(slot):
    log = Path('logs') / str(slot)
    def invoke(*args):
        if not args and (log/'intro').exists():
            return (log/'intro').read_text()
        ordinal = len(calls) + 1
        if args:
            calls.append(list(args))
        if '--replay' not in sys.argv:
            subprocess.run([sys.executable, 'visit.py', str(slot), *args], check=True, stdout=subprocess.DEVNULL)
        if not args:
            return (log/'intro').read_text()
        record = json.loads((log/'calls.json').read_text())[ordinal-1]
        text = (log/f'reply-{ordinal}').read_text()
        assert record['argv']==list(args) and record['exit']==0, text[:400]
        return text
    def call(name,args):
        if slot==1:
            text=invoke('mojulo','call',name,'--json',json.dumps(args))
        elif name=='forward_context':
            text=invoke('call',name,json.dumps(args))
        else:
            pack='pack_game' if name=='prime_world' else 'pack_plan'
            text=invoke('call',pack,json.dumps(dict(tool=name,args=args)))
        if name=='forward_context':
            return text
        return json.JSONDecoder().raw_decode(text.lstrip())[0]
    calls=[]
    intro=invoke()
    # Older logs announce the principle. Current orientation defers it while
    # preserving direct discovery and execution of the simulation path.
    if 'Pure concept worlds are first-class. Graphics are optional.' not in intro:
        assert 'get_register_kit' in intro and 'Virtual PCB' not in intro
    paths=next(line for line in intro.splitlines() if line.startswith('Paths · ')).split(' · ')[1].split(', ')
    assert {'simulation','study','world','scene','design-game','make-character'} <= set(paths)
    guide=call('forward_context',{'intent':'Simulate a queue without graphics.'})
    assert 'simulation · guide' in guide and 'prime_world' not in guide
    model=json.loads(re.search(r'^run_experiment_sweep\((.*)\)$',guide,re.M)[1])
    trace=call('run_experiment_sweep',model)['trace']
    waiting=[row['state']['waiting'] for row in trace]
    assert waiting==[4,3,2,1,0] and all(row['state']['waiting']+row['state']['done']==4 for row in trace)

    # Keep the resident and exit at x=0 clear. Map each waiting job to one marker.
    ref='queue-study'
    def world(op,**fields):
        return call('prime_world',dict(op=op,ref=ref,**fields))
    initial=world('create',template='harbour')
    blocks=[dict(tone='floor',at=[0,0,-.25],size=[13,6,.25])]
    for step,count in enumerate(waiting):
        for row in range(count):
            blocks.append(dict(tone='prop',at=[step-5,row-1.5,0],size=[.55,.55,.65]))
    draft=dict(kind='greybox',title='A queue in five turns',blocks=blocks)
    change=dict(mode='independent',draft=draft,concept='One column of markers per turn',
                proof='Count waiting jobs in each column, from four to zero')
    args=dict(region='Quay',change=change)
    preview=world('previewStudy',**args)
    assert preview['pin']['study']['sources']==[]
    adopted=world('adoptStudy',**args,**{key:preview[key] for key in ('digest','tick','revision')})
    saved=world('inspect')
    pin=saved['definition']['recipes']['Quay']
    assert pin==preview['pin']==adopted['definition']['recipes']['Quay']
    assert saved['state']==adopted['state']
    assert [sum(b['tone']=='prop' and b['at'][0]==step-5 for b in pin['manifest']['blocks'])
            for step in range(len(waiting))]==waiting
    assert saved['state']['gas']==initial['state']['gas']==24
    assert saved['tick']==initial['tick']==0 and saved['revision']==1
    assert len(calls)==len(json.loads((log/'calls.json').read_text()))==6
    return dict(paths=len(paths),calls=len(calls),waiting=waiting,gas=saved['state']['gas'],
                tick=saved['tick'],revision=saved['revision'],manifest=pin['digest'],study=pin['ref'],
                state=sha256(json.dumps(saved['state'],sort_keys=True).encode()).hexdigest())

cli=run(1)
mcp=run(2)
assert cli==mcp
print(json.dumps(dict(cli=cli,packedMCP=mcp),indent=2))
