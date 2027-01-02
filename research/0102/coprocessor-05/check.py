"""Replay the same edits with and without a saved check, then resume via CLI."""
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

        def request(args):
            raw = work(args)
            return json.loads(raw), size(dict(work=args)) + len(raw.encode())

        def replay(base, changes, selection, carry):
            ref = base
            receipts = checks = 0
            answers = []
            for i, change in enumerate(changes):
                edit = {'from':ref, **change}
                if carry and i == 0:
                    edit['watch'] = selection
                receipt, cost = request(edit)
                receipts += cost
                ref = receipt['from']
                assert receipt.get('watchEdits') == (i+1 if carry else None)
                ask = dict(need='check')
                if not carry:
                    ask.update(base=base, **selection)
                report, last = request({'from':ref,'ask':ask})
                assert report['form'] == 'check' and report['base'] == base and report['edits'] == i+1
                answers.append(report)
                checks += last
            return ref, answers, receipts+checks, receipts+last

        def measure(name, intent, initial, changes, selection, verdict):
            global route
            route = json.loads(call('forward_context',dict(dependencies=dict(intent=intent))))
            assert 'watch' in route['guide']
            base = json.loads(work(initial))['from']
            guide = json.loads(work({'from':base,'read':'guide'}))
            assert 'watch:' in guide['watchHelp'] and 'need:"check"' in guide['watchHelp']
            plain, explicit, total, once = replay(base,changes,selection,False)
            latest, inherited, saved, saved_once = replay(base,changes,selection,True)
            assert plain != latest and explicit == inherited
            assert inherited[-1]['verdict'] == verdict
            assert inherited[-1]['changed'] or verdict != 'changed'
            assert 'watch' not in json.loads(work({'from':plain,'read':'guide'}))
            watch = json.loads(work({'from':latest,'read':'guide'}))['watch']
            assert watch['base'] == base and all(watch[k] == v for k,v in selection.items())
            resume.append((route['tool'],latest,inherited[-1]))
            print(','.join(map(str,[name,len(changes),verdict,total,saved,once,saved_once])))

        resume = []
        try:
            send('initialize', dict(protocolVersion='2025-03-26', capabilities={},
                 clientInfo=dict(name='watch-check',version='1')))
            send('notifications/initialized',{},True)
            print('case,edits,verdict,explicit_each,watch_each,explicit_last,watch_last')
            model = dict(initial=dict(rate=2,waiting=8,rent=3),next=dict(waiting=['max',0,['-','waiting','rate']]),steps=8,every=8)
            measure('queue','compare my saved queue capacity',dict(start=dict(model=model),observe=['waiting','rent']),
                    [dict(set=dict(rate=n)) for n in [4,2,5,2,6,2,3,2]],dict(keep=['waiting','rent']),'changed')
            measure('lamp','move the light in my saved painting',dict(start=dict(rehearse=dict(study='painting',painting=painting))),
                    [dict(move=dict(layer='lamp',by=[x,0])) for x in [10,-10]],dict(box=[14,14,4,4]),'changed')
            measure('journey','continue my saved adventure in winter',dict(start=dict(journey={})),
                    [dict(season='winter'),dict(play=['W20'])],dict(keep=['state.hp','world']),'unchanged')
        finally:
            proc.stdin.close()
    # The MCP process is gone. Each owner receives just the latest reference
    # and the generic question. Recheck the complete result, not just verdict.
    for tool, latest, expected in resume:
        args = {'work':{'from':latest,'ask':{'need':'check'}}}
        raw = subprocess.check_output(cmd+['call',tool,'--json',json.dumps(args)], timeout=120, **opts)
        assert json.loads(raw) == expected
