"""Visual checks for the pixel skin: frames on every shared component, no clipping on narrow phones with large
text, season colours still visible, long Indian-script text wraps inside frames. Saves screenshots to
test/results/skin/. Creates one student and one grown-up and deletes exactly those two afterwards."""
import asyncio, json, os, random, string, subprocess, sys
from playwright.async_api import async_playwright

URL = 'http://localhost:8765/index.html'
OUT = 'test/results/skin'; os.makedirs(OUT, exist_ok=True)
ACC, FAILS = {}, []
ANSWER_JS = open('test/e2e_v2.py').read().split('ANSWER_JS = """')[1].split('"""')[0]
FRAMED = '.btn, .chip, .stat, .opt, .tab.on, .tabs'  # inactive tabs sit inside the framed bar (approved mockup)

def check(name, ok, detail=''):
    print(('PASS ' if ok else 'FAIL ') + name + (f' — {detail}' if detail and not ok else ''), flush=True)
    if not ok: FAILS.append(name)

async def shot(pg, name): await pg.wait_for_timeout(250); await pg.screenshot(path=f'{OUT}/{name}.png')

async def unframed(pg):
    return await pg.evaluate("""sel => [...document.querySelectorAll(sel)].filter(e => e.offsetParent && !getComputedStyle(e).borderImageSource.includes('data:image/svg')).map(e => e.className).slice(0, 5)""", FRAMED)

async def clipped(pg):
    return await pg.evaluate("""() => { const scr = document.querySelector('.scr'); const bad = [];
      if (scr && scr.scrollWidth > scr.clientWidth + 1) bad.push('screen');
      for (const e of document.querySelectorAll('.btn, .opt, .chip, .stat, .tab, .step, .next-card, .unit, .row-btn, .shop-card, .msg, .feedback, .kid'))
        if (e.offsetParent && e.scrollWidth > e.clientWidth + 1) bad.push(e.className);
      return bad.slice(0, 5); }""")

async def visit(pg, name, framed=True):
    await shot(pg, name)
    if framed:
        u = await unframed(pg); check(f'{name}: frames on buttons, chips, pills, options, tabs', not u, str(u))

async def answer_all(pg):
    while True:
        await pg.wait_for_function("document.querySelector('.qfoot .btn.big') || document.querySelector('.results')", timeout=30000)
        if await pg.query_selector('.results'): return
        await pg.wait_for_function("window.__eb && window.__eb.q && document.querySelector('.qbody .qtype')")
        qid = await pg.evaluate('window.__eb.q.id')
        await pg.evaluate(ANSWER_JS, False); await pg.click('.qfoot .btn.big'); await pg.wait_for_selector('.feedback', timeout=8000)
        await pg.click('.qfoot .btn.big')
        await pg.wait_for_function(f"!window.__eb.q || window.__eb.q.id !== '{qid}' || document.querySelector('.results') || document.querySelector('.modal')", timeout=20000)
        if await pg.query_selector('.modal'): await pg.click('.modal .btn', force=True)

