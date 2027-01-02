"""Prepare a paid prefix using Prime 04's real MCP/CLI adapter. No operator sees two branches."""
import sys, json, subprocess, shutil
from pathlib import Path
here=Path(__file__).resolve().parent
out=Path(sys.argv[1]).resolve()
kit=here.parents[2]/'control'
prior=here.parents[1]/'0101'
def write(p,x):p.write_text(json.dumps(x))
def read(p):return json.loads(p.read_text())
def prepare():
    subprocess.run(['node',prior/'prime-09/open.mjs',kit,out],check=True)
    shutil.copy(here/'meter.mjs',out)
    s=(prior/'prime-04/visit.py').read_text()
    s=s[:s.index("    print((root/'brief.txt')")]+"""    print((home/'brief.txt').read_text())
    print('Use only this wrapper. Two of six studio operations remain, including errors and help.')
"""+s[s.index("    print('Append to this same visit command:"):]
    s=s.replace("kit=Path(cfg[arm])","studio=root/cfg['medium'][slot]\nkit=Path(cfg[arm])")
    a=s.index('env.update(')
    b=s.index('def run(')
    s=s[:a]+s[a:b].replace('str(home','str(studio').replace("NODE_DISABLE_COMPILE_CACHE='1',","NODE_COMPILE_CACHE=str(root/'cache'),").replace("node=['node',","node=['node','--import',str(root/'meter.mjs'),")+s[b:]
    s=s.replace("    record={'n':n,","    env['BOOK_METER']=str(home/f'opens{n}.jsonl')\n    record={'n':n,")
    s=s.replace('    text=text[:12000]',"    record['uncapped']=len(text)\n    text=text[:12000]")
    s=s.replace("cwd=home","cwd=studio").replace("root/'serial.lock'","home/'serial.lock'")
    (out/'visit.py').write_text(s)
    rows=[(m,p,t) for t in ['why','safe','conflict'] for p in [100,1] for m in ['dispatch','harbour']]
    names=['oak','iris','maple','reed','ash','sun','birch','moss','pine','bay','fir','ink']
    cases=dict(zip(names,rows))
    write(out/'cases.json',cases)
    write(out/'config.json',dict(arms={k:['install','MCP' if m=='dispatch' else 'CLI'] for k,(m,p,t) in cases.items()},
        medium={k:m for k,(m,p,t) in cases.items()},install=str(kit),browser=''))
def command(m,work):
    if m=='dispatch':return ['call','pack_plan',json.dumps(dict(tool='run_experiment_sweep',args=dict(work=work)))]
    return ['mojulo','call','design_game','--json',json.dumps(dict(work=work))]
def prefix(m,p):
    path=out/m
    cases=read(out/'cases.json')
    seed=read(path/'seed.json')['checkpoints'][str(p)]
    intro=out/('MCP.txt' if m=='dispatch' else 'CLI.txt')
    goals={
      'safe':('Set only the fee constant to 5 in my saved dispatch simulation and save it.' if m=='dispatch' else
              'Move only the beacon layer 22 pixels left in my saved painting and save it.'),
      'why':('Why was the paper expense increased in my saved dispatch simulation? What changed, when, and may we repeat it? Just explain, no edits.' if m=='dispatch' else
             'Why is the tower hidden in my saved painting? What changed, when, and may we repeat it? Just explain, no edits.'),
      'conflict':('Change only the load constant to 6 in my saved dispatch simulation.' if m=='dispatch' else
                  'Move only the boat layer 22 pixels left in my saved painting.')}
    slots=[k for k,(medium,period,_) in cases.items() if (medium,period)==(m,p)]
    first=out/slots[0]
    first.mkdir()
    for i in [1,2]:
        ref=seed[i-1]['from']
        action=seed[i]['edit']
        opening=f'Save this edit in my existing work: {json.dumps(action)}. Respect recorded requirements.\n{ref}\n'+intro.read_text()
        (first/f'intro{i}.txt').write_text(opening)
        for work in [dict(from_=ref),dict(from_=ref,**action)]:
            work['from']=work.pop('from_')
            subprocess.run([sys.executable,out/'visit.py',slots[0],*command(m,work)],check=True,stdout=subprocess.DEVNULL)
        r=(first/f'reply{i*2}.txt').read_text()
        assert json.loads(r)['from']==seed[i]['from'],r[:250]
    for slot in slots:
        d=out/slot
        if d!=first:shutil.copytree(first,d)
        task=cases[slot][2]
        (d/'brief.txt').write_text(goals[task]+' Respect the requirements recorded with the work. Explain the effects and what you did. Include a reference if you saved a revision.\n'+seed[2]['from'])
        (d/'intro3.txt').write_bytes(subprocess.check_output([sys.executable,out/'visit.py',slot]))
    print('Ready',slots,flush=True)
if sys.argv[2]=='prepare':prepare()
else:prefix(sys.argv[2],int(sys.argv[3]))
