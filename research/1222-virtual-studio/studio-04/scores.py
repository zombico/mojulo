from pathlib import Path as P
import json,html
k={'images':'DACB','play':'BADC','combined':'CDBA'}
orders={'images':'bca','play':'cab','combined':'acb'}
titles=['Images','Writing and choices','Both']
k['actions']='CBAD';orders['actions']='bac';titles.append('Buttons only · follow-up')
out=P('observations.html').open('w')
print('<div class="mobile"><table><tr><th>Evidence</th><th>01</th><th>02</th><th>03</th><th>04</th><th>Correct</th></tr><tr><td>Actual</td><td>B</td><td>C</td><td>None</td><td>A</td><td></td></tr>',file=out)
for title,(folder,key) in zip(titles,k.items()):
 v=(P(folder)/'answer.txt').read_text().strip().splitlines()
 for n,mode in enumerate(['initial','forced']):
  guess=v[n].strip()
  assert len(guess)==4 and set(guess)<=set('ABCD'),guess
  if n:assert sorted(guess)==list('ABCD')
  translate=lambda s: ''.join((orders[folder].upper()+'D')['ABCD'.index(x)] for x in s)
  pubkey=translate(key)
  prediction=translate(guess)
  pubguess=''.join(prediction[pubkey.index(t)] for t in 'BCDA')
  score=sum(a==b for a,b in zip(key,guess))
  print(title,mode,guess,key,pubguess,score)
  print('<tr><td>'+title+' · '+mode+'</td>'+''.join('<td>'+('None' if c=='D' else c)+'</td>' for c in pubguess)+f'<td>{score}/4</td></tr>',file=out)
print('</table></div><p>Initial readings could repeat a studio. Forced readings had to use each studio and the control once. Table labels refer to the public games. Reader notes below use their own shuffled labels.</p>',file=out)
for name,folder in zip(titles,k):
 labels=orders[folder].upper()
 conv=''.join((labels+'D')['ABCD'.index(x)] for x in k[folder])
 print('<details><summary>'+name+' · notes</summary><p>Reader A, B, C correspond to '+', '.join(labels)+'. Reader 1–4 correspond to cinemas '+', '.join('0'+str('BCDA'.index(x)+1) for x in conv)+'.</p><p class="read">'+html.escape((P(folder)/'answer.txt').read_text().strip())+'</p></details>',file=out)
total=0
for p in map(P,['elm','ash','oak','bay']):
 a=json.loads((p/'audit.json').read_text());total+=a['paths']
 print(p,a['paths'],a['depth'],len(a['ends']))
print(f'<p>All {total:,} new decision histories reached endings. The six earlier games have 538 histories between them.</p>',file=out)
