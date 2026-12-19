import asyncio
from playwright.async_api import async_playwright
T=['klasik','constantinopolis','ephesus','atlantis','petra','segovia','stonehenge','alexandria','colosseum','babylon','chichen','gugong']
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for t in T:
      for s in('gun','gece'):
        c=await b.new_context(viewport={'width':411,'height':891},device_scale_factor=2,service_workers='block',is_mobile=True,has_touch=True,locale='tr-TR');pg=await c.new_page();pg.on('pageerror',lambda e:print('HATA',t,e))
        await pg.add_init_script("localStorage.setItem('lexstack.rehber','1')")
        await pg.goto(f'http://127.0.0.1:8892/index.html?vip={0 if t=="klasik" else t}&saat={s}&muzik=0&kapat=yigin');await pg.wait_for_function("window.__lexstack&&!document.documentElement.classList.contains('acilis')",timeout=90000)
        await pg.add_style_tag(content="body *{visibility:hidden!important} #menu .mm-bg,#menu .mm-bg *,canvas.mm-canli{visibility:visible!important}")
        if s=='gun': await pg.evaluate("try{__menuCanli.birds(3)}catch(e){}")
        await pg.wait_for_timeout(9500 if t=='gugong' and s=='gece' else 9000 if t=='chichen' and s=='gun' else 5500);await pg.screenshot(path=f'top/{t}_{s}.png');await c.close()
    await b.close()
asyncio.run(main())
