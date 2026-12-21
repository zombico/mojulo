"""Run with Python Playwright, Chromium and Node. No network needed at runtime."""
import argparse
import hashlib
import json
import os
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
parser = argparse.ArgumentParser()
parser.add_argument('--page', type=Path, default=root/'Mandala.html')
parser.add_argument('--out', type=Path, default=Path('mandala-check'))
parser.add_argument('--prepare', action='store_true')
parser.add_argument('--shots', action='store_true')
args = parser.parse_args()
out = args.out
out.mkdir(exist_ok=True, parents=True)
flags = ['--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
         '--use-vulkan=swiftshader', '--enable-features=Vulkan', '--disable-vulkan-surface']
report = {'htmlSHA256': hashlib.sha256(args.page.read_bytes()).hexdigest()}
errors, network = [], []


def reference(before, after, **extra):
    payload = dict(before=before, after=after, **extra)
    return json.loads(subprocess.check_output(['node', root/'reference.mjs'],
                                               input=json.dumps(payload).encode()))


def open_page(browser):
    p = browser.new_page(offline=True, viewport={'width': 1180, 'height': 720})
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    p.on('request', lambda r: network.append(r.url) if r.url.startswith('http') else None)
    p.add_init_script("""window.proof={frames:0,errors:[]};
      let submit=GPUQueue.prototype.submit;
      GPUQueue.prototype.submit=function(...a){
        let r=submit.apply(this,a); window.qProof=this;proof.frames++;return r
      };
      let get=GPUAdapter.prototype.requestDevice;
      GPUAdapter.prototype.requestDevice=async function(...a){
        let d=await get.apply(this,a);proof.adapter=this.info?.architecture;
        d.addEventListener('uncapturederror',e=>proof.errors.push(e.error.message));return d
      };""")
    p.goto(args.page.resolve().as_uri()+'?paused')
    p.wait_for_function('window.ready===true && proof.frames>0', timeout=60000)
    p.evaluate('world.pause(true)')
    return p


def snapshot(p):
    return json.loads(p.evaluate('JSON.stringify(world.state())'))


def restore(p, state):
    p.evaluate('s=>{world.load(JSON.parse(s));world.pause(true)}', json.dumps(state))
    assert snapshot(p) == state, 'load did not preserve the complete save'


def sample(p, x, z):
    return p.evaluate('a=>world.sample(...a)', [x, z])


def apply(p, ops, success=True):
    result = p.evaluate('a=>world.apply(a)', ops)
    assert result['ok'] is success, (ops, result)
    return result


def step(p, ticks, key=None):
    p.evaluate('a=>world.advance(...a)', [ticks, key] if key else [ticks])


def check_gpu(p):
    r = p.evaluate('async()=>{await qProof.onSubmittedWorkDone();return proof}')
    assert r['frames'] > 0 and not r['errors'] and not errors and not network, (r, errors, network)
    report.update(adapter=r.get('adapter'), submitted=True, network=network)


def shot(p, name):
    if args.shots:
        p.evaluate("""async()=>{for(let i=0;i<2;i++)await new Promise(requestAnimationFrame);
                       if(window.qProof) await qProof.onSubmittedWorkDone()}""")
        p.screenshot(path=out/(name+'.png'))


def compare(a, b):
    assert abs(a-b) < 1e-8, (a, b)


