import asyncio,cv2,numpy as np
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for s in('gun','gece'):
      c=await b.new_context(viewport={'width':411,'height':891},device_scale_factor=2,service_workers='block',is_mobile=True,has_touch=True,locale='tr-TR');pg=await c.new_page();pg.on('pageerror',lambda e:print('HATA',e))
      await pg.add_init_script("localStorage.setItem('lexstack.rehber','1')")
      await pg.goto(f'http://127.0.0.1:8892/index.html?vip=gugong&saat={s}&muzik=0&kapat=yigin');await pg.wait_for_function("window.__lexstack&&!document.documentElement.classList.contains('acilis')",timeout=90000)
      F=[]
      for i in range(6 if s=='gun' else 24):
        await pg.screenshot(path='t.png');F.append(cv2.imread('t.png'));await pg.wait_for_timeout(700)
      if s=='gun': cv2.imwrite('c.jpg',np.vstack([np.hstack([f[900:1170,20:420] for f in F[1:5]]),np.hstack([f[380:650,0:400] for f in F[1:5]])]),[1,92]);G=F
      else:
        cv2.imwrite('d.jpg',np.vstack([np.hstack([F[i][360:660] for i in z]) for z in((2,4),(6,10),(17,20),(22,23))]),[1,92])
        cv2.imwrite('e.jpg',np.vstack([cv2.resize(np.hstack([f[925:1010,40:340] for f in q]),None,fx=2,fy=2) for q in(G[1:4],F[8:11])]),[1,92])
    await b.close()
asyncio.run(main())
