"""Optional first-draw measurements and a round-trip through Save Visit."""
import json
import os
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright

here = Path(__file__).resolve().parent
rows = json.loads((here / 'measurements.json').read_text())
replay = (here / 'replay.mjs').read_text().replace('export function replay', 'function replay', 1)
games = [('Kurotani-The-Last-Bell.html', 'original'),
         ('Kurotani-Village-Beyond-the-Gate.html', 'expanded')]

with TemporaryDirectory() as tmp, sync_playwright() as pw:
    run(['node', here / 'build.mjs', tmp], check=True)
    args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    if os.getenv('WEBGPU'):
        args.extend(['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-vulkan=swiftshader'])
    args.extend(os.getenv('CHROME_ARGS', '').split())
    errors = []

    def load(name):
        page.goto((Path(tmp) / name).as_uri() + '?test')
        page.wait_for_function('!!window.game && !!window.view')

    def play(detour):
        ev('detour => {\n' + replay + '\nwindow.framesAt = replay(game, detour)}', detour)

    for name, key in games:
        browser = pw.chromium.launch(executable_path=os.getenv('LOCAL_CHROME'), args=args)
        page = browser.new_page(viewport={'width': 848, 'height': 477})
        page.on('pageerror', lambda exc: errors.append(str(exc)[:200]))
        ev = page.evaluate
    
        load(name)
        mode = ev('async()=>{const l=view.world.field; if(l) await l.ready; return l?.path || "original"}')
        print(name, mode, flush=True)
        play(False)
        ev('()=>{const draw0=view.draw;view.draw=(...x)=>window.meter=draw0(...x)}')
        for row in rows:
            actual = ev("""id => {
              game.restore(structuredClone(framesAt[id]))
              view.clear()
              draw(.016)
              document.querySelector('canvas').getContext('webgl2')?.finish()
              return [meter.calls, meter.tri]
            }""", row['snapshot'])
            assert all(n > 0 for n in actual), actual
            print(row['view'], actual, 'reference', row[key], flush=True)
            row[key + '_live'] = actual
        if key == 'original':
            browser.close()
    for axis in [0, 1]:
        totals = [sum(row[k + '_live'][axis] for row in rows) for _, k in games]
        print(['Scene draws', 'Triangles'][axis], totals)
        assert totals[1] <= totals[0], totals
    play(True)
    ev('()=>{game.restore(framesAt.crossing);view.clear();menu();draw()}')
    visit = Path(tmp) / 'visit.html'
    visit.write_text(ev('MojuloVisit.exportHTML()'), encoding='utf8')
    load(visit.name)
    assert ev("game.g.mode==='pause' && game.g.flags.span && !game.g.flags.coil && !!game.g.sent")
    ev('accept();game.tick({});draw()')
    assert not errors, errors
    print('PASS saved crossing restored and resumed')
    browser.close()
