"""Live config test: a season switched on in the database appears in an open app within seconds (no reinstall)."""
import asyncio, json, os, subprocess, time
from playwright.async_api import async_playwright
U = 'http://localhost:8765/index.html'
def sql(q): subprocess.run(['bash', 'scripts/sb.sh', 'sql', '-c', q], check=True, capture_output=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await (await b.new_context(viewport={'width': 390, 'height': 844}, bypass_csp=True)).new_page()
        await pg.goto(U); await pg.wait_for_selector('.welcome')
        uid = await pg.evaluate("(async () => { const C = await import('./cloud.js'); await C.studentSignup({ name: 'Cfg', password: 'pw-cfg-1234' }); await C.updateProfile({ settings: { placed: true } }); return C.me.user.id; })()")
        try:
            await pg.goto(U + '#/home'); await pg.reload(); await pg.wait_for_selector('.home .node'); await pg.wait_for_timeout(2500)
            before = await pg.evaluate("document.documentElement.className")
            t0 = time.time()
            sql("""update app_config set active = true, value = '{"id":"diwali","banner":{"title":"Diwali Science Week","text":"Materials quests are live!","art":"sun"}}', updated_at = now() where key = 'season';""")
            try:
                await pg.wait_for_function("document.documentElement.classList.contains('season-diwali') && document.querySelector('.season-banner')", timeout=20000)
            except Exception:
                print('DBG', await pg.evaluate("import('./cloud.js').then(C => ({ cfg: C.CFG, cls: document.documentElement.className, chans: C.sb.getChannels().map(c => c.topic + ':' + c.state), hash: location.hash }))")); raise
            ms = round((time.time() - t0) * 1000)
            await pg.screenshot(path='test/results/shots/16-season-live.png')
            banner = await pg.text_content('.season-banner')
            sql("update app_config set active = false, value = '{\"id\":\"none\"}' where key = 'season';")
            await pg.wait_for_function("!document.documentElement.classList.contains('season-diwali')", timeout=20000)
            print(json.dumps({'before': before, 'applied_live_ms': ms, 'banner': banner}))
            print('PASS live season switch reaches an open app and switches back')
        finally:
            await b.close()
            subprocess.run(['node', '--input-type=module', '-e', f"import {{ createClient }} from '@supabase/supabase-js'; await createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {{ auth: {{ persistSession: false }} }}).auth.admin.deleteUser('{uid}');"])
asyncio.run(main())
