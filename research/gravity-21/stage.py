from studio import *
import sys
items=[]
for i in sys.argv[1]:
 p=Path(i,'first.json')
 v=read(i,'first')
 print(i,v)
 assert len(v['book'])*3+len(v['finish'])<=8
 Path(i,'sealed.txt').write_bytes(p.read_bytes())
 Path(i,'reading.txt').write_text(reading(ids[i][1]))
 items.append((i+'/proof.png',frame(v['book'],v['finish'])))
render(items)
