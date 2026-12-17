"""Check mobile and desktop navigation with the service worker online and offline."""
from playwright.sync_api import sync_playwright
from shutil import which

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto('http://127.0.0.1:8095/', wait_until='domcontentloaded')
    page.evaluate('navigator.serviceWorker.ready.then(()=>true)')
    page.wait_for_function('navigator.serviceWorker.controller !== null')
    for width in [1280,390,320]:
        page.set_viewport_size({'width':width,'height':844})
        page.context.set_offline(width<800)
        for name in ['Impact studio','Video review','Practice']:
            page.get_by_role('link',name=name,exact=True).click()
            page.wait_for_selector('h1')
            assert page.inner_text('h1') == name
            assert 'Strike Lab' in page.title()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert page.inner_text('[aria-current=page]') == name
    assert not errors, errors
    print('Navigation checks passed')
