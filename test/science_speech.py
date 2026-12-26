"""Offline timing, class-specific follow-ups and compact navigation."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel=os.environ.get('EB_CHROME','chrome'),headless=True)
    page=browser.new_page(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True,offline=True)
    page.set_default_timeout(4200)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:errors.append(r.url[:45]) if r.url.startswith('http') else None)
    page.goto(Path('dist/EazyBee.html').absolute().as_uri())
    def tap(action):page.locator('[data-act="'+action+'"]').first.click()
    page.wait_for_selector('#opening')
    page.locator('#opening button').click()
    assert not page.locator('#opening,.brand,.next-panel,.shortcuts').count()
    assert 'EazyBee' not in page.inner_text('.top')
    for who in ['hexa','flora','orbit','jay','mira']:
        tap('teachers');tap('pick-'+who);tap('talk');tap('read')
        page.wait_for_selector('.hexa.explain[data-jaw]')
        values=page.evaluate("""async()=>{
          const actor=document.querySelector('.hexa.explain');
          const frames=[];
          for(let i=0;i<48;i++){
            frames.push(Number(actor.dataset.jaw));
            await new Promise(r=>setTimeout(r,32));
          }
          return frames;
        }""")
        assert min(values)<.32 and max(values)>.6 and len(set(values))>=5,(who,values)
        tap('read')
        page.wait_for_selector('.hexa.welcome:not([data-jaw])')
        assert 'Ready' in page.inner_text('.voice-status')
        tap('back')
        print('PASS',who,'mouth',min(values),max(values),'then idle')
    tap('node0');tap('recall');tap('flip');tap('2')
    assert '2 of 3' in page.inner_text('.sub')
    tap('back');tap('concepts')
    assert '1/2' in page.inner_text('.quizbar')
    tap('back');tap('leave');tap('settings');tap('reset');tap('clear')
    tap('tab-practice');tap('size10')
    assert '10 questions' in page.inner_text('.primary')
    tap('go');assert '1/10' in page.inner_text('.quizbar')
    assert not errors,errors
    print('PASS navigation, two concept checks, three cards and practice capped at ten unlocked questions')
    browser.close()
