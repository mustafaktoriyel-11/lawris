import asyncio, sys
from playwright.async_api import async_playwright
async def olc(b, gizle):
    pg = await b.new_page(viewport={'width':411,'height':846}, device_scale_factor=1.75, is_mobile=True, has_touch=True)
    cdp = await pg.context.new_cdp_session(pg)
    await pg.add_init_script("localStorage.setItem('lexstack.rehber','1')")
    await pg.goto('http://localhost:8765/index.html?azbellek=1&grafik=dusuk&muzik=0')
    await pg.wait_for_timeout(6000)
    await pg.evaluate('window.__lexstack.start()'); await pg.wait_for_timeout(1500)
    if gizle: await pg.add_style_tag(content='#mascotLayer{display:none!important}')
    await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 6})
    await pg.evaluate("""() => { window.__kt = []; let l = performance.now(); const f = (t) => { window.__kt.push([t, t - l]); l = t; requestAnimationFrame(f); }; requestAnimationFrame(f); }""")
    sonuc = []
    for i in range(3):
        await pg.wait_for_timeout(2500)
        t0 = await pg.evaluate('performance.now()')
        await pg.evaluate("window.__lexstack.applyGolden({type:'sutun', rot:0, x:%d, y:12})" % (2 + i * 2))
        await pg.wait_for_timeout(2500)
        kt = await pg.evaluate(f'window.__kt.filter(x => x[0] > {t0}).map(x => Math.round(x[1]))')
        sonuc.append((max(kt), sum(1 for x in kt if x > 50), len(kt)))
    await pg.close(); return sonuc
async def run():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        print('normal', await olc(b, False))
        print('kedisiz', await olc(b, True))
        await b.close()
asyncio.run(run())