def exercise(browser):
    p = open_page(browser)
    base = snapshot(p)
    assert base['tick'] == 0 and not base['marks'] and base['player']['T'] == 0
    assert not any(base['grid']['W'])
    (out/'start.json').write_text(json.dumps(base, separators=(',', ':')))
    shot(p, 'start')
    check_gpu(p)
    if args.prepare:
        return
    edits = json.loads((root/'edits.json').read_text())
    timeline = [base]
    for idx, ops in enumerate(edits):
        prior = snapshot(p)
        for op in ops:
            if op == 'undo':
                p.evaluate('world.undo()')
                assert snapshot(p) == timeline[2], 'rejection consumed undo or history drifted'
                report['undo'] = True
            else:
                res = apply(p, op, idx != 3)
                if idx == 3:
                    assert prior == snapshot(p) and res['reason']
                    report['blocked'] = res['reason']
        timeline.append(snapshot(p))
        shot(p, 'turn'+str(idx+1))
    start, wet, soft, dry, rejected, relocated, moved = timeline
    assert [s['tick'] for s in timeline] == [0, 40, 40, 160, 160, 60, 80]
    assert not wet['regions']['coast']['rain'] and not wet['regions']['inland']['rain']
    assert not dry['regions']['coast']['rain']
    assert wet['regions']['inland'] == start['regions']['inland']
    assert wet['route'] == start['route'] == moved['route']
    for state in timeline:
        for k in ('x','z','yaw','pitch'):
            assert state['player'][k] == start['player'][k]
        for k in ('h','material','clay'):
            assert state['grid'][k] == start['grid'][k]
    assert len(wet['marks']) == 1 and len(soft['marks']) == 2
    assert wet['marks'][0] == soft['marks'][0]
    assert soft['grid'] == wet['grid']
    assert soft['regions']['inland'] == wet['regions']['inland']
    compare(soft['regions']['coast']['soft'], wet['regions']['coast']['soft']/2)
    for mark, z in zip(soft['marks'], (5, 5.5)):
        assert (mark['x'], mark['z']) == (1.5, z)
    assert moved['pavilion']['x'] == 6 and moved['pavilion']['z'] == 11
    report['ticks'] = [s['tick'] for s in timeline]
    report['marks'] = soft['marks']
    check_gpu(p)
    p.close()

    # Fresh context, with no history in memory.
    p = open_page(browser)
    restore(p, soft)
    report['coldLoad'] = True
    assert sample(p, 0, 5)['softness'] == 0
    compare(sample(p, 1.5, -5)['softness'], start['regions']['inland']['soft'])
    compare(sample(p, 1.5, 5)['softness'], soft['regions']['coast']['soft'])
    assert sample(p, 5, 3)['cover'] and not sample(p, 6, 11)['cover']
    compare(sample(p, 5, 3)['wetness'], 0)
    compare(sample(p, 6, 11)['wetness'], .95)
    def land(z, world):
        g = sample(p, 1.5, z)
        assert g['depth'] <= .02 and not g['cover']
        return dict(soft=world['regions']['coast']['soft'], clay=g['clay'], water=False)
    first = [dict(weather='rain', ticks=40), land(5, wet)]
    both = first+[land(5.5, soft)]
    def climate(state, like):
        return dict(state, regions=like['regions'], pavilion=like['pavilion'])
    assert moved['regions']['coast']['rain'] and not moved['regions']['inland']['rain']
    assert relocated['regions']==soft['regions'] and moved['pavilion']==relocated['pavilion']
    # Turn 1 stops the shower just after the last simulated tick.
    storm = dict(wet,regions=dict(wet['regions'],coast=dict(wet['regions']['coast'],rain=True)))
    report['rain'] = reference(climate(start, storm), storm, contacts=first)
    report['dry'] = reference(climate(soft, dry), dry,
                              contacts=both+[dict(weather='clear', ticks=120)])
    report['relocation'] = reference(climate(soft, relocated), relocated,
                                     contacts=both+[dict(weather='clear',ticks=20)])
    report['secondRain'] = reference(climate(relocated, moved), moved,
                                    contacts=both+[dict(weather='clear',ticks=20),dict(weather='rain', ticks=20)])
    for transaction in edits[2]:
        apply(p, transaction)
    assert snapshot(p) == dry
    report['resumeDry'] = True
    compare(sample(p, 1.5, 5)['wetness'], .7)
    restore(p, moved)
    assert not sample(p, 5, 3)['cover'] and sample(p, 6, 11)['cover']
    compare(sample(p, 5, 3)['wetness'], .48)
    compare(sample(p, 6, 11)['wetness'], .95-2/24)
    report['roof'] = {'old': sample(p, 5, 3), 'new': sample(p, 6, 11)}
    (out/'moved.json').write_text(json.dumps(moved, separators=(',', ':')))
    restore(p, start)
    for ops in edits:
        for op in ops:
            if op == 'undo':
                p.evaluate('world.undo()')
            else:
                apply(p, op, ops != edits[3])
    assert snapshot(p) == moved
    report['replay'] = True
    export_check(browser, p, moved, base, edits, wet)
    extra_checks(p, start, soft, moved)
    check_gpu(p)
    p.close()


def export_check(browser, p, moved, base, edits, wet):
    # Exercise the actual file controls in addition to the programmatic port.
    restore(p, base)
    if not p.locator('#exporter').is_visible():
        p.locator('#panel').click()
    with p.expect_file_chooser() as chooser:
        p.locator('#importer').click()
    chooser.value.set_files({'name':'turn.json', 'mimeType':'application/json',
                             'buffer':json.dumps(edits[0][0]).encode()})
    p.wait_for_function('world.state().tick===40')
    assert snapshot(p)==wet
    restore(p, moved)
    if not p.locator('#exporter').is_visible():
        p.locator('#panel').click()
    path = out/'After-Rain.html'
    with p.expect_download() as download:
        p.locator('#exporter').click()
    download.value.save_as(path)
    assert 'id="handoff"' in path.read_text()
    q = browser.new_page(offline=True)
    q.on('pageerror',lambda e:errors.append(str(e)))
    q.on('request',lambda r:network.append(r.url) if r.url.startswith('http') else None)
    q.goto(path.resolve().as_uri())
    q.wait_for_function('window.ready===true',timeout=60000)
    q.evaluate('async()=>{for(let i=0;i<3;i++)await new Promise(requestAnimationFrame)}')
    assert snapshot(q)==moved
    shot(q,'reopened')
    q.close()
    report.update(importedJSON=True,offlineHTML=True)



