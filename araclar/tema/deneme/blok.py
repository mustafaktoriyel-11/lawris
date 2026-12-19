import asyncio,cv2,numpy as np
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    c=await b.new_context(viewport={'width':411,'height':891},device_scale_factor=2,service_workers='block',is_mobile=True,has_touch=True,locale='tr-TR');pg=await c.new_page();pg.on('pageerror',lambda e:print('HATA',e))
    await pg.add_init_script("localStorage.setItem('lexstack.rehber','1')")
    await pg.goto('http://127.0.0.1:8892/index.html?vip=0&saat=gun&muzik=0');await pg.wait_for_function("window.__lexstack&&!document.documentElement.classList.contains('acilis')",timeout=90000)
    await pg.evaluate("()=>{__lexstack.zorluk({k:60});__lexstack.start()}");await pg.wait_for_timeout(500)
    await pg.evaluate("()=>{const b=__lexstack.board;let id=900;for(const [t,r,x] of [['kilic',0,0],['kanun',0,3],['terazi',0,5],['paragraf',0,0],['sutun',0,8],['tokmak',0,3],['kalem',0,6],['kanun',0,1],['terazi',0,3]]){const p={type:t,rot:r,x,y:0,golden:false,id:id++};let y=-1;while(!b.collides(p,x,y+1,r))y++;p.y=y;b.lock(p)}}")
    F=[]
    for r in(41,44,47):
      await pg.evaluate(f"__lexstack.setRows({r})");await pg.wait_for_timeout(4200);await pg.screenshot(path='t.png');F.append(cv2.resize(cv2.imread('t.png'),(500,1084),interpolation=3))
    await pg.goto('http://127.0.0.1:8892/index.html?vip=0&saat=gun&muzik=0');await pg.wait_for_function("window.__lexstack&&!document.documentElement.classList.contains('acilis')",timeout=90000)
    await pg.evaluate("()=>{const l=document.querySelectorAll('.rh-courts li')[5];l.dispatchEvent(new MouseEvent('click',{bubbles:true}))}");await pg.wait_for_timeout(3500);await pg.screenshot(path='t.png');F.append(cv2.resize(cv2.imread('t.png'),(500,1084),interpolation=3))
    cv2.imwrite('a.jpg',np.hstack(F),[1,92]);await b.close()
asyncio.run(main())
