"""Two scripted learners on the same textbook section. Uses no real profiles."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json,re
from science_bank import question_bank
bank=question_bank()
out=Path('test/results/science')
out.mkdir(parents=True,exist_ok=True)
url=Path('dist/EazyBee.html').absolute().as_uri()
storage='eb.science.guest.v1'
def profile():
    return pg.evaluate('key=>JSON.parse(localStorage.getItem(key))',storage)
def tap(action):
    pg.locator('[data-act="'+action+'"]').first.click()
def snap(name):
    pg.wait_for_timeout(340)
    assert not re.search(r'\b(?:pp?\.|pages?)\s*\d',pg.locator('body').inner_text(),re.I),name
    assert pg.evaluate('view.scrollWidth<=view.clientWidth+1')
    pg.screenshot(path=str(out/(name+'.png')))
def choose(miss=False):
    run=profile()['resume']
    q=bank[run['queue'][run['index']]]
    if q['t']=='order':
        seq=list(range(len(q['steps'])))
        if miss:seq[1:3]=reversed(seq[1:3])
        for i in seq:pg.locator('[data-index="'+str(i)+'"]').click()
    else:
        idx=q['o'].index(q['a']) if q['t']=='fill' else int(not q['a']) if q['t']=='tf' else q['a']
        pg.locator('[data-index="'+str(1-idx if miss else idx)+'"]').click()
    tap('check')
    assert pg.locator('.feedback.'+('fix' if miss else 'good')).count()
def current():
    r=profile()['resume']
    return r['queue'][r['index']]
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel=os.environ.get('EB_CHROME','chrome'),headless=True)
    for missed in [False,True]:
        pg=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2,offline=True,reduced_motion='reduce')
        pg.set_default_timeout(3900)
        errors=[]
        pg.on('pageerror',lambda e:errors.append(str(e)))
        pg.on('request',lambda req:errors.append(req.url[:50]) if req.url.startswith('http') else None)
        pg.goto(url)
        pg.evaluate('([k,obj])=>localStorage.setItem(k,JSON.stringify(obj))',[storage,dict(chapter=10,best={'c10s1':1,'c10s2':1})])
        pg.reload()
        tap('guide');snap('guide7');tap('back');tap('node2');snap('section7');tap('go')
        while current()!='c10s3.q1':
            choose();tap('continue')
        snap('order7');choose(missed);snap('order-wrong7' if missed else 'order-right7');tap('continue')
        if not missed:
            assert current()=='c10s3.frog.apply'
            snap('apply7')
        while "resume" in profile() and profile()["resume"]["index"]<6:
            choose()
            if profile()['resume']['index']==6:
                assert '6/6' in pg.inner_text('.quizbar')
                if missed:snap('ready7')
            tap('continue')
        if missed:
            assert current()=='c10s3.frog.guide'
            assert '1/1' in pg.inner_text('.quizbar') and 'Review' in pg.inner_text('.quizbar')
            snap('guide-frog7')
            before=profile()
            pg.reload();tap('resume')
            assert current()=='c10s3.frog.guide'
            choose()
            assert profile()['skills']==before['skills']
            tap('continue')
        snap('result7' if missed else 'perfect7')
        assert profile()['best']['c10s3']==(5/6 if missed else 1)
        tap('done');tap('tab-practice');snap('practice7')
        if missed:assert 'Frog life cycle' in pg.inner_text('.featured')
        tap('tab-progress');snap('progress7')
        tap('idea0');assert '1/2' in pg.inner_text('.quizbar')
        tap('back');tap('leave');tap('talk')
        pg.locator('.ask-form input').fill('What is a froglet?');pg.locator('.ask-form button').click()
        assert 'tadpole' in pg.inner_text('.spoken').lower()
        snap('talk7');tap('ask0');snap('follow7');tap('probe');tap('replace')
        assert current().startswith('c10s3.')
        assert not errors,errors
        print('PASS frog ordering', 'correct → apply' if not missed else 'mistake → distinct visual review', 'and topic practice')
        pg.close()
    browser.close()
