import asyncio, json
from playwright.async_api import async_playwright
async def run():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width':411,'height':846}, device_scale_factor=1.75, has_touch=True, is_mobile=True)
        cdp = await pg.context.new_cdp_session(pg)
        await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 6})
        await pg.add_init_script("""localStorage.setItem('lexstack.rehber','1'); window.__lt=[]; window.__mk=[];
          new PerformanceObserver(l=>{for(const e of l.getEntries()) window.__lt.push([Math.round(e.startTime),Math.round(e.duration),(e.attribution&&e.attribution[0]&&e.attribution[0].containerSrc)||''])}).observe({type:'longtask',buffered:true});
          let l=0, bs=0, kp=0; const f=(t)=>{ const c=document.documentElement.className; if(!bs&&c.includes('ac-basla')){bs=1;window.__mk.push(['basla',Math.round(t)]);} if(!kp&&document.querySelector('#acilis.bitti')){kp=1;window.__mk.push(['bitti',Math.round(t)]);}  if(l && t-l>100) window.__mk.push(['KARE '+Math.round(t-l), Math.round(t)]); l=t; requestAnimationFrame(f);}; requestAnimationFrame(f);""")
        await pg.goto('http://localhost:8765/index.html?azbellek=1&saat=gun')
        await pg.wait_for_timeout(12000)
        print('longtasks', await pg.evaluate('JSON.stringify(window.__lt)'))
        print('olaylar', await pg.evaluate('JSON.stringify(window.__mk.sort((a,b)=>a[1]-b[1]))'))
        await b.close()
asyncio.run(run())
