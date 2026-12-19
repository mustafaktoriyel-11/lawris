import asyncio,json
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    c=await b.new_context(viewport={'width':411,'height':891},device_scale_factor=2,service_workers='block',is_mobile=True,has_touch=True,locale='tr-TR');pg=await c.new_page();pg.on('pageerror',lambda e:print('HATA',e))
    await pg.add_init_script("localStorage.setItem('lexstack.rehber','1')")
    await pg.goto('http://127.0.0.1:8892/index.html?vip=0&saat=gun&muzik=0');await pg.wait_for_function("window.__lexstack&&!document.documentElement.classList.contains('acilis')",timeout=90000)
    await pg.evaluate("()=>{const R=__lexstack.renderer,d=R.draw.bind(R);R.draw=(g)=>d({...g,piece:null,flash:null,bursts:[]});__lexstack.zorluk({k:60});__lexstack.start()}")
    await pg.add_style_tag(content=".toast,#toast,.flash,#flash,#tomar,.tomar{visibility:hidden!important}")
    await pg.wait_for_timeout(1500);B=None;O=[]
    for m in range(9):
      for a,r in enumerate((1,4,7)):
        await pg.evaluate("()=>{const b=__lexstack.board;for(const s of b.grid)s.fill(null);b.version=(b.version||0)+1}");await pg.evaluate(f"__lexstack.setRows({m*8+r})");await pg.wait_for_timeout(4200 if a==0 else 2600)
        st=await pg.evaluate("[__lexstack.state,__lexstack.rows,__lexstack.baseMs(__lexstack.rows),document.querySelector('#hud').innerText]")
        if st[0]!='play': print('DİKKAT',st)
        await pg.screenshot(path=f'{m}{a}.png');O.append(st[2])
        if B is None: B=await pg.evaluate("(()=>{const r=document.querySelector('#board').getBoundingClientRect();return [r.x,r.y,r.width,r.height,__lexstack.renderer.cellCss]})()")
        print(m,a,st[1:3],st[3].replace('\n',' ')[:60])
    json.dump([B,O],open('b.json','w'));print(B);await b.close()
asyncio.run(main())
