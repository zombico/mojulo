from snap import *
from subprocess import run
with sync_playwright() as a:
 b=launch(a);p=load(b,1040,585)
 for i,(choice,angle,lens) in enumerate([(0,.16,1.014),(1,.365,1.062),(3,.215,1.046),(4,.39,1.036)]):
  snap(p,'cast'+str(i),f'pick({choice});elev={angle};zoom={lens}')
 b.close()
run(['montage',*['cast'+str(i)+'.jpg' for i in range(4)],'-background','#0b1116','-geometry','+2+2','-tile','2x2','-quality','95','Inheritance-of-Motion.jpg'],check=True)
