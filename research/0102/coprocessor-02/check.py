"""Real local receipts. Verify multi-edit findings through packed MCP and a fresh CLI."""
from itertools import count
import json
import os
from pathlib import Path
import subprocess
import tempfile

entry = Path(__file__).resolve().parents[3] / 'control/scripts/mcp-stdio.mjs'
cmd = ['node', str(entry)]
queue = dict(initial=dict(rate=2, waiting=8, enabled=False, bonus=0, rent=3), steps=8, every=8,
             next=dict(waiting=['max', 0, ['-', 'waiting', 'rate']], bonus=['if', 'enabled', 'rate', 0]))
lamp = dict(id='lamp', marks=[dict(tool='fill', color='#ff2200', points=[[12,12],[32,12],[32,32],[12,32]])])
painting = dict(w=128, h=96, finish=0, layers=[lamp])
cases = [
    ('model', 'compare my saved queue capacity',
     dict(start=dict(model=queue), observe=['waiting', 'bonus', 'rent']),
     [dict(set=dict(rate=r)) for r in [4, 3, 2]], {}),
    ('painting', 'move the light in my saved painting',
     dict(start=dict(rehearse=dict(study='painting', painting=painting))),
     [dict(move=dict(layer='lamp', by=[x,0])) for x in [40, 40, -80]], dict(box=[0,88,128,8])),
    ('journey', 'continue my saved adventure in winter', dict(start=dict(journey={})),
     [dict(season='winter'), dict(play=['W20']), dict(season='rain')], {}),
]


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
            return json.loads(result['content'][0]['text'])

        def work(args):
            return call(route['pack'], dict(tool=route['tool'], args=dict(work=args)))

        try:
            send('initialize', dict(protocolVersion='2025-03-26', capabilities={},
                 clientInfo=dict(name='impact-check', version='1')))
            send('notifications/initialized', {}, True)
            print('kind,three_difference_bytes,one_impact_bytes,guide_added_bytes,saved_bytes,last_difference_bytes,last_impact_bytes')
            for kind, intent, start, edits, options in cases:
                route = call('forward_context', dict(dependencies=dict(intent=intent)))
                assert route['relation'] == kind and 'impact' in route['guide']
                prior, marker, _ = route['guide'].partition(' Recheck up to 8 edits')
                assert marker
                extra = size(route) - size(dict(route, guide=prior))
                base = current = work(start)['from']
                refs = []
                for edit in edits:
                    current = work({'from':current, **edit})['from']
                    refs.append(current)
                # The sixth call asks about the whole chain, without earlier replies.
                query = {'from':current, 'ask':dict(need='impact', base=base, **options)}
                answer = work(query)
                assert answer['base'] == base and len(answer['edits']) == len(edits)
                if kind == 'model':
                    assert answer['inherit'] == ['rent'] and answer['sameThisRun'] == ['bonus']
                    assert answer['changed']['waiting'] == dict(edit=1, step=1, before=6, after=4)
                    cli = [route['tool'], query, answer]
                if kind == 'painting':
                    assert 'box' in answer['inherit'] and 'image' in answer['changed']
                    assert all(e['outsideCrops']==0 and e['changedPixels']>0 for e in answer['edits'])
                if kind == 'journey':
                    assert answer['changed']['season']['edit']==1 and answer['changed']['recording']['edit']==2
                    assert 'state.hp' in answer['sameThisRun'] and answer['review']==['appearance']
                total = 0
                for ref in refs:
                    ask = {'from':ref, 'ask':dict(need='difference')}
                    last = size(ask) + size(work(ask))
                    total += last
                short = {'from':current, 'ask':dict(need='impact', **options)}
                one = size(short) + size(work(short))
                chain = size(query) + size(answer)
                print(f'{kind},{total},{chain},{extra},{total-chain-extra},{last},{one}')
        finally:
            proc.stdin.close()
    tool, query, expected = cli
    raw = subprocess.check_output(cmd+['call', tool, '--json', json.dumps(dict(work=query))], timeout=120, **opts)
    assert json.loads(raw) == expected
