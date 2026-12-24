from setup import *
p=Path.cwd()
g,i=next((g,i) for g,row in enumerate(names,1) for i,n in enumerate(row) if p.name==n)
ship,reed,stone,leg=state(i,g)
menu=dict(ticket=f"Iva holds a confirmed ticket on {ship}.",berths=f"Reed Pier hosts {reed}. Stone Pier hosts {stone}.",map=f"Only footways, both directions, in minutes. Tower to arch 8. Arch to Reed 12. Arch to Stone {leg}.",hours="Watch ends at the tower at 06:10. Both ferries board through 06:30 inclusive.")
f=p/'ledger.json'
a=json.loads(f.read_text()) if f.exists() else []
if len(a)>=3:sys.exit('No gas remaining.')
k=sys.argv[1]
if k not in menu:sys.exit('Use ticket, berths, map or hours.')
a.append([k,menu[k]])
f.write_text(json.dumps(a,indent=2)+'\n')
print(menu[k],3-len(a),'gas left')
