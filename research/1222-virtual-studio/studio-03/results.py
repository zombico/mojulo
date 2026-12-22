from pathlib import Path as P
from html import escape
import json
keys={'visual':'231','play':'132','combined':'321'}
# combined A C B vs B C A. Play C A B vs C B A. Visual B C A vs C A B.
labels=['Images','Writing and choices','Both']
out=P('observations.html').open('w')
print('<div class="mobile"><table><tr><th>Reader</th><th>Local key</th><th>Prediction</th><th>Correct</th></tr>',file=out)
for name,(k,key) in zip(labels,keys.items()):
 guess=(P(k)/'answer.txt').read_text().strip().splitlines()[0].strip()
 assert sorted(guess)==list('123'),guess
 score=sum(a==b for a,b in zip(guess,key))
 print(k,guess,key,score)
 print(f'<tr><td>{name}</td><td>{key}</td><td>{guess}</td><td>{score} / 3</td></tr>',file=out)
print('</table></div><p>Each reader had a different order. A code like 231 means the reader paired its X, Y and Z with its second, third and first river games. The letters in those notes are local to that reader.</p>',file=out)
for name,k in zip(labels,keys):
 body=escape((P(k)/'answer.txt').read_text().split('\n',1)[1])
 print(f'<details><summary>{name} · reader notes</summary><p class="read">{body}</p></details>',file=out)
print('<h2>Play checks</h2><div class="mobile"><table><tr><th>Game</th><th>Decisions</th><th>Paths</th><th>Ending headings</th></tr>',file=out)
total=0
for p in [P(g)/k for g in ('one','two') for k in 'abc']:
 a=json.loads((p/'audit.json').read_text());t=escape((p/'title.txt').read_text().strip());total+=a['paths']
 print(f'<tr><td>{t}</td><td>{" / ".join(sorted(a["depth"]))}</td><td>{a["paths"]:,}</td><td>{len(a["ends"])}</td></tr>',file=out)
print(f'</table></div><p>All {total:,} action histories reached an ending. Different histories can share an ending heading. Every distinct SVG frame generated in this walk passed XML parsing.</p>',file=out)
print('total',total)
