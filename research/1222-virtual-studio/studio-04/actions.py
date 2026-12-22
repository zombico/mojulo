from pathlib import Path as P
def extract(p):
 lines=(p/'walk.txt').read_text().splitlines()
 return '\n'.join(s for s in lines if ' / ' in s or 'option each turn' in s)
for k,t in zip('ABC','bac'):
 P('actions/'+k+'.txt').write_text('\n\nNext game\n\n'.join(extract(P('prior')/g/t) for g in ['one','two']))
for k,t in zip('1234',['ash','bay','elm','oak']):
 P('actions/'+k+'.txt').write_text(extract(P(t)))
