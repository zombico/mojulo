"""Operator-only export after the study. Never modify the participant's home."""
from pathlib import Path
import json, os, shutil, sqlite3, subprocess, sys, time, hashlib
root=Path(sys.argv[1]).resolve()
n,ref=sys.argv[2:4]
assert (root/'done').exists()
home=root/'operator'/n
home.mkdir(parents=True)
src=root/'homes'/n/'state'/'data'/'mojulo-lite.db'
db=home/'state'/'data'/'mojulo-lite.db'
db.parent.mkdir(parents=True)
with sqlite3.connect(src.as_uri()+'?mode=ro',uri=True) as original, sqlite3.connect(db) as copy:
    original.backup(copy)
    doc=original.execute('SELECT manifest_json FROM sketches WHERE ref=?',(ref,)).fetchone()[0]
    assert json.loads(doc)['hero']['outfit']['style']=='mage'
    assert json.loads(doc)['hero']['gear']['right']['item']=='sword'
bins=root/'kit'/'studio'/'node_modules'/'.bin'
env=dict(HOME=str(home),MOJULO_HOME=str(home/'state'),TMPDIR=str(home),PATH=str(bins)+os.pathsep+os.environ['PATH'],
    MOJULO_UI_NO_FETCH='1',MOJULO_SEMANTIC_INDEX_DISABLED='1',NEXT_TELEMETRY_DISABLED='1',npm_config_offline='true')
args=dict(ref=ref,format='html',sand=dict(portrait='fitted'),observe=False)
start=time.monotonic()
run=subprocess.run([bins/'mojulo','call','export_model','--json',json.dumps(args)],cwd=home,env=env,
    stdin=subprocess.DEVNULL,capture_output=True,text=True,timeout=600)
ms=round(1000*(time.monotonic()-start))
(home/'response').write_text(run.stdout+run.stderr)
assert run.returncode==0,run.stderr[:450]
receipt=json.JSONDecoder().raw_decode(run.stdout.lstrip())[0]
page=Path(receipt['path']).resolve()
assert page.is_relative_to(home) and page.stat().st_size==receipt['bytes']
with sqlite3.connect(db.as_uri()+'?mode=ro',uri=True) as con:
    assert con.execute('SELECT manifest_json FROM sketches WHERE ref=?',(ref,)).fetchone()[0]==doc
shutil.copyfile(page,home/'portrait.html')
result=dict(operatorOnly=True,args=args,ms=ms,bytes=receipt['bytes'],page=hashlib.sha256(page.read_bytes()).hexdigest(),
    manifest=hashlib.sha256(doc.encode()).hexdigest())
(home/'recovery.json').write_text(json.dumps(result,indent=2)+'\n')
print(result)
