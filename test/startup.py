"""Exercise the standalone release and verify early input during launch."""
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = (root / 'MASKIT.html').as_uri()
with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome', headless=True)
    page = browser.new_page(offline=True, reduced_motion='no-preference')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(4000)
    cover = page.locator('#mk-intro')
    for mode in ('normal', 'click', 'escape', 'paste', 'reduced'):
        if mode == 'reduced':
            page.emulate_media(reduced_motion='reduce')
        page.goto(url)
        assert page.locator('#mk-review,#mk-play,#mk-slow').count() == 0
        if mode == 'reduced':
            assert cover.count() == 0
        else:
            assert cover.is_visible()
            assert page.locator('#mk-planes path').count() == 11
        if mode == 'click':
            page.mouse.click(530, 315)
        if mode == 'escape':
            page.keyboard.press('Escape')
        if mode == 'paste':
            page.evaluate("""async () => {
              const c=document.createElement('canvas')
              const data=new DataTransfer()
              const blob=await new Promise(resolve=>c.toBlob(resolve))
              data.items.add(new File([blob],'sample.png',{type:'image/png'}))
              document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data}))
            }""")
            page.locator('#canvas').wait_for()
        cover.wait_for(state='detached', timeout=1450 if mode == 'normal' else 250)
        assert not page.evaluate("document.documentElement.classList.contains('mk-boot')")
        page.locator('.tile').first.wait_for()
        assert page.locator('.tile').count() == 16
        page.keyboard.press('r')
        assert cover.count() == 0
        print(mode, 'PASS')
    assert not errors, errors
    browser.close()
