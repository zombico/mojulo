"""Run one author visit and one crossed successor visit per isolated home."""
from pathlib import Path
from PIL import Image
from hashlib import sha256
import json, subprocess, sys

here=Path(__file__).resolve().parent
sys.path.insert(0,str(here/'../04'))
from visit import quay, colours
packs={'prime_world':'pack_game','create_sketch':'pack_diagram','export_model':'pack_world'}
source=json.loads((here/'../03/watch.json').read_text())
source['model']['initial']['span']=3
source['at']=10
id='quay-watch'
def pair(first):
    root=Path(sys.argv[1]).resolve()/str(first)
    reports=[]
    for i in [first,3-first]:
        log=root/'logs'/str(i)
        def invoke(*args):
            subprocess.run([sys.executable,'visit.py',str(i),*args],cwd=root,check=True,stdout=subprocess.DEVNULL)
        if not (log/'intro').exists(): invoke()
        assert 'forward_context' in (log/'intro').read_text()
        calls=[]
        def call(tool,**body):
            argv=['mojulo','call',tool,'--json',json.dumps(body)] if i==1 else [
                'call',packs[tool],json.dumps(dict(tool=tool,args=body))]
            calls.append(body.get('op',tool))
            n=len(calls)
            if not (log/f'reply-{n}').exists() and '--replay' not in sys.argv: invoke(*argv)
            row=json.loads((log/'calls.json').read_text())[n-1]
            raw=(log/f'reply-{n}').read_text()
            assert row['exit']==0 and row['argv']==argv, raw[:420]
            return json.JSONDecoder().raw_decode(raw.lstrip())[0]
        def project(op,**args):
            return call('prime_world',op=op,id=id,**args)
        if i==first:
            # Neutral paint. The operator explicitly chooses the two mappings.
            art=quay('Ren')
            art['blocks'][-1]['paint']='#887766'
            targets=[]
            for mode in ['snapshot','linked']:
                ref=call('create_sketch',title='Harbour '+mode,manifest=art)['ref']
                targets.append(dict(recipeRef=ref,block=len(art['blocks']),mode=mode,
                    whenTrue=colours['Ren'],whenFalse=colours['Bea']))
            change=dict(source=source,targets=targets)
        else:
            previous=project('projection')
            assert previous['source']==source and previous['revision']==1
            targets=sorted(previous['targets'],key=lambda t:t['mode']=='linked')
            assert [t['mode'] for t in targets]==['snapshot','linked']
            assert all(t['status']=='unchanged' for t in targets)
            change=dict(basis='fromStart',initial=dict(span=2))
        review=project('previewProjection',change=change)
        expected=i!=first
        assert review['observed']['value'] is expected and review['observed']['at']==10
        expectedRefs=[t['recipeRef'] for t in targets if i==first or t['mode']=='linked']
        assert [a['recipeRef'] for a in review['targets']]==expectedRefs
        assert all(a['action']=='paint' and a['after']==colours['Ren' if expected else 'Bea'] for a in review['targets'])
        applied=project('applyProjection',change=change,revision=review['revision'],digest=review['digest'])
        assert applied['painted']==expectedRefs and applied['revision']==1+int(expected)
        if i!=first:
            reopened=project('projection')
            assert reopened['revision']==2 and reopened['original']==source
            assert reopened['source']['model']['initial']['span']==2
            assert all(t['status']=='unchanged' for t in reopened['targets'])
        frames={}
        for t in targets:
            ref=t['recipeRef']
            out=call('export_model',ref=ref,format='html',observe=True)
            assert out['ref']==ref and out['observation']['captured'] and not out['cdn']
            n=len(calls)
            assert (log/f'page-{n}.html').stat().st_size>1000
            name='Ren' if expected and t['mode']=='linked' else 'Bea'
            saved=json.loads((log/f'recipe-{n}.json').read_text())
            assert saved['blocks']==quay(name)['blocks']
            im=Image.open(log/f'frame-{n}.png').convert('RGB')
            reference=Image.open(here/'../04'/(name.lower()+'.png')).convert('RGB')
            assert im.size==reference.size and im.tobytes()==reference.tobytes()
            frames[t['mode']]=dict(who=name,rgb=sha256(im.tobytes()).hexdigest())
        assert len(json.loads((log/'calls.json').read_text()))==len(calls)==6
        reports.append(dict(calls=calls,revision=applied['revision'],observed=applied['observed'],
                            paintWrites=len(expectedRefs),frames=frames))
    return reports

if __name__=='__main__':
    if '--replay' in sys.argv:
        a,b=pair(1),pair(2)
        assert a==b
        print(json.dumps(dict(cliThenMCP=a,mcpThenCLI=b),indent=2))
    else: print(json.dumps(pair(int(sys.argv[2]))))
