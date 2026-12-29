"""Optional offline browser checks. Pass the built HTML path and a Chromium executable."""
import sys, subprocess, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=sys.argv[2])
 a=b.new_page(viewport={'width':1330,'height':960})
 a.context.set_offline(True)
 a.set_default_timeout(3000)
 errors=[]
 a.on('pageerror',lambda e:errors.append(str(e)))
 a.goto(Path(sys.argv[1]).resolve().as_uri())
 assert a.text_content('#value')=='24 or 144 L',errors
 a.click('#ends')
 assert a.text_content('#value')=='7 alternatives'
 a.click('#all');a.click('#reveal');a.click('#twin')
 assert '144 L' in a.text_content('#legend')
 with a.expect_download() as dl: a.click('#download')
 data=json.load(open(dl.value.path()))
 assert data['watch']==22 and len(data['result']['answers'])==2
 a.set_viewport_size({'width':375,'height':830})
 a.click('#twin');a.click('#reset')
 a.select_option('#setting','1')
 assert '−96.03' in a.text_content('#value')
 a.click('#borrow')
 assert '23.97 or 143.97' in a.text_content('#value')
 a.click('#borrow')
 assert '−96.03' in a.text_content('#value')
 print(a.evaluate('''()=>{
 const el=id=>document.getElementById(id)
 const sel=(id,i)=>{el(id).selectedIndex=i;el(id).onchange({target:el(id)})}
 let trials=0, settings=0
 const check=()=>{
 if(document.documentElement.scrollWidth>375||el('graph').innerHTML.includes('NaN')||!el('value').textContent)throw Error('invalid '+[el('choose').value,el('setting').value,document.documentElement.scrollWidth])
 }
 for(const [i,nav] of [...document.querySelectorAll('nav button')].entries()){
 nav.click()
 for(let j=0;j<el('choose').options.length;j++){
 sel('choose',j)
 for(let h=0;h<el('setting').options.length;h++){
 sel('setting',h)
 check()
 el('reveal').click()
 check()
 if(i===0){
 for(let n=2;n<=Number(el('gas').max);n++){
 el('gas').value=n;el('gas').oninput();check();trials++
 }
 }else{
 settings++
 el('a').value=el('a').max;el('a').oninput();check()
 el('b').value=1;el('b').oninput();check()
 el('reset').click()
 }
 }
 }
 }
 return {trials,settings}
 }'''))
 assert not errors,errors
 a.click('nav button:nth-child(4)')
 assert '1200' in a.text_content('#value')
 with a.expect_download() as dl: a.click('#download')
 with tempfile.TemporaryDirectory() as tmp:
  out=Path(tmp)/'balance.json'
  dl.value.save_as(out)
  cmd=Path(__file__).resolve().parent/'../rulers/rulers.mjs'
  checked=subprocess.check_output(['node',cmd,'replay',out])
  assert json.loads(checked)==json.loads(out.read_text())
 b.close()
