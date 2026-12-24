from pathlib import Path
import json
for i,j in zip('mnop','edij'):
 Path(i).mkdir(exist_ok=True)
 shot=json.loads(Path(j,'shift.json').read_text())['shot']
 Path(i,'book.txt').write_text('Dusk register\n'+Path(j,'packet.txt').read_text()+'\nMidnight scene\n'+shot+'\n')
