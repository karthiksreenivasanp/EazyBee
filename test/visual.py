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

async def unscaled(pg):
    # the in-app Text size setting scales the root font; every label must follow it (it is the only text zoom in the APK)
    return await pg.evaluate("""() => { const sel = '.btn, .opt, .qtext, .chip, .stat, .tab, .nlabel, .unit b, .unit small, .fine, .note, h1, h2, h3, .msg, .field, .seg button, .cls-panel .subtitle';
      const els = [...document.querySelectorAll(sel)].filter(e => e.offsetParent).slice(0, 60), root = document.documentElement, was = root.style.fontSize;
      const big = els.map(e => parseFloat(getComputedStyle(e).fontSize)); root.style.fontSize = '100%';
      const small = els.map(e => parseFloat(getComputedStyle(e).fontSize)); root.style.fontSize = was;
      return els.map((e, i) => [e.className || e.tagName, +(big[i] / small[i]).toFixed(2)]).filter(([, r]) => r < 1.25).slice(0, 6); }""")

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
    if font: u = await unscaled(pg); check(f'{tag}: quiz text follows the Text size setting', not u, str(u))
    await answer_all(pg); await visit(pg, f'{tag}-results')
    await pg.click('.res-btns .btn.honey'); await pg.wait_for_selector('.home .path .node'); await pg.wait_for_timeout(500); await visit(pg, f'{tag}-home')
    if font: c = await clipped(pg); check(f'{tag}: home has no clipped elements', not c, str(c))
    if font: u = await unscaled(pg); check(f'{tag}: home text follows the Text size setting', not u, str(u))
    # roadmap: the bee's stop is the first lesson's class, and tapping it opens the class itself
    await pg.click('.node.current'); await pg.wait_for_selector('.cls-stage'); check(f'{tag}: the current stop opens its class', '#/class/c1s1' in pg.url, pg.url)
    await pg.goto(URL + '#/lesson/c1s1'); await pg.wait_for_selector('.hub .step'); await visit(pg, f'{tag}-hub')
    if font: c = await clipped(pg); check(f'{tag}: hub has no clipped elements', not c, str(c))
    if tag == 'std':
        # classroom: full-bleed world, caption over it, "Text" opens the dialogue-frame transcript, stepped hexagons, ▼ once a line has finished
        await pg.click('.step:nth-child(1)'); await pg.wait_for_selector('.cls-stage'); await pg.wait_for_timeout(600); await shot(pg, 'std-class')
        c = await pg.evaluate("""async () => { const st = getComputedStyle(document.documentElement), panel = document.querySelector('.cls-panel'), stage = document.querySelector('.cls-stage');
          const ring = getComputedStyle(document.querySelector('.cls-slot'), '::before').clipPath, r = stage.getBoundingClientRect(), p = panel.getBoundingClientRect();
          const out = { bleed: Math.round(r.left) <= 0 && Math.round(r.right) >= innerWidth, frameless: getComputedStyle(stage).borderImageSource === 'none',
                        caption: p.left >= r.left && p.right <= r.right && p.bottom <= r.bottom && p.top > r.top + r.height / 2, points: (ring.match(/%/g) || []).length / 2 };
          [...document.querySelectorAll('.cbtn')].find(b => b.textContent.includes('Text')).click(); await new Promise(f => setTimeout(f, 300));
          out.dlg = getComputedStyle(panel).borderImageSource === st.getPropertyValue('--f-dlg').trim();
          [...document.querySelectorAll('.cbtn')].find(b => b.textContent.includes('Text')).click(); return out; }""")
        check('class: the world fills the width, no frame round it', c['bleed'] and c['frameless'], str(c))
        check('class: the spoken line is a caption over the bottom of the scene', c['caption'], str(c))
        check('class: "Text" opens the transcript in the dialogue frame', c['dlg'], str(c))
        check('class: avatar rings are stepped hexagons', c['points'] >= 12, str(c))
        cs = await pg.evaluate("async () => [(await import('./audio.js')).currentSong(), location.hash]")
        check('music: the classroom plays its calm song', cs[0] == 'class', str(cs))
        try:
            await pg.wait_for_selector('.cls-panel.line-done', timeout=40000); n0 = await pg.evaluate("document.querySelectorAll('.cls-panel .subtitle p').length")
            await shot(pg, 'std-class-linedone')
            await pg.wait_for_function(f"document.querySelectorAll('.cls-panel .subtitle p').length > {n0}", timeout=40000)
            gone = await pg.evaluate("!document.querySelector('.cls-panel').classList.contains('line-done')")
            check('class: ▼ shows after a line and hides when the next starts', gone)
        except Exception as e: check('class: ▼ shows after a line and hides when the next starts', False, str(e).split(chr(10))[0])
        # story mode: the caption must leave the student's corner free
        await pg.evaluate("() => { const st = document.querySelector('.cls-stage'); st.className = 'cls-stage mode-story'; const c = document.querySelector('.cls-story .st-cap'); c.textContent = 'Science is everywhere!'; c.classList.add('on'); }")
        await pg.wait_for_timeout(900)
        cap = await pg.evaluate("""() => { const a = document.querySelector('.cls-story .st-cap').getBoundingClientRect(), b = document.querySelector('.cls-slot.pupil .cls-card').getBoundingClientRect();
          return { overlap: a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top, cap: [a.left, a.right, a.top, a.bottom].map(Math.round), kid: [b.left, b.right, b.top, b.bottom].map(Math.round) }; }""")
        await shot(pg, 'std-class-story')
        check("class: the story caption leaves the student's corner free", not cap['overlap'], str(cap))
        # quick check: the current line stays above the question, nothing overlaps
        q = await pg.evaluate("""async () => { const pn = document.querySelector('.cls-panel'), sub = pn.querySelector('.subtitle'); pn.classList.add('checking');
          sub.innerHTML = ['Idea 1: What science is.', 'Science is a way of thinking, observing and doing things.', 'Quick check!'].map((t, i, a) => `<p class="${i === a.length - 1 ? 'now' : ''}">${t}</p>`).join('');
          const box = document.createElement('div'); box.className = 'class-check';
          box.innerHTML = '<div class="qtype">Choose one</div><p class="qtext">Where can we find science?</p><div class="opts"><button class="opt">Everywhere around us</button><button class="opt">Only in a laboratory</button></div>';
          pn.append(box); await new Promise(f => setTimeout(f, 500));  // let the current line's slide-in finish
          const s = sub.getBoundingClientRect(), b = box.getBoundingClientRect(), last = sub.lastElementChild.getBoundingClientRect();
          const r = { subH: Math.round(s.height), lastBottom: Math.round(last.bottom), boxTop: Math.round(b.top) }; box.remove(); pn.classList.remove('checking'); return r; }""")
        check('class: quick check sits below the current line, nothing overlaps', q['subH'] > 16 and q['lastBottom'] <= q['boxTop'], str(q))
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
        # detailed art on the stage: 32×32 sprites, and animals idle by swapping frames (never two frames at once)
        hd = await pg.evaluate("""async () => { const { Scene } = await import('./scene.js');
          const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:0;top:0;width:340px;height:212px;z-index:9999'; document.body.append(host);
          const sc = new Scene(host, { bg: 'pond', cast: { f: ['frog', 40, 60, 3], b: ['bird', 110, 40, 2], t: ['tree', 130, 50, 4] }, beats: [] });
          await new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f)));
          const vb = [...host.querySelectorAll('.actor svg')].map(s => s.getAttribute('viewBox'));
          const fr = host.querySelector('.actor[data-id="f"] .hd-anim'), seen = new Set(); let both = 0;
          if (fr) for (let i = 0; i < 40; i++) { const v = [...fr.children].map(s => getComputedStyle(s).visibility === 'visible'); seen.add(v.join()); if (v.every(Boolean)) both++; await new Promise(f => setTimeout(f, 100)); }
          host.remove(); return { vb, seen: [...seen], both }; }""")
        check('stage: lesson actors use the detailed 32×32 art', hd['vb'].count('0 0 32 32') >= 3, str(hd['vb']))
        # an environment-aware stage: each actor sits where it really is (shadow on the real surface, submerged in
        # water) and moves the way that thing moves there; the backdrop's own clouds, water and stars move; no clutter
        live = await pg.evaluate("""async () => { const { Scene } = await import('./scene.js'), out = {};
          const casts = { sky: { a: ['tree', 112, 52, 4], b: ['frog', 66, 76, 3], c: ['sun', 130, 18, 2], d: ['shirt', 50, 46, 3] },
            pond: { f: ['fish', 50, 80, 2], g: ['frog', 120, 70, 3], m: ['mosquito', 132, 40, 2] },
            lab: { b: ['beaker', 50, 60, 3], m: ['magnet', 100, 50, 2] }, night: { g: ['galaxy', 80, 50, 5] } };
          for (const [bg, cast] of Object.entries(casts)) {
            const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:0;top:0;width:360px;height:225px;z-index:9999'; document.body.append(host);
            const sc = new Scene(host, { bg, cast, beats: [] });
            const opening = sc.stage.getAnimations().map(a => a.animationName);
            await new Promise(f => setTimeout(f, 600));
            const actors = {};
            for (const a of host.querySelectorAll('.actor')) { const w = a.querySelector('.idle'); actors[sc.actors[a.dataset.id].art] = { b: a.dataset.behaviour, env: a.dataset.env,
              moving: w.getAnimations().filter(x => x.playState === 'running').length, shadow: !!a.querySelector('.a-shadow:not([hidden])'), mask: getComputedStyle(a.querySelector('.a-body')).webkitMaskImage !== 'none',
              line: !!a.querySelector('.a-line:not([hidden])') }; }
            const layers = [...host.querySelectorAll('.st-layer')].filter(l => l.getAnimations({ subtree: true }).some(x => x.playState === 'running')).length;
            const gaps = []; let last = performance.now();
            await new Promise(done => { const t0 = last; const tick = now => { gaps.push(now - last); last = now; if (now - t0 < 2000) requestAnimationFrame(tick); else done(); }; requestAnimationFrame(tick); });
            gaps.sort((a, b) => a - b);
            out[bg] = { opening, actors, layers, clutter: host.querySelectorAll('.st-amb').length, p95: Math.round(gaps[Math.floor(gaps.length * 0.95)]), worst: Math.round(gaps[gaps.length - 1]) };
            host.remove();
          }
          return out; }""")
        A = {bg: v['actors'] for bg, v in live.items()}
        want = {('sky', 'tree'): ('ground', 'sway', True), ('sky', 'frog'): ('ground', 'hop', True), ('sky', 'sun'): ('air', 'glow', False), ('sky', 'shirt'): ('air', 'hang', False),
                ('pond', 'fish'): ('underwater', 'swim', False), ('pond', 'frog'): ('surface', 'paddle', False), ('pond', 'mosquito'): ('air', 'fly', False),
                ('lab', 'beaker'): ('floor', 'rest', True), ('lab', 'magnet'): ('wall', 'hover', True), ('night', 'galaxy'): ('air', 'spin', False)}
        bad = [f'{bg}/{art}: {A[bg][art]}' for (bg, art), (env, b, sh) in want.items() if A[bg][art]['env'] != env or A[bg][art]['b'] != b or A[bg][art]['shadow'] != sh]
        check('stage: each actor sits in its environment and moves like that thing (shadows on real surfaces)', not bad, str(bad))
        check('stage: things in the pond are seen through the water', A['pond']['fish']['mask'] and A['pond']['frog']['mask'] and not A['pond']['mosquito']['mask'], str(A['pond']))
        check('stage: a shirt outdoors hangs on a clothesline', A['sky']['shirt']['line'], str(A['sky']['shirt']))
        check('stage: resting things stay still; living and moving things move', A['lab']['beaker']['moving'] == 0 and all(A[bg][a]['moving'] for bg, a in [('sky', 'tree'), ('pond', 'fish'), ('sky', 'frog'), ('night', 'galaxy')]), str({k: {a: v['moving'] for a, v in x.items()} for k, x in A.items()}))
        check("stage: the backdrop's own clouds, water and stars move, with no extra clutter", all(live[bg]['layers'] >= 1 for bg in ('sky', 'pond', 'night')) and live['lab']['layers'] == 0 and all(v['clutter'] == 0 for v in live.values()), str({k: (v['layers'], v['clutter']) for k, v in live.items()}))
        tint = await pg.evaluate("""async () => { const { Scene } = await import('./scene.js');
          const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:0;top:0;width:360px;height:225px'; document.body.append(host);
          const sc = new Scene(host, { bg: 'lab', cast: { b: ['beaker', 70, 60, 4] }, beats: [] }); await sc.beat([0, 'tint', 'b', '#B08A5A']);
          const el = host.querySelector('.actor'), r = { filter: getComputedStyle(el.querySelector('.a-body')).filter, blob: getComputedStyle(el, '::before').content };
          host.remove(); return r; }""")
        check('stage: a colour change tints the picture itself (no blob behind it)', 'url(' in tint['filter'] and tint['blob'] in ('none', 'normal'), str(tint))
        moved = await pg.evaluate("""async () => { const { Scene } = await import('./scene.js'), A = await import('./audio.js'), was = A.mix.reduced; A.mix.reduced = true;
          const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:0;top:0;width:320px;height:200px'; document.body.append(host);
          const sc = new Scene(host, { bg: 'pond', cast: { f: ['fish', 112, 84, 2] }, beats: [] }); await sc.beat([0, 'move', 'f', 140, 76, 1500]);
          const r = host.querySelector('.actor').getBoundingClientRect(), st = sc.stage.getBoundingClientRect(), u = sc.unit;
          const out = { x: (r.left + r.width / 2 - st.left - sc.stage.clientLeft - sc.ox) / u, y: (r.top + r.height / 2 - st.top - sc.stage.clientTop - sc.oy) / u };
          A.mix.reduced = was; host.remove(); return out; }""")
        check('stage: with reduced motion a moved actor ends exactly where the story puts it', abs(moved['x'] - 140) < 1 and abs(moved['y'] - 76) < 1, str(moved))
        check('stage: a new scene opens with a transition', all('stIn' in v['opening'] for v in live.values()), str({k: v['opening'] for k, v in live.items()}))
        check('stage: animation stays smooth (95 % of frames under 34 ms, none over 120 ms)', all(v['p95'] <= 34 and v['worst'] <= 120 for v in live.values()), str({k: (v['p95'], v['worst']) for k, v in live.items()}))

        check('stage: the frog blinks (its frames take turns, never both at once)', len(hd['seen']) == 2 and hd['both'] == 0, str(hd))
        # music: every song renders through the real engine, audible and never clipping; each screen has its song
        mus = await pg.evaluate("""async () => { const A = await import('./audio.js'), { SONGS } = await import('./songs.js'), out = {};
          for (const n of Object.keys(SONGS)) { const c = new OfflineAudioContext(1, 44100 * 6, 44100); A.scheduleSong(c, c.destination, n, 0.05, 6);
            const d = (await c.startRendering()).getChannelData(0); let pk = 0, ss = 0; for (const v of d) { pk = Math.max(pk, Math.abs(v)); ss += v * v; }
            out[n] = [+pk.toFixed(3), +Math.sqrt(ss / d.length).toFixed(4)]; } return out; }""")
        check('music: every song plays, audible and never clipping', len(mus) == 3 and all(0.05 < pk < 0.95 and rms > 0.01 for pk, rms in mus.values()), str(mus))
        sfxr = await pg.evaluate("""async () => { const F = await import('./fx.js'), out = {};
          for (const n of Object.keys(F.SFX)) { const c = new OfflineAudioContext(1, 44100, 44100); F.SFX[n](c, 0.01);
            const d = (await c.startRendering()).getChannelData(0); let pk = 0; for (const v of d) pk = Math.max(pk, Math.abs(v)); out[n] = +pk.toFixed(3); } return out; }""")
        need = ['tap', 'good', 'bad', 'clink', 'grow', 'splash', 'sparkle']
        check('sound: every effect is audible and never clips, including the stage effects', all(n in sfxr for n in need) and all(0.01 < v < 0.95 for v in sfxr.values()), str(sfxr))
        songs = {}
        for route, sel in [('/home', '.home .node'), ('/store', '.shop-card')]:
            await pg.goto(URL + '#' + route); await pg.wait_for_selector(sel); await pg.wait_for_timeout(300)
            songs[route] = await pg.evaluate("async () => (await import('./audio.js')).currentSong()")
        check('music: home and store play the home song', songs.get('/home') == 'home' and songs.get('/store') == 'home', str(songs))
        # motion: the current stone bobs slowly; with reduced motion nothing keeps running
        await pg.goto(URL + '#/home'); await pg.wait_for_selector('.home .node.current'); await pg.wait_for_timeout(300)
        bob = await pg.evaluate("() => document.querySelector('.node.current .disc').getAnimations().map(a => [a.animationName, a.effect.getTiming().duration, a.playState])")
        check('motion: current stone bobs in two steps of at least 666 ms', any(n == 'nbob' and d >= 1332 and st == 'running' for n, d, st in bob), str(bob))
        # the selection cursor never covers an option's words or picture (lists and picture tiles, narrow and wide)
        cover = await pg.evaluate("""async () => {
          const art = '<svg width="56" height="56" viewBox="0 0 1 1"><rect width="1" height="1"/></svg>', out = [];
          for (const w of [300, 390]) {
            const box = document.createElement('div'); box.style.cssText = `position:absolute;left:0;top:200px;width:${w}px;z-index:99`;
            box.innerHTML = `<div class="opts"><button class="opt sel">Everywhere around us, even in the kitchen at home</button></div>
              <div class="opts grid3 pics" style="margin-top:24px">${['Leaf', 'Stem', 'Root', 'Seed', 'Bud'].map((t, i) => `<button class="opt${i === 4 ? ' sel' : ''}">${art}<span>${t}</span></button>`).join('')}</div>
              <div class="opts grid2" style="margin-top:24px"><button class="opt tfb sel">${art.replace(/56/g, '28')}True</button><button class="opt tfb">False</button></div>`;
            document.getElementById('app').append(box); await new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f)));
            for (const o of box.querySelectorAll('.opt.sel')) {
              const b = getComputedStyle(o, '::before'), r = o.getBoundingClientRect(), cs = getComputedStyle(o);
              const m = new DOMMatrix(b.transform === 'none' ? undefined : b.transform);
              const c = { l: r.left + parseFloat(cs.borderLeftWidth) + parseFloat(b.left) + m.e, t: r.top + parseFloat(cs.borderTopWidth) + parseFloat(b.top) + m.f };
              c.r = c.l + parseFloat(b.width); c.b = c.t + parseFloat(b.height);
              const rng = document.createRange(), parts = [...o.querySelectorAll('svg')].map(x => x.getBoundingClientRect());
              for (const n of [...o.childNodes, ...o.querySelectorAll('span')].flatMap(x => x.nodeType === 3 ? [x] : [...x.childNodes].filter(y => y.nodeType === 3))) { rng.selectNodeContents(n); parts.push(...rng.getClientRects()); }
              for (const q of parts) if (q.width && c.l < q.right - 1 && c.r > q.left + 1 && c.t < q.bottom - 1 && c.b > q.top + 1) out.push(`${w}px ${o.textContent.trim().slice(0, 12)}`);
              if (b.content === 'none' || !parseFloat(b.width)) out.push(`${w}px no cursor on ${o.textContent.trim().slice(0, 12)}`);
              const tile = !!o.closest('.grid2, .grid3');
              if (tile && c.b > r.top + 0.5) out.push(`${w}px pointer sits on its own tile frame`);
              for (const x of box.querySelectorAll('.opt')) { if (x === o) continue; const q = x.getBoundingClientRect(); if (c.l < q.right && c.r > q.left && c.t < q.bottom && c.b > q.top) out.push(`${w}px pointer covers ${x.textContent.trim()}`); }
            }
            box.remove();
          }
          return out; }""")
        check('cursor: the selection pointer never covers option words or pictures', not cover, str(cover))
        shake = await pg.evaluate("""async () => {
          const o = document.createElement('button'); o.className = 'opt'; o.textContent = 'x'; document.getElementById('app').append(o);
          o.classList.add('wrong'); const a = o.getAnimations()[0]; const xs = [];
          if (a) for (const t of [0.2, 0.7]) { a.currentTime = t * a.effect.getTiming().duration; xs.push(new DOMMatrix(getComputedStyle(o).transform).e); }
          o.remove(); return xs; }""")
        check('wrong answer: a visible two-step pixel shake', len(shake) == 2 and round(shake[0]) != round(shake[1]) and all(abs(x) >= 2 for x in shake), str(shake))
        await pg.evaluate("() => { const m = JSON.parse(localStorage.getItem('eb.mix') || '{}'); m.reduced = true; localStorage.setItem('eb.mix', JSON.stringify(m)); }")
        running = {}
        moving = "() => document.getAnimations().filter(a => a.playState === 'running' && a.effect.getTiming().duration > 1).map(a => a.animationName || a.id || 'js').slice(0, 5)"  # a 0.01 ms animation cannot move anything
        await pg.reload(); await pg.wait_for_selector('.home .node')
        for route, sel in [('/home', '.home .node'), ('/quiz/lesson/c1s1', '.qbody .qtype')]:
            await pg.goto(URL + '#' + route)
            try: await pg.wait_for_selector(sel, timeout=20000)
            except Exception: running[route + ' (did not open)'] = [await pg.evaluate("() => location.hash + ' | ' + (document.querySelector('.scr')?.className || '') + ' | ' + (document.querySelector('.modal')?.textContent || '').slice(0, 80)")]; continue
            await pg.wait_for_timeout(300)
            running[route] = await pg.evaluate(moving)
        await pg.goto(URL + '#/home'); await pg.wait_for_selector('.home .node.current'); await pg.click('.node.current'); await pg.wait_for_selector('.hub .step'); await pg.click('.step:nth-child(1)'); await pg.wait_for_selector('.cls-stage'); await pg.wait_for_timeout(300)
        running['/class'] = await pg.evaluate(moving)
        check('motion: reduced motion leaves no animation running on home, quiz and class', not any(running.values()), str(running))
        await pg.evaluate("() => { const m = JSON.parse(localStorage.getItem('eb.mix') || '{}'); m.reduced = false; localStorage.setItem('eb.mix', JSON.stringify(m)); }")
        await pg.goto(URL + '#/home'); await pg.reload(); await pg.wait_for_selector('.home .node')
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
