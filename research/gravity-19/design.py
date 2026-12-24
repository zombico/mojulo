from pathlib import Path
import json
root=Path(__file__).resolve().parent
order='A1 D2 E3 C2 B3 D1 E1 A3 B2 C3 A2 E2 B1 D3 C1'.split()
s=dict(route='east',passage='near',shore='lone',welcome='empty',beacon='off',relief='low')
def instruments(cell):
 g,i=cell
 center,length,speed=[(50,6,1),(32,8,2),(75,12,2)][int(i)-1]
 x=-1 if g in 'ABE' else 1
 v=1 if g in 'AC' else -1
 return center,center+x*length,center-x*length,v*speed,(-v if g=='E' else v)*speed
def cards(cell):
 center,k,m,v,u=instruments(cell)
 return dict(plan=f'''Miniature · cutaway, local coordinates. Service track under the pier, x increases shoreward. Lamp platform at x={center}, three boards across. Platform footprints: person one board, pair two, dog one. The lamp is mounted outside the boards. K is a sliding fish hamper, three boards across at deck level. M is a free mooring loop at hand height. The platform is the only reach point on the track. The rower has both hands on the oar. Track hardware is beneath the sightline of this print.''',
 gauge=f'''Instantaneous instrument sheet · model units. Pier frame fixed. Clock 0. K centre x={k}, dx per tick {v:+d}. M centre x={m}, dx per tick {u:+d}. Both drives latched at constant speed. Landing figures fixed in their selected sockets. Lamp steady, wind 0, water level 2. Coordinates are local to the pier regardless of camera or layout.''')
def write(p,v):p.write_text(json.dumps(v,sort_keys=True,ensure_ascii=False)+'\n')
if __name__=='__main__':
 for n in range(1,len(order)+1):
  d=root/f'{n:02}';d.mkdir(exist_ok=True)
  write(d/'sheet.json',s)
