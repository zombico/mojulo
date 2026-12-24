from design import *
import json
for n in range(4):
 batch=list(ids)[6*n:6*n+6]
 assert len({ids[i][0] for i in batch})==6
 p=Path('reader'+str(n+1));p.mkdir(exist_ok=True)
 (p/'cards.json').write_text(json.dumps({i:Path(i,'seed.txt').read_text().removesuffix('\n') for i in batch},ensure_ascii=False,indent=2)+'\n')
