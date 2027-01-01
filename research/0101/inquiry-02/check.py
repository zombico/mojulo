"""Offline regression check for the two-close edition. Pass a built HTML path."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

def check(page, width):
    errors, requests = [], []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.on('request', lambda req: requests.append(req.url) if req.url.startswith('http') else None)
    page.goto(Path(sys.argv[1]).resolve().as_uri())
    page.evaluate('document.fonts.ready')
    find = page.locator
    page.set_default_timeout(2500)
    assert find('#period').input_value() == '6', errors
    for month, amount, head, focus, orders, total in [
        ('June', '$115,860', 'More sales', '820 hours', 6900, '+$10,080'),
        ('July', '$90,540', 'Credits cut', '$42,300', 6600, '−$5,040')
    ]:
        find('#period').select_option(label=month+' 2026')
        assert month in page.title() and head in find('h1').inner_text()
        assert focus in find('#focus').inner_text() and amount in find('#kpis').inner_text()
        assert month[:3] in find('#chart').text_content()
        assert 'undefined' not in find('#chart').inner_html()
        assert find('#trend').is_visible()
        find('.split .tabs button').last.click()
        assert find('#bridge').is_visible() and amount in find('#bridge').inner_text()
        find('.split .tabs button').first.click()
        find('button[onclick="showRecords()"]').first.click()
        assert find('#records').is_visible() and amount in find('#ledger').inner_text()
        assert find('#ledger th').last.inner_text().lower() == month[:3].lower()
        page.keyboard.press('Escape')
        assert not find('#records').is_visible()
        if not find('#sensitivity').is_visible():
            find('summary').first.click()
        assert find('#sensitivity').is_visible()
        if month == 'July':
            assert '+$39,450' in find('#sensitivity').inner_text()
            assert 'batches' in find('.questions h3').first.inner_text()
        else:
            assert 'July' not in find('body').inner_text().replace('July 2026','')
        net = find('#quotes tbody tr').last.locator('td').last
        assert net.inner_text() == total, net.inner_text()
        find('#mixbuttons button').last.click()
        if month == 'June':
            assert net.inner_text() == '−$5,376'
        for value in (0, 24.68, 50, 100):
            find('#slider').evaluate('(el,n)=>{el.value=n;el.dispatchEvent(new Event("input"))}',value)
            share = value / 100
            overtime = max(0, orders*(8+24*share)/60-1300)
            saving = min(overtime,240+orders*share/10)*42-12600
            actual = int(net.inner_text().replace('−','-').replace('$','').replace(',',''))
            assert abs(actual-saving) <= 0.501, (value, actual, saving)
        find('#mixbuttons button').first.click()
        assert net.inner_text() == total
        assert page.evaluate('document.documentElement.scrollWidth') <= width
        assert not errors and not requests, (errors,requests)
    print('Passed at',width,'px')

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for width in (1360,1000,390,320):
        page = browser.new_page(viewport=dict(width=width,height=900),offline=True,reduced_motion='reduce')
        check(page,width)
        page.close()
    browser.close()
