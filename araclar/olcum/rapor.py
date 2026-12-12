import asyncio
from playwright.async_api import async_playwright
async def run():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width':411,'height':846}, device_scale_factor=1.75, is_mobile=True, has_touch=True)
        cdp = await pg.context.new_cdp_session(pg)
        err=[]; pg.on('pageerror', lambda e: err.append(str(e)))
        await pg.add_init_script("localStorage.setItem('lexstack.rehber','1')")
        await pg.goto('http://localhost:8765/index.html?deneme=1&azbellek=1&grafik=dusuk&muzik=0')
        await pg.wait_for_timeout(6000)
        await pg.evaluate('window.__lexstack.start()'); await pg.wait_for_timeout(1500)
        await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 6})
        await pg.evaluate('window.__lexstack.setRows(5)')
        for i in range(14):
            await pg.evaluate("window.__lexstack.act.drop()"); await pg.wait_for_timeout(500)
            if i % 4 == 1: await pg.evaluate("window.__lexstack.olcumSil(%d,'tokmak',true)" % (1 + i % 3))
            await pg.wait_for_timeout(900)
        await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 1})
        await pg.evaluate('window.__lexstack.gameOver()'); await pg.wait_for_timeout(1500)
        r = await pg.evaluate("import('./js/deneme.js?v=133').then(m => m.buildReport())")
        print([l for l in r.split('\n') if l.startswith('#')][:1], err)
        await b.close()
asyncio.run(run())
