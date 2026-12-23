import os,sys
from pathlib import Path
here=Path(__file__).resolve().parent
os.chdir(here.parent)
sys.path.insert(0,os.getcwd())
from controller import *
seedfile=json.loads((here/'seed.json').read_text())
db=connect(here/'resident.db')
if not db.execute("SELECT 1 FROM sqlite_master WHERE name='resident'").fetchone():init(db)
args=sys.argv[1:]
i=96+int((here/'second').exists())
def command():
    assert seedfile==dict(world='Bellwater',site='pavilion',version=1,floor=94,limit=64)
    if not args:return dict(seed=seedfile,weather=read('weather')[i],commands=['catalog','review GOAL','install NAME MINRAIN VIEW HEAR PRIVACY','status'],role='advisory only. No publication.')
    if args==['catalog']:return dict(goals=list(goals),installed={k:json.loads(v)for k,v in db.execute('SELECT * FROM skills')},metrics='rain interceptions in 3 directions /117 each, clear view /1320, blocked speech paths /234. Each rain count must reach 94.',extension='New alphabetical name and four nonnegative weights totalling 100. MINRAIN is weakest direction. HEAR counts open speech paths. PRIVACY counts blocked paths. All normalized.')
    if args==['status']:return {k:row(db)[k] for k in ('identity','phase','rev','screen')}
    if len(args)==6 and args[0]=='install':
        teach(db,args[1],list(map(float,args[2:])));return dict(installed=args[1])
    if len(args)==2 and args[0]=='review':
        data=read('live')[i]
        return interrupt(db,read('weather')[i],args[1],data.__getitem__)
    raise ValueError('command')
try:out=command()
except (ValueError,sqlite3.IntegrityError) as e:out=dict(error=str(e))
print(wire(out))
with (here/'log.jsonl').open('a') as f:f.write(wire([i,args,out])+'\n')
