"""Rebuild the standalone cities from Prime and the pinned HC15 host."""
import argparse
from pathlib import Path
from shutil import copyfile, copytree
from subprocess import run
import sys

here = Path(__file__).resolve().parent
city = here.parents[2] / 'control/lib/city'


def build(out):
    # Require a fresh destination so that local work and saves cannot be overwritten.
    out.mkdir(parents=True)
    harbour, pier = out / 'hc16', out / 'hc17'
    for host in (harbour, pier):
        copytree(here / host.name, host)
        (host / 'logs').mkdir(exist_ok=True)
        modules = host / 'city/src'
        modules.mkdir(parents=True)
        for name in ('streets.mjs', 'occupations.mjs'):
            copyfile(city / name, modules / name)

    # HC15 contains the original bus. Reuse just the client function from Prime
    # so the standalone release stays reproducible without vendoring a second bus.
    (harbour / 'adapter').mkdir()
    shifts = (city / 'shifts.mjs').read_text()
    client = ''.join(line for line in shifts.splitlines(keepends=True)
                     if not line.startswith('import ')).lstrip()
    (harbour / 'adapter/shift-tail.js').write_text(client)
    copyfile(city / 'LICENSE.txt', harbour / 'LICENSE.txt')
    for name in ('index.mjs', 'district.mjs'):
        copyfile(city / name, harbour / 'city/src' / name)
    play = harbour / 'night/play.mjs'
    play.write_text(play.read_text().replace('../../../../../control/lib/city/', '../city/src/'))
    run([sys.executable, 'extract.py'], cwd=harbour, check=True)
    if (harbour / 'city/src/evidence.mjs').read_bytes() != (city / 'evidence.mjs').read_bytes():
        raise ValueError('Field evidence differs from the HC15 source')

    # Bellwater has no shift or evidence dependencies.
    copyfile(city / 'LICENSE.txt', pier / 'city/LICENSE.txt')
    district = (city / 'district.mjs').read_text()
    (pier / 'src/district.mjs').write_text(district.replace("from './", "from '../city/src/"))
    for host in (harbour, pier):
        run(['node', 'build.mjs'], cwd=host, check=True)
        print('Built', host)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path, help='new directory for the playable builds')
    build(parser.parse_args().output.resolve())
