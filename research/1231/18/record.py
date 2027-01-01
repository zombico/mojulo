"""Keep public evidence and recipes, without home paths or database contents."""
from pathlib import Path
import subprocess,json,sys,hashlib
root=Path(sys.argv[1]).resolve()
here=Path(__file__).resolve().parent
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(f):return json.loads(f.read_text())
def write(f,v):f.write_text(json.dumps(v,indent=2,ensure_ascii=False)+'\n')
def reply(slot,k):
    s=(root/slot/f'reply{k}').read_text()
    return json.JSONDecoder().raw_decode(s[s.index('{'):])[0]
assert sha(here/'briefs.json')==sha(root/'briefs.json')
record=dict(parent='ff2520fbdab0677e3f4e45fdb14e9b32854398fe',kit='4.0.0-rc.4.1231.9',
    archive='a364e6e811af283f378054d561cd23731a8b778209b970214279afde2ea660e6',
    briefs=sha(here/'briefs.json'),calls={},files={})
for k in read(root/'briefs.json'):
    home=root/k
    calls=read(home/'calls.json')
    for n,c in enumerate(calls,1):
        assert c['exit']==0 and sha(home/f'reply{n}')==c['sha256']
        if '--json' in c['args']:
            entry,tool,flag,params=c.pop('args')
            assert entry=='call'
            c.update(tool=tool,input=json.loads(params))
    record['calls'][k]=calls
    (home/'closed').touch()
    out=home/'state/data/outcomes'
    record['files'][k]={str(p.relative_to(out)):sha(p) for p in sorted(out.rglob('*')) if p.is_file() and 'cli' not in p.parts}
record['motion']=reply('device',5)['motion']
for k in ['device','play','skip','science']:record[k]=read(root/(k+'.json'))
movie=next(root.glob('animation/state/data/outcomes/*/motion.mp4'))
record['video']=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=codec_name,duration,width,height,nb_frames','-of','json',movie]))['streams']
out=subprocess.check_output(['ffmpeg','-loglevel','error','-i',movie,'-f','framemd5','-']).decode()
record['uniqueFrames']=len(set(line.split(',')[-1] for line in out.splitlines() if line and not line.startswith('#')))
record['room']={str(k):dict(ref=reply('architecture',k)['ref'],bytes=reply('architecture',k)['bytes']) for k in [3,5]}
for k in (3,5):
    data=(root/'architecture'/f'reply{k}').read_text()
    png=Path(data.split('[image] ')[1].split(' ')[0])
    (root/('opening.png' if k==3 else 'revision.png')).write_bytes(png.read_bytes())
record['captures']={f:sha(root/(f+'.png')) for f in ['opening','revision','walk','turn','play0','play1','play2','skip2','science0','science1']}
write(root/'results.json',record)
print(record['uniqueFrames'],len(record['files']),sum(map(len,record['calls'].values())))
