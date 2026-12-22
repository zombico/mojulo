from pathlib import Path as P
import json,html,re
paths=[P(x)/i for x in ['one','two'] for i in 'abc']
def read(p):return html.escape(p.read_text().strip())
j=[(p/'game.js').read_text() for p in paths]
assert all('</script' not in s.lower() for s in j)
games=',\n'.join('(()=>{\n'+s+'\nreturn {start,view,act}})()' for s in j)
data=dict(title=[read(p/'title.txt') for p in paths],bible=[read(p/'bible.txt') for p in paths[:3]],reading=[read(p/'reading.txt') for p in paths[3:]],commissions=[read(P(i+'.txt')) for i in ('one','two')],findings=P('findings.html').read_text())
data['words']=[len(t.split()) for t in data['bible']]
s=P('page.html').read_text().replace('/*DATA*/',json.dumps(data).replace('</','<\\/')).replace('/*GAMES*/',games)
P('Studio-Bible-03.html').write_text(s)
