"""Rebuild three editions using a fresh game store and the packed MCP surface."""
from pathlib import Path
from tempfile import TemporaryDirectory
import json, os, select, subprocess, sys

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
                               clientInfo=dict(name='publication-test',version='1')), 1)
        rpc('notifications/initialized', {})
        print('Pack payload', len(json.dumps(rpc('tools/list', {}, 2)['tools'], separators=(',',':'), ensure_ascii=False)))
        examples = json.loads(subprocess.check_output(['node','--input-type=module','-e',
            "import {editions} from './editions.mjs';console.log(JSON.stringify(editions))"], cwd=here))
        for i, name in enumerate(rails):
            serial = 10 + 10*i
            edition = examples[name]
            guide = call(serial, 'forward_context', {'intent':'Write a '+edition['form']+' for my game.'})
            assert 'publish_game_book' in guide, guide
            def game(j, tool, args):
                return json.loads(call(serial+j, 'pack_game', dict(tool=tool,args=args)))
            created = game(1,'create_game',load('../board-strategy/'+name+'/game.json'))
            ref = created['ref']
            card = game(2,'get_game_vocab',dict(id='game-publications',ref=ref))['card']
            result = game(3,'publish_game_book',dict(edition, ref=ref))
            assert result['game']==ref and result['linked']
            assert set(result['linked']).issubset(card['sources']['blocks'])
            folder = Path(result['dir'])
            assert set(result['files'])=={'book.html','reader.html','recipe.json','book.json'}
            assert json.loads((folder/'recipe.json').read_text())==dict(edition, ref=ref)
            assert all((folder/f).stat().st_size>0 for f in result['files'])
            if len(sys.argv)>2:
                expected = Path(sys.argv[2])/name
                for f in ['book.html','reader.html','book.json']:
                    assert (folder/f).read_bytes()==(expected/f).read_bytes(), (name,f)
            print('PASS', name, result['linked'], flush=True)
    finally:
        p.stdin.close()
        p.terminate()
        p.wait(timeout=15)
