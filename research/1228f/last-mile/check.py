"""Installed-file checks. Run with Python 3.12, Pillow and the studio directory."""
from pathlib import Path
from tempfile import TemporaryDirectory
import hashlib
import json
import os
import subprocess
import sys

from PIL import Image, ImageSequence

bins = Path(sys.argv[1]).resolve()/'node_modules/.bin'
visits = json.loads(Path(__file__).with_name('visits.json').read_text())

def recorded(index, tool):
    calls = visits[index-1]['calls']
    return next(json.loads(c['argv'][-1]) for c in calls if c['argv'][1:3]==['call',tool])

def run(tool, *args, fail=False):
    p = subprocess.run([bins/tool, *args], cwd=home, env=env, timeout=120,
                       stdin=subprocess.DEVNULL, text=True, capture_output=True)
    assert (p.returncode != 0) == fail, (args[:2], p.stdout[:300], p.stderr[-300:])
    return p.stdout+p.stderr if fail else json.loads(p.stdout)

def call(name, data, **options):
    return run('mojulo','call',name,'--json',json.dumps(data),**options)

def world(ref, *args, **options):
    return run('mojulo-world','--studio',ref,*args,**options)

with TemporaryDirectory() as folder:
    home = Path(folder)
    env = dict(HOME=folder, MOJULO_HOME=str(home/'local'), PATH=os.environ['PATH'],
               MOJULO_SEMANTIC_INDEX_DISABLED='1', MOJULO_UI_NO_FETCH='1',
               NEXT_TELEMETRY_DISABLED='1', npm_config_offline='true')
    for ref in ('individual','grouped'):
        world(ref,'create','tandem')
    for n in ('0','-1','1.5','25'):
        assert 'remaining turns' in world('grouped','wait',n,fail=True)
    assert world('grouped','look')['tick']==0
    for i in range(7):
        single = world('individual','wait')
    result = world('grouped','wait','7')
    assert result['state']==single==world('grouped','look')
    assert [t['tick'] for t in result['turns']]==list(range(1,8)) and result['gas']==17
    work = result['turns'][-1]['work'][-1]
    team = work['site']['team']
    assert work['site']['witness'] and work['who']=='Ren' and team['other']=='Iva'
    assert team['mass']==80 and team['end']==[0,-1,0] and team['partner']==[0,-2,0]
    world('grouped','export','joint.html')
    assert world('restored','import','joint.html')==single
    print('PASS invalid waits, individual turns, joint displacement, ledger and restored save',flush=True)

    animal = recorded(4,'create_character')
    colors = animal['spec']['colors']
    invalid = dict(animal,spec=dict(animal['spec'],colors={'coat':'oops'}))
    assert '#RRGGBB' in call('create_character',invalid,fail=True)
    ref = call('create_character',animal)['ref']
    model = call('export_model',dict(ref=ref,format='glb',lit=True))
    path = Path(model['path'])
    assert path.read_bytes()[:4]==b'glTF' and model['triangles']>0
    plan = json.loads(path.with_name('recipe.json').read_text())['plan']
    assert all(plan['palette'][k.title()]==v for k,v in colors.items())
    assert any(m['part']=='torso' and m['group']=='Belly' for m in plan['paint'])
    print('PASS palette validation, painted torso, GLB',flush=True)

    motion = recorded(5,'forge_motion')
    motion['shot'].update(frames=12,fps=12)
    forged = call('forge_motion',motion)
    gif = home/'local/data'/forged['gif_path'].lstrip('/')
    with Image.open(gif) as seq:
        hashes = {hashlib.sha256(im.convert('RGB').tobytes()).digest() for im in ImageSequence.Iterator(seq)}
        assert seq.n_frames==forged['gif_frames']==len(hashes)==12
    motion['subject']['manji_tree']['camera']={'worldFraming':{'lookAt':{'x':0,'y':0,'z':0}}}
    assert 'cameraPosition' in call('forge_motion',motion,fail=True)
    print('PASS decoded moving frames and invalid camera rejection')
