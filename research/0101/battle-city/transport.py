"""Check both practice paths using a fresh store and the packed MCP surface."""
from pathlib import Path
from tempfile import TemporaryDirectory
import json, os, select, subprocess, sys

here = Path(__file__).resolve().parent
load = lambda name: json.loads((here / name).read_text())
import shutil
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
                               clientInfo=dict(name='competition',version='1')), 1)
        rpc('notifications/initialized', {})

        out = Path(sys.argv[2])
        out.mkdir(exist_ok=True, parents=True)
        def game(j, tool, args):
            return json.loads(call(j, 'pack_game', dict(tool=tool,args=args)))
        guide = call(2,'forward_context',{'intent':'Make a track meet with hurdles.'})
        assert 'battle-city' in guide and 'rehearse.study' in guide, guide
        card = game(3,'get_game_vocab',dict(id='battle-city'))['card']
        assert 'longJump' in card['body']
        for n,key in enumerate(['meet','contest','tabletop']):
            assert game(4+n,'get_game_vocab',dict(id='gameworld-quick-'+key))['ok']
        heat = game(7,'design_game',dict(rehearse=dict(study='competition',competition=dict(event='sprint',seed=68))))
        assert heat['report']['verified'] and '14 ms' in heat['report']['summary']
        assert heat['saved'] is False
        shutil.copyfile(heat['path'],out/'Battle-City-Track.html')
        book = game(8,'publish_game_book',heat['sheet'])
        shutil.copyfile(Path(book['dir'])/'book.html',out/'Results.html')
        assert '15.052 s' in (out/'Results.html').read_text()
        req = load('../board-strategy/crossings/game.json')
        ref = game(9,'create_game',req)['ref']
        moves = ['D1xD3','D5xD3','C2xD3','B5xB3','D3-D4']
        drill = game(10,'design_game',dict(ref=ref,rehearse=dict(study='competition',competition=dict(moves=moves))))
        assert drill['report']['resumeAfter']==4 and len(drill['report']['legal'])==10
        assert drill['quick']['game']==req['tabletop']['game']
        assert drill['saved'] is False
        shutil.copyfile(drill['path'],out/'Ember-Pass-Practice.html')
        guide = call(11,'forward_context',{'intent':'Design a pause menu for my track meet.'})
        assert 'game-interface' in guide and 'rehearse.study' in guide, guide
        index = game(12,'get_play_vocab',{'id':'game-interface'})['card']
        assert 'combat-forecast' in index['body']
        detail = game(13,'get_play_vocab',{'id':'ui-idiom-pause-menu'})['card']
        assert detail['kind'] == 'screen'
        ui = dict(parts=['vitals','pause-menu'],press=['down','accept'])
        review = game(14,'design_game',dict(rehearse=dict(study='interface',interface=ui)))
        assert not review['saved'] and review['report']['effects'][0]['effect']['emit']=='open:party'
        shutil.copyfile(review['path'],out/'Interface.html')
        print('PASS · game interface vocabulary and menu selection')
        print('PASS · native orientation, studio cards, verified heat, press, stored game and playable decision')
    finally:
        p.stdin.close()
        p.terminate()
        p.wait(timeout=15)
