# v234: tema ekranları (menü gündüz/gece, oyun, duraklatma, 9. kademe); taşları tahtaya doğrudan dizer, sunucuyu kendi açar. Kullanım: python3 tema-ekran.py <çıktı klasörü> constantinopolis,0 m,mg,o,o9
import asyncio,sys,os,subprocess,time,random
from playwright.async_api import async_playwright
OUT=sys.argv[1]; TEM=sys.argv[2].split(','); ADS=sys.argv[3].split(',') if len(sys.argv)>3 else ['m','mg','o','o9']
srv=subprocess.Popen(['python3','-m','http.server','8777'],cwd='/home/claude/lawris',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
async def main():
  os.makedirs(OUT,exist_ok=True)
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for t in TEM:
      for ad,lv,saat in [('m','', 'gun'),('mg','','gece'),('o',0,'gun'),('o9',8,'gece')]:
        if ad not in ADS: continue
        cx=await b.new_context(viewport={'width':411,'height':891},device_scale_factor=2,has_touch=True,is_mobile=True,service_workers='block',locale='tr-TR')
        pg=await cx.new_page(); pg.on('pageerror',lambda e:print('HATA',t,ad,e))
        await pg.add_init_script("localStorage.setItem('lexstack.rehber','1')")
        await pg.goto(f'http://localhost:8777/index.html?vip={t}&saat={saat}&muzik=0')
        await pg.wait_for_timeout(4500)
        if lv!='':
          await pg.evaluate('window.__lexstack.start()'); await pg.wait_for_timeout(700)
          await pg.evaluate(f'window.__lexstack.setLevel({lv})')
          r=await pg.evaluate('''()=>{const b=window.__lexstack.board;const T=[['kilic',0,0],['kanun',0,3],['terazi',0,5],['paragraf',0,0],['sutun',0,8],['tokmak',0,3],['kalem',0,6],['kanun',0,1],['terazi',2,3],['paragraf',1,6],['kalem',1,0]];let id=5000;const h=[];
            for(const [t,r,x] of T){const p={type:t,rot:r,x,y:0,golden:false,id:id++};try{let y=-1;while(!b.collides(p,x,y+1,r))y++;if(y<0)continue;p.y=y;b.lock(p)}catch(e){h.push(t+e.message)}}return h}''')
          if r: print(r)
          await pg.wait_for_timeout(1500)
        await pg.screenshot(path=f'{OUT}/{t}_{ad}.png')
        if ad=='m':
          await pg.wait_for_timeout(7000); await pg.screenshot(path=f'{OUT}/{t}_m2.png')
        if ad=='o':
          await pg.evaluate('window.__lexstack.act.pause()'); await pg.wait_for_timeout(1000)
          await pg.screenshot(path=f'{OUT}/{t}_p.png')
        await cx.close()
    await b.close()
try: asyncio.run(main())
finally: srv.terminate()