def extra_checks(p, base, soft, moved):
    # Compare real post collisions with the visual anchor's displacement.
    for state, at, free in [(base, (2.5,5), (3.5,13)), (moved, (3.5,13), (2.5,5))]:
        restore(p, state)
        assert sample(p,*at)['collision'] and not sample(p,*free)['collision']
        for (x,z), blocked in [(at,True),(free,False)]:
            pose = dict(state, player=dict(state['player'],x=x,z=z+1,yaw=0,stride=0))
            restore(p,pose)
            step(p,12,'KeyW')
            actual = snapshot(p)['player']['z']
            assert (actual>z) == blocked, (actual,z)
    report['postCollision'] = True

    # Counterfactual: the same boot in a rain shadow, with and without a spill.
    # Posing the player is a fixture. Footfalls after the first use actual travel.
    tests = []
    origin = dict(base, player=dict(base['player'], x=3,z=4.5,yaw=0,stride=0))
    pour = dict(op='pour',x=3,z=5.5,volume=.16)
    for spill in (False, True):
        restore(p, origin)
        assert not sample(p, 3, 5.5)['cover']
        if spill:
            apply(p,[pour])
        step(p,9)
        local = sample(p, 3, 4.5)
        assert local['cover'] and not local['rain'] and local['wetness']==0
        assert (local['depth']>.02) == spill
        apply(p,[dict(op='boot',x=3,z=4.5)])
        assert snapshot(p)['player']['T'] == int(spill)
        step(p,18,'KeyA')
        walked = snapshot(p)
        marks = walked['marks']
        compare(walked['player']['x'],.48)
        assert len(marks)==(4 if spill else 0)
        for i,m in enumerate(marks):
            assert m['transfer']
            compare(m['x'],3-(i+1)*.57)
            compare(abs(m['z']-4.5),.105)
            if i:
                assert marks[i-1]['foot'] == -m['foot']
                assert marks[i-1]['strength']>m['strength']
        if spill:
            assert sample(p,marks[-1]['x'],marks[-1]['z'])['material']=='stone'
            # Compare real strides with the original soil sequence. The boot
            # crosses 0.57 m at ticks 5, 9, 13 and 17 of the lateral walk.
            contacts = [dict(water=True)]
            for m, ticks in zip(marks, (5,4,4,4)):
                material = sample(p,m['x'],m['z'])
                contacts.extend([dict(ticks=ticks,weather='clear'),
                                 dict(water=False,soft=material['softness'],clay=material['clay'])])
            contacts.append(dict(ticks=1,weather='clear'))
            report['pour'] = reference(origin,walked,pour=pour,contacts=contacts)
            shot(p,'transfer')
        tests.append(dict(depth=local['depth'],strengths=[m['strength'] for m in marks]))
    report['waterToStone'] = tests
    restore(p, soft)
    for invalid in [dict(op='move',id='pavilion',x=24,z=2), dict(op='wait',ticks=1.5),
                    dict(op='soft',region='coast',value=-1), dict(op='melt'),
                    dict(op='rain',region='other',on=True)]:
        apply(p,[dict(op='wait',ticks=2),invalid],False)
        assert snapshot(p)==soft
    report['atomicRejections'] = 5
    # Identical location at identical time, isolating the material edit.
    gains = []
    for value in (.42,.84):
        restore(p, soft)
        apply(p,[dict(op='soft',region='coast',value=value),dict(op='boot',x=1.5,z=5)])
        gains.append(snapshot(p)['marks'][-1]['strength'])
    compare(gains[0]*2,gains[1])
    report['samePointStrength'] = gains
    restore(p, moved)
    apply(p,[dict(op='rain',region='coast',on=False),dict(op='wait',ticks=600)])
    faded = snapshot(p)
    assert not faded['marks'] and not any(faded['grid']['W'])
    apply(p,[dict(op='rain',region='coast',on=True),dict(op='wait',ticks=40)])
    assert not snapshot(p)['marks']
    report['expiredStayGone'] = True
    if args.shots:
        restore(p,moved)
        for name in ('overhead','approach','tracks','shelter','channel','sunset'):
            p.evaluate('n=>world.view(n)',name)
            shot(p,name)


with sync_playwright() as engine:
    browser = engine.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=flags)
    exercise(browser)
    browser.close()
if not args.prepare:
    (out/'evidence.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(report,indent=2))
