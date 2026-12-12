import asyncio
from playwright.async_api import async_playwright
async def run():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for q in ['', '?vip=constantinopolis', '?azbellek=1&deneme=1']:
            pg = await b.new_page(viewport={'width':411,'height':846})
            err = []
            pg.on('pageerror', lambda e: err.append(str(e)))
            pg.on('console', lambda m: err.append(m.text) if m.type == 'error' else None)
            await pg.add_init_script("localStorage.setItem('lexstack.rehber','1')")
            await pg.goto('http://localhost:8765/index.html' + q)
            await pg.wait_for_timeout(7000)
            bitti = await pg.evaluate("!!document.querySelector('#acilis.bitti')")
            await pg.evaluate('window.__lexstack.start()'); await pg.wait_for_timeout(800)
            await pg.evaluate("window.__lexstack.setRows(6)"); await pg.wait_for_timeout(500)
            await pg.evaluate("window.__lexstack.act.drop()"); await pg.wait_for_timeout(1500)
            print(q or 'normal', 'açılış bitti:', bitti, 'hatalar:', [e for e in err if 'google' not in e][:5])
            await pg.close()
        await b.close()
asyncio.run(run())
