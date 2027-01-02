model=dict(initial=dict(load=5,fee=3,paper=2,packed=0,shipped=0,revenue=0,paperCost=0),
    next=dict(packed='load',shipped=['+','shipped','packed'],revenue=['*','shipped','fee'],paperCost=['*','shipped','paper']),
    steps=14,every=7)
def layer(name,x,color):
    return dict(id=name,marks=[dict(tool='fill',color=color,points=[[x,18],[x+22,18],[x+22,40],[x,40]])])
canvas=dict(w=160,h=96,finish=0,layers=[layer('beacon',40,'#ffaa00'),layer('tower',40,'#273c54'),layer('boat',116,'#038889')])
tasks=[
 ('run_experiment_sweep',dict(start=dict(model=model),observe=['packed','shipped','paperCost','revenue']),
  'Revise my saved dispatch simulation to finish at exactly 240 revenue. Change one constant. Keep shipped and paperCost unchanged at every step. Give me the new saved reference, the edit, final revenue, first step revenue differed and evidence for both protected outputs. Keep the original.'),
 ('design_game',dict(start=dict(rehearse=dict(study='painting',painting=canvas))),
  'Revise my saved painting to make at least 400 pixels of the hidden beacon layer visible. Move that layer only. Keep tower and boat visible pixel counts unchanged. Give me the new saved reference, movement, visible beacon pixels, both protected counts and how many changes fell outside the two affected crops. Keep the original.')]
