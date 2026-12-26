"""Layout regression with temporary local profiles, real actions and no network."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json
out=Path('test/results/science')
out.mkdir(exist_ok=True,parents=True)
url=Path(os.environ.get('EB_SCIENCE_FILE','dist/EazyBee.html')).absolute().as_uri()
sizes=[(320,568),(360,740),(375,667),(390,844),(430,932),(568,320),(844,390),(1024,768)]
issues=[]
def check(name,actions='',capture=False):
    global n
    n+=1
    found=pg.evaluate("""actions=>{
        const $=sel=>document.querySelector(sel);
        const all=sel=>[...document.querySelectorAll(sel)];
        for(const act of actions) $('[data-act="'+act+'"]').click();
        const result=[];
        const box=e=>e.getBoundingClientRect();
        if(view.scrollWidth>view.clientWidth+1||document.body.scrollWidth>innerWidth+1)result.push('page too wide');
        const check=(el,why)=>result.push((el.className||el.dataset.act||el.tagName)+' '+why);
        for(const el of all('button,header,footer,.heading,.identity,.scores>div,.card,nav,.segments,.ask-options,.row strong,.current-lab,.lab-tabs,.special,.kid-picker,.profile-banner,.kid-option,.asker,.round-label')){
            if(!el.clientWidth)continue;
            if(el.scrollWidth>el.clientWidth+2 && !el.matches('.flag,.nav-talk,.station-link,.hexa,.asker,.round-label,.chapter-name'))check(el,'overflow '+el.scrollWidth+'/'+el.clientWidth);
            if(el.matches('.top button,.identity button,.name-entry,.student-row,.kid-option,.choose-teacher,nav button,.sub button,.ask-chip')&&(box(el).height<43.9||box(el).width<43.9))check(el,'small target');
        }
        for(const el of all('.kid:not(.reward-sky .kid)')){
            const {width:w,height:h}=box(el);
            const limit=el.closest('.student-chip')?34:el.closest('.asker')?40:el.closest('.student-row')?44:el.closest('.featured-kid')?80:60;
            if(w>limit+.2||w<30||Math.abs(w-h)>1)check(el,[w,h,limit]);
            const parent=box(el.parentElement);
            if(el.closest('.student-chip,.identity,.student-row,.asker,.featured-kid')&&Math.abs(box(el).top+h/2-(parent.top+parent.height/2))>3)check(el,'off centre');
        }
        for (const selector of ['.top button','nav:not([hidden]) button','.kid-option','.identity>*','.student-row>span','.lesson-controls button','.ask-options button']){
            const items=all(selector).map(box).filter(x=>x.width);
            for(let j=0;j<items.length;j++) for(const a of items.slice(j+1)){
                const b=items[j];
                if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)result.push('overlap '+selector);
            }
        }
        const nav=all('nav:not([hidden]) button').map(box);
        if(innerWidth<760&&nav.length&&nav.some(r=>Math.abs(r.bottom-nav[0].bottom)>1.5||Math.abs(r.width-nav[0].width)>1.5))result.push('uneven navigation');
        const actor=$('.station .hero'),label=$('.station:first-child .copy');
        if(actor&&label&&box(label).right>box(actor).left+1)result.push('teacher overlaps lesson');
        if(/(pp?[.]|pages?) *[0-9]/i.test(view.innerText))result.push('page label');
        return result;
    }""",actions.split())
    if found:
        print(width,large,name,found[:6],flush=True)
        issues.append((width,large,name,found))
    if capture:
        pg.wait_for_timeout(100)
        pg.screenshot(path=out/('layout-'+str(width)+'-'+name+'.png'))
with sync_playwright() as pw:
    b=pw.chromium.launch(channel=os.environ.get('EB_CHROME','chrome'),headless=True)
    for large in [False,True]:
        pg=b.new_page(is_mobile=True,device_scale_factor=1,has_touch=True,reduced_motion='reduce',offline=True)
        pg.set_default_timeout(8000)
        pg.on('pageerror',lambda e:issues.append(str(e)))
        pg.on('request',lambda r:issues.append(r.url[:65]) if r.url.startswith('http') else None)
        pg.add_init_script("""localStorage.setItem('eb.science.guest.v1',JSON.stringify({chapter:1,xp:1234567,large:%s,mastery:{'c1s1.what':0.36}}));
          localStorage.setItem('eb.science.students.v1',JSON.stringify({active:'guest',people:[{id:'guest',name:'WWWWWWWWWWWWWWWWWW',avatar:'Pip'}]}));"""%json.dumps(large))
        pg.goto(url)
        pg.wait_for_selector('.student-chip')
        pg.evaluate('document.fonts.ready')
        for width,height in sizes:
            pg.set_viewport_size(dict(width=width,height=height))
            capture=(large and width==320) or (not large and width==390)
            n=0
            check('home',capture=capture)
            check('switch','students',capture)
            check('customise','edit',capture)
            check('profiles','back')
            check('progress','back tab-progress',capture)
            check('settings','settings')
            check('practice','back tab-practice',capture)
            check('flashcard','cards')
            check('reveal','flip')
            check('teachers','back tab-learn teachers',capture)
            check('talk','back talk',capture)
            check('labs','back tab-lab',capture)
            check('drag','work6')
            check('experiment','back 1')
            check('chapters','back tab-learn choose')
            for number in range(1,13):
                check('chapter '+str(number),str(number))
                if number<12:pg.evaluate("document.querySelector('[data-act=choose]').click()")
            check('guide','choose 1 guide')
            check('intro','back node0',capture)
            check('question','go',capture)
            pg.evaluate("document.querySelector('[data-index]').click()")
            check('feedback','check')
            check('resume','back')
            pg.reload()
            pg.wait_for_selector('.student-chip')
            if not issues:print('PASS',width,height,'large' if large else 'default',n,'screens')
        pg.close()
    b.close()
assert not issues,issues[:4]
print('PASS compact portraits, centred controls, 18-character nicknames, seven-digit XP and width checks across 16 layouts')
