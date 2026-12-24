from setup import *
def folder(i,g):return root/('r%02d'%((g*4+i)*7%20+1))
if __name__=='__main__':
 for g in map(int,sys.argv[1:]):
  for i in range(4):
   p=folder(i,g);p.mkdir(exist_ok=True)
   (p/'seed.txt').write_text(get(i,g))
   print(p.name,i,g)
