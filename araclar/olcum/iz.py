# Mekân geçişinde iz (trace): olay adına göre toplam süre (ana iş parçacığı + raster)
import asyncio, json, sys, collections
from playwright.async_api import async_playwright
ADRES = sys.argv[1] if len(sys.argv) > 1 else ''
JS = sys.argv[2] if len(sys.argv) > 2 else "window.__lexstack.olcumSil(4,'tokmak',true)"
async def run():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width':411,'height':846}, device_scale_factor=1.75, has_touch=True, is_mobile=True)
        cdp = await pg.context.new_cdp_session(pg)
        await pg.add_init_script("localStorage.setItem('lexstack.rehber','1')")
        await pg.goto('http://localhost:8765/index.html?azbellek=1&saat=gun' + ADRES)
        await pg.wait_for_timeout(3000)
        await pg.evaluate('window.__lexstack.start()')
        await pg.wait_for_timeout(1000)
        await pg.evaluate('window.__lexstack.setRows(6)')
        await pg.wait_for_timeout(4000)
        ev = []
        cdp.on('Tracing.dataCollected', lambda e: ev.extend(e['value']))
        done = asyncio.Event()
        cdp.on('Tracing.tracingComplete', lambda e: done.set())
        await cdp.send('Tracing.start', {'categories': 'devtools.timeline,disabled-by-default-devtools.timeline,v8.execute,blink,cc,gpu', 'transferMode': 'ReportEvents'})
        await pg.wait_for_timeout(300)
        await pg.evaluate(JS)
        await pg.wait_for_timeout(3000)
        await cdp.send('Tracing.end'); await done.wait()
        tot = collections.Counter(); n = collections.Counter()
        for e in ev:
            if e.get('ph') == 'X' and 'dur' in e:
                tot[e['name']] += e['dur']; n[e['name']] += 1
        for k, v in tot.most_common(28): print(round(v/1000), 'ms', n[k], k)
        await b.close()
asyncio.run(run())
