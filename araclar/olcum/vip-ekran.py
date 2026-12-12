import asyncio, sys, random
from playwright.async_api import async_playwright
OUT='/home/claude/test/vip/'
async def run():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required'])
        for tema in ['0','constantinopolis']:
            for lv,saat in [(0,'gun'),(5,'gun'),(9,'gece')]:
                pg = await b.new_page(viewport={'width':411,'height':891}, device_scale_factor=2, has_touch=True, is_mobile=True)
                await pg.add_init_script("localStorage.setItem('lexstack.rehber','1')")
                await pg.goto(f'http://localhost:8765/index.html?vip={tema}&saat={saat}&muzik=0')
                await pg.wait_for_timeout(2500)
                await pg.evaluate('window.__lexstack.start()')
                await pg.wait_for_timeout(500)
                await pg.evaluate(f'window.__lexstack.setLevel({lv})')
                random.seed(lv)
                for i in range(9):
                    mv = random.choice(['left','right'])
                    for k in range(random.randint(0,4)):
                        await pg.evaluate(f'window.__lexstack.act.{mv} ? window.__lexstack.act.{mv}() : 0')
                    await pg.evaluate("window.__lexstack.act.hard ? window.__lexstack.act.hard() : (window.__lexstack.act.drop && window.__lexstack.act.drop())")
                    await pg.wait_for_timeout(120)
                await pg.wait_for_timeout(2200)
                await pg.screenshot(path=f'{OUT}{tema}_lv{lv}.png')
                if lv==0:
                    await pg.evaluate('window.__lexstack.act.pause()')
                    await pg.wait_for_timeout(600)
                    await pg.screenshot(path=f'{OUT}{tema}_pause.png')
                await pg.close()
        await b.close()
asyncio.run(run())
