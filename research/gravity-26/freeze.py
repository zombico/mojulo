from design import *
import json
def read(i,name):return Path(i,name).read_text()
def frozen(i):return read(i,'sealed.txt').removesuffix('\n')
if __name__=='__main__':
 for i,c in ids.items():
  if Path(i,'seed.txt').exists():
   raw=read(i,'seed.txt')
   print(i,c,len(raw.removesuffix('\n')),raw.strip())
