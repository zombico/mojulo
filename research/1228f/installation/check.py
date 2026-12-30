"""Regression checks against a local installation. No agent calls or user data."""
import json
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import xml.etree.ElementTree as ET

visits = json.loads(Path(__file__).with_name('visits.json').read_text())
cli = Path(sys.argv[1]).resolve()/'node_modules/.bin/mojulo'

def recorded(visit, step):
    return visits[visit-1]['calls'][step-1]['argv'][1:]

def run(*args, reject=False):
    proc = subprocess.run([cli,*args],cwd=home,env=env,capture_output=True,text=True,
                          timeout=90,stdin=subprocess.DEVNULL)
    assert (proc.returncode != 0) == reject, (args,proc.stderr)
    return proc.stdout + proc.stderr if reject else proc.stdout

def invoke(name, **kw):
    return json.loads(run('call',name,'--json',json.dumps(kw)))

with TemporaryDirectory() as home:
    env = dict(HOME=home, MOJULO_HOME=home+'/local', PATH=os.environ['PATH'],
               MOJULO_SEMANTIC_INDEX_DISABLED='1', MOJULO_UI_NO_FETCH='1',
               NEXT_TELEMETRY_DISABLED='1', npm_config_offline='true')
    assert 'export_model' in run('orient')
    vocab = run(*recorded(17,3))
    assert 'asteroids:' in vocab and 'dense' in vocab and 'field' in vocab
    ref = json.loads(run(*recorded(15,4)))['ref']
    probe = invoke('export_model',ref=ref,format='svg',write=False)
    assert probe['eligible'] and 'path' not in probe
    assert not list(Path(home).rglob('diagram.svg'))
    svg = invoke('export_model',ref=ref,format='svg')
    path = Path(svg['path'])
    assert path.stat().st_size == svg['bytes'] == probe['bytes']
    assert json.loads(path.with_name('recipe.json').read_text())['marks']
    labels = {tag.text for tag in ET.parse(path).iter() if tag.tag.endswith('}text')}
    assert {'North','South','East','8','5','12'} <= labels, labels
    bad = json.dumps(dict(ref=ref,format='svg',slice_z=1))
    assert 'require a scad row' in run('call','export_model','--json',bad,reject=True)
    tray = json.loads(run(*recorded(2,3)))['ref']
    cut = invoke('export_model',ref=tray,format='svg',slice_z=10)
    assert cut['ok'] and ET.parse(cut['path']).getroot().tag.endswith('}svg')
    print('PASS orientation, flight vocabulary, chart preview, SVG, saved recipe, rejected chart slice and CAD section')
