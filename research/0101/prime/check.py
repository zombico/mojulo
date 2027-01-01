"""Check a source or extracted Prime package on Node 24, in a disposable home."""
import itertools
import json
import os
from pathlib import Path
import select
import subprocess
import sys
from tempfile import TemporaryDirectory

here = Path(__file__).resolve().parent
package = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else here.parents[2] / 'control'
entry = package / 'scripts/mcp-stdio.mjs'
ids = itertools.count(1)


def rpc(method, params):
    seq = None if method.startswith('notifications/') else next(ids)
    req = dict(jsonrpc='2.0', method=method, params=params)
    if seq:
        req['id'] = seq
    proc.stdin.write((json.dumps(req) + '\n').encode())
    proc.stdin.flush()
    while seq:
        if not select.select([proc.stdout], [], [], 150)[0]:
            raise TimeoutError(method)
        line = proc.stdout.readline()
        if not line:
            raise EOFError(method)
        msg = json.loads(line)
        if msg.get('id') == seq:
            if 'error' in msg:
                raise RuntimeError(msg['error'])
            return msg['result']


def call(name, **args):
    result = rpc('tools/call', dict(name=name, arguments=args))
    if result.get('isError'):
        raise RuntimeError(result['content'][0]['text'])
    return '\n'.join(c['text'] for c in result['content'] if c['type'] == 'text')


def sweep(args):
    return json.loads(call('pack_plan', tool='run_experiment_sweep', args=args))


def check():
    rpc('initialize', dict(protocolVersion='2025-03-26', capabilities={},
                           clientInfo=dict(name='prime-check', version='1')))
    rpc('notifications/initialized', {})
    for path in ('simulation', 'game', 'scene'):
        guide = call('forward_context', path=path)
        assert len(guide) < 1700 and 'unavailable here' not in guide, (path, len(guide), guide)
        if path == 'scene':
            assert 'word-painter' in guide
        if path == 'simulation':
            assert all(key in guide for key in ('inherit', 'resume', 'inquiry'))
    for brief in ('Analyze my monthly financial and operational reports.', 'Design a dashboard of operational metrics.'):
        guide = call('forward_context', intent=brief)
        assert 'simulation · inquiry' in guide and len(guide) < 400, guide
    assert 'clarify' in call('forward_context', intent='Review monthly reports and build a game.')
    assert 'inquiry' not in call('forward_context', intent='Build a dashboard for my game.')
    assert sweep(sweep({'inquiry': {}})['example'])['change'] == -2000
    model = dict(initial={'x': 0}, next={'x': ['+', 'x', 1]}, steps=3)
    handoff = sweep(dict(inherit=dict(model=model, at=1, observe=['x'], stepUnit='one turn',
                                      units={'x': 'points'}, assumptions=['One point per turn.'])))
    assert sweep({'resume': handoff['resume']})['trace'][-1]['state']['x'] == 3
    print('PASS · report inquiry, handoff and separate routes')
    play = json.loads((here / '../12/visit.json').read_text())[-1]
    assert sweep(play['args'])['results'] == json.loads((here / '../12/traces.json').read_text())
    sword = json.loads((here / '../15/visit.json').read_text())[0]
    assert 'third-person-sword' in call('forward_context', intent=(here / '../15/brief.txt').read_text().strip())
    assert [r['outcome'] for r in sweep(sword['args'])['results']] == [r['outcome'] for r in sword['trials']]
    print('PASS · choice trace and third-person sword outcomes')
    card = call('pack_diagram', tool='get_sketch_vocab', args={'id': 'word-painter'})
    assert 'doubleDot' in card and 'compileSheet' in card and 'paintPicture' in card
    guide = call('forward_context', intent='Paint a landscape from my game replay.')
    assert 'scene · painting' in guide and 'design_game' in guide, guide
    example = json.loads(json.loads(card)['card']['body'].split('```json')[1].split('```')[0])
    first = json.loads(call('pack_game', tool='design_game', args=example))
    assert first['ok'] and first['saved'] is False and first['report']['strokes'] > 0
    assert Path(first['path']).read_bytes().startswith(b'\x89PNG')
    edit = json.loads(Path(first['files']['recipe.json']).read_text())
    assert edit == example
    edit['rehearse']['painting']['layers'][1]['opacity'] = 0
    second = json.loads(call('pack_game', tool='design_game', args=edit))
    assert second['report']['parts'][1]['visible'] == 0
    for file in ('parts.png', 'ground.png', 'painting.png'):
        same = Path(first['files'][file]).read_bytes() == Path(second['files'][file]).read_bytes()
        assert same == (file != 'painting.png'), file
    print('PASS · paint from the card and hide the sail with identical ground and parts')

    exercise = json.loads(call('pack_game', tool='get_game_vocab', args={'id': 'earth'}))['card']['exercise']
    matter = json.loads(call('pack_game', **exercise))
    assert matter['ok'] and matter['study'] == 'matter' and matter['saved'] is False
    assert matter['report']['conditions']['history'] == ['fall', 'colonize']
    assert matter['report']['againstEmptyHistory']['changedOver1mmM2'] > 0
    assert 'The Inheritance of Matter' in Path(matter['path']).read_text()
    print('PASS · local EARTH history and standalone page from the game card')


if __name__ == '__main__':
    if not __debug__:
        raise RuntimeError('Enable Python assertions for this check.')
    with TemporaryDirectory() as home:
        env = dict(os.environ, HOME=home, MOJULO_HOME=home, MOJULO_DATA_DIR=home, SQLITE_PATH=':memory:',
                   MOJULO_TOOL_PACKS='on', MOJULO_PACKS='creative', MOJULO_KEPT='off',
                   MOJULO_SEMANTIC_INDEX_DISABLED='1', MOJULO_UI_NO_FETCH='1')
        with subprocess.Popen(['node', entry], cwd=home, env=env, bufsize=0,
                              stdin=subprocess.PIPE, stdout=subprocess.PIPE) as proc:
            try:
                check()
            finally:
                proc.terminate()
