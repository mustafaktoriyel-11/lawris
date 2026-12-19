import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required'])
    for t in('gugong',):
      c=await b.new_context(viewport={'width':411,'height':846},service_workers='block',is_mobile=True,has_touch=True,locale='tr-TR');pg=await c.new_page();h=[];pg.on('pageerror',lambda e:h.append(str(e)));pg.on('console',lambda m:h.append(m.text) if m.type=='error' else None)
      await pg.add_init_script("""localStorage.setItem('lexstack.rehber','1');window.__an=[];(()=>{const o=AudioNode.prototype.connect;AudioNode.prototype.connect=function(d,...a){if(d&&d.context&&d===d.context.destination){const n=d.context.createAnalyser();n.fftSize=2048;o.call(this,n);__an.push(n)}return o.call(this,d,...a)}})()""")
      await pg.goto(f'http://127.0.0.1:8892/index.html?saat=gun&vip={t}');await pg.wait_for_function("window.__lexstack&&!document.documentElement.classList.contains('acilis')",timeout=90000);await pg.mouse.click(200,400);await pg.wait_for_timeout(3000)
      r=await pg.evaluate("()=>new Promise(R=>{const a=new Float32Array(2048);let m=__an.map(()=>0),n=0;const i=setInterval(()=>{__an.forEach((x,j)=>{x.getFloatTimeDomainData(a);let q=0;for(const v of a)q=Math.max(q,Math.abs(v));m[j]=Math.max(m[j],q)});if(++n>80){clearInterval(i);R([m.map(x=>+x.toFixed(3)),__an.map(x=>x.context.state)])}},100)})")
      print(t,r,h);await c.close()
    await b.close()
asyncio.run(main())
