import json,pathlib
P=pathlib.Path
js='\n'.join(P(x+'.js').read_text() for x in ('art','film','game'))
s=P('index').read_text().replace('NOTICE',json.load(open('../M08/Iva.json'))['fiction']['notice']).replace('SCRIPT',js)
P('Humanji-02.html').write_text(s)
