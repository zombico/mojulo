"""Six actual calls on each surface, including default and read-only cases."""
import hashlib
import json
from pathlib import Path
import subprocess

def call(slot, tool, args):
    pack = 'pack_world' if tool=='export_model' else 'pack_diagram'
    argv = (['mojulo','call',tool,'--json',json.dumps(args)] if slot%2
            else ['call',pack,json.dumps(dict(tool=tool,args=args))])
    subprocess.run(['python3','visit.py',str(slot),*argv],check=True,stdout=subprocess.DEVNULL)
    d = Path('logs')/str(slot)
    calls = json.loads((d/'calls.json').read_text())
    response = (d/f'reply-{len(calls)}').read_text()
    assert calls[-1]['exit']==0, response[:300]
    receipt, _ = json.JSONDecoder().raw_decode(response.lstrip())
    if args.get('observe'):
        obs = receipt['observation']
        assert obs['captured'], obs
        assert 'png' in calls[-1]
        if args.get('write',True):
            assert obs['sha256']==hashlib.sha256(Path(receipt['path']).read_bytes()).hexdigest()
            assert receipt['handoff'] and receipt['versions']
        else:
            assert 'path' not in receipt
    else:
        assert 'observation' not in receipt and 'png' not in calls[-1]
    return receipt

def smoke(slot):
    subprocess.run(['python3','visit.py',str(slot)],check=True,stdout=subprocess.DEVNULL)
    scene = dict(kind='greybox',walk=True,blocks=[
        dict(at=[0,0,-.2],size=[8,6,.2],tone='floor',paint='#c9aa85'),
        dict(at=[0,1,0],size=[1,1,2],tone='prop',paint='#226699')])
    ref = call(slot,'create_sketch',dict(title='Buoy',manifest=scene))['ref']
    page = dict(ref=ref,format='html')
    baseline = call(slot,'export_model',page)
    assert 'versions' in baseline and 'handoff' in baseline
    before = call(slot,'export_model',dict(**page,observe=True,write=False))['observation']['sha256']
    assert before==hashlib.sha256(Path(baseline['path']).read_bytes()).hexdigest()
    call(slot,'update_sketch',dict(ref=ref,patch=[dict(op='set',path='/blocks/1/paint',value='#cc5511')]))
    after = call(slot,'export_model',dict(**page,observe=True))['observation']['sha256']
    assert before!=after
    call(slot,'export_model',dict(**page,observe=False,write=False))
    print(slot,before,after,flush=True)
    return before,after

assert smoke(27)==smoke(28)
