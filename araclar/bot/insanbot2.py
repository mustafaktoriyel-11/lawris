# (v128: sonuçta 'gec' = [seviye, saniye] mekâna varış zamanları)
# Kullanım: sunucu 8765'te açıkken `python3 -I araclar/bot/insanbot2.py <yeni|orta|deneyimli> <oyun sayısı> <ad> '<zorluk JS nesnesi>'` (adaylar zor.txt'de; `{}` = oyunun kendi ayarı) — __lexstack.zorluk() ile ayar denenir, sonuç z-<ad>-<profil>.json.
import asyncio, json, sys, time
from playwright.async_api import async_playwright
PROF = {'yeni': dict(D=900, T=250, hata=0.15), 'orta': dict(D=500, T=170, hata=0.07), 'deneyimli': dict(D=250, T=110, hata=0.03)}
BOT = r"""
async (P) => {
  const L = window.__lexstack, B = L.board, R = B.grid.length, C = B.grid[0].length;
  const { cellsOf } = await import('./js/pieces.js?v=' + (document.querySelector('script[src*="main.js"]')?.src.split('v=')[1] || '1'));
  const fits = (g, t, r, x, y) => { for (const [cx, cy] of cellsOf(t, r)) { const bx = x + cx, by = y + cy; if (bx < 0 || bx >= C || by >= R) return false; if (by >= 0 && g[by][bx]) return false; } return true; };
  function ev(g) {
    let full = 0; const rows = g.filter(r => { const f = r.every(Boolean); if (f) full++; return !f; });
    while (rows.length < R) rows.unshift(Array(C).fill(0));
    let hs = [], holes = 0;
    for (let x = 0; x < C; x++) { let h = 0, seen = false; for (let y = 0; y < R; y++) { if (rows[y][x]) { if (!seen) { h = R - y; seen = true; } } else if (seen) holes++; } hs.push(h); }
    let agg = hs.reduce((a, b) => a + b, 0), bump = 0; for (let x = 1; x < C; x++) bump += Math.abs(hs[x] - hs[x - 1]);
    return -0.51 * agg + 0.76 * full - 0.72 * holes - 0.18 * bump - (Math.max(...hs) > R - 5 ? 5 : 0);
  }
  let rnd = P.seed >>> 0; const rand = () => { rnd = (rnd * 1664525 + 1013904223) >>> 0; return rnd / 4294967296; };
  const wait = (ms) => new Promise(r => setTimeout(r, ms));
  window.__bot = { olum: null, adet: 0, gec: [] };
  let sonLv = -1; const izle = setInterval(() => { if (L.level !== sonLv) { sonLv = L.level; window.__bot.gec.push([L.level, Math.round(L.playMs / 1000)]); } if (L.state !== 'play') clearInterval(izle); }, 50);
  L.start();
  let lastId = -1;
  (async function dongu() {
    while (L.state === 'play') {
      const p = L.piece;
      if (!p || p.id === lastId) { await wait(16); continue; }
      lastId = p.id; window.__bot.adet++;
      const g = B.grid.map(r => r.map(c => c ? 1 : 0));
      const ad = [];
      for (let r = 0; r < 4; r++) for (let x = -3; x < C + 3; x++) {
        if (!fits(g, p.type, r, x, 0)) continue;
        let y = 0; while (fits(g, p.type, r, x, y + 1)) y++;
        const g2 = g.map(a => a.slice()); for (const [cx, cy] of cellsOf(p.type, r)) if (y + cy >= 0) g2[y + cy][x + cx] = 1;
        ad.push({ s: ev(g2), r, x });
      }
      if (!ad.length) { await wait(16); continue; }
      ad.sort((a, b) => b.s - a.s);
      const sec = rand() < P.hata ? ad[Math.min(ad.length - 1, 1 + Math.floor(rand() * 3))] : ad[0];
      await wait(P.D * (0.7 + 0.6 * rand()));
      const ayni = () => L.piece && L.piece.id === lastId && L.state === 'play';
      for (let k = 0; k < sec.r && ayni(); k++) { L.act.rotate(); await wait(P.T); }
      let guard = 0;
      while (ayni() && L.piece.x !== sec.x && guard++ < 12) { const ox = L.piece.x; if (L.piece.x < sec.x) L.act.right(); else L.act.left(); await wait(P.T); if (L.piece && L.piece.x === ox) break; }
      if (ayni()) L.act.drop();
      await wait(16);
    }
    window.__bot.olum = { rows: L.rows, level: L.level, ms: L.playMs, score: L.score, adet: window.__bot.adet, gec: window.__bot.gec };
  })();
}
"""
async def main():
    prof = sys.argv[1]; n = int(sys.argv[2]); ad = sys.argv[3]; zor = sys.argv[4]; ek = ''
    P = dict(PROF[prof]); sonuc = []
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path='/usr/bin/google-chrome')
        for i in range(n):
            ctx = await b.new_context(viewport={'width':390,'height':844})
            pg = await ctx.new_page()
            await pg.add_init_script("localStorage['lexstack.rehber']='1'")
            await pg.clock.install()
            await pg.goto('http://localhost:8765/index.html?saat=gun&oyunkapat=hepsi&muzik=0' + ek)
            await pg.clock.run_for(4000)
            P['seed'] = 1000 + i * 77
            await pg.evaluate('window.__lexstack.zorluk(' + zor + ')')
            await pg.evaluate(BOT, P)
            t0 = time.time()
            while True:
                await pg.clock.run_for(20000)
                o = await pg.evaluate("window.__bot && window.__bot.olum")
                if o: break
                st = await pg.evaluate("[window.__lexstack.rows, window.__lexstack.playMs]")
                if st[1] > 40 * 60000 or time.time() - t0 > 400: o = {'rows': st[0], 'level': st[0] // 8, 'ms': st[1], 'kesildi': True}; break
            sonuc.append(o); print(ad, prof, json.dumps(o), round(time.time() - t0), 'sn', flush=True)
            await ctx.close()
        await b.close()
    json.dump(sonuc, open(f'z-{ad}-{prof}.json', 'w'))
asyncio.run(main())
