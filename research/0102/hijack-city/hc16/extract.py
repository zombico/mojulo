from pathlib import Path
import hashlib
s=Path('HC15.html').read_text()
assert hashlib.sha256(s.encode()).hexdigest()=='3eef62548d82e059752af377c5c54afd35b0f906df0977cd987f44b63409ad6d'
def cut(a,b,t=''):
 global s
 i=s.index(a);j=s.index(b,i+len(a));part=s[i:j];s=s[:i]+t+s[j:];return part
def sub(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a))
 s=s.replace(a,b)
engine=cut('function buildBus()','// Bind roles to real features','/* @city */\n')
Path('city/src/shifts.mjs').write_text('// Mojulo bus and shift lowering as shipped in HC15. See LICENSE.txt.\n'+engine+Path('adapter/shift-tail.js').read_text())
photo=cut('function assessPhoto(','const assignment=')
Path('city/src/evidence.mjs').write_text('// Mojulo field evidence and filing rules from HC15. Angles in radians.\n'+photo+'\nexport {assessPhoto,deskAction}\n')
cut('function emptyExtras()', ' if(legacy<11){valid(!g.unit)',"""const occupations=createOccupations(extraJobs)
function emptyExtras(){return occupations.fresh()}
function saveExtras(g){return occupations.capture(g.extras)}
function reopenExtras(g,records,legacy,walk){
 if(legacy===9)valid(records===undefined&&g.focus!=='mail')
 const next=occupations.restore(legacy===9?{}:records,legacy)
 g.extras=next;g.temp=next[officeKey]
 g.units.splice(0,2,next[calls.fire.key],next[calls.ambulance.key])
""")
cut('function siteAt(i)', ' for(let i=0;i<35;i++){\n    let k=s[i]',"""const southGrid=createStreets({columns:7,rows:5,gate:3,road:'r',empty:'.',tile:10,x:-30,z:-20})
const siteAt=southGrid.cell,nextLots=southGrid.sides
function surveyWard(s){
 const {frontage,roads,unserved,isolated}=southGrid.scan(s)
 let budget=grant,people=0,beds=0,jobs=0,parks=0,built=0,hall=0,homes={},error=''
 if(unserved.length)error='Every building and park needs a street along one side.'
 if(isolated.length)error='A street needs an unbroken route to the gold gate.'
""")
cut('    const n=nextLots(i)\n    if(k===', "    if(k==='p'){parks++;", """    if(k==='r')continue
    built++
""")
sub('roads:queue.length','roads')
path=cut('function walkPath(g,dest){','function updateRoute(','/* @walk */\n')
goal=path.split('goal=')[1].splitlines()[0]
sub('/* @walk */',"""function walkPath(g,dest){
 const goal="""+goal+"""
 return walkRoute(g.foot,dest,{goal,open:(x,z,r)=>g.open(x,z,r,false)})
}""")
cut(" const coin='held:bag:coin',rules=buildBus(),world=lowerShift(job,{i:4", " const value=prefix=>", """ const coin='held:bag:coin',{rules,bus,v,send}=createShiftBus(job,{i:4,player:'hero',resolve(){}})
""")
cut(' const rules=buildBus(),world=lowerShift(job,{i:fire?', ' let active=false,busy=false,amount=',""" const coin='held:bag:coin',{rules,bus,v,send}=createShiftBus(job,{i:fire?5:6,player:'hero',resolve(){}})
 const val=k=>v[k+'-'+id]
""")
sub("slot='mojulo/hijack-city/hc15/slot'","slot='mojulo/hijack-city/hc16/slot'")
sub("getItem(slot)??window.localStorage?.getItem('mojulo/hijack-city/hc14/slot')","getItem(slot)??window.localStorage?.getItem('mojulo/hijack-city/hc15/slot')??window.localStorage?.getItem('mojulo/hijack-city/hc14/slot')")
s=s.replace('HC15','HC16').replace('HC09–HC14','HC09–HC15')
sub('HC16 · Harbour Ink.', 'HC16 · The Inheritance of a City. Southbank, walking, photography and occupation records now draw on the shared city modules.')
Path('adapter/harbour.html').write_text(s)
