from pathlib import Path
import json
root=Path(__file__).resolve().parent
order='C2 D3 A1 B2 E1 C3 D1 A2 E3 C1 B3 D2 A3 E2 B1'.split()
s=dict(route='east',passage='near',shore='lone',welcome='empty',beacon='off',relief='low')
def hardware(cell):
 # stop lowered, shunt selected, belt coupled, float linkage, boat linkage
 return dict(zip(['stop','shunt','belt','floatPin','boatPin'],
  dict(A=[1,0,1,0,0],B=[0,1,1,0,0],C=[0,0,1,1,0],D=[0,1,0,0,0],E=[1,0,1,0,1])[cell[0]]))
def cards(cell):
 sensor=int(cell[1])+2
 h=hardware(cell)
 return dict(plan=f"""Instantaneous cutaway. Stationary pier frame. Clock 0. Lamp platform x=8 has three boards. Each occupant uses a board, sockets fixed. K is a full-width fish hamper at deck level, centre x=0, speed +1 unit/tick. M is a loose mooring loop at hand height, x=12, speed 0. Only the platform is in reach. The rower has both hands on the oar. The float and boat bow are each {sensor} units short of their own trip pads and approach at 1 unit/tick. Dimensions are local to the miniature, independent of framing. Hardware is below the picture's sightline.""",
 plate="""Service plate. Each tick advance the float and bow first. On pad contact the float sets the shunt to 1 through its pin and the bow sets the stop to 0 through its pin. A missing pin transmits nothing. Settings persist. Then advance K. At x=4 only on K's first entry, sample the settings once. Stop 1 latches K permanently. Otherwise shunt 1 takes K off the track into a side bay. Only this diversion engages the drive for M, and only with the belt fitted. A driven M moves −1 per tick starting the tick AFTER engagement. All other motion continues at the indicated velocity. No other interactions.""",
 register="Clock 0 fittings. One means set or fitted. Zero means clear or absent. "+json.dumps(h))
def write(p,v):p.write_text(json.dumps(v,sort_keys=True,ensure_ascii=False)+'\n')
if __name__=='__main__':
 for n in range(1,len(order)+1):
  d=root/f'{n:02}';d.mkdir(exist_ok=True)
  write(d/'sheet.json',s)
