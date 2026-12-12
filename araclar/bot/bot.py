# Kullanım: sunucu 8765'te açıkken `python3 -I araclar/bot/bot.py <oyun sayısı> <en çok satır>` — her parçayı anında sert düşüren bot; eski (düşürme puanı) ve yeni (çabukluk, HIZ_K 2) puan kuralını karşılaştırır, sonuç bot.json.
import asyncio, json, sys
from playwright.async_api import async_playwright
BOT = r"""
async (opts) => {
  const L = window.__lexstack, B = L.board, R = B.grid.length, C = B.grid[0].length;
  const { cellsOf } = await import('./js/pieces.js?v=' + (document.querySelector('script[src*="main.js"]')?.src.split('v=')[1] || '1'));
  const raf = () => new Promise(r => requestAnimationFrame(() => r()));
  const fits = (g, t, r, x, y) => { for (const [cx, cy] of cellsOf(t, r)) { const bx = x + cx, by = y + cy; if (bx < 0 || bx >= C || by >= R) return false; if (by >= 0 && g[by][bx]) return false; } return true; };
  function ev(g) {
    let full = 0; const rows = g.filter(r => { const f = r.every(Boolean); if (f) full++; return !f; });
    while (rows.length < R) rows.unshift(Array(C).fill(0));
    let hs = [], holes = 0;
    for (let x = 0; x < C; x++) { let h = 0, seen = false; for (let y = 0; y < R; y++) { if (rows[y][x]) { if (!seen) { h = R - y; seen = true; } } else if (seen) holes++; } hs.push(h); }
    let agg = hs.reduce((a, b) => a + b, 0), bump = 0; for (let x = 1; x < C; x++) bump += Math.abs(hs[x] - hs[x - 1]);
    return -0.51 * agg + 0.76 * full - 0.36 * holes * 2 - 0.18 * bump - (Math.max(...hs) > R - 5 ? 5 : 0);
  }
  const st = { pieces: 0, lineP: 0, oldDrop: 0, newBonus: 0, byLv: {} };
  let lastScore = L.score;
  L.start(); await raf(); await raf();
  while (L.state === 'play' && L.rows < opts.maxRows) {
    const p = L.piece; if (!p) { await raf(); continue; }
    const g = B.grid.map(r => r.map(c => c ? 1 : 0));
    let best = null;
    for (let r = 0; r < 4; r++) for (let x = -3; x < C + 3; x++) {
      if (!fits(g, p.type, r, x, p.y)) continue;
      let y = p.y; while (fits(g, p.type, r, x, y + 1)) y++;
      const g2 = g.map(a => a.slice()); for (const [cx, cy] of cellsOf(p.type, r)) if (y + cy >= 0) g2[y + cy][x + cx] = 1;
      const s = ev(g2); if (!best || s > best.s) best = { s, r, x, y };
    }
    if (!best) break;
    p.rot = best.r; p.x = best.x; p.rx = 0; p.ry = 0;
    const n = best.y - p.y, lv = L.level, rows0 = L.rows, sc0 = L.score;
    L.act.drop();
    const cleared = L.rows > rows0, k = 'L' + lv;
    const b = st.byLv[k] || (st.byLv[k] = { lineP: 0, oldDrop: 0, newBonus: 0 });
    const bonus = cleared ? 4 * n * (lv + 1) : 0;
    st.oldDrop += 2 * n; b.oldDrop += 2 * n; st.newBonus += bonus; b.newBonus += bonus;
    const lp = L.score - sc0 - bonus; st.lineP += lp; b.lineP += lp;
    st.pieces++;
    await raf();
  }
  st.rows = L.rows; st.level = L.level; st.score = L.score; st.state = L.state;
  return st;
}
"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        out = []
        for i in range(int(sys.argv[1])):
            ctx = await b.new_context(viewport={'width':390,'height':844})
            pg = await ctx.new_page()
            await pg.add_init_script("localStorage['lexstack.rehber']='1'")
            await pg.goto('http://localhost:8765/index.html?saat=gun&deneme=0'); await pg.wait_for_timeout(3000)
            r = await pg.evaluate(BOT, {'maxRows': int(sys.argv[2])})
            out.append(r); print(json.dumps({k: r[k] for k in ['rows','level','score','lineP','oldDrop','newBonus','pieces','state']}), flush=True)
            await ctx.close()
        json.dump(out, open('bot.json','w'))
        await b.close()
asyncio.run(main())
