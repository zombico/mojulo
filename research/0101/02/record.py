"""Audit the six isolated visits and independently open the final review pages.
Use --render to capture offline samples, otherwise verify the existing receipts.
"""
from pathlib import Path
import hashlib, json, sqlite3, subprocess, sys, tempfile, shutil
from PIL import Image, ImageChops, ImageStat

here = Path(__file__).resolve().parent
root = Path(sys.argv[1]).resolve()
previous = here.parents[1]/'1231/21'
read = lambda p: json.loads(p.read_text())
digest = lambda data: hashlib.sha256(data).hexdigest()
source = read(previous/'room.json')
briefs = read(here/'briefs.json')
reference = next(v for v in read(previous/'results.json')
                 if v['arm']=='focus' and v['slot']==1)['visual']['pages'][0]
keys = ('match','borrow','independent')

def reopen(run, state):
    with tempfile.TemporaryDirectory(dir=root) as t:
        copy = Path(t)/'worlds'
        shutil.copytree(state/'mojulo-lite.db.prime-world',copy)
        assert [p.name for p in copy.iterdir()]==['beacon']
        pkg = run/'kit/studio/node_modules/mojulo'
        raw = subprocess.check_output(['node',pkg/'lib/prime-world/agent.mjs',copy],
                                      input=b'{"op":"inspect","ref":"beacon"}')
        obj = json.loads(raw)
        s = obj['state']
        return dict(resident=s['who'],place=s['at'],tick=obj['tick'],revision=obj['revision'],
                    skills=s['context']['skills'],gas=s['gas'])

def without_palette(manifest):
    copy = json.loads(json.dumps(manifest))
    copy.get('geocube',{}).pop('palette',None)
    return copy

def visit(arm, slot):
    task = keys[slot-1]
    run = root/arm
    home = run/'homes'/str(slot)
    log = run/'logs'/str(slot)
    assert (home/'brief.txt').read_text()==briefs[task]+' '+briefs['common']
    assert (home/'room.json').read_bytes()==(previous/'room.json').read_bytes()
    assert (run/'visit.py').read_bytes()==(here.parents[1]/'1228f/loop/visit.py').read_bytes()
    intro = (log/'intro').read_text()
    calls = []
    pages = []
    for n,row in enumerate(read(log/'calls.json'),1):
        argv = row['argv']
        if argv[0]=='call':
            name,args = argv[1],json.loads(argv[2])
            if name.startswith('pack_'):
                name = args.get('tool',name)
        elif argv[1]=='call':
            name = argv[2]
        else:
            name = ' '.join(argv[1:3])
        reply = (log/f'reply-{n}').read_text()
        call = dict(tool=name,exit=row['exit'],characters=min(12000,len(reply)))
        if 'Reply ·' in reply:
            call['guidance'] = reply.split('Reply ·',1)[1].splitlines()[0].strip()
        if row.get('png'):
            assert row['png']==digest((log/f'frame-{n}.png').read_bytes())
            call['image'] = True
        if (log/f'page-{n}.html').exists():
            pages.append(n)
        calls.append(call)
    assert 0<len(calls)<=6 and all(c['exit'] is not None for c in calls)
    state = home/'state/data'
    world = reopen(run,state)
    assert world == dict(resident='Iva',place='Quay',tick=0,revision=0,skills=[],gas=24),world
    db = sqlite3.connect((state/'mojulo-lite.db').as_uri()+'?mode=ro',uri=True)
    with db:
        saved = [json.loads(m) for m, in db.execute('SELECT manifest_json FROM sketches')]
    db.close()
    report = dict(guide='01A' if arm=='east' else '21',brief=task,
                  transport='CLI' if slot%2 else 'MCP',intro=len(intro),calls=calls,
                  sourceUnchanged=True,world=world,sketches=len(saved),exports=len(pages))
    if not pages:
        return report
    final = pages[-1]
    tag = arm+'-'+str(slot)
    folder = root/'check'/tag
    page = log/f'page-{final}.html'
    if '--render' in sys.argv:
        subprocess.run([sys.executable,previous.parent/'20/replay.py',root,tag+'='+str(page)],
                       check=True, stdout=subprocess.DEVNULL)
    sample = read(folder/'receipt.json')
    assert sample['html']==digest(page.read_bytes()) and not sample['external'] and not sample['errors']
    for lens,key in sample['views'].items():
        with Image.open(folder/(lens+'.png')) as im:
            assert im.size==(1120,780) and digest(im.convert('RGB').tobytes())==key
    resolved = read(log/f'recipe-{final}.json')
    recipe = without_palette(resolved)
    report['paletteSeed'] = resolved.get('geocube',{}).get('palette',{}).get('seed')
    if slot==1:
        report['delta'] = {}
        for lens,key in reference['views'].items():
            base = Image.open(root/'check/control'/(lens+'.png')).convert('RGB')
            assert digest(base.tobytes())==key
            diff = ImageChops.difference(base, Image.open(folder/(lens+'.png')).convert('RGB'))
            r,g,b = diff.split()
            hist = ImageChops.lighter(r, ImageChops.lighter(g,b)).histogram()
            report['delta'][lens] = dict(pixels=sum(hist[1:]),over12=sum(hist[13:]),
                                          meanChannel=round(sum(ImageStat.Stat(diff).mean)/3,3))

    report.update(editable=resolved in saved,recipe=recipe,offline=sample,
                  sameSource=recipe==source,sameLights=recipe.get('lights')==source['lights'],
                  sameViews=sample['views']==reference['views'])
    return report

if __name__=='__main__':
    data = [visit(arm,i) for i in range(1,4) for arm in ('west','east')]
    print(json.dumps(dict(reference=reference,visits=data),indent=2))
