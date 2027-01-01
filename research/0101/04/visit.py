"""Scripted evidence checks. Give the selector only the brief, never the expected route."""
import json, re, subprocess, sys
from pathlib import Path
from hashlib import sha256
from PIL import Image

here = Path(__file__).resolve().parent
cases = json.loads((here/'cases.json').read_text())
colours = {'Ren':'#1555ff','Bea':'#f33532'}

def quay(who):
    blocks = []
    def block(at,size,paint,tone='prop'):
        blocks.append(dict(at=at,size=size,paint=paint,tone=tone))
    block([0,0,-.55],[12,9,.18],'#387a83','floor')
    block([1,1,-.37],[6,6,.37],'#77645a','floor')
    for i in range(16):
        block([1,1+(i-7.5)*.37,0],[6,.35,.08],['#d7a676','#c39566','#cc9862'][i%3],'floor')
    for x in [-1.8,3.8]:
        for y in [-1.8,3.8]:
            block([x,y,-.37],[.32,.32,1.15],'#624f44')
            block([x,y,.68],[.35,.35,.09],'#edd7a4')
    for x,y in [(2.5,2.6),(2.7,1.4),(1.4,2.6)]:
        block([x,y,.08],[.95,.95,.95],'#996339')
        for d in [-.34,.34]:
            block([x+d,y,.08],[.085,.98,.98],'#574335')
    for x,y in [(-4,-1),(-3,2),(1,-3.4),(4.2,-2.7)]:
        block([x,y,-.37],[1.4,.09,.03],'#90c9c5')
    block([0,0,.08],[1.2,1.2,.38],'#4d4851')
    block([0,0,.46],[.52,.52,1.55],'#372e33')
    for z in [2,3.6]:
        block([0,0,z],[1.65,1.65,.17],'#313543')
    block([0,0,3.77],[1.1,1.1,.23],'#505259')
    block([0,0,2.17],[1.42,1.42,1.43],colours[who])
    return dict(kind='greybox',walk=True,blocks=blocks)

def visit(i):
    root = Path(sys.argv[1]).resolve()/str(i)
    log = root/'logs'/str(i)
    # The control repeats the combined request with one changed input.
    brief = cases[3 if i in [11,12] else (i-1)//2][1]
    span = 2 if i in [11,12] else 3
    model = json.loads((here/'../03/watch.json').read_text())['model']
    model['initial']['span'] = span
    used = []
    def invoke(*args):
        subprocess.run([sys.executable,'visit.py',str(i),*args],cwd=root,check=True,stdout=subprocess.DEVNULL)
    if not (log/'intro').exists(): invoke()
    assert 'forward_context' in (log/'intro').read_text()
    def call(name,body):
        used.append(name)
        argv = ['mojulo','call',name,'--json',json.dumps(body)]
        if i%2==0:
            argv = ['call',name,json.dumps(body)] if name=='forward_context' else [
                'call',packs[name],json.dumps(dict(tool=name,args=body))]
        n = len(used)
        if '--replay' not in sys.argv and not (log/f'reply-{n}').exists(): invoke(*argv)
        record = json.loads((log/'calls.json').read_text())[n-1]
        text = (log/f'reply-{n}').read_text()
        assert record['argv']==argv and record['exit']==0, text[:350]
        if name=='forward_context': return text
        return json.JSONDecoder().raw_decode(text.lstrip())[0]
    guide = call('forward_context',dict(intent=brief))
    packs = dict(re.findall(r'^(\w+) · (pack_\w+)',guide,re.M))
    outcome = dict(route=guide.splitlines()[0],calls=used)
    who = 'Ren' # supplied blue signal for a view without a run
    if 'run_experiment_sweep' in packs:
        rows = call('run_experiment_sweep',dict(model=model))['trace']
        assert [r['step'] for r in rows] == list(range(13))
        names = ['Ren' if r['state']['ren'] else 'Bea' for r in rows]
        assert names == [['Ren','Bea'][(t//(2*span))%2] for t in range(13)]
        assert rows[0]['state']['gas']==24 and rows[-1]['state']['gas']==12
        outcome['phaseLength'] = span
        outcome['watch'] = names
        who = names[10]
    if 'create_sketch' in packs:
        manifest = quay(who)
        ref = call('create_sketch',dict(title='The quay signal',manifest=manifest))['ref']
        export = call('export_model',dict(ref=ref,format='html',observe=True))
        assert export['ref']==ref and not export['cdn']
        n = len(used)
        assert (log/f'page-{n}.html').stat().st_size>1000
        saved = json.loads((log/f'recipe-{n}.json').read_text())
        assert saved['blocks'][-1]['paint'].lower()==colours[who]
        im = Image.open(log/f'frame-{n}.png').convert('RGB')
        outcome.update(signal=who,paint=colours[who],pixels=sha256(im.tobytes()).hexdigest(),size=im.size)
    assert len(json.loads((log/'calls.json').read_text())) == len(used) <= 6
    for ext in ['html','png']:
        assert len(list(log.glob('*.'+ext))) == int('signal' in outcome)
    return outcome

if __name__=='__main__':
    for slot in [int(arg) for arg in sys.argv[2:] if arg.isdecimal()]:
        print(slot,json.dumps(visit(slot)),flush=True)
