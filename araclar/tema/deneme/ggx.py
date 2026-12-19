import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    async def yeni(q,**k):
      c=await b.new_context(viewport={'width':411,'height':891},device_scale_factor=2,service_workers='block',is_mobile=True,has_touch=True,locale='tr-TR');pg=await c.new_page();pg.on('pageerror',lambda e:print('HATA',q,e))
      await pg.add_init_script("localStorage.setItem('lexstack.rehber','1')")
      await pg.goto('http://127.0.0.1:8892/index.html?'+q);await pg.wait_for_function("window.__lexstack&&!document.documentElement.classList.contains('acilis')",timeout=90000);return pg
    pg=await yeni('vip=gugong&saat=gece&muzik=0');await pg.wait_for_timeout(3000);await pg.screenshot(path='/tmp/perf/gg_g1.png');await pg.wait_for_timeout(900);await pg.screenshot(path='/tmp/perf/gg_g2.png')
    pg=await yeni('vip=gugong&saat=gun&muzik=0');await pg.wait_for_timeout(1000);await pg.evaluate("__menuCanli.birds(5)");await pg.wait_for_timeout(6500);await pg.screenshot(path='/tmp/perf/gg_d1.png')
    await pg.evaluate("document.querySelector('.mm-vest').click()");await pg.wait_for_timeout(900);await pg.evaluate("(()=>{const p=document.querySelector('#vestiarium .mg-pan');p.scrollTop=1e5})()");await pg.wait_for_timeout(900);await pg.screenshot(path='/tmp/perf/gg_v.png')
    for t in('gugong','segovia'):
      pg=await yeni(f'vip={t}&saat=gun&muzik=0');await pg.evaluate('__lexstack.start()');await pg.wait_for_timeout(700)
      await pg.evaluate("()=>{const b=__lexstack.board;let id=900;for(const [t,r,x] of [['kilic',0,0],['kanun',0,3],['terazi',0,5],['paragraf',0,0],['sutun',0,8],['tokmak',0,3],['kalem',0,6],['kanun',0,1],['terazi',0,3]]){const p={type:t,rot:r,x,y:0,golden:false,id:id++};let y=-1;while(!b.collides(p,x,y+1,r))y++;p.y=y;b.lock(p)}}")
      await pg.wait_for_timeout(1800);await pg.screenshot(path=f'/tmp/perf/gg_o_{t}.png')
    await b.close()
asyncio.run(main())
