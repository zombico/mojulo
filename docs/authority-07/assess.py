from render import layout, jobs, owners, studios, read, Path, json
import csv
from collections import Counter

votes = {(s,j):[] for s in studios for j in jobs}
for seed in (71,72,73):
    sides, order = layout(seed)
    data = json.loads(Path(f'votes{seed}.json').read_text())
    assert len(data)==8
    for item,(label,confidence,reason) in zip(order,data):
        assert label in ('A','B') and 0.5 <= confidence <= 1 and reason
        votes[item].append(sides['AB'.index(label)])
with open('attribution.csv','w',newline='') as f:
    w = csv.writer(f,lineterminator='\n')
    w.writerow(['studio','commission','71','72','73','majority','correct'])
    correct = Counter()
    for (s,j),v in votes.items():
        majority=Counter(v).most_common(1)[0][0]
        correct[s]+=int(majority==s)
        w.writerow([s,j,*v,majority,int(majority==s)])
print(correct, 'threshold',sum(correct.values())>=7 and min(correct.values())>=3)
print('individual', [sum(v[i]==s for (s,j),v in votes.items()) for i in range(3)])
