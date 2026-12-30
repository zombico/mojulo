"""Test the emitted walk settings on a disposable offline CLI install."""
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from tempfile import TemporaryDirectory


def check(cli, home):
    env = dict(PATH=os.environ['PATH'], HOME=home, MOJULO_HOME=home, MOJULO_UI_NO_FETCH='1',
               MOJULO_SEMANTIC_INDEX_DISABLED='1', npm_config_offline='true')

    def call(tool, **args):
        p = subprocess.run([cli, 'call', tool, '--json', json.dumps(args)], env=env, cwd=home,
                           text=True, capture_output=True, timeout=90, check=True)
        return json.loads(p.stdout)

    custom = dict(spawn=[1, -1, 1.8], minEye=1.8, speed=3)
    for i, setting in enumerate([None, True, False, custom]):
        manifest = dict(kind='greybox', blocks=[
            dict(at=[0, 0, -0.2], size=[7, 6, 0.2], tone='floor'),
            dict(at=[2, 2, 0], size=[1, 1, 1], tone='prop')])
        if setting is not None:
            manifest['walk'] = setting
        result = call('create_sketch', title=f'Walk {i}', manifest=manifest)
        artifact = call('export_model', ref=result['ref'], format='html')
        emitted = re.search(r'const WALK = (.*);', Path(artifact['path']).read_text())
        if setting is False:
            assert not emitted and not artifact['walk']
            continue
        assert emitted and artifact['walk'] and 'walk_seat' not in str(artifact)
        settings = json.loads(emitted[1])
        expected = custom if setting == custom else dict(spawn=[0, -2, 1.7], minEye=1.7, speed=6)
        assert all(settings[k] == v for k, v in expected.items()), settings
    print('Default and explicit walk share the entry. Disabled and custom settings survived.')


if __name__ == '__main__':
    with TemporaryDirectory() as temp:
        check(str(Path(sys.argv[1]).absolute()), temp)
