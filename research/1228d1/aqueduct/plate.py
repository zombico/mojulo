from snap import *
from subprocess import run
with sync_playwright() as a:
 b=launch(a);p=load(b,1050,610)
 for i,script in enumerate(['t=1.21','t=1.86','t=2.29','choose(["shore"]);camera(1);t=1.55']):
  snap(p,'shot'+str(i),script)
 b.close()
run(['montage',*['shot'+str(i)+'.jpg' for i in range(4)],'-background','#0c181c','-tile','2x2','-geometry','+2+2','-quality','95','Hanging-Aqueduct.jpg'],check=True)
