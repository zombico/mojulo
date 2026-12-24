from pathlib import Path
import string
base=Path('../gravity-24')
intro="""Bellwater, the last hour before midnight. Ren the fisherman has rowed home through indigo mist. He and his friend Iva have just finished supper at the cottage by the pier."""
def blocks(k):
 return [
 """Iva wore her blue coat to supper. Her saffron scarf on the rail is their private sign for a shared meal. """+dict(A="Iva leaves for the north station tomorrow. Ren knows she's going.",B="Iva is staying in Bellwater tomorrow. Ren believes she's leaving for the north station.",C="Iva leaves for the north station tomorrow. Ren knows she's going.").get(k,"Iva is staying in Bellwater tomorrow. Ren knows she's staying."),
 """Sol pilots the night ferry, steering by the white cut in the cliffs. Tomorrow's only route north is the morning ferry. The spare key is in the blue jar. """+("The ferry's steering pin snapped. With no replacement on board, it cannot sail." if k=='C' else "The ferry's steering pin snapped. Sol fitted the spare, and the ferry can sail."),
 """Iva is tonight's relief keeper. Her brass seal lies in the desk drawer. The borrowed tide clock with the chipped rim went back at first bell. """+("Iva signed west 17 and east 14. Tonight's floats recorded west 17 and east 11." if k=='D' else "Iva signed west 17 and east 11. Tonight's floats recorded west 17 and east 11."),
 """Ren's skiff Wren is tied under the lamp. He mended the lamp's shutter with green twine from the loft where Pip sleeps. """+("Ren promised the baker three silver fish by dawn. All three are still in his skiff." if k=='E' else "Ren promised the baker three silver fish by dawn. All three are now with the baker.")
 ]
# Same four rotations per condition, assignments interleaved
plan="D2 A0 E3 C1 F2 B0 E0 B3 D1 F0 C2 A3 B1 F3 A2 E1 C0 D3 F1 C3 E2 D0 B2 A1".split()
ids=dict(zip(string.ascii_lowercase,plan))
if __name__=='__main__':
 assert len(set(plan))==24
 Path('writer.md').write_bytes((base/'writer.md').read_bytes())
 for i,(k,j) in ids.items():
  p=Path(i);p.mkdir(exist_ok=True)
  b=blocks(k);n=int(j)
  (p/'harbour.txt').write_text('\n\n'.join([intro]+b[n:]+b[:n])+'\n')
  (p/'limit.txt').write_text('80')
