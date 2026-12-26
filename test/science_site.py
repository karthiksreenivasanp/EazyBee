"""Test the published experiment and course in an anonymous mobile browser."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os
base=os.environ.get('EB_PREVIEW','http://127.0.0.1:8931/')
dest=Path('test/results/science')
dest.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel=os.environ.get('EB_CHROME','chrome'),headless=True)
 p=b.new_page(viewport={'width':1280,'height':720},device_scale_factor=1,has_touch=True)
 errors=[];requests=[]
 p.on('pageerror',lambda e:errors.append(str(e)[:180]))
 p.on('response',lambda r:requests.append((r.status,r.url.split('/')[-1])))
 p.add_init_script("""window.measured=[];document.addEventListener('playing', e=>measured.push(e.target.src),true);""")
 p.goto(base)
 p.evaluate('document.fonts.ready')
 p.set_default_timeout(9000)
 def shot(k):p.screenshot(path=dest/('mix-'+k+'.png'))
 def checks():
  assert not errors,errors
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
  assert p.evaluate('document.fonts.check("900 22px Nunito")')
  assert p.locator('.add').first.is_visible()
  assert p.locator('.add').last.bounding_box()['height']>=44
  assert p.evaluate("""() => document.querySelector('.speech').getBoundingClientRect().right<innerWidth+1""")
 checks();shot('opening')
 for part,label in [('sand','Sand settles'),('sugar','Sugar dissolves')]:
  p.locator('[data-mix='+part+']').tap()
  p.wait_for_function("Number(document.querySelector('#prof').dataset.jaw)>.22")
  p.wait_for_timeout(518);shot(part+'-pour')
  p.wait_for_timeout(1150);shot(part+'-swirl')
  p.get_by_text(label,exact=True).wait_for()
  p.wait_for_function("Number(document.querySelector('#prof').dataset.jaw)<.2")
  checks();shot(part+'-end')
  print('PASS',part,'speech, lip movement and end state',flush=True)
 assert sum(i.endswith('.mp3') and x in [200,206] for x,i in requests)>=2,requests[:15]
 for w,h in [(320,568),(360,740),(390,844),(412,915),(600,820),(820,1180),(900,420),(1280,720),(1440,900)]:
  p.set_viewport_size(dict(width=w,height=h));p.wait_for_timeout(140);checks()
  if w in [320,390,820,1280]:shot(str(w))
 print('PASS 9 viewport sizes',flush=True)
 p.emulate_media(reduced_motion='reduce')
 p.locator('#voice').tap()
 p.locator('#reset').tap()
 p.locator('[data-mix=sugar]').tap()
 p.get_by_text('Sugar dissolves',exact=True).wait_for()
 p.wait_for_timeout(250)
 assert p.locator('#voice').get_attribute('aria-pressed')=='true'
 assert float(p.locator('#prof').get_attribute('data-jaw') or 0)<=.2
 p.locator('#reset').tap()
 p.locator('.lessons').tap()
 p.locator('.student-chip').wait_for()
 p.locator('[data-act=settings]').tap()
 assert not p.locator('[data-act=provider]').count()
 p.locator('[data-act=back]').tap()
 p.locator('[data-act=tab-lab]').tap()
 p.locator('a[href="../"]').tap()
 p.locator('[data-mix=sand]').wait_for()
 assert not errors,errors
 print('PASS reset, muted replay, reduced motion, launch Class 6 and return from Labs without key setup')
 b.close()
