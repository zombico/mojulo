from pathlib import Path
cases=dict(zip('abcdefghijkl','FCBADEDBEAFC'))
lines=[
('The loop is running toward the pier.','The loop is coiled aboard.'),
('The inlet markers are submerged and the rower is waiting for the code.','The inlet markers are clear and the rower has already chosen his inlet.'),
('The two are sharing supper tonight.','They have separate supper plans tonight.'),
('The midnight tide desk opens under Iva’s signature.','The tide desk is closed for the remainder of this episode.')]
for i,c in cases.items():
 Path(i).mkdir(exist_ok=True)
 Path(i,'report.txt').write_text('\n'.join(x[int(j<ord(c)-65 if c!='F' else j!=1)] for j,x in enumerate(lines))+'\n')
