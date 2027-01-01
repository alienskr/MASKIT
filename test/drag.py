"""Offline drag tests. Optional argument is a previous build for comparison."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64
import os
import sys

root = Path(__file__).resolve().parents[1]
out = root.parent / '.build' / 'sticker-mask'
out.mkdir(parents=True, exist_ok=True)
errors = []

def open_editor(path):
    page = browser.new_page(viewport=dict(width=1440, height=900), offline=True)
    page.set_default_timeout(6000)
    page.on('pageerror', lambda ex: errors.append(str(ex)))
    page.goto(path.as_uri())
    page.locator('#built .tile').first.wait_for()
    page.evaluate('''async () => {
      const bg=document.createElement('canvas')
      bg.width=6000; bg.height=4000
      const g=bg.getContext('2d')
      g.fillStyle='#bbccb0'
      g.fillRect(0,0,bg.width,bg.height)
      const file=await new Promise(resolve=>bg.toBlob(resolve,'image/jpeg'))
      await openFile(new File([file],'test.jpg',{type:'image/jpeg'}))
      bg.width=0
    }''')
    page.wait_for_timeout(850)
    return page

def measure(path):
    page = open_editor(path)
    page.evaluate('''() => {
      const tiles=document.querySelectorAll('#built .tile')
      for(let i=0;i<12;i++){
        stamp({x:600+i%4*1350,y:600+Math.floor(i/4)*1300},tiles[i%4].asset)
      }
      stamp({x:3000,y:2000},tiles[1].asset)
      sync()
    }''')
    page.wait_for_timeout(200)
    b = page.locator('#canvas').bounding_box()
    x,y = b['x']+b['width']/2, b['y']+b['height']/2
    m=page.mouse
    m.move(x,y)
    m.down()
    page.wait_for_timeout(100)
    page.evaluate('''() => {
      window.drawStats={base:0,all:0,moves:0}
      const original=CanvasRenderingContext2D.prototype.drawImage
      CanvasRenderingContext2D.prototype.drawImage=function(...args){
        drawStats.all++
        if(args[0]===base)drawStats.base++
        return original.apply(this,args)
      }
      canvas.addEventListener('pointermove',()=>drawStats.moves++)
    }''')
    m.move(x+180,y+80,steps=36)
    page.wait_for_timeout(70)
    stats=page.evaluate('drawStats')
    print(path.name,stats,flush=True)
    m.up()
    assert page.evaluate('Math.abs((selected.x-3000)*view.scale-180)<1.5')
    page.close()
    return stats

def center(loc):
    b=loc.bounding_box()
    return b['x']+b['width']/2,b['y']+b['height']/2

def drag_to(loc, x, y, cancel=False):
    loc.hover()
    m.move(*center(loc));m.down()
    assert page.evaluate('!!libraryDrag'), loc
    m.move(x,y,steps=7)
    if cancel:
        page.keyboard.press('Escape')
    m.up()
    page.wait_for_timeout(70)
    assert page.evaluate("libraryDrag===null && $('carry').hidden")

with sync_playwright() as p:
    browser=p.chromium.launch(channel=os.environ.get('BROWSER','chrome'),headless=True)
    if len(sys.argv)>1:
        measure(Path(sys.argv[1]).resolve())
    path=root/'MASKIT.html'
    stats=measure(path)
    assert stats['moves']>=30 and stats['all']==0
    page=open_editor(path)
    loc=page.locator
    m=page.mouse
    x,y=center(loc('#canvas'))
    tiles=loc('#built .tile')
    assert page.evaluate("brush.asset===$('built').querySelector('.tile').asset")
    m.move(*center(tiles.nth(3)));m.down()
    m.move(x,y,steps=10)
    assert page.evaluate("!carry.hidden && carry.classList.contains('valid') && layers.length===0")
    page.screenshot(path=out/'carrying.png')
    m.up()
    assert page.evaluate("selected.asset.name.includes('偷笑') && layers.length===1 && past.length===1")
    assert page.evaluate('Math.abs(selected.x-3000)<8 && Math.abs(selected.y-2000)<8')
    drag_to(tiles.nth(4),x-100,y,True)
    drag_to(tiles.nth(5),20,y)
    assert page.evaluate("layers.length===1 && past.length===1 && selected.asset.name.includes('偷笑')")
    loc('#plus').click()
    drag_to(tiles.nth(8),x+28,y+20)
    assert page.evaluate("selected.asset.name==='遮挡条' && layers.length===2")
    assert page.evaluate('Math.abs((selected.x-3000)*view.scale-28)<1')
    page.keyboard.press('Control+z')
    assert page.evaluate('layers.length===1')
    page.keyboard.press('Control+y')
    page.keyboard.press('[')
    page.wait_for_timeout(80)
    assert page.evaluate("!$('upper').hidden && $('lower').hidden")
    m.move(x-45,y-40);m.down();m.move(x-20,y-40,steps=5);m.up()
    assert page.evaluate("selected===layers[0] && Math.abs((selected.x-3000)*view.scale-25)<1")
    page.screenshot(path=out/'stacks.png')
    loc('[data-tab=type]').click()
    loc('#words').fill('拖动文字')
    drag_to(loc('#textPreview'),x-220,y+105)
    assert page.evaluate("selected.asset.name==='拖动文字' && layers.length===3")
    tiny=page.evaluate("""()=>{const c=document.createElement('canvas');c.width=c.height=48
        c.getContext('2d').fillRect(0,0,48,48);return c.toDataURL().split(',')[1]}""")
    loc('#stickers').set_input_files([dict(name=f'{i}.png',mimeType='image/png',buffer=base64.b64decode(tiny)) for i in range(2)])
    loc('#uploads .tile').nth(1).wait_for()
    drag_to(loc('#uploads .tile').nth(1),x+180,y-180)
    assert page.evaluate("selected.asset.name==='1.png' && layers.length===4")
    page.set_viewport_size(dict(width=390,height=844))
    loc('[data-tab=built]').click()
    page.wait_for_timeout(200)
    x,y=center(loc('#canvas'))
    drag_to(tiles.nth(2),x,y)
    assert page.evaluate("selected.asset.name.includes('疑惑') && layers.length===5")
    # Use touch events as well as the narrow-window mouse test.
    session=page.context.new_cdp_session(page)
    session.send('Emulation.setTouchEmulationEnabled',dict(enabled=True))
    a,b=center(tiles.nth(1))
    for event,tx,ty in [('touchStart',a,b),('touchMove',x+20,y),('touchEnd',0,0)]:
        session.send('Input.dispatchTouchEvent',dict(type=event,touchPoints=[] if event=='touchEnd' else [dict(x=tx,y=ty)]))
    page.wait_for_timeout(100)
    assert page.evaluate("selected.asset.name.includes('委屈') && layers.length===6")
    assert not errors,errors
    print('All drag tests passed.')
    browser.close()
