"""Offline vector, voice UI, native touch events and manual explanation checks.
Uses synthetic transcripts only. Run after npm run science.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os

out=Path('test/results/science')
out.mkdir(parents=True,exist_ok=True)
url=Path(os.environ.get('EB_SCIENCE_FILE','dist/EazyBee.html')).absolute().as_uri()
errors=[]
def tap(key):
    pg.locator('[data-act="'+key+'"]').first.click()
def centre(selector):
    item=pg.locator(selector)
    item.scroll_into_view_if_needed()
    r=item.bounding_box()
    return (r['x']+r['width']/2,r['y']+r['height']/2)
def drag(i,z):
    x,y=centre('[data-part="%d"]'%i)
    u,v=centre('[data-zone="%d"]'%z)
    for k in range(10):
        client.send('Input.dispatchTouchEvent',{'type':'touchMove' if k else 'touchStart',
           'touchPoints':[{'x':x+(u-x)*k/9,'y':y+(v-y)*k/9}]})
    client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    pg.wait_for_timeout(100)
    assert pg.locator('.flying').count()==0

def verify():
    assert pg.evaluate("document.querySelector('main').scrollWidth<=innerWidth+1")
    assert not errors,errors
def capture(key):
    pg.screenshot(path=out/(key+'.png'))
with sync_playwright() as pw:
    b=pw.chromium.launch(channel=os.environ.get('EB_CHROME','chrome'),headless=True)
    pg=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,offline=True)
    client=pg.context.new_cdp_session(pg)
    pg.set_default_timeout(5000)
    pg.on('crash',lambda page:print('PAGE CRASH',flush=True))
    b.on('disconnected',lambda browser:print('Browser closed',flush=True))
    pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.on('console',lambda m:errors.append(m.text[:120]) if m.type=='error' else None)
    pg.on('request',lambda r:errors.append(r.url[:55]) if r.url.startswith('http') else None)
    pg.goto(url)
    pg.wait_for_selector('.playing canvas')
    pg.wait_for_timeout(3200)
    canvas=pg.locator('.hero canvas')
    frame=canvas.evaluate('el=>el.toDataURL()')
    assert len(frame)>5000
    tap('hexa');pg.wait_for_timeout(540)
    assert pg.locator('.wink.playing').count()==1
    assert frame!=canvas.evaluate('el=>el.toDataURL()')
    capture('wink')
    tap('choose')
    pg.locator('.find-topic input').fill('magnet')
    assert pg.locator('.row:visible').count()==2
    tap('back')
    tap('next-up');pg.wait_for_selector('.wide.playing canvas');pg.wait_for_timeout(3100)
    plate=pg.locator('.wide canvas')
    art=plate.evaluate('el=>el.toDataURL()')
    pg.wait_for_timeout(550)
    assert plate.evaluate('el=>el.toDataURL()')!=art
    tap('back');tap('talk');verify()
    pg.locator('input').fill('Why does a cold glass get drops?')
    pg.locator('input').press('Enter')
    pg.wait_for_timeout(1400)
    assert 'condensation' in pg.inner_text('.spoken')
    print('Device speech status:',pg.inner_text('.voice-status'),flush=True)
    capture('conversation')
    tap('ask1');assert 'bottle' in pg.inner_text('.spoken')
    tap('back')
    assert 'cold glass get drops' not in pg.evaluate('JSON.stringify(localStorage)')
    pg.evaluate("""() => {window.SpeechRecognition=class {
      start(){setTimeout(()=>this.onresult({results:[[{transcript:'How do magnets repel?'}]]}),150)}
      abort(){}
    }}""")
    tap('talk');tap('mic')
    pg.wait_for_function("document.querySelector('.spoken').textContent.includes('repulsion')")
    tap('back');tap('tab-lab')
    print('PASS live vector timelines, voice UI, synthetic voice question, follow-up and session privacy',flush=True)
    # Isolate pointer sessions from the preceding voice test.
    b.close()
    b=pw.chromium.launch(channel=os.environ.get('EB_CHROME','chrome'),headless=True)
    pg=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,offline=True)
    client=pg.context.new_cdp_session(pg)
    pg.set_default_timeout(5000)
    pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.on('request',lambda r:errors.append(r.url[:55]) if r.url.startswith('http') else None)
    pg.goto(url)
    pg.wait_for_selector('.playing canvas')
    tap('tab-lab')
    capture('field')
    tap('hands');assert pg.locator('.row').count()==3
    tap('demos');assert pg.locator('.lab-card').count()==12
    tap('all');verify()
    for ch,zones in [(6,[1,0,0,1]),(4,[0,1,1,0]),(9,[1,3,2,0])]:
        tap('work'+str(ch))
        pg.wait_for_selector('.trial-stage.playing canvas')
        if ch==6:pg.wait_for_timeout(2900)
        for i,z in enumerate(zones):
            drag(i,(z+1)%(max(zones)+1))
            assert pg.locator('.oops').count()==1
            assert 'try again' in pg.inner_text('.response')
            drag(i,z)
            assert pg.locator('[data-part]:disabled').count()==i+1
            assert pg.locator('.trial').is_visible()
            assert pg.locator('.trial-stage.playing').get_attribute('data-board')=={
                4:['nail','wood','rubber','clip'],6:['sand','sugar','salt','chalk'],9:['tea','stones','iron','pebbles']}[ch][i]
            if i==0:
                pg.wait_for_timeout(1000)
                capture('drop-'+str(ch))
            verify()
        assert pg.locator('[data-act="done"]').is_enabled()
        tap('again')
        pg.locator('[data-part="0"]').press('Enter');pg.locator('[data-zone="%d"]'%zones[0]).press('Enter')
        assert pg.locator('[data-part]:disabled').count()==1
        tap('back')
    print('PASS 12 touch placements, 12 incorrect drops with specific hints, restart, keyboard controls',flush=True)
    # Keep record/reply simulation isolated from the real speech service.
    b.close()
    b=pw.chromium.launch(channel=os.environ.get('EB_CHROME','chrome'),headless=True)
    pg=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,offline=True)
    pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.on('console',lambda m:errors.append(m.text[:120]) if m.type=='error' else None)
    pg.on('request',lambda r:errors.append(r.url[:55]) if r.url.startswith('http') else None)
    pg.goto(url)
    pg.wait_for_selector('.playing canvas')
    tap('tab-lab')
    for n in range(1,13):
        tap(str(n))
        for i in range(pg.locator('.segments button').count()):
            tap(str(i));verify()
        if n==4:
            tap('demo')
            for i in range(20):
                pg.wait_for_timeout(750)
                if pg.locator('.segments button').nth(1).get_attribute('aria-pressed')=='true':
                    break
            else:
                raise AssertionError("Guided magnet sequence did not advance")
            capture('explainer')
        tap('back')
    print('PASS 12 animated experiment controls and guided magnet sequence',flush=True)
    pg.emulate_media(reduced_motion='reduce')
    for width in (320,430,844):
        pg.set_viewport_size({'width':width,'height':568 if width<400 else 740})
        tap('tab-learn');tap('talk');verify();tap('back')
        assert not pg.locator('canvas').count()
        tap('tab-lab')
        for n in (4,6,9):
            tap('work'+str(n));verify();tap('back')
    print('PASS 3 viewport sizes with reduced motion',flush=True)
    tap('tab-learn');tap('teachers')
    tap('voice-flora');assert 'Flora' in pg.inner_text('.audition')
    tap('pick-flora');assert 'Flora' in pg.inner_text('.swap')
    tap('talk');tap('teachers');tap('pick-orbit')
    assert 'Orbit' in pg.inner_text('.spoken')
    pg.reload();pg.wait_for_selector('.swap')
    assert 'Orbit' in pg.inner_text('.swap')
    print('PASS teacher preview, switch, greeting and persistence',flush=True)
    b.close()
