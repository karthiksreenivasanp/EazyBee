"""End-to-end test of the v2 app in Chromium against the live Supabase backend (real accounts, real AI).
Run: python3 test/e2e_v2.py  (serves ./public on :8765 first). Writes test/results/e2e.json and screenshots."""
import asyncio, json, os, random, string, time, sys
from playwright.async_api import async_playwright

URL = 'http://localhost:8765/index.html'
OUT = 'test/results'; os.makedirs(OUT + '/shots', exist_ok=True)
R = {'checks': [], 'timings': {}, 'accounts': {}}
def check(name, ok, detail=''):
    R['checks'].append({'name': name, 'ok': bool(ok), 'detail': str(detail)[:300]})
    print(('PASS ' if ok else 'FAIL ') + name + (f' — {detail}' if detail else ''), flush=True)

ANSWER_JS = """(wrong) => {
  const q = window.__eb.q; const box = document.querySelector('.class-check') || document.querySelector('.qbody');
  const t = q.t || q.type; const click = s => { const e = box.querySelector(s); if (!e) throw new Error('missing ' + s); e.click(); };
  if (['mcq','pic','ar'].includes(t)) { const i = wrong ? (q.a + 1) % (t === 'ar' ? 4 : q.o.length) : q.a; click(`.opt[data-i="${i}"]`); }
  else if (t === 'tf') { [...box.querySelectorAll('.tfb')].find(b => b.textContent.includes((wrong ? !q.a : q.a) ? 'True' : 'False')).click(); }
  else if (t === 'fill') { const v = wrong ? q.o.find(o => o !== q.a) : q.a; [...box.querySelectorAll('.chip')].find(c => c.dataset.v === v).click(); }
  else if (t === 'order') { const st = wrong ? [...q.steps].reverse() : q.steps; st.forEach(s => [...box.querySelectorAll('.chips .chip')].find(c => c.dataset.s === s).click()); }
  else if (t === 'match') { q.pairs.forEach(([a, b], k) => { [...box.querySelectorAll('.opt')].find(x => x.dataset.k === a).click(); const tgt = wrong ? q.pairs[(k + 1) % q.pairs.length][1] : b; [...box.querySelectorAll('.opt')].find(x => x.dataset.v === tgt).click(); }); }
  else if (t === 'case') { const boxes = box.querySelectorAll('.opts'); q.parts.forEach((p, k) => boxes[k].querySelector(`.opt[data-i="${wrong ? (p.a + 1) % p.o.length : p.a}"]`).click()); }
  return t;
}"""

async def answer_quiz(pg, n_wrong=0, label='quiz'):
    n = 0; wrong_left = n_wrong
    while True:
        await pg.wait_for_function("document.querySelector('.qfoot .btn.big') || document.querySelector('.results')", timeout=30000)
        if await pg.query_selector('.results'): break
        await pg.wait_for_function("window.__eb && window.__eb.q && document.querySelector('.qbody .qtype')")
        qid = await pg.evaluate("window.__eb.q.id")
        t = await pg.evaluate(ANSWER_JS, wrong_left > 0)
        wrong_left -= 1 if wrong_left > 0 else 0
        await pg.click('.qfoot .btn.big')  # Check
        await pg.wait_for_selector('.feedback', timeout=8000)
        await pg.click('.qfoot .btn.big')  # Continue
        n += 1
        await pg.wait_for_function(f"!window.__eb.q || window.__eb.q.id !== '{qid}' || document.querySelector('.results') || document.querySelector('.modal')", timeout=20000)
        if await pg.query_selector('.modal'):
            break
    return n

