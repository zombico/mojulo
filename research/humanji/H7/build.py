from pathlib import Path as P
import json
a=P('../H3/base').read_text().replace('Three Ivas','The second wink').replace('03','07').replace('One commission, opened in three separate rooms.','One face, three causes, a single beat.').replace('</style>','''label{display:block;margin:12px 0}input{accent-color:#275751;width:18px;height:18px}fieldset{border:1px solid #c8c0b5}select{font:inherit;background:#fffaf0;color:inherit;padding:8px;width:100%}table{border-collapse:collapse;width:100%;font-size:16px}td,th{border-bottom:1px solid #cdc4b6;padding:8px;text-align:left}#timing{font:15px/2 system-ui;color:#22534e}</style>''')
a+=P('reader').read_text().replace('<h2>The second wink</h2>','<br>')+'<footer>'+json.load(open('results.json'))['fiction']['notice']+'</footer></main>'
code='\n'.join(x for f in ['space.mjs','hand.mjs','face.mjs','ui.js'] for x in P(f).read_text().splitlines() if not x.startswith('import ')).replace('export ','')
P('Humanji-07.html').write_text(a+'<script>\n'+code+'\n</script></html>')
