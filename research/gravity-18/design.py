from pathlib import Path
import json
root=Path(__file__).resolve().parent
order='C3 A1 B4 D2 B1 C4 D3 A2 D4 B2 A3 C1 A4 C2 B3 D1'.split()
s=dict(route='east',passage='near',shore='lone',welcome='empty',beacon='off',relief='low')
history=[
'From the island diary. On the last eleven returns he had the landing to himself. After a long day of voices at the market, those last few silent strokes were the part he treasured most.',
'From the island diary. On the last eleven returns his sister met him at the pier lamp. Her little salute from that spot was how he knew the day’s work was over.']
future=[
'For the next beat of this miniature, a freight cradle comes off the bow onto the lamp platform. Its footprint spans all three available boards. The positions in this plate hold until the cradle touches down.',
'For the next beat of this miniature, the incoming boat glides past the lamp platform. The line drops out of reach of the rower. It can be caught only by a human hand on that platform. The positions in this plate hold until the line drops.']
neutral=['Current inventory. The lamp on the landing has a brass cap and six panes. Its glass is clear. The short rail runs down from the cottage to the lamp platform.','Current survey. The lamp platform is three boards wide at the water end of the pier. The cottage is on the same shore. The boat carries a lantern beside the stern.']
def cards(cell):
 g,i=cell
 j=int(i)-1
 return dict(ledger=history[j//2] if g in 'BD' else neutral[0],tide=future[j%2] if g in 'CD' else neutral[1])
def write(p,v):p.write_text(json.dumps(v,sort_keys=True,ensure_ascii=False)+'\n')
if __name__=='__main__':
 for n in range(1,17):
  d=root/f'{n:02}';d.mkdir(exist_ok=True)
  write(d/'sheet.json',s)
