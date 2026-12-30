"""Exercise an installed CLI in a disposable home. Pass its absolute path."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile


def check(cli, home):
    env = dict(PATH=os.environ['PATH'], HOME=home, MOJULO_HOME=home,
               MOJULO_SEMANTIC_INDEX_DISABLED='1', MOJULO_UI_NO_FETCH='1', npm_config_offline='true')

    def run(*args, reject=None):
        p = subprocess.run([cli, *args], env=env, cwd=home, text=True, capture_output=True, timeout=90)
        if reject:
            assert p.returncode and reject in p.stdout + p.stderr, (p.returncode, p.stdout[:300], p.stderr[:300])
        else:
            assert not p.returncode, (p.stdout[:300], p.stderr[:300])
            return json.loads(p.stdout)

    def call(tool, args, **options):
        return run('call', tool, '--json', json.dumps(args), **options)

    room = dict(x=2, y=2, w=14, h=12, glyph='K', furniture=[dict(kind='desk', x=7, y=3.5)])
    plan = dict(width=18, height=16, seed=42, rooms=[room], windows=True, furnish=True, view='interior')
    args = dict(ref='room_test', title='Room test', manifest=plan)
    call('mint_building', args, reject='rooms[0].furniture')
    assert 'room_test' not in json.dumps(run('script', 'recipes', '--list'))
    room['furniture'] = dict(sofa='omit')
    plan.update(furnishing='fitted', furniture=dict(unknown='omit'))
    call('mint_building', args, reject='furniture.unknown')
    del plan['furniture']
    del plan['furnishing']
    call('mint_building', args)
    before = run('script', 'recipes', '--show', 'room_test')
    call('update_sketch', dict(ref='room_test', patch=[dict(op='set', path='/rooms/0/furniture', value=[])]),
         reject='rooms[0].furniture')
    assert before == run('script', 'recipes', '--show', 'room_test')
    call('update_sketch', dict(ref='room_test', patch=[dict(op='set', path='/rooms/0/furniture', value=dict(bookcase='omit'))]))
    result = call('export_model', dict(ref='room_test', format='html'))
    assert result['ok'] and Path(result['path']).stat().st_size == result['bytes']
    print('Rejected invalid creation and edit, preserved the saved recipe, exported a valid edit.')


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as temp:
        check(str(Path(sys.argv[1]).absolute()), temp)
