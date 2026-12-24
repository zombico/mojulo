from pathlib import Path
def seed(i):
 if i=='-':return ''
 if i=='*':return Path('harbour.txt').read_text()
 p=Path('w'+i)
 s=(p/'seed.txt').read_text()
 assert len(s.removesuffix('\n'))<=int((p/'limit.txt').read_text()),i
 return s
order='kb-fdaj*hlegci*'
if __name__=='__main__':
 for j,i in enumerate(order,1):
  p=Path('r%02d'%j);p.mkdir(exist_ok=True)
  (p/'seed.txt').write_text(seed(i))
