"""Exercise the three generated offline pages using real pointer input."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright


def square(page, name):
    cell = page.locator('#plan polygon[data-cell]').filter(has=page.locator('title', has_text=name))
    box = cell.first.bounding_box()
    page.mouse.click(box['x'] + box['width']/2, box['y'] + box['height']/2)
    page.wait_for_timeout(180)


def play(page, stem):
    result = '!!window.__tableUi.t.result.outcome'
    page.get_by_text('Menu', exact=True).first.click()
    page.get_by_text('How to play', exact=True).first.click()
    page.get_by_text('Resume', exact=True).first.click()
    page.wait_for_timeout(350)
    if stem == 'Frostwick-Lantern-Fair':
        for _ in range(9):
            if page.evaluate(result):
                break
            page.locator('.mana-cell:has(.mana-card[data-state=playable])').first.click()
            page.wait_for_timeout(1200)
    elif stem == 'Ember-Pass':
        for origin, dest in [('D1', 'D3'), ('C2', 'C3'), ('B3', 'B4'), ('C3', 'B4')]:
            square(page, origin)
            square(page, dest)
            page.wait_for_timeout(950)
    else:
        for _ in range(8):
            dot = page.locator('#plan #hl circle:not([fill=none])').first
            box = dot.bounding_box()
            page.mouse.click(box['x'] + box['width']/2, box['y'] + box['height']/2)
            page.wait_for_timeout(1300)
    page.wait_for_function(result)
    print(stem, page.evaluate('window.__tableUi.t.result.outcome'))
    page.get_by_text('Play again', exact=True).first.click()
    page.get_by_text('Play again', exact=True).first.wait_for(state='hidden')
    page.wait_for_timeout(650)
    assert not page.evaluate('window.__tableUi.t.log.length')
    if stem == 'Ember-Pass':
        square(page, 'D1')
        square(page, 'D3')
    elif stem == 'Frostwick-Lantern-Fair':
        page.locator('.mana-cell:has(.mana-card[data-state=playable])').first.click()
    else:
        box = page.locator('#plan #hl circle:not([fill=none])').first.bounding_box()
        page.mouse.click(box['x'] + box['width']/2, box['y'] + box['height']/2)
    page.wait_for_timeout(1100)
    assert page.evaluate('window.__tableUi.t.log.length > 0')


with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--disable-dev-shm-usage'], executable_path=sys.argv[2] if len(sys.argv) > 2 else None)
    for stem in ('Ember-Pass', 'Frostwick-Lantern-Fair', 'Strait-Lines'):
        page = browser.new_page(viewport={'width': 1280, 'height': 820})
        page.set_default_timeout(5500)
        errors = []
        page.context.set_offline(True)
        page.on('pageerror', lambda exc: errors.append(str(exc)))
        page.goto((Path(sys.argv[1]) / (stem + '.html')).resolve().as_uri())
        page.wait_for_timeout(1700)
        play(page, stem)
        assert not errors, errors
        page.close()
    browser.close()
