from freeze import *
import sys
for i in sys.argv[1]:
 s=read(i,'seed.txt')
 assert 0<len(s.removesuffix('\n'))<=80
 dest=Path(i,'sealed.txt')
 if dest.exists():assert dest.read_text()==s
 else:dest.write_text(s)
