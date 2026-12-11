from playwright.sync_api import sync_playwright
from qcw_shot import OUT, open_page, serve

URL = serve()


def open_at(b, path='index.html', **ctx):
    return open_page(b, URL + path, 'Probability map' if path.startswith('en/') else '確率の地図', '0.05', **ctx)


def shoot(page, selector, path, height):
    page.add_style_tag(content='header.top{position:static!important}.wrap,.top-in{max-width:1280px!important}')
    page.mouse.move(0, 0)
    page.evaluate('document.fonts.ready')
    y = page.locator(selector).bounding_box()['y'] + page.evaluate('scrollY')
    page.screenshot(path=str(path), full_page=True, clip={'x': 0, 'y': y - 10, 'width': 1280, 'height': height})

with sync_playwright() as p:
    b = p.chromium.launch()
    OUT.mkdir(parents=True, exist_ok=True)
    for path, pre in [('index.html', ''), ('en/index.html', 'en-')]:
        pg = open_at(b, path)
        pg.click('#sampleBtn'); pg.wait_for_timeout(1200)
        pg.click('#themeBtn'); pg.click('#themeBtn'); pg.click('#themeBtn')
        pg.evaluate("document.querySelector('#toast').hidden = true")
        shoot(pg, '#out', OUT / f'{pre}result.png', 1250)
        shoot(pg, '#cMap', OUT / f'{pre}map.png', 820)
        shoot(pg, '#varSec', OUT / f'{pre}input.png', 520)
        pg.context.close()
    b.close()
print('docs/screenshots/ に保存しました')
