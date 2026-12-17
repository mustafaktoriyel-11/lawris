import asyncio, base64
from playwright.async_api import async_playwright
REC="""(() => { const oc = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (d, ...a) {
    if (d instanceof AudioDestinationNode && !d.context.__md) { const md = d.context.createMediaStreamDestination(); d.context.__md = md; window.__md = md; oc.call(this, md); }
    return oc.call(this, d, ...a); };
  window.__basla = () => { const r = new MediaRecorder(window.__md.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 160000 }); window.__parca = []; r.ondataavailable = (e) => window.__parca.push(e.data); r.start(500); window.__r = r; };
  window.__bitir = () => new Promise((ok) => { window.__r.onstop = async () => { const b = new Blob(window.__parca); const buf = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 32768) s += String.fromCharCode.apply(null, buf.subarray(i, i + 32768)); ok(btoa(s)); }; window.__r.stop(); });
})();"""
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required'])
        pg = await br.new_page(viewport={'width':411,'height':891})
        await pg.add_init_script(REC); await pg.add_init_script("localStorage.setItem('lexstack.rehber','1')")
        await pg.goto('http://localhost:8765/?saat=gun&menu=tema'); await pg.wait_for_timeout(1500)
        await pg.mouse.click(200,450); await pg.wait_for_timeout(200)
        await pg.evaluate("window.__basla()")
        await pg.wait_for_timeout(27000)
        await pg.click("#play")
        await pg.wait_for_timeout(15000)
        b = await pg.evaluate("window.__bitir()")
        open('/tmp/yeni/gecis2.webm','wb').write(base64.b64decode(b)); await br.close()
asyncio.run(main())
