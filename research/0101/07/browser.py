"""Verify the standalone export through its controls with Chromium offline."""
import hashlib, json, os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

base = Path(sys.argv[1]).resolve()
page = base / 'The-Virtual-Cosmos-Cube.html'
report = json.loads((base / 'results.json').read_text())
assert hashlib.sha256(page.read_bytes()).hexdigest() == report['htmlSha256']
issues, paths = [], []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('MOJULO_CHROMIUM'))
    tab = browser.new_page(offline=True, viewport={'width': 1180, 'height': 800})
    tab.on('pageerror', lambda e: issues.append(str(e)))
    tab.on('request', lambda r: issues.append(r.url) if r.url != page.as_uri() else None)
    tab.goto(page.as_uri())
    tab.set_default_timeout(3000)
    for i, plan in enumerate(report['replays']):
        tab.locator('nav button').nth(i).click()
        tab.click('#inspect')
        assert tab.locator('dialog').is_visible()
        assert tab.locator('#facets div').count() == 6
        assert tab.locator('#facets span').count() == len(report['assembly']['shared'])
        tab.click('#close')
        tab.click('#sample')
        assert tab.evaluate('s.status') == 'broken'
        tab.click('#undo')
        assert tab.evaluate('s.status') == 'open'
        for ending, case in plan['outcomes'].items():
            tab.click('#reset')
            before = tab.locator('#art').screenshot()
            for bit in case['path']:
                tab.keyboard.press('a' if bit == '1' else 's')
            assert tab.evaluate('s.status') == ending
            assert tab.evaluate('s.tick') == len(case['path'])
            assert tab.locator('#one').is_disabled() and tab.inner_text('#message')
            assert tab.locator('.steps .hot').count() == case['stimuli'].count('1')
            if ending in ['won', 'broken']:
                assert before != tab.locator('#art').screenshot()
            paths.append([i, ending])
        tab.click('#reset')
    tab.set_viewport_size({'width': 390, 'height': 850})
    for i in range(3):
        tab.locator('nav button').nth(i).click()
        assert tab.evaluate('document.documentElement.scrollWidth<=innerWidth')
        tab.click('#one')
        tab.click('#zero')
        assert tab.evaluate('s.tick') == 2
    browser.close()
assert not issues, issues
print(json.dumps({'paths': paths, 'unexpectedRequestsOrErrors': issues, 'mobile': 3}))
