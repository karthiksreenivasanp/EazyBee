"""Offline profile, teacher, feedback and vector coverage. Uses temporary profiles only."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json

errors=[]
url=Path(os.environ.get('EB_SCIENCE_FILE','dist/EazyBee.html')).absolute().as_uri()
out=Path('test/results/science')
out.mkdir(parents=True,exist_ok=True)

def tap(key):
    pg.locator('[data-act="'+key+'"]').first.click()
def shot(name):
    pg.wait_for_timeout(380)
    pg.screenshot(path=out/(name+'.png'))
def frame(el):
    return el.evaluate('(c)=>c.toDataURL()')
def check():
    assert pg.evaluate('view.scrollWidth<=view.clientWidth+1 && document.body.scrollWidth<=innerWidth'),pg.viewport_size
    assert not errors,errors
def start(pw):
    browser=pw.chromium.launch(channel=os.environ.get('EB_CHROME','chrome'),headless=True)
    page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,device_scale_factor=2,has_touch=True,offline=True)
    page.set_default_timeout(4500)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:errors.append(r.url[:65]) if r.url.startswith('http') else None)
    page.goto(url)
    page.wait_for_selector('.hero .playing')
    return browser,page
with sync_playwright() as pw:
    b,pg=start(pw)
    tap('teachers');tap('pick-jay')
    tap('tab-progress');tap('3');tap('tab-learn')
    tap('students');pg.wait_for_selector('.kid.playing canvas')
    pg.wait_for_timeout(2750)
    tap('add')
    for i,who in enumerate(['Pip','Zuri','Rafi','Noor','Kavi','Tara']):
        tap('kid'+str(i));check()
        pg.wait_for_selector('.featured-kid [data-board="'+who+'Hi"].playing canvas')
    tap('kid4')
    pg.locator('#nickname').fill('Kavi')
    shot('profile-create')
    face=pg.locator('.featured-kid canvas')
    before=frame(face);pg.wait_for_timeout(400)
    assert len(before)>4000 and before!=frame(face)
    tap('saveKid')
    assert 'Hexa' in pg.inner_text('.swap')
    tap('teachers');shot('faculty')
    for name in ['mira','jay','hexa','flora','orbit']:
        tap('voice-'+name)
        pg.wait_for_selector('[data-who="'+name+'"] .portrait.playing canvas')
        assert name.title() in pg.inner_text('.audition')
    tap('pick-mira')
    tap('next-up');tap('go')
    pg.locator('[data-index="0"]').click();tap('check')
    tap('reason');check()
    assert pg.locator('[data-act=reason]').count()==1
    pg.reload();tap('resume');assert pg.locator('.feedback').is_visible()
    tap('back');tap('students');pg.wait_for_selector('.kid.playing canvas')
    pg.wait_for_timeout(2850);shot('student-list');tap('switch0')
    assert 'Jay' in pg.inner_text('.swap') and not pg.locator('[data-act=resume]').count()
    tap('tab-progress')
    assert pg.locator('[data-act="3"]').get_attribute('aria-pressed')=='true'
    tap('students');tap('switch1')
    assert 'Mira' in pg.inner_text('.swap') and pg.locator('[data-act=resume]').count()==1
    tap('students');tap('edit');pg.locator('#nickname').fill('<img src=x>');tap('kid1');tap('saveKid')
    tap('tab-progress');assert '<img src=x>' in pg.inner_text('.identity') and not pg.locator('img').count()
    tap('settings');tap('reset');tap('clear');tap('students');tap('switch0')
    assert 'Jay' in pg.inner_text('.swap')
    print('PASS six animated avatars, five talking previews, nickname escaping, profile switch, independent goals, saved feedback and isolated reset',flush=True)
    check();b.close()

    b,pg=start(pw)
    tap('students');tap('edit');tap('kid1');tap('saveKid')
    tap('teachers');tap('pick-jay')
    pg.wait_for_timeout(2500)
    tap('next-up');tap('go')
    pg.wait_for_timeout(1600)
    from science_bank import question_bank
    bank=question_bank()
    for _ in range(6):
        run=pg.evaluate("JSON.parse(localStorage.getItem('eb.science.guest.v1')).resume")
        question=bank[run['queue'][run['index']]]
        idx=question['a'] if question['t']!='tf' else int(not question['a'])
        if question['t']=='fill':idx=question['o'].index(idx)
        pg.locator('[data-index="'+str(idx)+'"]').click()
        tap('check');assert pg.locator('.feedback.good').count()
        tap('continue')
    pg.wait_for_selector('.results .kid.playing[data-board=ZuriWin]')
    assert pg.locator('.results .hexa.cheer.playing').count()==1
    shot('cast-win');check()
    print('PASS simultaneous student and professor celebration in the field club',flush=True)
    tap('done')
    pg.emulate_media(reduced_motion='reduce')
    tap('settings');tap('large');tap('back')
    for width,height in [(320,568),(360,740),(430,932),(844,390),(1100,820)]:
        pg.set_viewport_size({'width':width,'height':height})
        tap('students');check();tap('add');check()
        assert not pg.locator('canvas').count()
        tap('back');tap('back');tap('teachers');check();tap('back');check()
        if width>1000:shot('tablet')
    print('PASS profiles, teacher chooser and path in five large-text, reduced-motion sizes',flush=True)
    b.close()
