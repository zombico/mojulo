"""Take an existing Prime 02 fixture and measured decision into new package processes."""
import copy
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import sqlite3
import subprocess
import sys

here = Path(__file__).resolve().parent
package, home = [Path(arg).resolve() for arg in sys.argv[1:]]
spec = importlib.util.spec_from_file_location('studio', here.parent/'prime/check.py')
studio = importlib.util.module_from_spec(spec)
spec.loader.exec_module(studio)
entry = package/'scripts/mcp-stdio.mjs'
env = dict(os.environ, HOME=str(home), MOJULO_HOME=str(home), MOJULO_DATA_DIR=str(home),
           MOJULO_OUTCOMES_DIR=str(home/'art'), SQLITE_PATH=str(home/'game.sqlite'),
           MOJULO_TOOL_PACKS='on', MOJULO_PACKS='creative', MOJULO_KEPT='off',
           MOJULO_SEMANTIC_INDEX_DISABLED='1', MOJULO_UI_NO_FETCH='1',
           MOJULO_CHROMIUM=str(home/'no-browser'))
command = ['node','--max-semi-space-size=3','--max-old-space-size=430',entry]
decision = json.loads((home/'decision.json').read_text())
landing = decision['report']['withPress']['landing']
assert landing['tick']==149 and landing['sample']==37 and landing['material']['added']==0
assert landing['material']['contact'] is False and decision['report']['observation']=='measured'
assert decision['report']['withoutPress']['landing'] is None

def manifests():
    with sqlite3.connect(home/'game.sqlite') as db:
        return db.execute('SELECT ref,manifest_json FROM sketches ORDER BY ref').fetchall()

def mcp(tool, args):
    return json.loads(studio.call('pack_game',tool=tool,args=args))

def image(reply, key='painting.png'):
    return hashlib.sha256(Path(reply['files'][key]).read_bytes()).hexdigest()

before = manifests()
with subprocess.Popen(command, cwd=home, env=env, bufsize=0, stdin=subprocess.PIPE, stdout=subprocess.PIPE) as proc:
    studio.proc=proc
    try:
        studio.rpc('initialize',dict(protocolVersion='2025-03-26',capabilities={},clientInfo=dict(name='prime03',version='1')))
        studio.rpc('notifications/initialized',{})
        edits=mcp('design_game',dict(ref='crossing',readout='changed'))['workingEdits']
        assert edits['map']['level']['earthMatter']['history']==['rain']
        args=edits['painting']
        r=args['rehearse']
        r['decision']=decision['recipe']['rehearse']['decision']
        r['painting'].update(sample='landing',w=480,h=270)
        plain=mcp('design_game',args)
        guide=plain['report']['guide']
        assert guide['landing']==landing and plain['observation']=='inherited'
        x,y=guide['feet']
        r['painting']['layers']=[dict(id='pointer',marks=[
            dict(tool='ink',color='#31234c',width=4,points=[[x,y-35],[x,y-9]]),
            dict(tool='fill',color='#31234c',points=[[x-6,y-15],[x+6,y-15],[x,y-6]])])]
        marked=mcp('design_game',args)
        assert marked['report']['guide']==guide and marked['observation']=='inherited'
        assert image(plain)!=image(marked)
    finally:
        proc.terminate()

def cli(request):
    return json.loads(subprocess.check_output(command+['call','design_game','--json',json.dumps(request)],cwd=home,env=env))

edit=json.loads(Path(marked['files']['recipe.json']).read_text())
edit['rehearse']['painting']['layers'][0]['opacity']=0
hidden=cli(edit)
moved=copy.deepcopy(args)
moved['rehearse']['painting']['camera']['target'][0]+=1
shifted=cli(moved)
other=shifted['report']['guide']
assert other['landing']==landing and other['feet']!=guide['feet']
assert shifted['observation']=='inherited'

assert hidden['observation']=='inherited' and hidden['report']['guide']==guide
assert image(hidden)==image(plain) and image(hidden,'parts.png')==image(marked,'parts.png')
assert before==manifests() and len(before)==4
print(json.dumps(dict(landing=landing,source=guide['revision'],feet=guide['feet'],moved=other['feet'],
                     mcp=[a['observation'] for a in [plain,marked]],cli=[a['observation'] for a in [hidden,shifted]],
                     plain=image(plain),marked=image(marked),hidden=image(hidden),sheet=image(hidden,'parts.png'),
                     unchangedRecords=len(before)),indent=2))
