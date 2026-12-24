from pathlib import Path
import sys,json,re
sys.path.insert(0,str(Path('../gravity-16').resolve()))
from proof16 import params,render
ids=dict(zip('abcdefghi','KK MN NM MK NN KM NK KN MM'.split()))
def reading(k):
 return 'stop=0 shunt='+str(int(k!='K'))+' belt='+str(int(k!='N'))
def read(i,f):return json.loads(Path(i,f+'.json').read_text())
def frame(book,finish):
 d=dict(route='east',passage='near',shore='lone',beacon='off',relief='low',dog='off')|finish
 dog=d.pop('dog')
 assert dog=='off' or not book
 return params(dict(**d,welcome='person' if 'crew' in book else 'dog' if dog=='on' else 'empty'))
if __name__=='__main__':
 for i,k in ids.items():
  Path(i).mkdir(exist_ok=True)
  Path(i,'start.txt').write_text(reading(k[0]))
 render([('start.png',frame([],{}))])