async def main():
    rnd = ''.join(random.choices(string.ascii_lowercase, k=6))
    async with async_playwright() as p:
        br = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
        ctx = await br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, bypass_csp=True)
        await ctx.add_init_script("localStorage.setItem('eb.mix', JSON.stringify({speed:1.25, music:0.2}))")
        pg = await ctx.new_page()
        errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('response', lambda r: errors.append(f'{r.status} {r.request.method} {r.url[:110]}') if r.status >= 400 and not r.url.endswith('audio/index.json') else None)
        t0 = time.time(); await pg.goto(URL); await pg.wait_for_selector('.welcome')
        R['timings']['welcome_visible_ms'] = round((time.time() - t0) * 1000)
        await pg.screenshot(path=f'{OUT}/shots/01-welcome.png')
        # ---- sign up a new student ----
        await pg.click('text=I\'m a student'); await pg.click('text=I am new'); await pg.click('text=Make my bee')
        await pg.fill('.field input', 'Asha'); await pg.click('.onb .btn.honey')
        await pg.click('.bee-grid .pick:nth-child(7)'); await pg.screenshot(path=f'{OUT}/shots/02-pick-bee.png'); await pg.click('.onb .btn.honey')
        await pg.click('.chips .chip:nth-child(1)'); await pg.click('.chips .chip:nth-child(9)'); await pg.click('.onb .btn.honey')
        pw = 'pw-' + rnd + '42'
        ins = await pg.query_selector_all('.field input'); await ins[0].fill(pw); await ins[1].fill(pw)
        t0 = time.time(); await pg.click('.onb .btn.honey')
        await pg.wait_for_selector('.idcard b', timeout=20000)
        R['timings']['signup_ms'] = round((time.time() - t0) * 1000)
        code = (await pg.text_content('.idcard b')).strip(); R['accounts']['student_code'] = code
        check('student sign-up gives a permanent ID', code.startswith('BEE-') and len(code) == 13, code)
        await pg.screenshot(path=f'{OUT}/shots/03-id-card.png')
        await pg.click('text=I wrote it down'); await pg.click('text=Start')
        n = await answer_quiz(pg, n_wrong=2, label='placement')
        check('placement check runs adaptively (6 questions)', n == 6, n)
        await pg.screenshot(path=f'{OUT}/shots/04-placement-result.png')
        await pg.click('.res-btns .btn.honey')
        await pg.wait_for_selector('.home .path .node')
        st = await pg.evaluate("({open: [...document.querySelectorAll('.node.open')].length, locked: [...document.querySelectorAll('.node.locked')].length, boot: window.__eb.boot_ms})")
        check('home path: first lesson open, rest locked', st['open'] == 1 and st['locked'] > 5, st)
        await pg.screenshot(path=f'{OUT}/shots/05-home.png')
        terms = await pg.evaluate("[...document.querySelectorAll('.seg.terms button')].map(b => b.textContent.trim())")
        check('terms named "Term 1" / "Term 2"', terms == ['Term 1', 'Term 2'], terms)
        # ---- lesson hub + classroom ----
        await pg.click('.node.current'); await pg.wait_for_selector('.hub .step')
        await pg.screenshot(path=f'{OUT}/shots/06-lesson-hub.png')
        await pg.click('.step:nth-child(1)'); await pg.wait_for_selector('.class .stage .actor')
        visemes, playing_samples = set(), 0
        t_class = time.time(); paused_ok = None; hand_ok = None; quick_checks = 0
        while time.time() - t_class < 240:
            if await pg.query_selector('.modal h2'):
                if 'Class complete' in (await pg.text_content('.modal h2')): break
                if 'another way' in (await pg.text_content('.modal h2')): await pg.click('.modal .btn:nth-child(2)')
            if await pg.query_selector('.class-check .opt:not([disabled])'):
                await pg.wait_for_timeout(400)
                if await pg.evaluate("document.querySelector('.cls-panel').classList.contains('line-done')"): R.setdefault('more_glyph_during_check', 0); R['more_glyph_during_check'] += 1
                await pg.evaluate(ANSWER_JS, False); quick_checks += 1; await pg.wait_for_timeout(300); continue
            v = await pg.evaluate("(() => { const vs = [...document.querySelectorAll('.class-mentor [data-v]')].filter(g => g.style.display !== 'none').map(g => g.dataset.v); const talking = document.querySelector('.class-mentor svg')?.classList.contains('talk'); return { v: vs[0], talking }; })()")
            if v['talking']: playing_samples += 1; visemes.add(v['v'])
            if paused_ok is None and playing_samples > 5:
                await pg.click('.cbtn:nth-child(3)'); await pg.wait_for_timeout(600)
                a = await pg.evaluate("document.querySelector('.subtitle').textContent"); await pg.wait_for_timeout(1200)
                b = await pg.evaluate("document.querySelector('.subtitle').textContent")
                vv = await pg.evaluate("[...document.querySelectorAll('.class-mentor [data-v]')].filter(g => g.style.display !== 'none').map(g => g.dataset.v)[0]")
                paused_ok = a == b and vv == 'X'
                await pg.click('.cbtn:nth-child(3)')
            if hand_ok is None and playing_samples > 15:
                await pg.click('.cbtn:nth-child(4)'); await pg.wait_for_selector('.chat-in input')
                await pg.fill('.chat-in input', 'Why do scientists observe things carefully?'); t0 = time.time(); await pg.click('.chat-in .send')
                await pg.wait_for_function("document.querySelectorAll('.msg.bot').length >= 2 && document.querySelectorAll('.msg.bot')[1].textContent.length > 20 && !document.querySelectorAll('.msg.bot')[1].classList.contains('thinking')", timeout=30000)
                R['timings']['doubt_first_text_ms'] = round((time.time() - t0) * 1000)
                ans = await pg.evaluate("document.querySelectorAll('.msg.bot')[1].textContent")
                try:
                    await pg.wait_for_selector('.speech-pill.on', timeout=10000)
                    await pg.click('.speech-pill .sp-btn:not(.stop)'); await pg.wait_for_timeout(500)
                    paused_pill = await pg.evaluate("document.querySelector('.speech-pill').classList.contains('paused')")
                    await pg.click('.speech-pill .sp-btn.stop'); await pg.wait_for_timeout(600)
                    stopped = await pg.evaluate("!document.querySelector('.speech-pill.on') && ![...document.querySelectorAll('.chat-bee [data-v]')].some(g => g.style.display !== 'none' && g.dataset.v !== 'X')")
                    check('speech control in chat: Pause then Stop silences the mentor', paused_pill and stopped, f'paused={paused_pill} stopped={stopped}')
                except Exception as e: check('speech control in chat: Pause then Stop silences the mentor', False, str(e)[:120])
                await pg.screenshot(path=f'{OUT}/shots/07-raise-hand.png')
                await pg.wait_for_timeout(2500)
                await pg.click('text=Resume class'); hand_ok = len(ans) > 20 and not any(w in ans for w in ('unavailable', 'credits', 'error'))
                check('raise hand → mentor answers the doubt (text + voice), then class resumes', hand_ok, ans[:120])
            await pg.wait_for_timeout(120)
        R['timings']['class_ms'] = round((time.time() - t_class) * 1000)
        await pg.screenshot(path=f'{OUT}/shots/08-class-done.png')
        check('classroom completes with quick checks', quick_checks >= 1 and await pg.query_selector('.modal h2') is not None, f'checks={quick_checks}')
        check('lip sync driven by real audio: several mouth shapes while speaking', len(visemes - {'X'}) >= 3, sorted(visemes))
        check('pause freezes narration and closes the mouth', paused_ok, paused_ok)
        check('no ▼ "more" marker while a quick check is open', not R.get('more_glyph_during_check'), R.get('more_glyph_during_check'))
        # ---- lesson quiz ----
        await pg.click('text=Start quiz')
        n = await answer_quiz(pg, 0)
        await pg.wait_for_selector('.results .res-row')
        res = await pg.evaluate("({stars: document.querySelectorAll('.res-stars span.on').length, pots: document.querySelector('.res-row div:nth-child(2) b').textContent, offline: !!document.querySelector('.results .note')?.textContent.includes('Saved on this phone')})")
        check('lesson quiz all correct → 3 stars and Pots from the server', res['stars'] == 3 and res['pots'] not in ('+0',) and not res['offline'], res)
        await pg.screenshot(path=f'{OUT}/shots/09-results.png')
        for _ in range(3):
            if await pg.query_selector('.modal'): await pg.click('.modal .btn', force=True); await pg.wait_for_timeout(400)
        await pg.click('.res-btns .btn.honey'); await pg.wait_for_selector('.hub')
        await pg.goto(URL + '#/home'); await pg.wait_for_selector('.home .node')
        st2 = await pg.evaluate("[...document.querySelectorAll('.node.open, .node.done')].length")
        check('passing a lesson unlocks the next one', st2 >= 2, st2)
        # ---- assignment (drag and drop with a real pointer) ----
        await pg.goto(URL + '#/assign/c1s1'); await pg.wait_for_selector('.tray .dchip')
        q = await pg.evaluate("(() => { const s = window.__eb; return null })()")
        assign = await pg.evaluate("fetch('data/content.json').then(r => r.json()).then(b => b.chapters[0].sections[0].assign)")
        for it in assign['items']:
            chip = await pg.query_selector(f'.dchip[data-id="{it["id"]}"]'); binel = await pg.query_selector(f'.bin[data-bin="{it["bin"]}"]')
            cb = await chip.bounding_box(); bb = await binel.bounding_box()
            await pg.mouse.move(cb['x'] + cb['width'] / 2, cb['y'] + cb['height'] / 2); await pg.mouse.down()
            await pg.mouse.move(bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2, steps=8); await pg.mouse.up()
        await pg.screenshot(path=f'{OUT}/shots/10-assignment.png')
        await pg.click('.qfoot .btn.big'); await pg.wait_for_selector('.feedback')
        fb = await pg.text_content('.feedback b')
        check('drag-and-drop assignment graded correct', 'All correct' in fb, fb)
        await pg.wait_for_function("document.querySelector('.qfoot .btn.big').textContent === 'Continue'", timeout=20000)
        await pg.click('.qfoot .btn.big'); await pg.wait_for_selector('.results')
        # ---- recall ----
        await pg.goto(URL + '#/recall'); await pg.wait_for_selector('.flash, .empty')
        n_cards = 0
        while await pg.query_selector('.flash') and n_cards < 3:
            await pg.click('text=Show answer'); await pg.wait_for_selector('.btn.grade')
            if n_cards == 0: await pg.screenshot(path=f'{OUT}/shots/11-recall.png')
            await pg.click('.btn.grade.leaf'); n_cards += 1; await pg.wait_for_timeout(250)
        check('Recall shows picture cards and schedules them (FSRS)', n_cards >= 3, n_cards)
        mem = await pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('eb.cache')).memory).length")
        srv = 0
        for _ in range(10):
            srv = await pg.evaluate("import('./cloud.js').then(async C => (await C.sb.from('item_memory').select('item_id,due')).data.length)")
            if srv >= 3: break
            await pg.wait_for_timeout(500)
        check('review schedule saved on this phone and in the cloud', mem >= 3 and srv >= 3, f'local={mem} cloud={srv}')
        # ---- a late session reply must not cover the screen the student moved to ----
        finishes = []
        async def slow_finish(r):
            finishes.append(round(time.time() % 1000, 1)); await asyncio.sleep(4)
            try: await r.continue_()
            except Exception: pass  # the page may have dropped or retried the request meanwhile
        await pg.route('**/rest/v1/rpc/finish_session*', slow_finish)
        await pg.goto(URL + '#/cards/c1s1'); await pg.wait_for_selector('.flash')
        last = "document.querySelector('.recall .qbar i')?.style.width === '100%'"
        for _ in range(30):
            await pg.click('text=Show answer'); await pg.wait_for_selector('.btn.grade'); await pg.click('.btn.grade.leaf')
            await pg.wait_for_function(f"{last} || !!document.querySelector('.flash-ctl .btn.honey')")
            if await pg.evaluate(last): break
        await pg.goto(URL + '#/store'); await pg.wait_for_selector('.shop-card'); await pg.wait_for_timeout(7000)
        away = await pg.evaluate("({store: !!document.querySelector('.scr.store .shop-card'), results: !!document.querySelector('.scr.results')})")
        # same for a quiz, and leaving must not skip the quiz's own follow-up work (closing doubts the student has now mastered)
        resolves = []
        pg.on('request', lambda r: resolves.append(r.url) if r.url.endswith('/resolve') else None)
        await pg.goto(URL + '#/quiz/lesson/c1s1'); await pg.wait_for_selector('.qbody .qtype')
        qlast = "document.querySelector('.quiz .qbar i, .qbar i')?.style.width === '100%'"
        for _ in range(40):
            await pg.wait_for_function("window.__eb && window.__eb.q && document.querySelector('.qbody .qtype')")
            qid = await pg.evaluate('window.__eb.q.id')
            await pg.evaluate(ANSWER_JS, False); await pg.click('.qfoot .btn.big'); await pg.wait_for_selector('.feedback', timeout=8000); await pg.click('.qfoot .btn.big')
            await pg.wait_for_function(f"{qlast} || (window.__eb.q && window.__eb.q.id !== '{qid}')")
            if await pg.evaluate(qlast): break
        await pg.goto(URL + '#/store'); await pg.wait_for_selector('.shop-card'); await pg.wait_for_timeout(7000)
        away['quiz'] = await pg.evaluate("({store: !!document.querySelector('.scr.store .shop-card'), results: !!document.querySelector('.scr.results')})")
        away['resolve_calls'] = len(resolves)
        away['mastery'] = await pg.evaluate("import('./cloud.js').then(C => Object.fromEntries(Object.entries(C.S.mastery || {}).filter(([k]) => k.startsWith('c1s1')).map(([k, v]) => [k, +(+v).toFixed(2)])))")
        away['finish_requests'] = finishes
        await pg.unroute('**/rest/v1/rpc/finish_session*')
        check('a late session reply does not cover the screen the student moved to', away['store'] and not away['results'] and away['quiz']['store'] and not away['quiz']['results'], away)
        check('leaving during the wait still closes mastered doubts', away['resolve_calls'] >= 1, away)
        # ---- store ----
        await pg.goto(URL + '#/store'); await pg.wait_for_selector('.shop-card')
        pots = int(await pg.text_content('.stat.pots b'))
        await pg.screenshot(path=f'{OUT}/shots/12-store.png')
        if pots >= 15:
            card = pg.locator('.shop-card', has_text='Bow tie'); await card.locator('.btn').click()
            await pg.click('.modal .btn.honey'); await pg.wait_for_timeout(1500)
            st = await pg.evaluate("({h: location.hash, scr: document.querySelector('.scr')?.className, modal: document.querySelector('.modal')?.textContent, toast: document.querySelector('#toast')?.textContent, cards: document.querySelectorAll('.shop-card').length, body: document.querySelector('.store-body')?.textContent.slice(0,80)})")
            print('STORE STATE', st); await pg.screenshot(path=f'{OUT}/shots/12b-after-buy.png')
            await pg.locator('.shop-card', has_text='Bow tie').locator('.btn').click(); await pg.wait_for_timeout(1200)
            await pg.wait_for_timeout(800); worn = await pg.evaluate("!!document.querySelector('.store-preview .cos-neck')")
            print('AFTER WEAR', await pg.evaluate("({toast: document.querySelector('#toast')?.textContent, btn: [...document.querySelectorAll('.shop-card')].find(c => c.textContent.includes('Bow tie'))?.querySelector('.btn').textContent, eq: JSON.parse(localStorage.getItem('eb.cache')).student.equipped})"))
            pots2 = int(await pg.text_content('.stat.pots b'))
            check('store: buy and wear a costume (server-validated Pots)', worn and pots2 <= pots - 10, f'{pots}→{pots2} worn={worn}')
        else: check('store: enough Pots to buy', False, pots)
        # ---- me + grown-up link code ----
        await pg.goto(URL + '#/me'); await pg.wait_for_selector('.me-top')
        await pg.screenshot(path=f'{OUT}/shots/13-me.png')
        await pg.click('text=Link a grown-up'); await pg.wait_for_selector('.modal .idcard.code b')
        link = (await pg.text_content('.modal .idcard.code b')).strip(); await pg.click('.modal .btn')
        # ---- grown-up in another browser ----
        g = await (await br.new_context(viewport={'width': 412, 'height': 915}, bypass_csp=True)).new_page()
        await g.goto(URL); await g.click("text=I'm a grown-up"); await g.click('.seg button[data-t="new"]'); await g.wait_for_function("document.querySelectorAll('.field input').length === 3")
        gmail = f'parent-{rnd}@example.com'; R['accounts']['guardian'] = gmail
        f = await g.query_selector_all('.field input'); await f[0].fill('Meena'); await f[1].fill(gmail); await f[2].fill('Pw-' + rnd + '99')
        await g.click('.auth-body .btn.honey'); await g.wait_for_selector('.parent .kids')
        await g.click('text=Add a child'); f = await g.query_selector_all('.link-form .field input')
        await f[0].fill(code.replace('BEE-', 'bee ')); await f[1].fill(link); await g.click('.link-form .btn.honey')
        await g.wait_for_selector('.kid', timeout=15000); await g.click('.kid'); await g.wait_for_selector('.rep-row')
        rep = await g.evaluate("({name: document.querySelector('.rep-head b').textContent, lessons: document.querySelector('.me-stats b').textContent, mastery: document.querySelectorAll('.rep-ch')[1].querySelectorAll('.rep-row').length, doubts: document.querySelectorAll('.doubts li').length})")
        check('grown-up links with ID + code and sees analytics and mastery', rep['name'] == 'Asha' and rep['lessons'].startswith('1/') and rep['mastery'] > 0, rep)
        await g.screenshot(path=f'{OUT}/shots/14-parent-report.png', full_page=True)
        check('grown-up sees the child’s saved doubt', rep['doubts'] >= 1, rep['doubts'])
        # ---- navigation ----
        await pg.goto(URL + '#/home'); await pg.wait_for_selector('.home'); await pg.click('.node.done'); await pg.wait_for_selector('.hub')
        await pg.go_back(); await pg.wait_for_selector('.home')
        check('back navigation returns to the path', True)
        # ---- responsive / text scale ----
        bad = []
        for (w, h) in [(320, 568), (360, 740), (412, 915), (768, 1024)]:
            for scale in (100, 130):
                await pg.set_viewport_size({'width': w, 'height': h})
                await pg.evaluate(f"document.documentElement.style.fontSize = '{scale}%'")
                for path in ['#/home', '#/lesson/c1s1', '#/store', '#/me', '#/quiz/lesson/c1s2']:
                    await pg.goto(URL + path); await pg.wait_for_timeout(700)
                    await pg.evaluate(f"document.documentElement.style.fontSize = '{scale}%'"); await pg.wait_for_timeout(250)
                    ov = await pg.evaluate("""(() => { const W = document.querySelector('#app').getBoundingClientRect().right + 1; const out = [];
                      document.querySelectorAll('.scr *').forEach(e => { if (e.closest('.sheet,.toast,.ghost,.stage,.node,.cos,.av-bee,.sky-bees,.path-scroll .node-bee')) return; const r = e.getBoundingClientRect(); if (r.width && r.right > W + 0.5) out.push(e.className || e.tagName); });
                      const clip = [...document.querySelectorAll('.scr .btn, .scr .next-card, .scr .step, .scr .stat, .scr .cbtn, .scr .tab, .scr .unit')].filter(e => e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2).map(e => e.className + ':' + e.textContent.trim().slice(0, 20));
                      const sw = document.querySelector('.scr').scrollWidth > document.querySelector('.scr').clientWidth + 1; return { out: out.concat(clip).slice(0, 4), sw }; })()""")
                    if ov['out'] or ov['sw']: bad.append(f'{w}x{h}@{scale}% {path}: {ov}')
            if w == 320: await pg.screenshot(path=f'{OUT}/shots/15-small-320-text130.png')
        check('no clipped text or overflowing UI at 320–768 px and 100–130% text', not bad, bad[:6])
        # ---- performance under 4x CPU throttle ----
        await pg.set_viewport_size({'width': 390, 'height': 844}); await pg.evaluate("document.documentElement.style.fontSize = '100%'")
        cdp = await ctx.new_cdp_session(pg); await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
        t0 = time.time(); await pg.goto(URL + '#/home'); await pg.wait_for_selector('.home .node')
        R['timings']['home_load_cpu4x_ms'] = round((time.time() - t0) * 1000)
        R['timings']['boot_cpu4x_ms'] = await pg.evaluate("window.__eb.boot_ms")
        nav = await pg.evaluate("(async () => { const t = performance.now(); location.hash = '#/store'; await new Promise(r => { const i = setInterval(() => { if (document.querySelector('.shop-card')) { clearInterval(i); r(); } }, 16); }); return Math.round(performance.now() - t); })()")
        R['timings']['nav_to_store_cpu4x_ms'] = nav
        heap = await pg.evaluate("performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null"); R['timings']['js_heap_mb'] = heap
        await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 1})
        check('no JavaScript errors', not errors, errors[:5])
        await br.close()
    json.dump(R, open(f'{OUT}/e2e.json', 'w'), indent=1)
    print('TIMINGS', json.dumps(R['timings']))
    print('ACCOUNTS', json.dumps(R['accounts']))
    print(f"{sum(c['ok'] for c in R['checks'])}/{len(R['checks'])} passed")

def cleanup():
    # delete only the accounts this run created (never by pattern: real users share the same email shapes)
    import subprocess
    emails = [e for e in [R['accounts'].get('guardian'), ('bee-' + R['accounts']['student_code'][4:].lower() + '@students.eazybee.app') if R['accounts'].get('student_code') else None] if e]
    if not emails: return
    js = "import { createClient } from '@supabase/supabase-js'; const a = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } }); const want = new Set(JSON.parse(process.argv[1])); const { data } = await a.auth.admin.listUsers({ perPage: 1000 }); for (const u of data.users) if (want.has(u.email)) await a.auth.admin.deleteUser(u.id);"
    if os.environ.get('SUPABASE_SECRET_KEY'): subprocess.run(['node', '--input-type=module', '-e', js, json.dumps(emails)])

async def guarded():
    try: await main()
    except Exception as e:
        print('ABORTED', type(e).__name__, str(e).split('\n')[0]); json.dump(R, open(f'{OUT}/e2e.json', 'w'), indent=1); raise
try: asyncio.run(guarded())
finally: cleanup()
