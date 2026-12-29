const spaces=['APHELION','KOTO  /  TEA','FREIGHT','HELIX'],zoneNames=['SERVICE DECK','SHOP  /  04','LOADING BAY','CLEAN ROOM']
let gate=1,pose=0,space=0,view=0,on=true,method=2,az=0,el=0
let hull,leaf,actor,stop,proxy,source,tint
const blue=0x56e6ff,yellow=0xf7a230
function lettering(){
 let g=canvas(2048,2048)
 for(let i=0;i<16;i++){
 g.save();g.translate((i%2)*1024,floor(i/2)*256)
 let text=(s,x,y,f,c='#efefe6',w=986)=>{g.fillStyle=c;g.font='bold '+f+'px sans-serif';g.fillText(s,x,y,w)}
 g.fillStyle=i==4?'#c47a23':'#13222b';g.fillRect(0,0,1024,256)
 if(i===0){
 text(spaces[space],22,159,151,'#ffffff',779);text('07',826,154,123,'#ffc16a',176)
 text('S E C T O R   0 4     /     '+zoneNames[space],31,226,36,'#bbd4db')
 }else if(i===1){
 for(let j=0;j<10;j++){g.fillStyle=j%2?'#ffb342':'#131f26';g.beginPath();g.moveTo(j*114-132,0);g.lineTo(j*114-18,0);g.lineTo(j*114+111,256);g.lineTo(j*114-3,256);g.fill()}
 }else if(i===2||i===3){
 text(i===2?'POWER  /  A':'SEAL   /   07',25,57,46,'#9de4ec');text('    92.6      °C',535,59,45)
 for(let j=0;j<86;j++){g.fillStyle=j%7?'#70ddf5':'#efa461';g.fillRect(27+j*7,218,5,-(22+rand()*96))}
 for(let j=0;j<6;j++){g.fillStyle='#eef6ff';g.fillRect(665,79+j*26,rand()*309,9)}
 }else if(i===4){text('CAUTION',48,133,118,'#181919');text('KEEP   CLEAR    /    AUTOMATIC',51,207,43,'#181919')}
 else if(i===5){text('07',47,215,272);text('BAY',568,196,120,'#ffa74a')}
 else if(i===6){text('REN   /   14',30,194,164)}
 else if(i===7){text('↗   '+zoneNames[space],23,162,102);text('ACCESS   +   04          PERSONNEL',38,220,34,'#eca651')}
 else{g.fillStyle='#e9dfca';g.fillRect(0,0,1024,256);text('AP–907   •   CARGO',34,119,84,'#15242a');for(let j=0;j<140;j++){g.fillStyle='#121e22';g.fillRect(51+j*6,146,rand()*6,82)}}
 g.restore()}
 upload(atlas,g.canvas)
}
function sign(x,y,z,w,h,index,k=6){screen([x,y,z],[w,0,0],[0,0,h],index,k)}
function caseBox(x,y,z,w=1){
 let d=.77*w,h=.64*w
 bevel(x,y,z+h/2,w,d,h,space===2?0xb67239:0x526675,4,.047)
 bevel(x,y,z+h*.51,w+.012,d+.013,h*.56,mid)
 for(let j of [-1,1]){
 bevel(x+j*w*.365,y,z+h*.5,.097,d+.036,h+.024,ink)
 box(x+j*w*.365,y-d*.5-.029,z+h*.72,.078,.034,.084,steel)}
 bevel(x,y,z+h*.89,w+.035,d+.04,.085,ink)
 sign(x,y-d*.5-.018,z+h*.49,w*.383,w*.132,8,9)
}
function bay(){
 seed=27;verts=[];room=0;solid=[];lettering()
 source=[[.48,1.83,2.32],[-.14,2.07,2.26],[.68,2.31,2.48],[.16,1.92,2.17]][space]
 tint=[[1,.358,.087],[1,.455,.146],[1,.304,.064],[1,.545,.236]][space]
 let skin=[0x7f959f,0x775246,0x7c8889,0xc9d7da][space],stripe=[ochre,0xb94325,yellow,0x369f99][space]
 // The corridor and receiving room share one plane and one fixed aperture.
 face([-9,-9,0],[9,-9,0],[9,7,0],[-9,7,0],steel,1)
 box(0,0,4.31,18,16,.2,ink,0)
 box(0,5.7,2,18,.22,5,skin,0)
 for(let s of [-1,1]){
 box(s*4.534,.08,-1.0,6.88,.2,2.0,ink)
 box(s*4.534,.18,2.1,6.88,.28,4.2,skin,0)
 for(let j=0;j<7;j++){
 let x=s*(1.91+1.24*j)
 bevel(x,-.034,1.97,1.182,.163,3.94,j%3?skin:steel,0)
 bevel(x,-.133,1.44,1.04,.057,2.3,space===1?0x70462b:mid)
 for(let d of [-1,1])box(x+d*.465,-.175,1.41,.024,.041,2.14,steel)
 for(let k=0;k<8;k++)box(x,-.18,.47+.056*k,.761,.044,.026,ink)
 box(x,-.17,1.06,1.02,.041,.071,stripe)
 if(j%2){bevel(x,-.167,2.28,.776,.09,.305,ink);box(x,-.22,2.29,.563,.04,.047,ice,2)}
 for(let k=0;k<3;k++)line([x-.62,-.17-.079*k,3.575],[x+.62,-.17-.079*k,3.575],.039, k==1?stripe:steel)
 if(j>0){
 let xx=x-.608*s
 bevel(xx,-.193,2,.166,.209,4,ink)
 if(j%2==0){box(xx,-.31,2.24,.038,.05,1.14,ice,2)}
 }
 }
 for(let j=0;j<5;j++){let y=-.67-j*.83
 line([-8,y,3.69],[8,y,3.69],.088,j===2?stripe:steel,4,10)}
 bevel(s*1.222,-.126,1.373,.302,.531,2.788,ink,4,.059)
 bevel(s*1.226,-.376,1.4,.191,.086,2.48,steel)
 for(let z of [.2,1.1,2.4,2.683])bevel(s*1.235,-.197,z,.34,.54,.144,mid)
 box(s*1.152,-.421,1.72,.028,.016,1.086,ice,2)
 for(let z of [.47,2.38])sign(s*1.235,-.47,z,.292,.071,1,9)
 beam([s*1.18,-.33,2.31],[s*.782,-.33,2.757],.157,.171,mid)
 for(let j=0;j<2;j++)line([s*(1.413+.075*j),-.271,.12],[s*(1.413+.075*j),-.271,3.15],.026,j?stripe:steel)
 box(s*4,-.41,.085,5.65,.176,.17,ink)
 for(let q=0;q<4;q++)box(s*(1.66+.703*q),-.527,.093,.501,.05,.044,ice,2)
 }
 box(0,.18,3.53,2.21,.28,1.74,skin,0)
 bevel(0,-.14,2.84,2.95,.493,.36,ink)
 bevel(0,-.095,3.145,2.246,.264,.552,black)
 sign(0,-.241,3.153,2.06,.482,0)
 sign(0,-.403,2.813,1.51,.062,1,9)
 box(0,-.375,2.707,1.1,.063,.042,ice,2)
 for(let y of [-.386,.265,-2.676,-4.92]){
 box(0,y,.006,13,.056,.012,ink)
 for(let j=-7;j<=7;j++)box(j*.712,y,.014,.396,.013,.012,steel)}
 for(let i=0;i<2;i++){
 let s=i?1:-1;box(1.522*s,-1.411,.004,.047,2.02,.006,stripe)
 sign(s*1.942,-.208,2.155,.65,.181,i?4:7,9)
 }
 bevel(1.728,-.295,1.419,.29,.211,.56,black)
 sign(1.73,-.409,1.54,.243,.123,3)
 for(let i=0;i<6;i++)box(1.627+i*.04,-.416,1.37,.022,.022,.025,steel)
 // A blue navigation marker is symbolic, so cannot tint the corridor.
 box(1.728,-.415,1.239,.057,.022,.038,blue,14)
 sign(-2.014,-.182,1.942,.664,.216,5,9)
 if(space===0||space===2){
 caseBox(-2.29,-.838,.012,1.17);caseBox(-2.36,-.82,.79,.874)
 caseBox(-3.54,-1.03,.012);caseBox(2.8,-.85,.012,1.28)
 cable([-3.37,-.281,3.378],[-1.46,-.182,3.378],.475,.024,ink)
 cable([-3.29,-.267,3.377],[-1.39,-.283,3.326],.642,.021,black)
 }
 for(let j=-3;j<=3;j++){
 let x=j*1.326
 bevel(x,5.32,2.1,1.244,.32,4.2,space===1?0x854d29:mid)
 for(let l=0;l<4;l++){
 let z=.45+l*.83
 box(x,4.866,z,1.326,.82,.074,ink)
 if(space==1){
 for(let k=-2;k<=2;k++){drum(x+.207*k,4.69,z+.05,.089,.24,0xc3a683);drum(x+.207*k,4.69,z+.29,.095,.038,ink)}}
 else if(space==3){drum(x,4.79,z+.05,.32,.58,0x74b0bb);drum(x,4.79,z+.57,.33,.027,ice,2)}
 else caseBox(x,4.839,z+.059,.838)
 }
 }
 for(let j of [-1,1]){
 for(let k=0;k<3;k++)line([j*(1.77+.186*k),.22,3.21],[j*(1.77+.186*k),5.57,3.21],.07,k==1?stripe:metallic())
 for(let k=0;k<5;k++)line([j*(1.65+.21*k),3.64,0],[j*(1.65+.21*k),3.64,3.4],.061,steel)
 box(j*1.55,3.5,2.4,.127,.115,2.72,ink)
 box(j*1.55,3.426,2.4,.061,.042,1.6,pale,8)
 }
 if(space==1){
 for(let x of [-2.7,2.88])for(let i=0;i<5;i++)bevel(x+i*.12,-.29,1.72,.064,.178,3.38,0xbf8951)
 for(let x of [-2.47,2.55]){
 drum(x,-.83,.01,.331,.14,ink);drum(x,-.83,.15,.264,.533,0xb98555,4,.414)
 line([x,-.83,.68],[x,-.83,1.95],.052,0x715136)
 for(let i=0;i<32;i++){let h=.904+rand(),a=i*2.4
 line([x,-.83,h],[x+.37*cos(a),-.83+.29*sin(a),h+.42],.094,0x577a4a,4,7,.001)}
 }}
 if(space===2)for(let x of [-3.64,3.64])for(let k=0;k<4;k++){box(x,-1.07,.13+k*.934,1.67,1.331,.11,ochre);caseBox(x,-1.07,.21+k*.934,1.21)}
 if(space===3)for(let x of [-2.95,2.94]){
 drum(x,-1.06,.01,.62,.282,ink);drum(x,-1.06,.29,.513,1.84,0x95bbc3)
 for(let z of [.31,1.86,2.114])drum(x,-1.06,z,.548,.057,mid)
 for(let j of [-1,1])box(x+j*.325,-1.47,1.206,.023,.047,1.521,ice,2)
 }
 // Lens and cage are drawn only in the camera passes.
 hull=verts.length/13
 let [x,y,z]=source
 bevel(x,y,z+.106,1.03,.26,.131,ink)
 line([x-.418,y,z],[x+.418,y,z],.067,0xffbc52,8,16)
 for(let i of [-1,1])line([x+i*.316,y,z+.12],[x+i*.316,y,4.22],.021,mid)
 leaf=verts.length/13
 // Seal the space directly under the moving panel for the reflected view.
 box(0,.016,-.999,2.219,.045,2.00,ink)
 bevel(0,-.022,1.33,2.219,.122,2.67,steel,4,.056)
 bevel(0,-.092,1.38,2.009,.052,2.14,mid)
 for(let j of [-1,1]){
 bevel(j*.493,-.127,1.41,.923,.054,1.946,skin)
 for(let z of [.17,2.57])bevel(j*.54,-.126,z,.968,.104,.137,ink)
 box(j*.903,-.173,1.58,.04,.044,1.088,stripe)
 for(let i=0;i<6;i++)box(j*.509,-.166,.56+i*.049,.53,.022,.023,ink)
 }
 sign(0,-.173,1.602,.96,.287,5,9);sign(0,-.177,1.22,.563,.161,4,9)
 proxy=verts.length/13
 face([-1.101,.039,.002],[1.101,.039,.002],[1.101,.039,2.665],[-1.101,.039,2.665],ink)
 stop=verts.length/13
 // Recess the retracted door behind the left and right wall plates by clipping.
 const data=new Float32Array(verts)
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);verts=null
 invalidate()
}
function metallic(){return 0x616978}