async def student_flow(br, vw, vh, tag, font=None):
    ctx = await br.new_context(viewport={'width': vw, 'height': vh}, device_scale_factor=2, bypass_csp=True)
    pg = await ctx.new_page()
    if font: await pg.add_init_script(f"document.addEventListener('DOMContentLoaded', () => document.documentElement.style.fontSize = '{font}')")
    rnd = ''.join(random.choices(string.ascii_lowercase, k=6))
    await pg.goto(URL); await pg.wait_for_selector('.welcome'); await pg.wait_for_timeout(600); await visit(pg, f'{tag}-welcome')
    await pg.click("text=I'm a student"); await pg.click('text=I am new'); await pg.click('text=Make my bee')
    await pg.fill('.field input', 'Asha'); await pg.click('.onb .btn.honey')
    await pg.click('.bee-grid .pick:nth-child(3)'); await visit(pg, f'{tag}-pick'); await pg.click('.onb .btn.honey')
    await pg.click('.chips .chip:nth-child(1)'); await visit(pg, f'{tag}-interests'); await pg.click('.onb .btn.honey')
    pw = 'pw-' + rnd + '42'; ins = await pg.query_selector_all('.field input'); await ins[0].fill(pw); await ins[1].fill(pw)
    await pg.click('.onb .btn.honey'); await pg.wait_for_selector('.idcard b', timeout=20000)
    code = (await pg.text_content('.idcard b')).strip(); ACC.setdefault('students', []).append(code)
    await visit(pg, f'{tag}-idcard')
    await pg.click('text=I wrote it down'); await pg.click('text=Start')
    await pg.wait_for_selector('.qbody .qtype'); await visit(pg, f'{tag}-quiz')
    if font: c = await clipped(pg); check(f'{tag}: quiz has no clipped elements', not c, str(c))
    await answer_all(pg); await visit(pg, f'{tag}-results')
    await pg.click('.res-btns .btn.honey'); await pg.wait_for_selector('.home .path .node'); await pg.wait_for_timeout(500); await visit(pg, f'{tag}-home')
    if font: c = await clipped(pg); check(f'{tag}: home has no clipped elements', not c, str(c))
    await pg.click('.node.current'); await pg.wait_for_selector('.hub .step'); await visit(pg, f'{tag}-hub')
    if font: c = await clipped(pg); check(f'{tag}: hub has no clipped elements', not c, str(c))
    if tag == 'std':
        # classroom: dialogue-frame transcript, framed stage, stepped hexagons, ▼ once a line has finished
        await pg.click('.step:nth-child(1)'); await pg.wait_for_selector('.cls-stage'); await pg.wait_for_timeout(600); await shot(pg, 'std-class')
        c = await pg.evaluate("""() => { const st = getComputedStyle(document.documentElement), panel = document.querySelector('.cls-panel'), stage = document.querySelector('.cls-stage');
          const ring = getComputedStyle(document.querySelector('.cls-slot'), '::before').clipPath;
          return { dlg: getComputedStyle(panel).borderImageSource === st.getPropertyValue('--f-dlg').trim(), stage: getComputedStyle(stage).borderImageSource === st.getPropertyValue('--f-btn').trim(),
                   radius: getComputedStyle(stage).borderTopLeftRadius, points: (ring.match(/%/g) || []).length / 2 }; }""")
        check('class: transcript uses the dialogue frame', c['dlg'], str(c)); check('class: stage uses the button frame, square corners', c['stage'] and c['radius'] == '0px', str(c))
        check('class: avatar rings are stepped hexagons', c['points'] >= 12, str(c))
        try:
            await pg.wait_for_selector('.cls-panel.line-done', timeout=40000); n0 = await pg.evaluate("document.querySelectorAll('.cls-panel .subtitle p').length")
            await shot(pg, 'std-class-linedone')
            await pg.wait_for_function(f"document.querySelectorAll('.cls-panel .subtitle p').length > {n0}", timeout=40000)
            gone = await pg.evaluate("!document.querySelector('.cls-panel').classList.contains('line-done')")
            check('class: ▼ shows after a line and hides when the next starts', gone)
        except Exception as e: check('class: ▼ shows after a line and hides when the next starts', False, str(e).split(chr(10))[0])
        await pg.goto(URL + '#/home'); await pg.wait_for_selector('.home .node')
    for route, sel in [('/store', '.shop-card'), ('/me', '.me-top'), ('/recall', '.flash, .empty')]:
        await pg.goto(URL + '#' + route); await pg.wait_for_selector(sel); await pg.wait_for_timeout(400); await visit(pg, f'{tag}-{route[1:]}')
        if font: c = await clipped(pg); check(f'{tag}: {route} has no clipped elements', not c, str(c))
    return ctx, pg

