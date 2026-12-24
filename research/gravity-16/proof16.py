import sys,os
from setup16 import base,lookup,Path,json
sys.path.insert(0,str(base.parent/'gravity-15'))
from proof import render
if Path('/tmp/chromium').exists():os.environ.setdefault('CHROMIUM','/tmp/chromium')
def params(w):
 east=w['route']=='east'
 def x(a):return a if east else 1200-a
 return dict(boatX=x(505 if w['passage']=='near' else 260),boatY=518,homeX=x(900),reach=170,drop=75,moonX=600,
             houses=3 if w['shore']=='village' else 0,escort='none' if w['welcome']=='empty' else w['welcome'],
             tower=x(135) if w['beacon']=='on' else 0,ridge=195 if w['relief']=='high' else 65,
             **{k:v for k,v in w.items() if k not in ['route','passage','shore','welcome','beacon','relief']})
if __name__=='__main__':
 s=lookup(Path.cwd().name)
 d=json.loads(Path('draft.json').read_text())
 assert len(d)<=4
 print('Initial',s,'Proof',s|d)
 render([('proof.png',params(s|d))])
