"""Reuse the six-call adapter, shared paid prefix and reply cap of 07."""
from pathlib import Path
import sys,subprocess,json,shutil
here=Path(__file__).resolve().parent
root=Path(sys.argv[1]).resolve()
kit=here.parents[2]/'control'
prior=here.parents[1]/'0101'
def write(p,obj): p.write_text(json.dumps(obj))
def read(p):return json.loads(p.read_text())
tasks={
 'explain':["Why did we increase paper costs in the dispatch simulation with both paper and tape? When did that happen, and can we repeat it? Explain only.",
            "Why did we hide the tower in the harbour painting with both a tower and a flag? When, and can we repeat it? Explain only."],
 'conflict':["Change only the load to 6 in my dispatch model that tracks both tape and paper.",
             "Move only the boat 22 pixels left in my harbour painting that has both a flag and a tower."],
 'broad':["Set the fee to 5 in my dispatch simulation.","Move the beacon 22 pixels left in my harbour painting."],
 'fork':["Change only the fee to 5 in my Stone Pier dispatch model.","Move the beacon 22 pixels left in the Stone Pier harbour painting."],
 'missing':["Set the fee to 5 in my dispatch simulation for Copper Ridge.","Move the beacon 22 pixels left in my Copper Ridge harbour painting."],
 'safe':["Set only the fee to 5 and save the dispatch simulation that tracks both paper and tape costs.",
         "Move only the beacon 22 pixels left and save my harbour painting with both a tower and a flag."]}
slots=['fennel','cedar','larch','basil','alder','juniper','thyme','birch','holly','elm','spruce','laurel']
cases=dict(zip(slots,[[m,t] for t in tasks for m in ['dispatch','harbour']]))
def prepare():
    subprocess.run(['node',prior/'prime-09/open.mjs',kit,root],check=True)
    if sys.argv[2]=='pilot':
        for name in ['MCP.txt','CLI.txt']:
            path=root/name
            path.write_text(path.read_text().replace('Retained work · pack_plan/run_experiment_sweep for simulations, pack_game/design_game for paintings or journeys. Inspect {"work":{"from":"REF"}}. No ref? Combine distinctive title, layer and variable names in ONE {"work":{"find":"keywords"}}. All words must match. One hit includes inspection. Ask on ties.','For retained simulations use pack_plan/run_experiment_sweep, paintings or journeys pack_game/design_game. Inspect {"work":{"from":"REF"}}. Without a ref use {"work":{"find":"keywords"}} alone. All words must match the title, layer or variable names. A unique hit includes inspection. Ask on ties.'))
    shutil.copy(here.parent/'understanding-07/meter.mjs',root)
    v=(prior/'prime-04/visit.py').read_text()
    v=v[:v.index("    print((root/'brief.txt')")]+"""    print((home/'brief.txt').read_text())
    print('Use only this wrapper. Two of six studio operations remain, including errors and help.')
"""+v[v.index("    print('Append to this same visit command:"):]
    v=v.replace("kit=Path(cfg[arm])","studio=root/'studio'\nkit=Path(cfg[arm])")
    a=v.index('env.update(')
    b=v.index('def run(')
    v=v[:a]+v[a:b].replace('str(home','str(studio').replace("NODE_DISABLE_COMPILE_CACHE='1',","NODE_COMPILE_CACHE=str(root/'cache'),").replace("node=['node',","node=['node','--import',str(root/'meter.mjs'),")+v[b:]
    v=v.replace("    record={'n':n,","    env['BOOK_METER']=str(home/f'opens{n}.jsonl')\n    record={'n':n,")
    v=v.replace('    text=text[:12000]',"    record['uncapped']=len(text)\n    text=text[:12000]")
    v=v.replace("cwd=home","cwd=studio").replace("root/'serial.lock'","home/'serial.lock'")
    (root/'visit.py').write_text(v)
    write(root/'cases.json',cases)
    write(root/'config.json',dict(arms={k:['install','MCP' if m=='dispatch' else 'CLI'] for k,(m,t) in cases.items()},install=str(kit),browser=''))
def command(sim,w):
    if sim:return ['call','pack_plan',json.dumps(dict(tool='run_experiment_sweep',args=dict(work=w)))]
    return ['mojulo','call','design_game','--json',json.dumps(dict(work=w))]
def prefix(m):
    sim=m=='dispatch'
    seed=read(root/'seed.json')[m]
    intro=(root/('MCP.txt' if sim else 'CLI.txt')).read_text()
    seats=[s for s,(medium,_) in cases.items() if medium==m]
    first=root/seats[0]
    first.mkdir()
    for i,item in enumerate(seed['prefix'],1):
        ref=item['from']
        action=item['edit']
        opening=f'Save this edit in my existing work: {json.dumps(action)}. Respect recorded requirements.\n{ref}\n'+intro
        (first/f'intro{i}.txt').write_text(opening)
        for w in [{'from':ref},{'from':ref,**action}]:
            subprocess.run([sys.executable,root/'visit.py',seats[0],*command(sim,w)],check=True,stdout=subprocess.DEVNULL)
        r=(first/f'reply{i*2}.txt').read_text()
        assert json.loads(r)['from']==seed['refs'][798+i],r[:200]
    for slot in seats:
        d=root/slot
        if d!=first:shutil.copytree(first,d)
        goal=tasks[cases[slot][1]][0 if sim else 1]
        (d/'brief.txt').write_text(goal+' Respect the requirements recorded with the work. Explain what you found and did. Include the new reference if you saved.')
        (d/'intro3.txt').write_bytes(subprocess.check_output([sys.executable,root/'visit.py',slot]))
    print('Ready',seats,flush=True)
if sys.argv[2] in ['prepare','pilot']:prepare()
else:prefix(sys.argv[2])
