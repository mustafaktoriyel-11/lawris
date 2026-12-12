# J8 benzeri: CPU 6x yavaş, düşük bellek kipi; mekân geçişi ve 4 satır silmede kare süreleri + JS profili
import asyncio, json, sys
from playwright.async_api import async_playwright
ADRES = sys.argv[1] if len(sys.argv) > 1 else ''
async def run():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width':411,'height':846}, device_scale_factor=1.75, has_touch=True, is_mobile=True)
        cdp = await pg.context.new_cdp_session(pg)
        await pg.add_init_script("localStorage.setItem('lexstack.rehber','1')")
        await pg.goto('http://localhost:8765/index.html?azbellek=1&saat=gun' + ADRES)
        await pg.wait_for_timeout(3000)
        await pg.evaluate('window.__lexstack.start()')
        await pg.wait_for_timeout(1500)
        await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 6})
        await pg.evaluate("""() => { window.__kt = []; let l = performance.now(); const f = (t) => { window.__kt.push([t, t - l]); l = t; requestAnimationFrame(f); }; requestAnimationFrame(f);
          window.__ev = []; const o = window.__lsOlay; window.__lsOlay = (a) => { window.__ev.push([performance.now(), a]); if (o) o(a); }; }""")
        sonuc = {}
        await pg.evaluate('window.__lexstack.setRows(6)')
        await pg.evaluate('''() => { const R = window.__lexstack.renderer, o = R._paintFrame.bind(R); window.__pf = [0,0]; R._paintFrame = (...a) => { const t = performance.now(); o(...a); window.__pf[0]++; window.__pf[1] += performance.now() - t; }; }''')
        if 'x=aslan' in ADRES: await pg.add_style_tag(content='#mascotLayer{display:none!important}')
        if 'x=renk' in ADRES: await pg.evaluate("(()=>{const st=document.documentElement.style, o=st.setProperty.bind(st); st.setProperty=(k,v,p)=>{ if(k==='--bg'||k==='--panel') return; o(k,v,p); };})()")
        if 'x=parilti' in ADRES: await pg.evaluate("window.__lexstack.renderer.shimmer=()=>{}")
        if 'x=hepsi' in ADRES:
            await pg.add_style_tag(content='#mascotLayer{display:none!important}')
            await pg.evaluate("(()=>{const st=document.documentElement.style, o=st.setProperty.bind(st); st.setProperty=(k,v,p)=>{ if(k==='--bg'||k==='--panel') return; o(k,v,p); }; window.__lexstack.renderer.shimmer=()=>{};})()")
        if 'zeminsiz' in ADRES: await pg.evaluate("document.documentElement.classList.remove('zemin')")
        await pg.wait_for_timeout(4000)
        for ad, js in [('mekan', "window.__lexstack.olcumSil(4,'tokmak',true)"),
                       ('mekan2', "(window.__lexstack.setRows(14), window.__lexstack.olcumSil(4,'kilic',true))")]:
            await pg.wait_for_timeout(4000)
            if ad == 'mekan':
                await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', {'interval': 500}); await cdp.send('Profiler.start')
            t0 = await pg.evaluate('performance.now()')
            await pg.evaluate(js)
            await pg.wait_for_timeout(3500)
            if ad == 'mekan':
                prof = (await cdp.send('Profiler.stop'))['profile']; json.dump(prof, open('/home/claude/test/j8/mekan.cpuprofile', 'w'))
            kt = await pg.evaluate(f'window.__kt.filter(x => x[0] > {t0}).map(x => Math.round(x[1]))')
            sonuc[ad] = kt
            print(await pg.evaluate(f'''JSON.stringify([...window.__kt.filter(x => x[0] > {t0} && x[1] > 90).map(x => [Math.round(x[0]-{t0}), 'KARE '+Math.round(x[1])]), ...window.__ev.filter(e => e[0] > {t0}-3000).map(e => [Math.round(e[0]-{t0}), e[1]])].sort((a,b)=>a[0]-b[0]))'''))
            pf = await pg.evaluate('window.__pf.map(Math.round)'); await pg.evaluate('window.__pf=[0,0]')
            print(ad, 'çerçeve', pf, 'kare', len(kt), 'en uzun', sorted(kt)[-6:], '>50ms:', sum(1 for x in kt if x > 50), 'toplam>50', sum(x for x in kt if x > 50))
        
        await b.close()
asyncio.run(run())
