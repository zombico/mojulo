"""Check protection through the packed tools and reopen one result via CLI."""
from itertools import count
import json
import os
from pathlib import Path
import subprocess
import tempfile

entry = Path(__file__).resolve().parents[3] / 'control/scripts/mcp-stdio.mjs'
cmd = ['node', str(entry)]
lamp = dict(id='lamp', marks=[dict(tool='fill', color='#ff2200', points=[[12,12],[32,12],[32,32],[12,32]])])
painting = dict(w=128, h=96, finish=0, layers=[lamp])
def size(obj):
    return len(json.dumps(obj, ensure_ascii=False, separators=(',', ':')).encode())


with tempfile.TemporaryDirectory() as home:
    env = {k:v for k,v in os.environ.items() if not k.startswith('MOJULO_')}
    env.update(HOME=home, MOJULO_HOME=home, SQLITE_PATH=home+'/check.db', MOJULO_PACKS='creative',
               MOJULO_KEPT='off', MOJULO_SEMANTIC_INDEX_DISABLED='1', MOJULO_UI_NO_FETCH='1')
    opts = dict(cwd=home, text=True, env=env)
    ids = count(1)
    with subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE, **opts) as proc:
        def send(method, params, notify=False):
            msg = dict(jsonrpc='2.0', method=method, params=params)
            if not notify:
                msg['id'] = next(ids)
            print(json.dumps(msg), file=proc.stdin, flush=True)
            if not notify:
                frame = json.loads(proc.stdout.readline())
                assert frame.get('id') == msg['id'] and 'result' in frame, frame
                return frame['result']

        def call(name, args):
            result = send('tools/call', dict(name=name, arguments=args))
            assert not result.get('isError'), result
            return result['content'][0]['text']

        def work(args):
            return call(route['pack'], dict(tool=route['tool'], args=dict(work=args)))

        def lookup(intent):
            result = json.loads(call('forward_context',dict(dependencies=dict(intent=intent))))
            assert 'need:"check"' in result['guide']
            return result

        def save(**args):
            return json.loads(work(args))['from']

        def verify(label, ref, base, verdict, **selection):
            query = dict(need='check', base=base, **selection)
            def read(ask):
                args = {'from':ref, 'ask':ask}
                raw = work(args)
                return json.loads(raw), size(dict(work=args)) + len(raw.encode())
            answer, cost = read(query)
            assert answer['form'] == 'check' and answer['verdict'] == verdict
            compare = dict(need='impact', base=base)
            if 'box' in selection:
                compare['box'] = selection['box']
            if answer['kind'] == 'model':
                compare['outputs'] = selection['keep']
            full, old_cost = read(compare)
            assert full['form'] == 'impact' and len(full['edits']) == answer['edits']
            for key in selection.get('keep', ['box']):
                for group in ('changed','inherit','sameThisRun','review'):
                    if key in full[group]:
                        if group == 'review' and key == 'box':
                            assert answer['pixelChecks'] > 0
                        else:
                            assert key in answer[group]
                            if group == 'changed':
                                assert answer[group][key] == full[group][key]
                        break
                else:
                    raise AssertionError(key)
            print(','.join(map(str,[label,verdict,answer['edits'],answer.get('pixelChecks',''),cost,old_cost])))
            return answer

        try:
            send('initialize', dict(protocolVersion='2025-03-26', capabilities={},
                 clientInfo=dict(name='protection-check',version='1')))
            send('notifications/initialized',{},True)
            print('case,verdict,edits,pixelChecks,check_bytes,impact_bytes')
            route = lookup('compare my saved queue capacity')
            model = dict(initial=dict(rate=2,waiting=8,disabled=False,bonus=0,rent=3),
                         next=dict(waiting=['max',0,['-','waiting','rate']],bonus=['if','disabled','rate',0]),
                         steps=8,every=8)
            a = save(start=dict(model=model),observe=['waiting','bonus','rent'])
            b = save(**{'from':a,'set':dict(rate=4)})
            c = save(**{'from':b,'set':dict(rate=2)})
            stable = verify('rent and bonus',c,a,'unchanged',keep=['rent','bonus'])
            assert stable['inherit'] == ['rent'] and stable['sameThisRun'] == ['bonus']
            undone = verify('queue restored',c,a,'changed',keep=['waiting'])
            assert undone['changed']['waiting'] == dict(edit=1,step=1,before=6,after=4)

            route = lookup('move the light in my saved painting')
            a = save(start=dict(rehearse=dict(study='painting',painting=painting)))
            b = save(**{'from':a,'move':dict(layer='lamp',by=[10,0])})
            c = save(**{'from':b,'move':dict(layer='lamp',by=[-10,0])})
            assert verify('outside',c,a,'unchanged',box=[0,80,128,16])['pixelChecks'] == 0
            assert verify('overlap',c,a,'unchanged',box=[24,14,3,3])['sameThisRun'] == ['box']
            box = [14,14,4,4]
            hit = verify('lamp restored',c,a,'changed',box=box)
            assert hit['changed']['box']['edit'] == 1 and hit['changed']['box']['pixel'] == [14,14]
            cli = route['tool'], {'from':c, 'ask':dict(need='check',box=box,base=a)}, hit

            route = lookup('continue my saved adventure in winter')
            a = save(start=dict(journey={}))
            b = save(**{'from':a,'season':'winter'})
            c = save(**{'from':b,'play':['W20']})
            verify('world and HP',c,a,'unchanged',keep=['world','state.hp'])
            pos = verify('player moved',c,a,'changed',keep=['state.position'])
            assert pos['changed']['state.position']['edit'] == 2
            assert verify('appearance',c,a,'unresolved',keep=['appearance'])['review'] == ['appearance']
        finally:
            proc.stdin.close()
    tool, query, expected = cli
    raw = subprocess.check_output(cmd+['call',tool,'--json',json.dumps(dict(work=query))], timeout=120, **opts)
    assert json.loads(raw) == expected
