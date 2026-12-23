from itertools import permutations
import json
def read(f):return json.load(open(f+'.json'))
for d in range(0,61,10):
 v=read('matrix' if not d else 'delayed' if d==50 else 'wait'+str(d))
 g=[[sum(bool(q) if d else q.get('pick')!=None for q in p) for p in row] for row in v['found' if d else 'matrix']]
 scores=[sum(g[i][p[i]] for i in range(5)) for p in permutations(range(5))]
 print(d,scores[0],sum(map(sum,g))-scores[0],max(scores),scores.count(scores[0]),sum(x>scores[0] for x in scores),v['count'])
