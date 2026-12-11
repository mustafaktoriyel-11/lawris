// Lex Stack - v104 otomatik oyun ekranı ölçümü (yalnız adreste ?olcum=1 verilirse; oyuncu görmez)
// Oyunu İmparatorluk 2'de başlatır, her 1,4 sn'de 1–4 satırlık silme yapar (kırıntı, imza, parlama, sarsıntı, ses)
// ve aynı sahneyi her katman ayrı ayrı kapalıyken yeniden oynatır. Sonunda fps / takılma tablosu çıkar.
import { KAPAT, oyunKapat, OYUN_KATMAN } from './render.js';
import { COLS, ROWS, nextId } from './board.js';
import { TYPES, cellsOf } from './pieces.js';

const ISIN = 1000, OLC = 8000, DONGU = 1400, SEVIYE = 10;
const SILME = [[4, 'tokmak'], [1, 'sutun'], [3, 'kilic'], [2, 'terazi'], [4, 'kanun'], [1, 'kalem'], [3, 'paragraf']];
const ADIM = [
  ['hepsi açık', []],
  ['sahne', ['sahne']], ['izgara', ['izgara']], ['golge', ['golge']], ['parca', ['parca']], ['cerceve', ['cerceve']],
  ['silme', ['silme']], ['parlama', ['parlama']], ['imza', ['imza']], ['kirinti', ['kirinti']],
  ['hepsi kapalı', OYUN_KATMAN],
  ['hepsi açık (2)', []],
];
const ACIKLAMA = {
  sahne: 'Roma görseli', izgara: 'ızgara çizgileri', golge: 'yığın gölgesi', parca: 'parça gölgesi/ışıması',
  silme: 'satır silme efektlerinin hepsi', parlama: 'silmede sahnenin renklenmesi', imza: 'parçanın imza animasyonu', kirinti: 'savrulan taş kırıntıları', cerceve: 'taş çerçeve',
};

let L, rnd;
const tohum = (n) => { let s = n | 0; rnd = () => { s = (s * 1664525 + 1013904223) | 0; return ((s >>> 8) & 0xffff) / 0x10000; }; };
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

function hucre() {
  const type = TYPES[(rnd() * TYPES.length) | 0], cs = cellsOf(type, 0), [lx, ly] = cs[(rnd() * cs.length) | 0];
  return { type, golden: false, rot: 0, lx, ly, id: nextId() };
}
// Başlangıç yığını: alttan 6 satır, her satırda 1–3 boşluk (satır dolmaz)
function yiginKur() {
  const g = L.board.grid;
  for (let y = 0; y < ROWS; y++) g[y].fill(null);
  for (let y = ROWS - 6; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) g[y][x] = hucre();
    const bos = 1 + ((rnd() * 3) | 0);
    for (let i = 0; i < bos; i++) g[y][(rnd() * COLS) | 0] = null;
  }
}
// Alttan n dolu satır ekle (yığın yukarı kayar) ve oyundaki gibi sil
function silmeYap(i) {
  if (L.state === 'over') { L.start(); L.setLevel(SEVIYE); yiginKur(); }
  if (L.state !== 'play') return;
  const [n, kind] = SILME[i % SILME.length], g = L.board.grid;
  g.splice(0, n);
  for (let k = 0; k < n; k++) { const r = []; for (let x = 0; x < COLS; x++) r.push(hucre()); g.push(r); }
  L.olcumSil(n, kind);
}

function cihaz() {
  const ua = navigator.userAgent, a = /Android [\d.]+/.exec(ua), m = /; ([^;)]+) Build\//.exec(ua);
  const cv = document.getElementById('board');
  return [a ? a[0] : (/iPhone|iPad|Mac/.test(ua) ? 'Apple' : 'masaüstü'), m ? m[1] : '', 'DPR ' + devicePixelRatio,
    innerWidth + 'x' + innerHeight, 'tuval ' + cv.width + 'x' + cv.height, (navigator.hardwareConcurrency || '?') + ' çekirdek',
    navigator.deviceMemory ? navigator.deviceMemory + ' GB' : ''].filter(Boolean).join(' · ');
}

