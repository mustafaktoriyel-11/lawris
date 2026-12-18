// Lex Stack - v277: tahtada mekân başına bir kez beliren aureus sikkesi + sabit sayaç (#aurChip)
// Kural: 2. mekândan (Bazilika) itibaren (level >= 1; v278, önce 3. mekândı), mekâna girdikten 10-40 sn (oyun süresi) sonra en alttaki dolu satırların boş bir hücresinde belirir.
// Sikkenin satırı silinince sikke sayaca uçar, +1 aureus. Mekân değişirse / oyun biterse ödülsüz kaybolur.
import { COLS, ROWS } from './board.js';
import * as den from './denarius.js';

const ILK_MEKAN = 1, MIN_MS = 10000, MAX_MS = 40000, TEKRAR_MS = 2000, UCUS_MS = 650, BAKILAN_SATIR = 4;
const $ = (id) => document.getElementById(id);

export function initAureus({ board, renderer, canvas, yaz, onCollect }) {
  let coin = null, takip = null, harcandi = true, sonraki = 0;   // takip: son görülen mekân

  // sayaç (sabit sikke + altına yazılan sayı): menüdeki #menuDen'i izler
  const chip = $('aurChip'), chipNum = $('aurNum'), chipIc = $('aurIc');
  if (chipIc) chipIc.innerHTML = den.SIKKE;
  const menuDen = $('menuDen');
  let oncekiYazi = null;
  const esle = () => {
    if (!chipNum || !menuDen) return;
    const y = menuDen.textContent;
    if (y === oncekiYazi) return;
    const ilk = oncekiYazi === null; oncekiYazi = y; chipNum.textContent = y;
    if (!ilk) { chipNum.classList.remove('aur-pop'); void chipNum.offsetWidth; chipNum.classList.add('aur-pop'); }
  };
  esle();
  if (menuDen) new MutationObserver(esle).observe(menuDen, { childList: true, characterData: true, subtree: true });
  const parla = () => { if (!chipIc) return; chipIc.classList.remove('parla'); void chipIc.offsetWidth; chipIc.classList.add('parla'); setTimeout(() => chipIc.classList.remove('parla'), 300); };

  const rnd = (a, b) => a + Math.random() * (b - a);

  // en alttaki 4 dolu satırdan (hem dolu hem boş hücresi olan) rastgele boş hücre
  function hucreSec(gevsek) {
    const rows = [];
    for (let y = ROWS - 1; y >= 0 && rows.length < BAKILAN_SATIR; y--) if (board.grid[y].some(Boolean)) rows.push(y);
    const adaylar = [];
    for (const y of rows) {
      const bos = []; for (let x = 0; x < COLS; x++) if (!board.grid[y][x]) bos.push(x);
      if (bos.length && bos.length < COLS) for (const x of bos) adaylar.push([x, y]);
    }
    if (!adaylar.length && gevsek) { for (let x = 0; x < COLS; x++) if (!board.grid[ROWS - 1][x]) adaylar.push([x, ROWS - 1]); }
    return adaylar.length ? adaylar[Math.floor(Math.random() * adaylar.length)] : null;
  }
  function belir(gevsek) {
    const h = hucreSec(gevsek);
    if (!h) return false;
    coin = { x: h[0], y: h[1] }; harcandi = true;
    return true;
  }

  // her karede (yalnız oyun sürerken, playMs ilerlerken): mekân değişimi ve zamanlayıcı
  function tick(playMs, level) {
    if (level !== takip) {
      takip = level; coin = null;
      harcandi = level < ILK_MEKAN;
      sonraki = playMs + rnd(MIN_MS, MAX_MS);
    }
    if (!coin && !harcandi && playMs >= sonraki) { if (!belir(false)) sonraki = playMs + TEKRAR_MS; }
  }
  function sifirla() { coin = null; takip = null; harcandi = true; sonraki = 0; }

  // hücrenin ekran konumu (merkez, px) ve boyu
  function hucreEkran(x, y) {
    const r = canvas.getBoundingClientRect(), k = r.width / canvas.width, s = renderer.s;
    return { cx: r.left + (renderer.bx + (x + 0.5) * s) * k, cy: r.top + (renderer.by + (y + 0.5) * s) * k, d: s * k * 0.84 };
  }

  function ucur(from) {
    const hedefEl = chipIc;
    const tr = hedefEl ? hedefEl.getBoundingClientRect() : { left: 20, top: 20, width: 30, height: 30 };
    const tx = tr.left + tr.width / 2, ty = tr.top + tr.height / 2;
    const el = document.createElement('div');
    el.className = 'aurUc'; el.innerHTML = den.SIKKE;
    el.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:55;width:' + from.d + 'px;height:' + from.d + 'px;will-change:transform,opacity;';
    document.body.appendChild(el);
    const sure = matchMedia('(prefers-reduced-motion: reduce)').matches ? 300 : UCUS_MS;
    let bitti = false;
    const son = () => {
      if (bitti) return; bitti = true;
      el.remove(); den.ekle(1); yaz(); esle(); parla();   // temas anı: uçan sikke anında silinir, sayı +1, sayaç sikkesi nabız atar
      if (onCollect) onCollect();
    };
    // ikinci derece Bezier: başlangıç → yana/yukarı kavis → sayaç
    const kx = (from.cx + tx) / 2 + (from.cx < tx ? 1 : -1) * 40, ky = Math.min(from.cy, ty) - 70;
    const kf = [], N = 28, w0 = from.d, w1 = tr.width || 30;
    for (let i = 0; i <= N; i++) {
      const u = i / N, q = 1 - u;
      const px = q * q * from.cx + 2 * q * u * kx + u * u * tx, py = q * q * from.cy + 2 * q * u * ky + u * u * ty;
      const w = w0 + (w1 - w0) * u, sc = (w / w0) * (1 + 0.28 * Math.sin(Math.PI * u));
      kf.push({ transform: 'translate(' + (px - w0 / 2) + 'px,' + (py - w0 / 2) + 'px) scale(' + sc.toFixed(3) + ')', offset: u });
    }
    if (el.animate) {
      const a = el.animate(kf, { duration: sure, easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'forwards' });
      a.onfinish = son;
    } else { el.style.transform = kf[kf.length - 1].transform; setTimeout(son, sure); }
    setTimeout(son, sure + 400);   // sekme arka plandaysa animasyon bitmeyebilir; ödül yine de bir kez verilir
  }

  // tahtadan satırlar silinmeden hemen önce çağrılır (board.onRemove): sikkenin satırı gidiyorsa toplanır, değilse aşağı kayar
  board.onRemove = (list) => {
    if (!coin) return;
    if (list.includes(coin.y)) { const e = hucreEkran(coin.x, coin.y); coin = null; ucur(e); return; }
    let n = 0; for (const r of list) if (r > coin.y) n++;
    coin.y += n;
  };

  return {
    tick, sifirla,
    get coin() { return coin; },
    test() { harcandi = true; coin = null; return belir(true) ? { x: coin.x, y: coin.y } : null; },
  };
}
