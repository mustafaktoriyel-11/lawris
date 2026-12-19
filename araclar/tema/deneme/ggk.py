import asyncio,cv2,numpy as np
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    c=await b.new_context(viewport={'width':411,'height':891},device_scale_factor=2,service_workers='block',is_mobile=True,has_touch=True,locale='tr-TR');pg=await c.new_page();pg.on('pageerror',lambda e:print('HATA',e))
    await pg.add_init_script("localStorage.setItem('lexstack.rehber','1')")
    w=lambda:pg.wait_for_function("window.__lexstack&&!document.documentElement.classList.contains('acilis')",timeout=90000)
    await pg.goto('http://127.0.0.1:8892/index.html?vip=gugong&saat=gun&muzik=0');await w();await pg.wait_for_timeout(800);await pg.evaluate("__menuCanli.birds()");F=[]
    for i in range(14): await pg.wait_for_timeout(350);await pg.screenshot(path='t.png');F.append(cv2.imread('t.png'))
    cv2.imwrite('gg_d1.png',F[-1]);cv2.imwrite('c.jpg',np.vstack([np.hstack([f[370:560] for f in F[6:8]]),np.hstack([f[370:560] for f in F[11:13]])]),[1,92])
    cv2.imwrite('e.jpg',cv2.resize(F[-1][880:1180,100:700],None,fx=2,fy=2))
    await pg.goto('http://127.0.0.1:8892/index.html?vip=gugong&saat=gece&muzik=0');await w();await pg.wait_for_timeout(9500);await pg.screenshot(path='gg_g1.png')
    await b.close()
asyncio.run(main())
