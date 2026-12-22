const cuts=[
[0,'A familiar room','Hold the wide. Let her walk into the light. Keep the goggles on the left edge.'],
[192,'Same photograph','Cut in on the two badges. Hold the face still while the gold stripe enters the composition.'],
[336,'The new weight','Follow the keys down. The wrist releases before the metal settles.'],
[456,'Second pass','Six steps, in two phrases. Animate on twos. Leave a beat between them for the look in the glass.'],
[720,'The first week','Match the seven columns. Bring the shift up under the calendar, stopping just short of contact.'],
[912,'Saturday','Remove the first swimmer. Pass over Thursday without setting it down. The hand goes back.'],
[1152,'One step','Cut on the heel. Catch the ring on the first downswing and take the high frequencies out of the room.'],
[1344,'One length','Track the fingertip. Stop at the rim, then let the hand settle independently.'],
[1656,'At the wall','Hold. The only movement is the finger easing off the enamel.'],
[1800,'Push off','Change direction on a single frame. Release the keys offscreen. Let the glide finish without a cut.']]
function bound(a,b,d){return Math.max(b,Math.min(d,a))}
function ease(f,a,b){let u=bound((f-a)/(b-a),0,1);return u*u*(3-2*u)}
function finger(x,y,ang=0){at(x,y,ang);l('#9a4d39',32,1,5,0,100,15,163);l(light,27,0,2,0,95,14,163);e(0,7,9,13,'#ffdfa7');l(skin,2,-8,47,8,46);p(skin,-14,106,50,80,97,122,108,300,-21,300);l(light,21,28,119,34,87,67,117);end()}
function shot(f,still=false){
r(0,0,1000,600,'#162434');let u=init(),j=cuts.findLastIndex(a=>a[0]<=f),t=f/24
u.keys=f>=336;u.post=f>=962;u.m=f<912?1:f<1800?-.8:.24
u.hold=f>=1195&&f<1810
if(j===0){u.x=162+169*ease(f,20,172);u.walk=f>20&&f<172?1:0;u.phase=t*4;room(u,t)}
if(j===1){at(-65,-61,0,1.31);box(u);end()}
if(j===2){r(0,0,1000,600,'#583843');at(0,0);iva(461,997,5,1,0,0,true,1,false,t);end();if(!still)finger(540+ease(f,347,420)*650,321,.6)}
if(j===3||j===6){let h=f-cuts[j][0];u.phase=h*pi/32;u.walk=j===3?(h<92||h>133&&h<223?.78:0):(h<45?.9:0)
at((j===3?135*cos(h*pi/112):80-150*ease(h,0,53)),0);reflection(u,t);end()}
if(j===4||j===5)r(0,0,1000,600,grad(0,0,600,'#ffefcf','#c6aba1'))
if(j===4&&still){at(0,-122,0,1.37);calendar(u,true);strip(100,208);finger(557,250,-.6);end()}else if(j===4){at(-35,-39,0,1.11);calendar(u,true);strip(100,487-56*ease(f,750,847));finger(142+400*ease(f,741,806),495-56*ease(f,750,847)-248*ease(f,847,911),-.26);end()}
if(j===5){at(-189,-76,0,1.23);let a=u.sw[0];a.x=540-160*ease(f,918,998)+382*ease(f,1047,1141);a.y=179-55*ease(f,918,960)+81*ease(f,1000,1100);calendar(u,true);if(!u.post)strip(100,431);finger(a.x-18,a.y+4,.18);end()}
if(j>=7){let x=762+154*ease(f,1344,1583)-777*ease(f,1801,1967),y=205+243*ease(f,1344,1545)
u.sw[0]={x,y,d:f>1800?-1:1};let z=1+.54*ease(f,1350,1610)-.54*ease(f,1800,1959);at(1000*(1-z),600*(1-z),0,z);calendar(u)
finger(x-7+13*ease(f,1656,1799),y+4+156*ease(f,1818,1901),.38);end()}
return j}
function manga(){
r(0,0,1000,1340,'#fff')
function panel(x,y,w,h,f,a,b,z,word=''){
c.save();c.beginPath();c.rect(x,y,w,h);c.clip();r(x,y,w,h,ink)
at(x-a*z,y-b*z,0,z);shot(f,true);end()
if(word){at(x+w*.78,y+h*.76,-.15);txt(word,2,3,29,ink);txt(word,0,0,29,'#fff');end()}
c.restore();c.lineWidth=4;c.strokeStyle='#111';c.strokeRect(x,y,w,h)}
panel(538,12,450,333,249,13,10,.503)
panel(12,12,508,333,531,160,10,.73,'CHNK')
panel(12,362,976,337,909,79,28,1.01)
panel(507,715,481,352,1029,129,40,.87)
panel(12,715,478,352,1234,120,203,.89,'tk')
panel(12,1085,976,241,1880,36,352,1.04,'chink')
for(let j=0;j<4;j++)l('#383947',1,625+j*13,1173+j*7,914-j*11,1173+j*7)
}
