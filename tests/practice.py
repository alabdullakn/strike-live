"""Run with Python and Playwright against a local server on port 8075."""
from playwright.sync_api import sync_playwright
from shutil import which


def swing(face_on=False, backswing=.8):
    rows = []
    top = 1 + backswing
    for frame in range(195):
        t = frame / 60
        lift = max(0, min((t-1)/backswing, (top+.26-t)/.26))
        lm = [[.5, .2, 1] for _ in range(33)]
        for i in (11, 12):
            lm[i][1] = .32
        for i in (23, 24):
            lm[i][1] = .54
        for i in (27, 28):
            lm[i][1] = .92
        for i in (15, 16):
            lm[i] = [.5 if face_on else .68, .65-.57*lift, 1]
        rows.append(dict(t=t, lm=lm))
    return dict(w=480, h=640, rows=rows)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport=dict(width=390, height=844))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('https://**', lambda route: route.abort())
    page.goto('http://localhost:8075/')
    page.evaluate("document.querySelector('#voice').checked=false")

    def rep(**kwargs):
        page.evaluate('data=>__strike.simulate(data)', swing(**kwargs))
        assert '1 swing in clip' in page.inner_text('#status'), page.inner_text('#status')
        page.click('#stopBtn')
        return page.inner_text('#drillStat')

    assert rep() == '1/5 swings · 1 on target'
    for _ in range(3):
        rep()
    assert rep(backswing=.5) == 'Set complete · 4/5 on target'
    assert rep() == '1/5 swings · 1 on target'
    page.click('[data-v="Driver"]')
    assert page.inner_text('#drillStat').startswith('0/5')
    page.click('[data-v="Hand path"]')
    assert rep(face_on=True).startswith('0/5')
    assert rep() == '1/5 swings · 1 on target'
    page.reload()
    assert page.inner_text('#drillStat') == '1/5 swings · 1 on target'
    page.click('[data-v="Free"]')
    rep()
    page.click('#openSession')
    assert '5 of 6 on target' in page.inner_text('#drillSummary')
    page.dblclick('#sNew')
    assert not page.inner_text('#drillSummary')
    assert page.evaluate('__strike.history.length') == 9
    assert not errors, errors
    print('Practice checks passed')
