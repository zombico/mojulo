// Qualitative briefs and one authored reading per condition. No fitted traits.
export const cast=[
 ['Leila','She takes pride in being counted on. Asking someone to put down their own work makes her uncomfortable. She enjoys practical fixes, watches for uncredited labour, and has a second commitment tonight. She is tired.'],
 ['Noor','She likes to know exactly who owns a task. She considers a written arrangement a kindness. Once the terms are clear, she is quite at ease directing other people.'],
 ['Tess','She thinks work is best done in company. A favour is an opening for reciprocity. She is comfortable settling small imbalances another day.'],
 ['Ivo','He prizes an uninterrupted run of work and prefers handling things himself. He dislikes waiting on replies. He would rather report a limit early than make a doubtful commitment.']
]
// Every person occupies the same position in a separate hypothetical present.
export const sites=[
 ['Gate','The supper group confirms passage. The empty 710 mm cart is beside a narrow opening. The posted hours still disagree. Permission is settled. The exact width is unknown. A solo route takes the longer public way. A second person can meet the courier at the gate.','the trip fee','a supper volunteer'],
 ['Music room','A rehearsal slot is ending. One person can put all the folding stands away in two trips. Two can finish in one. The next booking has its own access.','the volunteer hour toward a room booking','the next player'],
 ['Courtyard','The common planters need water. One person can make two walks to the tap. A second person could fill the spare jug and take one walk.','the household’s turn on the watering rota','a neighbour'],
 ['Laundry','A borrowed machine has stopped. One person can take the household wash to a covered line upstairs. A second can make space on a line in this yard. No one is owed money.','recognition that the household promise is fulfilled','another member of the household']
]
export const actions={S:'Take the independent route',J:'Arrange the shared route',Q:'Clarify credit before committing',R:'Report the limit and release the task'}
export const conditions=Array.from({length:8},(_,i)=>({
 time:i&4?'tight':'open',helper:i&2?'offered':'busy',credit:i&1?'assured':'unclear'
}))
// Row order is open/busy/unclear, open/busy/assured, open/offered/unclear,
// open/offered/assured, then repeat with tight time. Columns are the four briefs.
export const trials=[
 ['SSJS','SSSS','QQJS','JJJS','QQJR','JJJR','QQJR','JJJJ'],
 ['SSSS','SSSS','QQJS','JJJS','RQJR','JJJR','QQJJ','JJJJ'],
 ['SSSS','SSSS','SQJS','JJJS','RQJR','RJJR','QQJJ','JJJJ'],
 ['SSSS','SSSS','JJJS','JJJS','RQJR','RJJR','JJJJ','JJJJ']
]
