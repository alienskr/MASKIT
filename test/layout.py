from playwright.sync_api import sync_playwright
from pathlib import Path
import os
root = Path(__file__).resolve().parents[1]
out = root.parent / '.build' / 'sticker-mask'
out.mkdir(parents=True,exist_ok=True)

def assert_stable_library(tab):
    positions = tab.evaluate("""() => ['built','mine','type','built'].map(id=>{
        document.querySelector('[data-tab='+id+']').click()
        const rect=selector=>{
            const {x,y,width,height}=document.querySelector(selector).getBoundingClientRect()
            return [x,y,width,height]
        }
        return [rect('nav'),rect('#'+id),rect('#guide'),rect('.settings')]
    })""")
    assert all(row==positions[0] for row in positions), (tab.viewport_size,positions)

with sync_playwright() as p:
    b = p.chromium.launch(channel=os.environ.get('BROWSER','msedge'),headless=True)
    tab = b.new_page(viewport={'width':1440,'height':900})
    errors=[]
    tab.on('pageerror',lambda e:errors.append(str(e)))
    tab.on('console',lambda msg:print(msg.type,msg.text[:160]) if msg.type=='error' else None)
    tab.goto((root/'MASKIT.html').as_uri())
    tab.wait_for_timeout(1100)
    assert tab.title()=='MASKIT' and tab.locator('h1').inner_text()=='MASKIT'
    assert tab.evaluate("""async ()=>{
        const im=new Image()
        im.src=document.querySelector('link[rel=icon]').href
        await im.decode()
        const ctx=document.createElement('canvas').getContext('2d')
        ctx.drawImage(im,0,0,40,40)
        const [r,g,b,a]=ctx.getImageData(6,6,1,1).data
        return r>230 && g>220 && b<50 && a===255
    }""")
    print(tab.locator('.tile').count(),errors)
    for theme in ['light','dark']:
        if theme=='dark':
            tab.locator('[data-theme-toggle]').click()
            tab.wait_for_timeout(700)
        for w,h in [(1440,900),(1376,850),(1366,768),(1280,720),(1024,768),(768,1024),(760,900),(430,940),(390,844),(375,812),(360,740),(844,390)]:
            tab.set_viewport_size(dict(width=w,height=h))
            tab.wait_for_timeout(60)
            assert_stable_library(tab)
            print(theme,w,tab.evaluate('[document.documentElement.scrollWidth,document.querySelector("aside").scrollHeight, document.querySelector("aside").clientHeight]'))
            if w in (1440,1366,390,768,360):
                tab.screenshot(path=out/f'{theme}{w}.png',full_page=True)
            assert tab.evaluate("document.documentElement.scrollWidth<=innerWidth")
    # A full custom library scrolls internally without pushing down Transform.
    png=next((root/'Hana').glob('*.png')).read_bytes()
    tab.locator('#stickers').set_input_files([
        dict(name=f'{i}.png',mimeType='image/png',buffer=png) for i in range(24)
    ])
    tab.locator('#uploads .tile').nth(23).wait_for()
    for w,h in [(1376,850),(1280,720),(390,844)]:
        tab.set_viewport_size(dict(width=w,height=h))
        assert_stable_library(tab)
        tab.locator('[data-tab=mine]').click()
        assert tab.locator('#uploads').evaluate('el=>el.scrollHeight>el.clientHeight && el.clientHeight>0')
    assert not errors,errors
    b.close()
