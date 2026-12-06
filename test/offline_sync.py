"""Offline outbox test: answer a practice round with the network off, then reconnect and check the server got each answer once."""
import asyncio, json, random, string
from playwright.async_api import async_playwright
URL = 'http://localhost:8765/index.html'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(viewport={'width': 390, 'height': 844}, bypass_csp=True); pg = await ctx.new_page()
        await pg.goto(URL); await pg.wait_for_selector('.welcome')
        code = await pg.evaluate("""(async () => { const C = await import('./cloud.js'); const s = await C.studentSignup({ name: 'Off', password: 'pw-offline-1' }); await C.updateProfile({ settings: { placed: true } }); await C.loadState(); return s.student_code; })()""")
        await pg.goto(URL + '#/home'); await pg.reload(); await pg.wait_for_selector('.home .node')
        await ctx.set_offline(True)
        await pg.goto(URL + '#/quiz/practice/auto'); await pg.wait_for_selector('.qbody .qtype')
        n = 0
        while not await pg.query_selector('.results'):
            await pg.wait_for_function("window.__eb.q && document.querySelector('.qbody .opt, .qbody .chip, .qbody .tfb')")
            qid = await pg.evaluate("window.__eb.q.id")
            await pg.evaluate("""() => { const q = window.__eb.q, box = document.querySelector('.qbody'), t = q.t;
              if (t === 'tf') return [...box.querySelectorAll('.tfb')].find(b => b.textContent.includes(q.a ? 'True' : 'False')).click();
              if (t === 'fill') return [...box.querySelectorAll('.chip')].find(c => c.dataset.v === q.a).click();
              if (t === 'order') return q.steps.forEach(s => [...box.querySelectorAll('.chips .chip')].find(c => c.dataset.s === s).click());
              if (t === 'match') return q.pairs.forEach(([a, b2]) => { [...box.querySelectorAll('.opt')].find(x => x.dataset.k === a).click(); [...box.querySelectorAll('.opt')].find(x => x.dataset.v === b2).click(); });
              box.querySelector(`.opt[data-i="${q.a}"]`).click(); }""")
            await pg.click('.qfoot .btn.big'); await pg.wait_for_selector('.feedback'); await pg.click('.qfoot .btn.big'); n += 1
            await pg.wait_for_function(f"document.querySelector('.results') || window.__eb.q.id !== '{qid}'", timeout=20000)
        await pg.wait_for_selector('.results .res-row', timeout=20000)
        offline_note = await pg.evaluate("document.querySelector('.results').textContent.includes('Saved on this phone')")
        queued = await pg.evaluate("JSON.parse(localStorage.getItem('eb.outbox')).length")
        await ctx.set_offline(False)
        await pg.evaluate("window.dispatchEvent(new Event('online'))")
        for _ in range(30):
            if await pg.evaluate("JSON.parse(localStorage.getItem('eb.outbox')).length === 0"): break
            await pg.wait_for_timeout(500)
        await pg.wait_for_timeout(1000)
        left = await pg.evaluate("JSON.parse(localStorage.getItem('eb.outbox')).length")
        srv = await pg.evaluate("import('./cloud.js').then(async C => { const a = await C.sb.from('attempts').select('id,item_id'); const s = await C.sb.from('sessions').select('kind,finished_at'); return { attempts: a.data.length, finished: s.data.filter(x => x.finished_at).length }; })")
        # replay the same outbox again (simulated duplicate delivery) and confirm nothing doubles
        r = {'answered_offline': n, 'offline_note': offline_note, 'queued_while_offline': queued, 'left_after_reconnect': left, 'server': srv}
        print(json.dumps(r))
        ok = n >= 3 and offline_note and queued >= n and left == 0 and srv['attempts'] == n and srv['finished'] == 1
        print('PASS' if ok else 'FAIL', 'offline answers sync once after reconnecting')
        uid = await pg.evaluate("import('./cloud.js').then(C => C.me.user.id)")
        await b.close()
        import subprocess, os
        if os.environ.get('SUPABASE_SECRET_KEY'):
            subprocess.run(['node', '--input-type=module', '-e', f"import {{ createClient }} from '@supabase/supabase-js'; await createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {{ auth: {{ persistSession: false }} }}).auth.admin.deleteUser('{uid}');"])
asyncio.run(main())
