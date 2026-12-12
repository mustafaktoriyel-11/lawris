# Kullanım: sunucu 8765'te açıkken `python3 -I araclar/bot/haklar.py` — Deneme modunda bir oyunda üç kanun yolu kartını (İstinaf/Temyiz/Yenileme) sırayla dener; ekran görüntüleri hk0–2.png, rapor satırlarını yazdırır, sonra kayıtları temizler.
import asyncio
from playwright.async_api import async_playwright
OLDUR = """(()=>{const L=window.__lexstack,B=L.board; for(let y=2;y<B.grid.length;y++) for(let x=0;x<B.grid[0].length;x++) if((x+y)%7) B.grid[y][x]={type:'sutun',golden:false,rot:0,lx:0,ly:0,id:999}; L.act.drop(); L.act.drop(); L.act.drop(); return L.state})()"""
async def olur(pg):
    for k in range(10):
        st = await pg.evaluate(OLDUR)
        if st != 'play': return st
        await pg.wait_for_timeout(300)
    return st
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, is_mobile=True, has_touch=True, locale='tr-TR')
        pg = await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script("localStorage['lexstack.rehber']='1'")
        await pg.goto('http://localhost:8765/index.html?saat=gun&deneme=1'); await pg.wait_for_timeout(4000)
        await pg.evaluate("localStorage.removeItem('lexstack.istinafHediye'); localStorage.setItem('lexstack.best','30000'); window.__lexstack.denarius.ekle(40)")
        # erken ölüm: kart yok
        await pg.evaluate("window.__lexstack.start()"); await pg.wait_for_timeout(600)
        print('erken', await olur(pg))
        await pg.evaluate("document.getElementById('over').hidden=true; window.__lexstack.start()"); await pg.wait_for_timeout(600)
        await pg.evaluate("window.__lexstack.setLevel(3)"); await pg.wait_for_timeout(800)
        for i, ad in enumerate(['istinaf','temyiz','yenileme']):
            st = await olur(pg); await pg.wait_for_timeout(400)
            await pg.screenshot(path=f'hk{i}.png')
            print(ad, st, await pg.evaluate("document.getElementById('tmBaslik').textContent + ' | ' + document.getElementById('tmOde').textContent + ' | reklam gizli: ' + document.getElementById('tmReklam').hidden"))
            await pg.click('#tmOde'); await pg.wait_for_timeout(2500)
            print('  bakiye', await pg.evaluate("window.__lexstack.denarius.bakiye()"))
        print('dördüncü', await olur(pg))
        rep = await pg.evaluate("""import('./js/deneme.js?v=' + (document.querySelector('script[src*="main.js"]')?.src.split('v=')[1] || '1')).then(m=>m.buildReport())""")
        print('\n'.join(l[-420:] for l in rep.split('\n') if 'istinaf' in l or 'Kanun' in l))
        await pg.evaluate("localStorage.removeItem('lexstack.deneme'); localStorage.removeItem('lexstack.istinafHediye'); localStorage.removeItem('lexstack.best')")
        await pg.goto('http://localhost:8765/index.html?deneme=0'); await pg.wait_for_timeout(300)
        print(errs)
        await b.close()
asyncio.run(main())
