import sys
colors=[bytes([244,174,80]),bytes([36,182,170]),bytes([185,143,255])]
for i,line in enumerate(open('states.txt')):
 s=line.strip()
 if i%168==0:old=s
 sys.stdout.buffer.write(b''.join(colors[0 if x>='3' else 1 if int(x)==int(y)%3 else 2] for x,y in zip(s,old)))
 old=s
