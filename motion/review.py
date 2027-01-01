from pathlib import Path
from playwright.sync_api import sync_playwright
import sys, subprocess, os
root=Path(__file__).resolve().parents[1]
out=root.parent/'.build'/'sticker-mask'/'unlock'
out.mkdir(parents=True,exist_ok=True)
ffmpeg=root.parent/'.build'/'tl-browsers'/'ffmpeg-1013'/'ffmpeg-win64.exe'
url=(root/'MASKIT-Unlock.html').as_uri()
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True)
    page=b.new_page(viewport={'width':1280,'height':720},offline=True)
    page.set_default_timeout(4000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url+'?film')
    page.locator('#built .tile').nth(15).wait_for(state='attached')
    assert page.evaluate("typeof window.seekIntro === 'function'"), errors
    page.evaluate("document.fonts.ready")
    def pose(t):
        page.evaluate("t=>window.seekIntro(t)",t)
    if 'render' in sys.argv:
        rate=60
        # Two deterministic plays at 1x and 0.5x with a short natural hold after each.
        dest=root/'MASKIT-Unlock.webm'
        args=[str(ffmpeg),'-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',str(rate),'-vcodec','mjpeg','-i','pipe:0','-c:v','libvpx-vp9','-pix_fmt','yuv420p','-b:v','0','-crf','15','-deadline','good','-cpu-used','3','-threads','4',str(dest)]
        with subprocess.Popen(args,stdin=subprocess.PIPE) as enc:
            frames={}
            for speed,hold in [(1,51),(.5,78)]:
                for i in range(int(rate/speed)+hold):
                    n=min(round(i*speed*2),rate*2)
                    if n not in frames:
                        pose(n*1000/(2*rate))
                        frames[n]=page.screenshot(type='jpeg',quality=98)
                    enc.stdin.write(frames[n])
        assert enc.returncode==0
        print(dest,dest.stat().st_size)
    for t in [150,245,405,475,590,670,725,810,890,1000]:
        pose(t)
        page.screenshot(path=out/f'{t}.png')
    page.set_viewport_size({'width':375,'height':800})
    pose(465)
    page.screenshot(path=out/'phone.png')
    page.goto(url)
    page.wait_for_timeout(1220)
    assert page.locator('#mk-intro').is_hidden()
    page.locator('#mk-slow').click()
    page.wait_for_timeout(270)
    assert page.locator('#mk-intro').is_visible()
    page.keyboard.press('Space')
    assert page.locator('#mk-intro').is_visible()
    page.keyboard.press('Escape')
    assert page.locator('#mk-intro').is_hidden()
    page.set_viewport_size({'width':1366,'height':768})
    page.screenshot(path=out/'end.png')
    page.keyboard.press('r')
    assert page.locator('#mk-intro').is_visible()
    page.wait_for_timeout(1150)
    assert page.locator('#mk-intro').is_hidden()
    page.emulate_media(reduced_motion='reduce')
    page.reload()
    assert page.locator('#mk-intro').is_hidden()
    assert not errors,errors
    print('Preview checks passed')
    b.close()
