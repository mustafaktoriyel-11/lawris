import asyncio, random
from playwright.async_api import async_playwright
O = '/home/claude/test/tarama/'
async def doldur(pg, n=9, seed=1):
    random.seed(seed)
    await pg.evaluate('window.__lexstack.board.reset()')
    for i in range(n):
        for k in range(random.randint(0, 4)):
            await pg.evaluate("window.__lexstack.act.%s()" % random.choice(['left', 'right']))
        await pg.evaluate("window.__lexstack.act.drop()"); await pg.wait_for_timeout(90)
async def yeni(b, q):
    pg = await b.new_page(viewport={'width':411,'height':891}, device_scale_factor=2)
    await pg.add_init_script("localStorage.setItem('lexstack.rehber','1'); localStorage.setItem('lexstack.deneme','1'); localStorage.setItem('lexstack.vipTest','constantinopolis');")
    await pg.goto('http://localhost:8765/index.html?muzik=0&' + q); await pg.wait_for_timeout(6000)
    return pg
async def run():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for saat in ['gun', 'gece']:
            pg = await yeni(b, 'saat=' + saat)
            await pg.screenshot(path=f'{O}00-menu-{saat}.png')
            await pg.evaluate('window.__lexstack.start()'); await pg.wait_for_timeout(800)
            for lv in range(9):
                await pg.evaluate(f'window.__lexstack.setLevel({lv})'); await pg.wait_for_timeout(2600)
                await doldur(pg, 8, lv); await pg.wait_for_timeout(1800)
                await pg.screenshot(path=f'{O}{lv+1:02d}-oyun-{saat}-lv{lv}.png')
            if saat == 'gun':
                await pg.evaluate('window.__lexstack.act.pause()'); await pg.wait_for_timeout(700)
                await pg.screenshot(path=f'{O}20-duraklat.png')
                await pg.evaluate('window.__lexstack.act.pause()'); await pg.wait_for_timeout(500)
                await pg.evaluate('window.__lexstack.gameOver()'); await pg.wait_for_timeout(1500)
                await pg.screenshot(path=f'{O}21-kanunyolu-ya-da-son.png')
                await pg.evaluate("(document.getElementById('tmVazgec')||{click(){}}).click()"); await pg.wait_for_timeout(1800)
                await pg.screenshot(path=f'{O}22-oyun-sonu.png')
            await pg.close()
        # Günlük Dava / Liberati, Hazine, ayarlar, albüm
        for saat in ['gun', 'gece']:
            pg = await yeni(b, 'saat=' + saat)
            await pg.evaluate('window.__lexstack.openDaily()'); await pg.wait_for_timeout(2000)
            await pg.screenshot(path=f'{O}30-gunluk-kart-{saat}.png')
            btn = await pg.evaluate("(() => { const bs=[...document.querySelectorAll('button')].filter(x=>x.offsetParent && /Duruşma|hearing|Open/i.test(x.textContent)); if(bs[0]){bs[0].click(); return bs[0].textContent;} return ''; })()")
            await pg.wait_for_timeout(3500); await doldur(pg, 7, 3); await pg.wait_for_timeout(1500)
            await pg.screenshot(path=f'{O}31-gunluk-oyun-{saat}.png')
            await pg.close()
        pg = await yeni(b, 'saat=gun')
        await pg.click('#mmDen'); await pg.wait_for_timeout(1200); await pg.screenshot(path=f'{O}40-hazine.png')
        await pg.keyboard.press('Escape'); await pg.goto('http://localhost:8765/index.html?muzik=0&saat=gun'); await pg.wait_for_timeout(6000)
        await pg.click('#mmGear'); await pg.wait_for_timeout(900); await pg.screenshot(path=f'{O}41-ayarlar.png')
        await pg.goto('http://localhost:8765/index.html?muzik=0&saat=gun'); await pg.wait_for_timeout(6000)
        await pg.click('#casesBox'); await pg.wait_for_timeout(1500); await pg.screenshot(path=f'{O}42-album.png')
        await b.close()
asyncio.run(run())
