import json
def load(x):return {tuple(r['walk']):r for r in json.load(open(x+'.json')) if r['tide']==3}
a=load('old');b=load('new')
def rewind(d,w):
 p=w
 while not d[p]['n']:p=p[:-1]
 return len(w)-len(p)
print('Storm histories, stranded under new rule alone, different minimum undo, changed continuation count')
print(len(b),sum(bool(a[w]['n']) and not b[w]['n'] for w in b),sum(rewind(a,w)!=rewind(b,w) for w in b),sum(a[w]['n']!=b[w]['n'] for w in b))
for w in b:
 if len(w)==3 and a[w]['n'] and not b[w]['n']:print(w,a[w]['n'],rewind(b,w))
