from pathlib import Path
from string import ascii_lowercase
plan='C2 A0 D3 B1 B3 D1 A2 C0 D0 B2 C1 A3 A1 C3 B0 D2'.split()
ids=dict(zip(ascii_lowercase,plan))
intro="""Bellwater just before midnight. Tomorrow is the first day of winter. Ren and his friend Iva have finished supper by the pier. Her saffron scarf hangs outside the cottage. The blue skiff Wren rocks under the lamp."""
def blocks(k):
 ship='Lark' if k in 'AB' else 'Tern'
 reed,stone=('Lark','Tern') if k in 'AC' else ('Tern','Lark')
 return [
 """Keeper's book. Iva signs the dawn watch in person at the tower. Her continuous shift there runs from 05:40 through the handover ending at 06:10. Tonight's signed soundings are west 17 and east 11. Her brass seal is in the drawer.""",
 f"""Station letter. Iva is due to travel to North Station tomorrow on the {ship}. Ren knows her itinerary and has packed a loaf in her blue bag. Her fare is paid and her seat confirmed.""",
 """Village map. The tower opens onto a lane to the arch, a walk of eight minutes. Paths from the arch take twelve minutes to Reed Pier and fourteen to Stone Pier. These are the only routes. Everyone travels on foot at the stated times. The old net loft overlooks the arch.""",
 f"""Harbour slate for tomorrow. Reed Pier hosts the {reed}. Stone Pier hosts the {stone}. Both sailings use the same clock as the tower. Each accepts passengers at its own pier through 06:30 inclusive and casts off at 06:35. Both crews have signed in."""
 ]
end="""The baker has received Ren's three silver fish. Sol fitted a fresh steering pin to each ferry. The dog Pip sleeps at the foot of the stove."""
def source(k,n):
 b=blocks(k)
 return '\n\n'.join([intro]+b[n:]+b[:n]+[end])+'\n'
if __name__=='__main__':
 assert len(set(plan))==16
 Path('writer.md').write_bytes(Path('../gravity-25/writer.md').read_bytes())
 for i,(k,n) in ids.items():
  p=Path(i);p.mkdir(exist_ok=True)
  (p/'harbour.txt').write_text(source(k,int(n)))
  (p/'limit.txt').write_text('80')
