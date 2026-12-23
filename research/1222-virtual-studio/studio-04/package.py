from pathlib import Path as P
import json,html
new=list(map(P,['bay','elm','ash','oak']))
paths=[P('prior')/x/i for x in ['one','two'] for i in 'abc']+new
def read(p):return html.escape(p.read_text().strip())
j=[(p/'game.js').read_text() for p in paths]
assert all('</script' not in s.lower() for s in j)
games=',\n'.join('(()=>{\n'+s+'\nreturn {start,view,act}})()' for s in j)
data=dict(title=[read(p/'title.txt') for p in paths],bible=[read(p/'bible.txt') for p in new[:3]]+['The team received the same commission, technical format and constraints, with no other creative direction.'],reading=[read(p/'reading.txt') for p in new],task=read(P('task.txt')),ban=read(P('ban.txt')),findings=P('findings.html').read_text())
s=P('page.html').read_text().replace('/*DATA*/',json.dumps(data).replace('</','<\\/')).replace('/*GAMES*/',games)
P('Studio-Bible-04.html').write_text(s)
