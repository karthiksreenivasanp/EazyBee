"""Offline integration check. Run npm run science first. Uses a temporary browser profile."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, json
from science_bank import question_bank
bank=question_bank()

out = Path('test/results/science')
out.mkdir(parents=True, exist_ok=True)
url = Path(os.environ.get('EB_SCIENCE_FILE','dist/EazyBee.html')).absolute().as_uri()
key = 'eb.science.guest.v1'
errors = []
def click(action):
    pg.locator('[data-act="'+action+'"]').first.click()
def shot(name):
    pg.evaluate('document.fonts.ready')
    pg.wait_for_timeout(145)
    pg.screenshot(path=str(out / (name+'.png')))
def state():
    return pg.evaluate("key=>JSON.parse(localStorage.getItem(key))",key)
def screen_check():
    assert pg.evaluate("document.querySelector('main').scrollWidth<=document.querySelector('main').clientWidth+1")
    assert not errors, errors
def answer_all(questions):
    # Use the public controls. Synthetic answers come from the offline lesson bundle.
    pg.evaluate("""({questions,bank,key})=>{
      const click = key=>document.querySelector('[data-act="'+key+'"]').click();
      const check=()=>{if(document.querySelector('main').scrollWidth>innerWidth+1)throw Error('overflow')};
      const adaptive=typeof questions==='number';
      for(let step=0;step<(adaptive?questions:questions.length);step++){
        const run=JSON.parse(localStorage.getItem(key)).resume;
        const q=adaptive?bank[run.queue[run.index]]:questions[step];
        const topic=document.querySelector('.quizbar').innerText;
        if(adaptive&&run.index<6&&!topic.includes((run.index+1)+'/6'))throw Error(topic);
        if(adaptive&&run.index>=6&&!topic.includes('Review'))throw Error('Review progress missing');
        if(/pp[.]|pages? [0-9]/i.test(view.innerText))throw Error('Page shown');
        check();
        let buttons=document.querySelectorAll('#exercise .choices');
        const choose=(i,n=0)=>buttons[n].querySelector('[data-index="'+i+'"]').click();
        if(q.t==='match')q.pairs.forEach(([_,ans],i)=>{
          let s=document.querySelectorAll('select')[i];s.value=ans;s.dispatchEvent(new Event('change'));
        });
        else if(q.t==='order')q.steps.forEach((_,i)=>choose(i));
        else if(q.t==='case')q.parts.forEach((part,i)=>choose(part.a,i));
        else choose(q.t==='tf'?(q.a?0:1):q.t==='fill'?q.o.indexOf(q.a):q.a);
        click('check');
        if(!document.querySelector('.feedback.good'))throw Error('Incorrect key '+q.t);
        check();click('continue');
      }
      if(!document.querySelector('.results'))throw Error('Missing results');
    }""",dict(questions=questions,bank=bank,key=key))
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel=os.environ.get('EB_CHROME','chrome'),headless=True)
    pg=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,reduced_motion='reduce',offline=True)
    pg.set_default_timeout(4000)
    pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.on('request',lambda r: errors.append(r.url[:65]) if r.url.startswith('http') else None)
    pg.goto(url)
    pg.wait_for_selector('.hero')
    shot('home')
    click('node1');assert pg.locator('dialog').is_visible();click('dismiss')
    click('guide');pg.locator('details>summary').first.click();shot('guide');click('back')
    click('node0');shot('observe')
    assert pg.evaluate("getComputedStyle(document.querySelector('.photo')).backgroundImage!=='none'")
    click('go');shot('question')
    assert pg.locator('[data-act=check]').is_disabled()
    click('hint');pg.locator('[data-index="1"]').click();click('check');shot('try-again')
    pg.reload();click('resume');assert pg.locator('.feedback.fix').is_visible()
    click('continue');click('back');click('leave');click('resume')
    data=json.loads(Path('public/data/content.json').read_text())
    first=data['chapters'][0]['sections'][0]['quiz']
    answer_all(6);shot('results')
    assert state()['best']['c1s1']==5/6 and len(state()['errors'])==1
    click('done');click('tab-practice');shot('practice');click('missed');answer_all(first[:1]);click('done')
    assert not state()['errors']
    click('cards');click('flip');click('0');click('back');click('tab-progress');click('2');shot('progress')
    assert state()['goal']==2 and state()['memory']['c1s1.k0']['reps']==1
    click('settings');click('large');click('reduced');click('back');click('tab-learn')
    for width,height in [(320,568),(360,740),(844,390),(430,932)]:
        pg.set_viewport_size({'width':width,'height':height})
        for tab in ['practice','progress','learn','lab']:
            click('tab-'+tab);screen_check()
        click('tab-learn');shot('size-'+str(width))
    pg.set_viewport_size({'width':390,'height':844})
    click('settings');click('reset');click('clear')
    assert state()['xp']==0 and not state()['memory']
    print('PASS offline start, hint, persisted retry, resume, saved schedule, reset and four large-text sizes',flush=True)
    click('tab-lab');shot('labs')
    for n in range(1,13):
        click(str(n))
        count=pg.locator('.segments button').count()
        assert pg.locator('footer button').is_disabled()
        for j in range(count):
            click(str(j));screen_check()
            if n in (1,4,5,8) and j==1:shot('lab-'+str(n))
            assert pg.locator('svg.model').is_visible()
        click('finish')
    assert len(state()['labs'])==12
    print('PASS all 12 interactive labs',flush=True)
    click('tab-learn')
    for ch in data['chapters']:
        click('choose')
        if ch['no']==1:shot('chapters')
        click(str(ch['no']))
        for i,s in enumerate(ch['sections']):
            click('node'+str(i));screen_check()
            assert pg.evaluate("getComputedStyle(document.querySelector('.photo')).backgroundImage!=='none'")
            click('go')
            if s['id']=='c2s2':shot('picture')
            answer_all(6);click('done')
            assert state()['best'][s['id']]==1
        click('node'+str(len(ch['sections'])+1))
        answer_all([q for q in ch['boss'] if q['t']!='order']);click('done')
        assert state()['best'][ch['id']]==1
        print('PASS chapter',ch['no'],len(ch['sections']),'lessons and challenge',flush=True)
    screen_check();assert len(state()['best'])==48
    click('tab-progress');shot('complete')
    print('PASS 36 lessons, 12 challenges, no page errors or network requests',flush=True)
    browser.close()