// Bir adım: ısınma + ölçüm. Kare aralıkları, çizim süresi, uzun görevler
async function adim(ad, liste, opak, serit, no) {
  if (opak) L.renderer.opakYap();
  oyunKapat(liste);
  tohum(7);   // her adım aynı yığın ve silme dizisi
  yiginKur();
  let i = 0;
  const dongu = setInterval(() => silmeYap(i++), DONGU);
  setTimeout(() => silmeYap(i++), 150);
  const r = L.renderer, ciz0 = r.draw, ciz = { t: 0, n: 0 };
  r.draw = function (g) { const a = performance.now(); ciz0.call(this, g); ciz.t += performance.now() - a; ciz.n++; };
  let gizli = false; const gz = () => { if (document.hidden) gizli = true; };
  document.addEventListener('visibilitychange', gz);
  const t0 = performance.now(), iv = [];
  let son = 0, olcuyor = false, lt = 0;
  let po = null; try { po = new PerformanceObserver((l) => { if (olcuyor) lt += l.getEntries().length; }); po.observe({ type: 'longtask' }); } catch (_) { /* yok */ }
  await new Promise((bitti) => {
    const tik = (t) => {
      const ge = t - t0;
      if (!olcuyor && ge >= ISIN) { olcuyor = true; ciz.t = 0; ciz.n = 0; son = 0; }
      if (olcuyor) { if (son) iv.push(t - son); son = t; }
      const kalan = Math.ceil((ISIN + OLC - ge) / 1000);
      if (serit.dataset.k !== String(kalan)) { serit.dataset.k = String(kalan); serit.textContent = 'Ölçüm ' + (no + 1) + '/' + ADIM.length + ' · ' + (liste.length ? (liste === OYUN_KATMAN ? 'hepsi kapalı' : ad + ' kapalı') : ad) + ' · ' + kalan + ' sn · telefonu bırakma, ekrana dokunma'; }
      if (ge >= ISIN + OLC) bitti(); else requestAnimationFrame(tik);
    };
    requestAnimationFrame(tik);
  });
  clearInterval(dongu); r.draw = ciz0; if (po) po.disconnect();
  document.removeEventListener('visibilitychange', gz);
  return { ad, iv, ciz: ciz.n ? ciz.t / ciz.n : 0, lt, gizli };
}

function tablo(sonuc) {
  const tum = [].concat(...sonuc.map((s) => s.iv)).sort((a, b) => a - b);
  const hz = tum.length ? tum[Math.floor(tum.length * 0.1)] : 16.7;
  const satir = (s) => {
    const n = s.iv.length; if (!n) return null;
    const so = s.iv.slice().sort((a, b) => a - b), top = s.iv.reduce((a, b) => a + b, 0);
    return { fps: 1000 * n / top, p5: 1000 / so[Math.floor(n * 0.95)], tk: 100 * s.iv.filter((x) => x > hz * 1.5).length / n, uz: so[n - 1] };
  };
  const R = sonuc.map(satir);
  const tabanMi = (k) => !ADIM[k][1].length && !ADIM[k][2];
  const taban = R.filter((r, k) => r && tabanMi(k)), tk0 = taban.reduce((a, r) => a + r.tk, 0) / Math.max(1, taban.length);
  const pad = (v, w) => String(v).padStart(w);
  const L2 = ['Lex Stack ölçüm v105 · ' + new Date().toLocaleString('tr-TR'), 'Cihaz: ' + cihaz() + ' · ekran ~' + Math.round(1000 / hz) + ' Hz', '',
    'kapalı            fps  p5 tklm%  enuzun  çizim  fark'];
  sonuc.forEach((s, k) => {
    const r = R[k]; if (!r) return;
    const fark = tabanMi(k) ? '' : (r.tk - tk0 >= 0 ? '+' : '') + (r.tk - tk0).toFixed(0);
    L2.push((s.ad + (s.gizli ? '*' : '')).padEnd(16) + pad(r.fps.toFixed(0), 5) + pad(r.p5.toFixed(0), 4) + pad(r.tk.toFixed(0), 6) + pad(r.uz.toFixed(0) + 'ms', 8) + pad(s.ciz.toFixed(1), 7) + pad(fark, 6));
  });
  L2.push('', 'tklm% = takılan kare oranı; fark = "hepsi açık"a göre (eksi = iyileşme)', 'çizim = kare başına tahta çizimi (ms); * = ölçüm sırasında uygulama arka plana geçti');
  L2.push('Katmanlar: ' + Object.entries(ACIKLAMA).map(([k, v]) => k + '=' + v).join(', '));
  return L2.join('\n');
}

