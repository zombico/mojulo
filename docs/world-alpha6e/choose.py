"""Post-test decision rule. Compare only within a granted capability."""
import json
from pathlib import Path
rows=json.loads(Path('audit.json').read_text())['rows']
def choose(i,key):
    def gap(k):return abs(rows[k]['values'][i]-rows['reference']['values'][i])
    def reasons(k):
        blocked=[]
        if key=='rail': blocked.append('fixed rail alignment')
        if gap(k)>=gap('base'): blocked.append('feature')
        if rows[k]['area'][i]>=rows['base']['area'][i]:blocked.append('regional RGB')
        if rows[k]['mae']>=rows['base']['mae']:blocked.append('frame RGB')
        return blocked
    menu={key+v:reasons(key+v) for v in ['Small','Large','Reverse']}
    return {'held':menu,'pick':min([k for k in menu if not menu[k]]+['base'],key=gap)}
out={k:choose(i,k) for i,k in enumerate(['rail','pool','town'])}
print(out)
Path('decision.json').write_text(json.dumps(out,indent=1))
