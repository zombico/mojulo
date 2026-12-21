import csv,json
from pathlib import Path
runs=json.loads(Path('runs.json').read_text())
with open('results.csv','w',newline='') as f:
    out=csv.writer(f,lineterminator='\n')
    out.writerow('world arm replies right wrong open illegal menu_errors path_errors retained fixed new_errors links_changed shifted_right shifted_wrong shifted_open'.split())
    for world,arms in runs.items():
        for arm,r in arms.items():
            last=r['log'][-1];a=last['all'];c=last['contests'];flows=r['overall']['flows'];s=r['shift']
            out.writerow([world,arm,len(r['questions']),c['right'],c['wrong'],c['open'],a['illegal'],
                a['total']-a['menu'],a['total']-a['route'],flows.get('correct-correct',0),flows.get('wrong-correct',0),
                flows.get('correct-wrong',0)+flows.get('open-wrong',0),r['linksChanged'],s['right'],s['wrong'],s['open']])