function pencere(html) {
  let el = document.getElementById('olcum');
  if (!el) { el = document.createElement('div'); el.id = 'olcum'; document.body.appendChild(el); }
  el.innerHTML = '<div class="ol-k">' + html + '</div>';
  el.hidden = false;
  return el;
}

async function calistir() {
  document.getElementById('olcum').hidden = true;
  let kilit = null; try { kilit = await navigator.wakeLock.request('screen'); } catch (_) { /* yok */ }
  const serit = document.createElement('div'); serit.id = 'olcumSerit'; document.body.appendChild(serit);
  L.start(); L.setLevel(SEVIYE);
  await bekle(600);   // sahne görseli yüklensin
  const sonuc = [];
  for (let k = 0; k < ADIM.length; k++) { const [ad, liste, opak] = ADIM[k]; sonuc.push(await adim(ad, liste, opak, serit, k)); }
  oyunKapat([]);
  serit.remove();
  if (L.state === 'play') L.act.pause();
  try { if (kilit) kilit.release(); } catch (_) { /* yoksay */ }
  const metin = tablo(sonuc);
  const el = pencere('<h2>Ölçüm bitti</h2><p>Bu metni bana gönder (Kopyala ya da Paylaş). Ekran görüntüsü de olur.</p><pre></pre>' +
    '<button type="button" data-k="pay">Paylaş</button><button type="button" data-k="kop" class="ol-alt">Kopyala</button><button type="button" data-k="kap" class="ol-alt">Kapat</button>');
  el.querySelector('pre').textContent = metin;
  el.onclick = async (e) => {
    const k = e.target.dataset && e.target.dataset.k; if (!k) return;
    if (k === 'kap') { location.href = location.pathname; return; }   // ölçüm adresi olmadan yeniden aç (tuval ve oyun temiz başlar)
    if (k === 'pay' && navigator.share) { try { await navigator.share({ text: metin }); return; } catch (_) { return; } }
    try { await navigator.clipboard.writeText(metin); e.target.textContent = 'Kopyalandı ✓'; }
    catch (_) { const r = document.createRange(); r.selectNodeContents(el.querySelector('pre')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); e.target.textContent = 'Seçildi: kopyala'; }
  };
}

export async function hazirla() {
  for (let i = 0; i < 100 && !(window.__lexstack && window.__lexstack.olcumSil); i++) await bekle(50);
  L = window.__lexstack;
  for (let i = 0; i < 160 && document.documentElement.classList.contains('acilis'); i++) await bekle(50);   // açılış animasyonu bitsin
  const sure = Math.round(ADIM.length * (ISIN + OLC) / 1000 + 1);
  const el = pencere('<h2>Performans ölçümü</h2><p>Oyun kendi kendine oynayacak ve aynı sahneyi her katman kapalıyken yeniden ölçecek. Yaklaşık <b>' +
    Math.ceil(sure / 60) + ' dakika</b> sürer (' + sure + ' sn).</p><p>Telefonu masaya bırak, ekrana dokunma, uygulamadan çıkma. Ses açık kalabilir.</p>' +
    '<button type="button" data-k="bas">Başlat</button><button type="button" data-k="vaz" class="ol-alt">Vazgeç</button>');
  el.onclick = (e) => {
    const k = e.target.dataset && e.target.dataset.k;
    if (k === 'bas') { el.onclick = null; calistir().catch((x) => { pencere('<h2>Ölçüm durdu</h2><pre></pre>').querySelector('pre').textContent = String(x && x.stack || x); }); }
    else if (k === 'vaz') location.href = location.pathname;
  };
}
export { KAPAT };
