from freeze import *
for n in range(4):
 batch=list(ids)[4*n:4*n+4]
 assert len({ids[i][0] for i in batch})==4
 p=Path('reader'+str(n+1));p.mkdir(exist_ok=True)
 (p/'cards.json').write_text(json.dumps({i:frozen(i) for i in batch},ensure_ascii=False,indent=2)+'\n')
