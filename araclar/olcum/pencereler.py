# v238: bir temanın bütün pencerelerini çeker (Taberna sekmeleri, Ayarlar, Nasıl oynanır 4 sayfa, Günlük Dava, Liberati, oyun sonu, kürsü) ve açık renkli yazıları listeler. Kullanım: python3 pencereler.py ephesus
import asyncio,subprocess,time,sys
from playwright.async_api import async_playwright
T=sys.argv[1]
srv=subprocess.Popen(['python3','-m','http.server','8777'],cwd='/home/claude/lawris',stdout=-3,stderr=-3);time.sleep(1)
TARA=r'''()=>{const o=[...document.querySelectorAll('.overlay:not([hidden]):not(#menu),.mm-set:not([hidden])')];const r={};for(const k of o)for(const e of k.querySelectorAll('*')){if(!e.getClientRects().length)continue;const t=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());const svg=e.tagName==='svg';if(!t&&!svg)continue;const m=getComputedStyle(e).color.match(/[\d.]+/g).map(Number);const L=.3*m[0]+.59*m[1]+.11*m[2];if(L>135){let q=e,y='';for(let i=0;i<3&&q&&q!==k;i++){y=(q.tagName.toLowerCase()+(q.id?'#'+q.id:'')+(q.className&&q.className.baseVal===undefined?'.'+String(q.className).split(' ').join('.'):''))+' '+y;q=q.parentElement}r['#'+k.id+' '+y]=getComputedStyle(e).color+' '+e.textContent.trim().slice(0,18)}}return r}'''
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    async def ac():
      cx=await b.new_context(viewport={'width':360,'height':740},device_scale_factor=2,has_touch=True,is_mobile=True,service_workers='block',locale='tr-TR')
      pg=await cx.new_page(); pg.on('pageerror',lambda e:print('HATA',e))
      await pg.add_init_script("localStorage.setItem('lexstack.rehber','1')")
      await pg.goto(f'http://localhost:8777/index.html?vip={T}&saat=gun&muzik=0'); await pg.wait_for_timeout(4000); return cx,pg
    for ad,js in [('vest',"document.getElementById('mmVest').click()"),('ayar',"document.getElementById('mmGear').click()"),('nasil',"[...document.querySelectorAll('#menu button')].find(b=>/Nas/.test(b.textContent+b.getAttribute('aria-label'))).click()"),('gunluk',"[...document.querySelectorAll('#menu button')].find(b=>/Günlük/.test(b.textContent+b.getAttribute('aria-label'))).click()"),('album',"[...document.querySelectorAll('#menu button')].find(b=>/0\\/30/.test(b.textContent)).click()")]:
      cx,pg=await ac()
      try: await pg.evaluate(js)
      except Exception as e: print(ad,str(e)[:100])
      await pg.wait_for_timeout(2200); await pg.screenshot(path=f'p_{ad}.png'); print(ad,*[f'{k} => {v}' for k,v in (await pg.evaluate(TARA)).items()],sep='\n  '); await cx.close()
    async def bak(ad):
      await pg.wait_for_timeout(900); await pg.screenshot(path=f'p_{ad}.png'); print(ad,*[f'{k} => {v}' for k,v in (await pg.evaluate(TARA)).items()],sep='\n  ')
    cx,pg=await ac(); await pg.evaluate("[...document.querySelectorAll('#menu button')].find(b=>/Nas/.test(b.textContent+b.getAttribute('aria-label'))).click()"); await pg.wait_for_timeout(1500)
    for n in range(3):
      await pg.evaluate("document.getElementById('rehberIleri').click()"); await bak(f'r{n}')
    await cx.close(); cx,pg=await ac(); await pg.evaluate("document.getElementById('mmVest').click()"); await pg.wait_for_timeout(1500)
    for n in (1,2):
      await pg.evaluate(f"document.querySelectorAll('#vestiarium .mg-sek button')[{n}].click()"); await bak(f'v{n}')
    await cx.close()
    cx,pg=await ac(); await pg.evaluate('window.__lexstack.start()'); await pg.wait_for_timeout(800)
    for i in range(45):
      await pg.evaluate('(window.__lexstack.act.hard||window.__lexstack.act.drop)()'); await pg.wait_for_timeout(120)
    await pg.wait_for_timeout(2500); await pg.screenshot(path='p_son.png'); print('son',*[f'{k} => {v}' for k,v in (await pg.evaluate(TARA)).items()],sep='\n  '); await pg.evaluate("[...document.querySelectorAll('#over button')].find(x=>/kürsü/i.test(x.textContent)).click()"); await bak('kursu'); await b.close()
try: asyncio.run(main())
finally: srv.terminate()
