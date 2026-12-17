import asyncio, sys
from playwright.async_api import async_playwright
TAP="""
(() => { const oc = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (d, ...a) {
    if (d instanceof AudioDestinationNode && !d.context.__an) { const an = d.context.createAnalyser(); an.fftSize = 2048; d.context.__an = an; window.__an = an; oc.call(this, an); }
    return oc.call(this, d, ...a); };
  window.__rms = []; setInterval(() => { const an = window.__an; if (!an) return; const b = new Float32Array(2048); an.getFloatTimeDomainData(b); let s = 0; for (const v of b) s += v * v; window.__rms.push(Math.sqrt(s / 2048)); }, 50);
})();"""
async def run(q, lv, menu=False):
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required'])
        pg = await br.new_page(viewport={'width':411,'height':891})
        err=[]; pg.on('pageerror', lambda e: err.append(str(e))); bad=[]
        pg.on('response', lambda r: bad.append(r.url) if r.status>=400 else None)
        await pg.add_init_script(TAP)
        await pg.add_init_script("localStorage.setItem('lexstack.rehber','1')")
        await pg.goto('http://localhost:8765/?saat=gun'+q); await pg.wait_for_timeout(1500)
        await pg.mouse.click(200,450); await pg.wait_for_timeout(9000)
        if not menu: await pg.evaluate("window.__lexstack.start()")
        if lv: await pg.evaluate(f"window.__lexstack.setLevel({lv})")
        await pg.wait_for_timeout(4000); await pg.evaluate("window.__rms=[]"); await pg.wait_for_timeout(16000)
        r = await pg.evaluate("window.__rms")
        import numpy as np; r=np.array(r); 
        print('MENU' if menu else 'oyun', q or 'eski', 'lv',lv, 'n',len(r),'rms dB %.1f'%(20*np.log10(np.sqrt((r**2).mean())+1e-9)), 'tepe-ish %.1f'%(20*np.log10(np.percentile(r,95)+1e-9)), 'hata',err[:3], 'eksik',[u for u in bad if 'audio' in u][:5])
        await br.close()
async def main():
    for q,lv,m in [('&muzik=yeni',0,True),('&muzik=yeni',3,False)]: await run(q,lv,m)
asyncio.run(main())
