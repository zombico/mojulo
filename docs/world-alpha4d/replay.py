"""Replay creative requests serially and compare with the original receipts."""
from desk import empty,apply,Path,json,require
src=Path(__file__).resolve().parent
record=json.loads((src/'session.json').read_text())
folder=Path('replay4d')
state=empty()
for batch in record['log']:
    apply(state,batch['request'],folder,workers=1)
    for field in ['charged','remaining']:
        require(state['log'][-1][field]==batch[field],field)
require(state['cache']==record['cache'],'pixel or input mismatch')
require(state['selected']==record['selected'],'selection mismatch')
require(state['plans']==record['plans'],'plan mismatch')
print('Matched',len(state['cache']),'render digests and',len(state['plans']),'plans')
