# Kullanım: sunucu 8765'te açıkken `python3 -I araclar/bot/tur.py` — düşük bellek kipinde (?azbellek=1) Concilium tur geçişinde sahne rengi pişirme/ön pişirme olaylarını listeler (v121 doğrulaması).
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script("localStorage['lexstack.rehber']='1'")
        await pg.goto('http://localhost:8765/index.html?saat=gun&azbellek=1&fps=1'); await pg.wait_for_timeout(4500)
        await pg.evaluate("(()=>{const e=window.__lsOlay; window.__k=[]; window.__lsOlay=(a)=>{window.__k.push(Math.round(performance.now())+' '+a); e&&e(a)}})()")
        await pg.evaluate("window.__lexstack.start()"); await pg.wait_for_timeout(600)
        await pg.evaluate("window.__lexstack.setRows(8*8+5)"); await pg.wait_for_timeout(2500)
        await pg.evaluate("window.__lexstack.olcumSil(1,'sutun',true)"); await pg.wait_for_timeout(2500)   # aşama III
        await pg.evaluate("window.__k.push('--- tur geçişi')")
        await pg.evaluate("window.__lexstack.olcumSil(2,'sutun',true)"); await pg.wait_for_timeout(1500)   # yeni tur
        print('rows', await pg.evaluate("window.__lexstack.rows"), 'level', await pg.evaluate("window.__lexstack.level"))
        for l in await pg.evaluate("window.__k"):
            if 'sahne' in l or 'önPiş' in l or '---' in l or 'sil' in l: print(l)
        print(errs)
        await b.close()
asyncio.run(main())
