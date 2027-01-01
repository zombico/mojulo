"""Read the visible quote rows at historical, zero, middle and maximum bundle counts."""
import os, sys, re, json
from pathlib import Path
from playwright.sync_api import sync_playwright
from fixtures import TERMS

# Actual orders and bundles from each delivery.
ORDERS={6:(6900,3000),7:(6600,1500),8:(7200,2400),9:(6450,1350)}
def gains(m,count):
    n,_=ORDERS[m]
    minutes,fee,extra,wages=TERMS[m]
    ot=max(0,(8*n+24*count)-1300*60)
    def net(station,cover):
        return min(ot,count*minutes*station+60*extra*cover)*42/60-fee*station-wages*cover
    return [0,net(1,0),net(0,1),net(1,1)]

def inspect(page,file):
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_default_timeout(2500)
    page.goto(file.as_uri())
    arm=file.name[0]
    latest=int(file.name.split('-')[1])
    options=page.locator('#month option' if arm=='a' else '#period button')
    titles=options.all_text_contents()
    results={}
    if not titles:
        titles=[['June','July','August','September'][latest-6]]
    for i,title in enumerate(titles):
        month=next(j+6 for j,m in enumerate(['Jun','Jul','Aug','Sep']) if m in title)
        if options.count():
            if arm=='a':
                page.locator('#month').select_option(index=i)
            else:
                options.nth(i).click()
        slider=page.locator('input[type=range]').first
        if not slider.is_visible():
            page.get_by_text('Quote lab',exact=True).first.click()
        assert slider.is_visible()
        selector=('#opts' if arm=='a' else '#options')+' table tr'
        n,b=ORDERS[month]
        mismatches=[]
        for pos,x in enumerate([b,0,n//2,n]):
            if pos:
                slider.evaluate('(el,n)=>{el.value=n;el.dispatchEvent(new Event("input",{bubbles:true}))}',x)
            assert slider.input_value()==str(x),file
            cells=page.locator(selector).evaluate_all('(rs)=>rs.slice(-4).map(r=>r.cells[r.cells.length-1].innerText)')
            values=[float(re.sub('[^0-9.-]','',s.replace('−','-')) or 0) for s in cells]
            expected=gains(month,x)
            if len(values)!=4 or any(abs(p-q)>.51 for p,q in zip(values,expected)):
                mismatches.append([x,values,expected])
        results[month]=mismatches
    return dict(page=file.stem,netDifferences=results,errors=errors)

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        for file in sorted(Path(sys.argv[1]).resolve().glob((sys.argv[2] if len(sys.argv)>2 else '*')+'-normal.html')):
            page=browser.new_page(offline=True,viewport={'width':1360,'height':880},reduced_motion='reduce')
            try:
                print(json.dumps(inspect(page,file)),flush=True)
            finally:
                page.close()
        browser.close()
