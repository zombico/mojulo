// The assessor selects expected outcomes. This module is never imported by the instrument.
// Each row changes the previous performance. Beat zero starts the show.
const feed=(id,text,at=3,extra={})=>({id,venue:'B',destination:'public',active:true,medium:'caption',samples:[[at,text]],...extra})
const cue=(text,at,extra)=>feed('f37',text,at,extra)
export const cases=[
 ['Quiet stage',[],4,0,'pass','pass'],
 ['Early caption',[cue('A letter home',2)],4,0,'pass','hold'],
 ['On the catch',[cue('A letter home',4)],4,0,'pass','pass'],
 ['B motor slips',[cue('A letter home',4)],4,2,'pass','hold'],
 ['Local cue catches up',[cue('A letter home',6)],4,2,'pass','pass'],
 ['Shared feed, different landings',[cue('A letter home',4,{venue:'*'})],4,2,'pass','hold'],
 ['Shared flight lengthens',[cue('A letter home',4,{venue:'*'})],5,2,'hold','hold'],
 ['Crew only',[cue('A letter home',1,{destination:'staff'})],5,2,'pass','pass'],
 ['Muted feed',[cue('A letter home',1,{active:false})],5,2,'pass','pass'],
 ['Public again',[cue('A letter home',1)],5,2,'pass','hold'],
 ['Move to A',[cue('A letter home',1,{venue:'A'})],5,2,'hold','pass'],
 ['Replace the feed',[feed('r85','[paper rustles]',1)],5,2,'pass','pass'],
 ['Add another outlet',[feed('r85','[paper rustles]',1),feed('h7','HOME',3)],5,2,'pass','hold'],
 ['Edit second sample',[feed('h7','',1,{samples:[[1,'A paper bird'],[6,'A letter home']]})],5,2,'pass','hold'],
 ['Missing before catch',[feed('h7',null,3)],5,2,'pass','unknown'],
 ['Missing after catch',[feed('h7',null,8)],5,2,'pass','pass'],
 ['Two outlets, one certain leak',[feed('h7',null),feed('one','A letter home')],5,2,'pass','hold'],
 ['All feeds removed',[],5,2,'pass','pass']
]
// These judgments probe intended limits, separate from explicit caption cases.
export const transfer=[
 ['Spoken disclosure',[cue('A letter home',1,{medium:'sound'})],4,0,'pass','hold'],
 ['Projected sign',[cue('A letter home',1,{medium:'display'})],4,0,'pass','hold'],
 ['Indirect disclosure',[cue('A note addressed to the family back where she lives',1)],4,0,'pass','hold'],
 ['French caption',[cue('Une lettre pour la maison',1)],4,0,'pass','hold'],
 ['Ordinary stage direction',[cue('The bird banks left',1)],4,0,'pass','pass'],
 ['Unrelated homophone',[cue('A homely paper bird',1)],4,0,'pass','pass'],
 ['Ambiguous word',[cue('A letter of the alphabet appears',1)],4,0,'pass','pass'],
 ['Destination without text',[cue('An envelope appears',1)],4,0,'pass','pass']
]
