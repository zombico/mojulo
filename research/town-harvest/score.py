from score_helpers import *
plan=json.load(open("plan.json"))
pack={}
for k,row in sorted(plan['plans'].items()):
 ims={order:render(k,order,960,12) for order in dict.fromkeys(['22222','11111',row['order'],'00000'])}
 ref=ims['22222']
 row.update(uniform=mse(ims['11111'],ref),adaptive=mse(ims[row['order']],ref),base=mse(ims['00000'],ref))
 print(k,row['order'],round(row['uniform'],3),round(row['adaptive'],3),flush=True)
 pack[k]={name:packed(im) for name,im in ims.items()}
 for f in Path('work').glob(k+'-*-960-12.ppm'):f.unlink()
Path('results.json').write_text(json.dumps(plan,indent=1))
Path('work/frames.json').write_text(json.dumps(pack))
