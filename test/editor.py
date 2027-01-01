from pathlib import Path
import base64, os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=root.parent/'.build'/'sticker-mask'
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch(channel=os.environ.get('BROWSER','msedge'),headless=True)
    page=browser.new_page(viewport=dict(width=1366,height=768),reduced_motion='reduce',offline=True)
    page.set_default_timeout(4500)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:print(m.type,m.text[:150]) if m.type=='error' else None)
    page.goto((root/'MASKIT.html').as_uri())
    loc=page.locator
    loc('.tile').first.wait_for()
    assert loc('.tile').count()==16
    assert page.evaluate('document.getAnimations().length')==0
    def make_image(sticker=False):
        uri=page.evaluate('''sticker=>{
        const c=document.createElement("canvas"),g=c.getContext("2d")
        c.width=sticker?160:1200
        c.height=sticker?160:800
        if(sticker){
           g.fillStyle="#2255bb";g.fillRect(50,50,60,60)
        }else{
           g.fillStyle="#e0d9c7";g.fillRect(0,0,1200,800)
           g.fillStyle="#333333";g.font="bold 50px Arial";g.fillText("PRIVATE",480,420)
        }
        return c.toDataURL()
        }''',sticker)
        return dict(name='sample.png',mimeType='image/png',buffer=base64.b64decode(uri.split(',')[1]))
    sample=make_image()
    loc('#source').set_input_files(sample)
    loc('#canvas').wait_for()
    bb=loc('#canvas').bounding_box()
    x,y=bb['x']+bb['width']/2,bb['y']+bb['height']/2
    mouse=page.mouse
    mouse.click(x,y)
    assert loc('#total').inner_text()=='01'
    assert page.evaluate('selected.asset.hana')
    page.screenshot(path=out/'edit.png')
    mouse.move(x,y);mouse.down();mouse.move(x-160,y-70,steps=6);mouse.up()
    assert page.evaluate('selected.x<450')
    page.keyboard.press('Control+z')
    assert abs(page.evaluate('selected.x')-600)<2
    page.keyboard.press('Control+y')
    loc('#clone').click()
    assert loc('#total').inner_text()=='02'
    loc('#back').click()
    assert page.evaluate('layers[0]===selected')
    loc('#front').click()
    loc('#del').click()
    page.keyboard.press(']')
    loc('#del').click()
    loc('#stickers').set_input_files(make_image(True))
    loc('#uploads .tile').wait_for()
    mouse.click(x,y)
    loc('#plate').check()
    assert page.evaluate('selected.plate')
    def download(fmt):
        loc('#export').click()
        if fmt=='jpg':loc('#save label').last.click()
        with page.expect_download() as info:
            loc('#download').click()
        d=info.value
        assert d.suggested_filename=='sample-遮挡.'+fmt
        path=out/('check.'+fmt)
        d.save_as(path)
        loc('#save').wait_for(state='hidden')
        stats=page.evaluate('''async data=>{
          const img=new Image()
          img.src='data:image/'+data[0]+';base64,'+data[1]
          await img.decode()
          const c=document.createElement('canvas')
          c.width=img.width;c.height=img.height
          const g=c.getContext('2d')
          g.drawImage(img,0,0)
          const pixel=(x,y)=>Array.from(g.getImageData(x,y,1,1).data)
          return [c.width,c.height,pixel(600,400),pixel(500,400),pixel(10,10)]
        }''',['png' if fmt=='png' else 'jpeg',base64.b64encode(path.read_bytes()).decode()])
        print(fmt,stats,flush=True)
        assert stats[:2]==[1200,800]
        return stats
    assert download('png')[2:]==[[34,85,187,255],[22,22,22,255],[224,217,199,255]]
    page.reload()
    loc('#uploads .tile').wait_for(state='attached')
    assert loc('#total').inner_text()=='00'
    loc('#source').set_input_files(sample)
    loc('#canvas').wait_for()
    loc('[data-tab=type]').click()
    loc('#words').fill('请保密')
    loc('#useText').click()
    mouse.click(x,y)
    assert page.evaluate('selected.asset.name')=='请保密'
    loc('#angle').focus()
    page.keyboard.press('ArrowRight')
    assert page.evaluate('selected.angle')==1
    loc('#size').focus()
    page.keyboard.press('ArrowRight')
    assert page.evaluate('selected.size')==26
    loc('#reset').click()
    loc('[data-tab=built]').click()
    loc('#built .tile').nth(1).click()
    mouse.click(x-220,y-120)
    loc('#source').set_input_files(sample)
    loc('#confirm [data-close]').first.click()
    assert loc('#total').inner_text()=='02'
    loc('#export').click()
    page.screenshot(path=out/'export.png')
    loc('#save [data-close]').click()
    download('jpg')
    loc('[data-tab=mine]').click()
    loc('#uploads .remove').click()
    loc('#yes').click()
    loc('#uploads .tile').wait_for(state='detached')
    loc('[data-tab=built]').click()
    loc('[aria-label="遮挡条"]').click()
    mouse.click(x+130,y+130)
    assert abs(page.evaluate('selected.ratio')-144/44)<.001
    mouse.move(x+130+100,y+130)
    mouse.down()
    mouse.move(x+130+140,y+130,steps=4)
    mouse.up()
    assert page.evaluate('selected.ratio>3.6')
    loc('#reset').click()
    assert abs(page.evaluate('selected.ratio')-144/44)<.001
    page.set_viewport_size(dict(width=390,height=844))
    loc('#built .tile').nth(3).click()
    loc('#canvas').click(position={'x':180,'y':130})
    assert page.evaluate('selected.asset.hana')
    page.screenshot(path=out/'mobile.png')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors,errors
    print('All checks passed.')
    browser.close()
