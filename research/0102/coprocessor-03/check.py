"""Check review prices against complete MCP deliveries and a fresh CLI read."""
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

        def read(ref, need, options):
            args = {'from':ref, 'ask':dict(need=need, **options)}
            calls = total = 0
            parts = []
            while True:
                raw = work(args)
                calls += 1
                total += size(dict(work=args)) + len(raw.encode())
                assert len(raw.encode()) <= options['bytes']
                part = json.loads(raw)
                if part.get('form') != 'page':
                    assert not parts
                    break
                parts.append(part['json'])
                if part['nextOffset'] is None:
                    part = json.loads(''.join(parts))
                    break
                args['ask']['offset'] = part['nextOffset']
            return part, dict(calls=calls, bytes=total)

        def measure(label, ref, *, required=None, bytes=4096, **options):
            opts = dict(bytes=bytes, **options)
            reply, actual = read(ref, 'review', opts)
            quote, overhead = read(ref, 'review', dict(opts, quote=True))
            assert quote['selected'] == reply['form'] and quote[reply['form']] == actual
            report, cost = read(ref, 'impact', opts)
            if required:
                simple = cost
                assert quote['reason'] == required and reply == report
            else:
                detail, direct = read(ref, 'difference', opts)
                assert detail['form'] == 'difference'
                simple = direct.copy()
                # Compare both representations under the same 'review' request.
                # The explicit 'difference' spelling costs four more bytes per call.
                direct['bytes'] -= (len('difference')-len('review'))*direct['calls']
                best = min([(detail,direct), (report,cost)], key=lambda x:(x[1]['calls'],x[1]['bytes']))
                assert reply == best[0] and actual == best[1], (label,quote,actual,best)
            print(','.join(map(str,[label,bytes,reply['form'],quote['reason'],actual['calls'],actual['bytes'],
                                    cost['calls'],cost['bytes'],simple['calls'],simple['bytes'],extra,overhead['bytes']])))
            return reply

        def lookup(intent):
            response = json.loads(call('forward_context',dict(dependencies=dict(intent=intent))))
            old, marker, _ = response['guide'].partition(' For observed changes,')
            assert marker and 'review' in response['guide']
            return response, size(response)-size(dict(response,guide=old))

        def save(**args):
            return json.loads(work(args))['from']

        try:
            send('initialize', dict(protocolVersion='2025-03-26', capabilities={},
                 clientInfo=dict(name='price-check',version='1')))
            send('notifications/initialized',{},True)
            print('case,limit,selected,reason,calls,bytes,impact_calls,impact_bytes,simple_calls,simple_bytes,guide_added_bytes,quote_bytes')
            route, extra = lookup('compare my saved queue capacity')
            for count_outputs in [1,3,12]:
                observe = ['x'+str(i) for i in range(count_outputs)]
                initial = dict.fromkeys(observe,0)
                initial['rate'] = 1
                rules = {key:key if i%3 else 'rate' for i,key in enumerate(observe)}
                model = dict(initial=initial,next=rules,steps=10,every=10)
                base = save(start=dict(model=model),observe=observe)
                child = save(**{'from':base,'set':dict(rate=2)})
                for limit in [4096,512]:
                    measure('model-'+str(count_outputs),child,bytes=limit)
            small = measure('one-output',child,outputs=['x0'])
            assert small['effects']['x0']['first']['step']==1
            cli = route['tool'], {'from':child,'ask':dict(need='review',bytes=4096,outputs=['x0'])}, small
            reverted = save(**{'from':child,'set':dict(rate=1)})
            chain = measure('reversal',reverted,base=base,required='history')
            assert chain['changed']['x0']==dict(edit=1,step=1,before=1,after=2)

            route, extra = lookup('move the light in my saved painting')
            base = save(start=dict(rehearse=dict(study='painting',painting=painting)))
            child = save(**{'from':base,'move':dict(layer='lamp',by=[40,0])})
            assert measure('move',child)['evidence']['changedPixels']>0
            assert 'box' in measure('crop',child,box=[12,12,5,5],required='region')['review']

            route, extra = lookup('continue my saved adventure in winter')
            base = save(start=dict(journey={}))
            winter = save(**{'from':base,'season':'winter'})
            assert measure('season',winter)['evidence']['recordingUnchanged']
            played = save(**{'from':winter,'play':['W20']})
            assert 'state.position' in measure('play',played,required='play')['changed']
        finally:
            proc.stdin.close()
    tool, query, expected = cli
    raw = subprocess.check_output(cmd+['call', tool, '--json', json.dumps(dict(work=query))], timeout=120, **opts)
    assert json.loads(raw) == expected
