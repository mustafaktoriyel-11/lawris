import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required'])
    for t in('gugong','babylon','gugong'):
     for saat in('gun','gece'):
      c=await b.new_context(viewport={'width':360,'height':740},device_scale_factor=2,service_workers='block',is_mobile=True,has_touch=True);pg=await c.new_page();h=[];pg.on('pageerror',lambda e:h.append(str(e)))
      await pg.add_init_script("localStorage.setItem('lexstack.rehber','1')")
      await pg.goto(f'http://127.0.0.1:8892/index.html?vip={t}&azbellek=1&muzik=0&saat={saat}');await pg.wait_for_function("window.__lexstack&&!document.documentElement.classList.contains('acilis')",timeout=90000);await pg.wait_for_timeout(5000)
      s=await c.new_cdp_session(pg);await s.send('Emulation.setCPUThrottlingRate',{'rate':4});await s.send('Performance.enable');M=lambda r:{m['name']:m['value'] for m in r['metrics']}
      a=M(await s.send('Performance.getMetrics'));k=await pg.evaluate("()=>new Promise(R=>{const L=[];let l=performance.now(),z=l;const f=t=>{L.push(t-l);l=t;t-z<15000?requestAnimationFrame(f):R([Math.round(L.length/15),Math.round(Math.max(...L)),L.filter(x=>x>50).length])};requestAnimationFrame(f)})");z=M(await s.send('Performance.getMetrics'));d=z['Timestamp']-a['Timestamp']
      print(t,saat,'betik %',round((z['ScriptDuration']-a['ScriptDuration'])/d*100,1),'ana is %',round((z['TaskDuration']-a['TaskDuration'])/d*100,1),'fps/en uzun/50+',k,h);await c.close()
    await b.close()
asyncio.run(main())
