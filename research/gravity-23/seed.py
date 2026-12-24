from pathlib import Path
import json
last=Path('../gravity-22')
pages=json.loads((last/'midnight.json').read_text())
assert pages['d']['pages']==['iva'] and pages['f']['pages']==[]
assert set(json.loads((last/'d/order.json').read_text())['marks'])=={'iva_pier','pennant_pier','scarf_rail'}
packet={
'A':"""Keeper page. Iva, blue coat, relief keeper assigned tonight. Her personal brass seal rests in this drawer. Tonight's west 17 and east 11, both signed Iva. She set the inlet pennant at the pier. Before the fisherman came into view she hung her saffron scarf on the cottage rail, their private signal for supper together.""",
'B':"""Tonight • assigned = Iva • drawer holds assigned keeper’s own brass seal • pair signed by assigned keeper = west 17, east 6 below west.""",
'C':"""Loose slip for tonight. West 17, east 11, both signed Iva. Her imprint is visible in the margin. No other contents.""",
'D':"""At dusk a saffron scarf hung on the cottage rail and a pennant flew over the pier. Both remain there. No other contents.""",
'E':"""Pier log • tonight's duty passes to the relief keeper at sunset through dawn.
Cottage rota • relief keeper tonight = Iva.
West float • tonight 17 signed by the relief keeper.
East float • tonight 11 signed by the same relief keeper.
Drawer • the relief keeper's own brass seal is here.
Boat notebook • when the scarf hangs outside the cottage the rower and its owner share supper. The rower saw it there at dusk.""",
'F':"""No contents survived."""}
order='DCFAEBBFAEDC'
for i,k in zip('abcdefghijkl',order):
 Path(i).mkdir(exist_ok=True)
 Path(i,'packet.txt').write_text(packet[k]+'\n')
