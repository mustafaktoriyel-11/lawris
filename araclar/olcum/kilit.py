# J8 benzeri oyun: CPU 6x yavaş, düşük bellek + Orta grafik; basit bot parçaları rastgele yere bırakır.
# Her kare: süre, o karedeki olaylar (__lsOlay), renderer.draw süresi. Sonda CPU profili: uzun karelerde en çok zaman alan işlevler.
# Kullanım: python3 -I araclar/olcum/kilit.py [ek adres parametreleri] [sure_sn]   (yerel sunucu 8765)
import asyncio, json, sys, collections
from playwright.async_api import async_playwright
EK = sys.argv[1] if len(sys.argv) > 1 else ''
SURE = int(sys.argv[2]) if len(sys.argv) > 2 else 40
CIKTI = '/home/claude/test/j8/'

async def run():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width': 411, 'height': 846}, device_scale_factor=1.75, has_touch=True, is_mobile=True)
        hatalar = []; pg.on('pageerror', lambda e: hatalar.append(str(e)))
        cdp = await pg.context.new_cdp_session(pg)
        await pg.add_init_script("localStorage.setItem('lexstack.rehber','1')")
        await pg.goto('http://localhost:8765/index.html?azbellek=1&grafik=dusuk&saat=gun' + EK)
        await pg.wait_for_timeout(3000)
        await pg.evaluate('window.__lexstack.start()')
        await pg.wait_for_timeout(2500)
        await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 6})
        await pg.evaluate("""() => {
          const L = window.__lexstack, R = L.renderer;
          window.__k = []; let son = performance.now(), olay = [], ciz = 0;
          const o = window.__lsOlay; window.__lsOlay = (a) => { olay.push(a); if (o) o(a); };
          const d = R.draw.bind(R); R.draw = (...a) => { const t = performance.now(); d(...a); ciz += performance.now() - t; };
          const f = (t) => { window.__k.push([Math.round(t), Math.round(t - son), Math.round(ciz), olay.join(',')]); son = t; olay = []; ciz = 0; requestAnimationFrame(f); };
          requestAnimationFrame(f);
          // bot: her parça için rastgele dönüş + yan hareket, 500–900 ms sonra bırak; tahta yükselince temizle
          let sp = null;
          const bot = () => {
            if (L.state === 'play' && L.piece && L.piece !== sp) {
              sp = L.piece; const pc = sp;
              const rot = Math.floor(Math.random() * 4), dx = Math.floor(Math.random() * 11) - 5;
              for (let i = 0; i < rot; i++) L.act.rotate();
              for (let i = 0; i < Math.abs(dx); i++) dx < 0 ? L.act.left() : L.act.right();
              setTimeout(() => { if (L.piece === pc && L.state === 'play') { if (Math.random() < 0.6) L.act.drop(); } }, 500 + Math.random() * 400);
            }
            if (L.board.topRow && L.board.topRow() < 9) L.board.reset();
            setTimeout(bot, 60);
          };
          bot();
        }""")
        await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', {'interval': 1000}); await cdp.send('Profiler.start')
        t0 = await pg.evaluate('performance.now()')
        await pg.wait_for_timeout(SURE * 1000)
        prof = (await cdp.send('Profiler.stop'))['profile']
        k = await pg.evaluate(f'window.__k.filter(x => x[0] > {t0})')
        durum = await pg.evaluate('window.__lexstack.state')
        await b.close()
    json.dump(prof, open(CIKTI + 'kilit.cpuprofile', 'w'))
    sure = [x[1] for x in k]
    print(f'durum {durum}, kare {len(k)}, ort {sum(sure)/len(sure):.1f} ms, >50 ms: {sum(1 for s in sure if s > 50)}, >100: {sum(1 for s in sure if s > 100)}, en uzun {sorted(sure)[-8:]}')
    kilitli = [x for x in k if 'kilit' in x[3]]
    if kilitli:
        ks = sorted(x[1] for x in kilitli)
        print(f'kilit kareleri: {len(ks)}, ortanca {ks[len(ks)//2]} ms, en uzun {ks[-6:]}')
    print('100 ms+ kareler (zaman, süre, çizim, olay):')
    for x in k:
        if x[1] > 100: print('  ', x[0] - int(t0), x[1], x[2], x[3][:80])
    # profil: uzun karelerin zaman aralıklarında en çok örneklenen işlevler (öz süre)
    nodes = {n['id']: n for n in prof['nodes']}
    par = {}
    for n in prof['nodes']:
        for c in n.get('children', []): par[c] = n['id']
    araliklar = [(x[0] - x[1], x[0]) for x in k if x[1] > 80]
    zt = prof['startTime']; oz = collections.Counter(); yol = collections.Counter()
    for sid, dt in zip(prof['samples'], prof['timeDeltas']):
        zt += dt; tm = zt / 1000.0
        # profil zamanı (µs, monotonik) ile performance.now farklı tabanda: kaba eşleme yok → hepsini say, ayrıca uzun karelere düşenleri işaretleme yapma
        n = nodes[sid]; cf = n['callFrame']
        ad = f"{cf['functionName'] or '(anon)'} {cf['url'].split('/')[-1].split('?')[0]}:{cf['lineNumber']+1}"
        oz[ad] += dt
        # yukarı doğru kapsayıcı süre
        g = sid; gor = set()
        while g in nodes:
            c2 = nodes[g]['callFrame']; a2 = f"{c2['functionName'] or '(anon)'} {c2['url'].split('/')[-1].split('?')[0]}:{c2['lineNumber']+1}"
            if a2 not in gor: yol[a2] += dt; gor.add(a2)
            g = par.get(g)
    top = sum(oz.values())
    print('\nöz süre (ilk 25):')
    for a, v in oz.most_common(25): print(f'  {v/1000:8.0f} ms {100*v/top:5.1f}%  {a}')
    print('\nkapsayıcı süre (ilk 30):')
    for a, v in yol.most_common(30): print(f'  {v/1000:8.0f} ms {100*v/top:5.1f}%  {a}')
    if hatalar: print('HATALAR:', hatalar[:5])

asyncio.run(run())
