"""Black-box recovery checks in a temporary operator home. Needs a candidate install path with node_modules."""
from pathlib import Path
import os,subprocess as sp,json,sys,tempfile,sqlite3,gzip,hashlib,shutil
install=Path(sys.argv[1]).resolve()
bin=install/'node_modules/.bin'
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def test(label,cond=True):
    if not cond:raise AssertionError(label)
    print('PASS',label,flush=True)
def run(home,program,*args,rejected=None):
    p=sp.run([bin/program,*args],cwd=tmp,env={'HOME':str(tmp),'MOJULO_HOME':str(tmp/home),'PATH':os.environ['PATH'],'npm_config_offline':'true','npm_config_update_notifier':'false','PYTHONDONTWRITEBYTECODE':'1'},capture_output=True,text=True,timeout=100)
    if rejected is not None:
        assert p.returncode and rejected.lower() in p.stderr.lower(),(p.returncode,p.stderr[-550:])
        return
    if p.returncode:raise RuntimeError(p.stderr[-900:])
    return json.loads(p.stdout)
def world(home,name,*args,rejected=None):return run(home,'mojulo-world','--studio',name,*args,rejected=rejected)
def export(home,n):
    p=tmp/'capture.json';p.unlink(missing_ok=True)
    world(home,n,'export','--browser',p)
    return json.loads(p.read_text())
def pack(h,p,rejected=None):return run(h,'mojulo','script','pack-data','--out',p,rejected=rejected)
def restore(h,p,rejected=None):return run(h,'mojulo','script','unpack-data',p,rejected=rejected)
def db(h):return tmp/h/'data/mojulo-lite.db'
def folder(h):return Path(str(db(h))+'.prime-world')
def modify(src,target,statement):
    data=tmp/'edit.db'
    data.write_bytes(gzip.decompress(src.read_bytes()))
    connection=sqlite3.connect(data);connection.executescript(statement);connection.commit();connection.close()
    target.write_bytes(gzip.compress(data.read_bytes()))
    data.unlink()
def fingerprint(h):
    return {str(p.relative_to(tmp/h)):digest(p) for p in (tmp/h).rglob('*') if p.is_file()}
with tempfile.TemporaryDirectory(prefix='mojulo-test-') as t:
    tmp=Path(t)
    world('base','port','create','harbour')
    world('base','port','learn','Ren','signals')
    archive=tmp/'source.db.gz'
    snap=export('base','port')
    a=pack('base',archive)
    test('World-only home packs even before the dashboard has initialized the control DB',a['worlds']==['port'] and a['private'])
    test('Private backup file has no group or other permissions',archive.stat().st_mode&0o077==0)
    restore('target',archive)
    test('Successful restore exactly matches public progress',export('target','port')==snap)
    c=sqlite3.connect(db('target'))
    test('Temporary backup catalog removed from live control database',not c.execute("SELECT name FROM sqlite_master WHERE name LIKE 'mojulo_backup_%'").fetchall());c.close()
    world('target','port','walk','Tower')
    after=export('target','port')
    test('Independent operator continued the restored visit',after['at']=='Tower' and after['tick']==2)
    old=fingerprint('target')
    bad=tmp/'bad.gz';bad.write_bytes(archive.read_bytes()[:-8])
    restore('target',bad,'not a packed database')
    test('Truncated gzip leaves original home intact',old==fingerprint('target'))
    for title,statement,message in [
      ('Changed native payload',"UPDATE mojulo_backup_files SET body=x'00'",'World data mismatch'),
      ('Omitted resident file','DELETE FROM mojulo_backup_files','World data mismatch'),
      ('Missing recovery table','DROP TABLE mojulo_backup_catalog','Incomplete recovery'),
      ('Unsupported catalog version',"UPDATE mojulo_backup_catalog SET manifest=json_set(manifest,'$.version',2)",'Unsupported recovery'),
      ('Mismatched turn',"UPDATE mojulo_backup_catalog SET manifest=json_set(manifest,'$.worlds[0].tick',13)",'Saved turn'),
      ('Invalid saved world name',"UPDATE mojulo_backup_catalog SET manifest=json_set(manifest,'$.worlds[0].ref','../bad')",'Invalid recovery entry'),
      ('Unexpected world file',"UPDATE mojulo_backup_catalog SET manifest=json_set(manifest,'$.worlds[0].files[0].name','../bad')",'Invalid world file'),
    ]:
        modify(archive,bad,statement)
        restore('target',bad,message)
        test(title+' refused with current home intact',old==fingerprint('target'))
    legacy=tmp/'old.gz'
    modify(archive,legacy,'DROP TABLE mojulo_backup_catalog; DROP TABLE mojulo_backup_files;')
    restore('target',legacy,'Legacy backup')
    test('Legacy database cannot silently mask current worlds',old==fingerprint('target'))
    test('Legacy database-only backup restores in empty home',restore('clean',legacy)['rows']==a['rows'])
    second=restore('target',archive)
    test('Restoring over an existing visit sets aside both DB and world directory',Path(second['moved_aside']).exists() and Path(second['worlds_moved_aside']).is_dir() and export('target','port')==snap)
    saved=Path(second['worlds_moved_aside'])/'port'
    test('Superseded progress can be reopened',run('target','mojulo-world',saved,'inspect')['state']['at']=='Tower')
    oldhash=digest(archive)
    (folder('base')/'broken').mkdir()
    pack('base',archive,'invalid named world')
    test('Failed packing does not replace an existing archive',oldhash==digest(archive))
    world('target','../invalid','inspect',rejected='lowercase')
    test('Named world command rejects invalid refs')
    # The standard Prime template uses regional storage. Include all live regional files.
    world('region','prime','create')
    for args in [('review',),('walk','V'),('pilot',)]:world('region','prime',*args)
    initial=world('region','prime','inspect')
    private=tmp/'regions.db.gz'
    assert pack('region',private)['worlds']==['prime']
    shutil.rmtree(tmp/'region')
    assert restore('fresh',private)['worlds']==['prime']
    prior=world('fresh','prime','inspect')
    assert all(initial[k]==prior[k] for k in ['definition','state','tick','revision'])
    regionFiles=sorted(p.name for p in (folder('fresh')/'prime').glob('.delta-*/*'))
    test('Prime native regional files and host state recover after source removal',{'bellwater.db','bellwater.db.host','river.sqlite'}.issubset(regionFiles))
    world('fresh','prime','pilot')
    test('Prime continues after restoring native regions',world('fresh','prime','inspect')['tick']==prior['tick']+1)
