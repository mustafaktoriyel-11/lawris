import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');H=[]
    c=await b.new_context(viewport={'width':360,'height':740},device_scale_factor=2,is_mobile=True,has_touch=True,locale='en-US');pg=await c.new_page();pg.on('pageerror',lambda e:H.append(str(e)));pg.on('response',lambda r:H.append(r.url) if r.status>=400 else None)
    await pg.add_init_script("localStorage.setItem('lexstack.rehber','1')")
    hz="window.__lexstack&&!document.documentElement.classList.contains('acilis')"
    await pg.goto('http://localhost:8892/index.html');await pg.wait_for_function(hz,timeout=90000)
    print('cüzdan anahtarları',await pg.evaluate("Object.keys(localStorage)"))
    await pg.evaluate("document.querySelector('.mm-vest').click()");await pg.wait_for_timeout(900);await pg.evaluate("document.querySelector('#vestiarium .mg-pan').scrollTop=1e5");await pg.wait_for_timeout(800);await pg.screenshot(path='/tmp/perf/s1.png')
    print('kart',await pg.evaluate("[...document.querySelectorAll('#vestiarium .mg-tema')].slice(-1).map(e=>e.innerText)"))
    print('önizleme düğmeleri',await pg.evaluate("[...[...document.querySelectorAll('#vestiarium .mg-tema')].slice(-1)[0].querySelectorAll('button')].map(b=>b.textContent+(b.disabled?' (kapalı)':''))"))
    # önizleme
    await pg.evaluate("[...[...document.querySelectorAll('#vestiarium .mg-tema')].slice(-1)[0].querySelectorAll('button')][0].click()");await pg.wait_for_timeout(9000)
    print('önizlemede tema',await pg.evaluate("[window.__lsVip,document.documentElement.className.includes('vip-gugong')]"));await pg.screenshot(path='/tmp/perf/s2.png')
    # SW + çevrimdışı
    await pg.goto('http://localhost:8892/index.html?vip=gugong&saat=gece');await pg.wait_for_function(hz,timeout=90000);await pg.wait_for_timeout(12000)
    await pg.reload();await pg.wait_for_function(hz,timeout=90000);await pg.wait_for_timeout(3000)
    await c.set_offline(True);await pg.reload();await pg.wait_for_function(hz,timeout=90000);await pg.wait_for_timeout(4000);await pg.screenshot(path='/tmp/perf/s3.png');print('çevrimdışı açıldı');print('hata',H[:6])
    await c.set_offline(False)
    await b.close()
asyncio.run(main())
