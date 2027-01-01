"""Verify the read-only flight path on a matching CLI and packed MCP."""
from pathlib import Path
from tempfile import TemporaryDirectory
import json, os, select, subprocess, sys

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
                               clientInfo=dict(name="flight",version='1')), 1)
        rpc('notifications/initialized', {})

        for i,intent in enumerate(['Make a flight simulator.', 'Design an X-wing-like game.']):
            guide=call(i+2,'forward_context',{'intent':intent})
            assert 'flight-handling' in guide and 'play.flight' in guide,guide
        card=json.loads(call(4,'pack_game',dict(tool='get_game_vocab',args=dict(id='flight-handling'))))['card']
        for i,key in enumerate(['example','orbital']):
            args=card[key]
            mcp=json.loads(call(i+5,'pack_plan',dict(tool='run_experiment_sweep',args=args)))
            assert mcp['ok'] and not mcp['saved']
            cli=json.loads(subprocess.check_output([str(Path(sys.argv[1]).resolve()),'call','run_experiment_sweep',
                                              '--json',json.dumps(args)],cwd=home,env=env))
            assert cli['trials']==mcp['trials']
            rows=mcp['trials']
            if i==0:
                assert [r['reached'] for r in rows]==[3,1,3]
            else:
                assert rows[0]['seconds']>rows[1]['seconds']
            print(key,rows)
    finally:
        p.terminate()
        p.wait(timeout=30)
