"""Run with Python Playwright and a server on port 8095."""
from playwright.sync_api import sync_playwright
from shutil import which

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=which('chromium'), args=[
        '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
    p = b.new_page(viewport={'width':1280,'height':900})
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.set_default_timeout(8000)
    p.goto('http://127.0.0.1:8095/studio/')
    p.click('#demo')
    p.wait_for_function('current?.angle===-4.2')
    assert p.evaluate('Object.keys(current.points).length') == 6
    p.evaluate('current.points={0:[20,0],1:[200,300],2:[400,0]};calculate()')
    assert p.evaluate('current.angle===null')
    p.click('#close')
    p.click('#camera')
    p.wait_for_function('ring.length>=22')
    p.click('#manual')
    p.wait_for_selector('#list button')
    p.click('#camera')
    p.locator('#list button').first.click()
    p.fill('[name=carry]','123.4')
    p.select_option('[name=strike]','Centre')
    p.click('form .primary')
    p.wait_for_function("shots[0]?.strike==='Centre'")
    p.reload()
    p.locator('#list button').first.click()
    p.wait_for_selector('#record')
    assert p.input_value('[name=carry]')=='123.4'
    with p.expect_download() as download:
        p.click('#export')
    assert 'Centre,123.4' in download.value.path().read_text()
    with p.expect_download() as video:
        p.click('#download')
    clip = video.value.path()
    assert clip.stat().st_size>1000
    # Simulate a selected GSPro window to test the snapshot pipeline without desktop access.
    p.evaluate('''async () => {
        const canvas=document.createElement("canvas");
        screenStream=canvas.captureStream(5);
        const paint=setInterval(()=>canvas.getContext('2d').fillRect(0,0,40,40),40);
        await snapshot(current.id,screenStream);
        clearInterval(paint);
        unlink();
    }''')
    p.wait_for_selector('#screenLink',state='visible')
    p.wait_for_function('shots[0].hasImage')
    p.click('#close')
    p.evaluate('''() => {
      reference=200;detect(200,100);detect(200,835);
      if(!armed)throw Error("failed to arm");
      ring=[{t:850}];detect(50,850);detect(50,904);
      if(pending?.t!==850)throw Error("motion trigger");
      pending=null;ring=[];
    }''')
    p.on('dialog',lambda d:d.accept())
    p.locator('#list button').last.click()
    p.wait_for_function('shots.length===0')
    assert not errors, errors
    print('Studio checks passed')
