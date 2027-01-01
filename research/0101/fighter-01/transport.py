"""Verify the read-only versus path on a matching CLI and packed MCP."""
from pathlib import Path
from tempfile import TemporaryDirectory
import json, os, select, subprocess, sys

here = Path(__file__).resolve().parent
load = lambda name: json.loads((here / name).read_text())
with TemporaryDirectory() as home:
    env = dict(os.environ, HOME=home, MOJULO_HOME=home, MOJULO_KEPT='off',
               MOJULO_TOOL_PACKS='on', MOJULO_SEMANTIC_INDEX_DISABLED='1', MOJULO_UI_NO_FETCH='1')
    p = subprocess.Popen([Path(sys.argv[1]).resolve()], env=env, cwd=home,
                         stdin=subprocess.PIPE, stdout=subprocess.PIPE)
    def rpc(method, params, i=None):
        request = dict(jsonrpc='2.0', method=method, params=params)
        if i:
            request['id'] = i
        p.stdin.write((json.dumps(request)+'\n').encode())
        p.stdin.flush()
        while i:
            if not select.select([p.stdout], [], [], 150)[0]:
                raise TimeoutError(method)
            line = p.stdout.readline()
            if not line:
                raise EOFError(method)
            msg = json.loads(line)
            if msg.get('id') == i:
                return msg['result']
    def call(i, name, args):
        result = rpc('tools/call', dict(name=name, arguments=args), i)
        assert not result.get('isError'), result
        return '\n'.join(c['text'] for c in result['content'] if c['type']=='text')
    try:
        rpc('initialize', dict(protocolVersion='2025-03-26', capabilities={},
                               clientInfo=dict(name='exchange',version='1')), 1)
        rpc('notifications/initialized', {})

        guide = call(2,'forward_context',{'intent':'Make a fighting game.'})
        assert 'fighter-exchange' in guide and 'run_experiment_sweep' in guide,guide
        card = json.loads(call(3,'pack_game',dict(tool='get_game_vocab',args=dict(id='fighter-exchange'))))['card']
        def sweep(i,args):
            return json.loads(call(i,'pack_plan',dict(tool='run_experiment_sweep',args=args)))
        example = sweep(4,card['example'])
        assert example['ok'] and not example['saved'] and len(example['trials'])==2
        d=load('b/revised.json')
        args=dict(play=dict(versus=dict(fighter=d['intent'],opponent=load('a/revised.json')['intent']),
                            trials=[d['test'],d['control']]))
        mcp=sweep(5,args)
        assert [r['damage'] for r in mcp['trials']]==[[98,0],[0,45]]
        cli=json.loads(subprocess.check_output([str(Path(sys.argv[1]).resolve()),'call','run_experiment_sweep',
                                              '--json',json.dumps(args)],cwd=home,env=env))
        assert cli==mcp
        print('CLI and packed MCP agree', [r['hash'] for r in cli['trials']])
        assert 'ring' in card['formats']['presets']
        mixed=dict(play=dict(versus=dict(fighter=dict(id='test',tradition='boxing')),trials=[dict(gap=950,a='4*60'),dict(gap=950,a='8*9 5*2 8')]))
        mixed['play']['versus']['format']={'from':'rush','finish':'ring','attacks':'limbs','defense':'parry'}
        result=sweep(6,mixed)
        assert result['trials'][0]['verdict']['w']==1
        assert any(e[1]=='airjump' for e in result['trials'][1]['events'])
        assert result==json.loads(subprocess.check_output([str(Path(sys.argv[1]).resolve()),'call','run_experiment_sweep',
                                              '--json',json.dumps(mixed)],cwd=home,env=env))
        print('Mixed rules agree on both transports')
    finally:
        p.terminate()
        p.wait(timeout=15)
