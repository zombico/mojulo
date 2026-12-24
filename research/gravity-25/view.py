from design import ids,Path
for i,c in sorted(ids.items(),key=lambda z:z[1]):
 p=Path(i,'seed.txt')
 if p.exists():
  s=p.read_text().removesuffix('\n')
  print(i,c,len(s),s)