async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        ctx, pg = await student_flow(br, 390, 844, 'std')
        # home path: one dirt trail per chapter path, from the first stone's centre to the last
        await pg.goto(URL + '#/home'); await pg.wait_for_selector('.home .path .node'); await pg.wait_for_timeout(400)
        t = await pg.evaluate("""() => { const p = document.querySelector('.path'), svg = p.querySelector(':scope > svg.trail'); if (!svg) return null;
          const box = p.getBoundingClientRect(), c = d => { const r = d.getBoundingClientRect(); return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2]; };
          const ds = [...p.querySelectorAll('.node .disc')], nums = svg.querySelector('path').getAttribute('d').match(/-?[0-9.]+/g).map(Number);
          return { first: c(ds[0]), last: c(ds.at(-1)), start: nums.slice(0, 2), endY: nums.at(-1) }; }""")
        ok = t and abs(t['first'][0] - t['start'][0]) <= 2 and abs(t['first'][1] - t['start'][1]) <= 2 and abs(t['last'][1] - t['endY']) <= 2
        check('home: trail runs from the first stone to the last', bool(ok), str(t))
        await pg.set_viewport_size({'width': 400, 'height': 844}); await pg.evaluate("window.dispatchEvent(new Event('resize'))"); await pg.wait_for_timeout(400)
        await pg.click('.seg.terms button:nth-child(2)'); await pg.wait_for_selector('.home .path .node'); await pg.click('.seg.terms button:nth-child(1)'); await pg.wait_for_selector('.home .path .node'); await pg.wait_for_timeout(400)
        n = await pg.evaluate("() => [...document.querySelectorAll('.path')].map(p => p.querySelectorAll(':scope > svg.trail').length)")
        check('home: exactly one trail per path after resize and term switch', all(x == 1 for x in n) and len(n) > 0, str(n))
        await pg.set_viewport_size({'width': 390, 'height': 844}); await shot(pg, 'std-home-trail')
        # every backdrop at the lesson-card stage ratio and the class stage ratio, actors at their authored places
        r = await pg.evaluate("""async () => { const { Scene } = await import('./scene.js'); const c = await (await fetch('data/content.json')).json();
          const by = {}; for (const ch of c.chapters) for (const s of ch.sections) for (const k of s.concepts) if (k.story && !by[k.story.bg]) by[k.story.bg] = k.story;
          const wrap = document.createElement('div'); wrap.id = 'bdtest'; wrap.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#222;overflow:auto;display:grid;grid-template-columns:340px 340px;gap:8px;padding:8px';
          document.body.append(wrap); const out = [];
          for (const [bg, st] of Object.entries(by)) for (const h of [212, 306]) { const host = document.createElement('div'); host.style.cssText = `width:340px;height:${h}px;position:relative`;
            wrap.append(host); const sc = new Scene(host, st); sc.stage.style.height = h + 'px'; sc.stage.style.aspectRatio = 'auto'; await new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f)));
            sc.layout(); host.querySelectorAll('.actor.hidden').forEach(a => a.classList.remove('hidden'));
            const b = sc.bg.getBoundingClientRect(); out.push([bg, h, Math.round(b.width), Math.round(b.height), getComputedStyle(sc.stage).backgroundImage.startsWith('linear-gradient')]); }
          return out; }""")
        bad = [x for x in r if abs(x[3] - x[2] * 100 / 160) > 1.5 or not x[4]]
        check('backdrops: all 10 placed on the 160×100 board with continuing letterbox', len(r) == 20 and not bad, str(bad or len(r)))
        await pg.screenshot(path=f'{OUT}/std-backdrops.png', full_page=False)
        el = await pg.query_selector('#bdtest'); await el.evaluate('e => e.style.position = "absolute"'); await pg.set_viewport_size({'width': 720, 'height': 2400}); await pg.wait_for_timeout(300); await pg.screenshot(path=f'{OUT}/std-backdrops.png')
        await pg.set_viewport_size({'width': 390, 'height': 844}); await el.evaluate('e => e.remove()')
        # long Devanagari text with no spaces must wrap inside its chat bubble
        await pg.goto(URL + '#/home'); await pg.wait_for_selector('.home .node'); await pg.click('.node.current'); await pg.wait_for_selector('.hub .step')
        await pg.click('text=Ask Prof. Hexa'); await pg.wait_for_selector('.chat-log')
        w = await pg.evaluate("""() => { const log = document.querySelector('.chat-log'); const m = document.createElement('div'); m.className = 'msg me';
          m.textContent = 'वि'.repeat(30); log.append(m); return [m.getBoundingClientRect().right, log.getBoundingClientRect().right]; }""")
        await shot(pg, 'std-chat'); check('chat: long Devanagari text stays inside the chat log', w[0] <= w[1] + 1, str(w))
        # season colours still show
        await pg.goto(URL + '#/home'); await pg.wait_for_selector('.home .node')
        bg = await pg.evaluate("() => { document.documentElement.classList.add('season-diwali'); return getComputedStyle(document.getElementById('app')).backgroundColor; }")
        await shot(pg, 'std-home-diwali'); check('season: diwali background colour still applies', bg == 'rgb(255, 243, 224)', bg)
        # grown-up screens
        g = await (await br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, bypass_csp=True)).new_page()
        rnd = ''.join(random.choices(string.ascii_lowercase, k=6)); gmail = f'parent-{rnd}@example.com'; ACC['guardian'] = gmail
        await g.goto(URL); await g.click("text=I'm a grown-up"); await g.click('.seg button[data-t="new"]'); await g.wait_for_function("document.querySelectorAll('.field input').length === 3")
        f = await g.query_selector_all('.field input'); await f[0].fill('Meena'); await f[1].fill(gmail); await f[2].fill('Pw-' + rnd + '99')
        await visit(g, 'grownup-signup'); await g.click('.auth-body .btn.honey'); await g.wait_for_selector('.parent .kids'); await visit(g, 'grownup-home')
        # narrow phone with large text
        await student_flow(br, 320, 640, 'narrow', font='130%')
        await br.close()

def cleanup():
    emails = [ACC['guardian']] if ACC.get('guardian') else []
    emails += ['bee-' + c[4:].lower() + '@students.eazybee.app' for c in ACC.get('students', [])]
    if not emails or not os.environ.get('SUPABASE_SECRET_KEY'): return print('CLEANUP skipped', emails)
    js = "import { createClient } from '@supabase/supabase-js'; const a = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } }); const want = new Set(JSON.parse(process.argv[1])); const { data } = await a.auth.admin.listUsers({ perPage: 1000 }); let n = 0; for (const u of data.users) if (want.has(u.email)) { const r = await a.auth.admin.deleteUser(u.id); if (!r.error) n++; } console.log('CLEANUP deleted', n, 'of', want.size);"
    subprocess.run(['node', '--input-type=module', '-e', js, json.dumps(emails)])

try: asyncio.run(main())
finally: cleanup()
print(f'\n{len(FAILS)} failed' if FAILS else '\nALL PASS'); sys.exit(1 if FAILS else 0)
