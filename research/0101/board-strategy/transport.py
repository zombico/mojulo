"""After the measured visit, check an installed stdio server in packed mode."""
from pathlib import Path
from tempfile import TemporaryDirectory
import hashlib, json, os, select, subprocess, sys

here = Path(__file__).resolve().parent
load = lambda name: json.loads((here / name).read_text())
rails = 'islands workshops crossings'.split()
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
                               clientInfo=dict(name='cube-replay',version='1')), 1)
        rpc('notifications/initialized', {})
        serial = 2
        for name in rails:
            visit = load(name + '/visit.json')
            serial += 1
            guide = call(serial, 'forward_context', {'intent':visit['brief']})
            assert guide.strip() == visit['orientation'], name
            count = 0
            for row in visit['calls']:
                if 'digest' not in row:
                    continue
                serial += 1
                result = json.loads(call(serial, 'pack_plan', dict(tool=row['tool'], args=row['args'])))
                for trial in result['results']:
                    trial.pop('position', None)
                trace = json.dumps(result, separators=(',',':'), ensure_ascii=False).encode()
                assert hashlib.sha256(trace).hexdigest() == row['digest'], (name,serial)
                count += len(result['results'])
            game = load(name + '/game.json')
            serial += 1
            created = json.loads(call(serial, 'pack_game', dict(tool='create_game', args=game)))
            serial += 1
            exported = json.loads(call(serial, 'pack_game', dict(tool='export_game', args=dict(ref=created['ref']))))
            assert exported['ok'] and exported['engine'] == 'tabletop'
            html = (Path(exported['dir']) / 'game.html').read_text()
            assert game['tabletop']['ui']['howToPlay'] in html
            print(f'PASS · {name} guidance and {count} full trials on packed MCP')
    finally:
        p.stdin.close()
        p.terminate()
        p.wait(timeout=15)
