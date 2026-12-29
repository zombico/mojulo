from snap import *
from subprocess import run
with sync_playwright() as a:
 b=launch(a);p=load(b,896,504)
 for i,(t,v) in enumerate([(4.5,0),(4.5,1),(6.5,0),(6.5,1)]):
  f='case'+str(i)
  snap(p,f,f'camera(5);t={t};budget=2;vents={v}')
  value=p.evaluate('airflow.transmission*100')
  run(['convert',f+'.jpg','-background','#08151b','-gravity','south','-splice','0x68','-fill','#ffcd92','-font','DejaVu-Sans-Mono','-pointsize','21','-gravity','southwest','-annotate','+24+22',f'{t:.1f} s   /   '+('EAST OPEN' if v else 'SEALED'),'-gravity','southeast','-fill','#93e1db','-annotate','+24+22',f'{value:.1f}% skylight transmitted',f+'.png'],check=True)
 b.close()
run(['montage',*['case%d.png'%i for i in range(4)],'-tile','2x2','-geometry','+3+3','-background','#031017','-quality','94','Breathing-Vault.jpg'],check=True)
