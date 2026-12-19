import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for t in('gugong','atlantis','klasik'):
      c=await b.new_context(viewport={'width':411,'height':891},device_scale_factor=2.625,service_workers='block',is_mobile=True,has_touch=True,locale='tr-TR');pg=await c.new_page();pg.on('pageerror',lambda e:print('HATA',t,e))
      await pg.add_init_script("localStorage.setItem('lexstack.rehber','1')")
      await pg.goto(f'http://127.0.0.1:8892/index.html?vip={t if t!="klasik" else 0}&saat=gun&muzik=0');await pg.wait_for_function("window.__lexstack&&!document.documentElement.classList.contains('acilis')",timeout=90000)
      await pg.evaluate('__lexstack.start()');await pg.wait_for_timeout(700)
      await pg.evaluate("()=>{const b=__lexstack.board;let id=900;for(const [t,r,x] of [['kilic',0,0],['kanun',0,3],['terazi',0,5],['paragraf',0,0],['sutun',0,8],['tokmak',0,3],['kalem',0,6],['kanun',0,1],['terazi',0,3]]){const p={type:t,rot:r,x,y:0,golden:false,id:id++};let y=-1;while(!b.collides(p,x,y+1,r))y++;p.y=y;b.lock(p)}}")
      await pg.wait_for_timeout(1800);await pg.screenshot(path=f'/tmp/perf/klt_{t}.png')
      await c.close()
    await b.close()
asyncio.run(main())
