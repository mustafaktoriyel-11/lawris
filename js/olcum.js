// Lex Stack - v104 otomatik oyun ekranı ölçümü (yalnız adreste ?olcum=1 verilirse; oyuncu görmez)
// Oyunu İmparatorluk 2'de başlatır, her 1,4 sn'de 1–4 satırlık silme yapar (kırıntı, imza, parlama, sarsıntı, ses)
// ve aynı sahneyi her katman ayrı ayrı kapalıyken yeniden oynatır. Sonunda fps / takılma tablosu çıkar.
import { KAPAT, oyunKapat, OYUN_KATMAN } from './render.js';
import { COLS, ROWS, nextId } from './board.js';
import { TYPES, cellsOf } from './pieces.js';
import { music } from './music.js';

const ISIN = 1000, OLC = 8000, DONGU = 1400, SEVIYE = 10;
const SILME = [[4, 'tokmak'], [1, 'sutun'], [3, 'kilic'], [2, 'terazi'], [4, 'kanun'], [1, 'kalem'], [3, 'paragraf']];
const ADIM = [
  ['hepsi açık', []],
  ['sahne', ['sahne']], ['izgara', ['izgara']], ['golge', ['golge']], ['parca', ['parca']], ['cerceve', ['cerceve']],
  ['silme', ['silme']], ['parlama', ['parlama']], ['imza', ['imza']], ['kirinti', ['kirinti']],
  ['hepsi kapalı', OYUN_KATMAN],
  ['müzik kapalı', [], false, 'muzik'],
  ['ses kapalı', [], false, 'ses'],
  ['hepsi açık (2)', []],
  // v112: gerçek oyundaki gibi satırlar sayılır: aşama (gün ışığı) ve mekân geçişleri olur (eski adımlar seviyeyi sabit tutuyordu)
  ['aşamalı', [], false, '', true],
  ['aşamalı, silme kapalı', ['silme'], false, '', true],
  ['aşamalı (2)', [], false, '', true],
];
const ACIKLAMA = {
  sahne: 'Roma görseli', izgara: 'ızgara çizgileri', golge: 'yığın gölgesi', parca: 'parça gölgesi/ışıması',
  silme: 'satır silme efektlerinin hepsi', parlama: 'silmede sahnenin renklenmesi', imza: 'parçanın imza animasyonu', kirinti: 'savrulan taş kırıntıları', cerceve: 'taş çerçeve',
};

let L, rnd, sonSil = 0, swReg = null, bas0 = 0;
// v112: aşamalı adımlarda olay günlüğü (silme, aşama, seviye, sahne pişirme ms): 150 ms'den uzun karelerde son 3 karenin olayları
let ILERLE = false, OLAY = [[], [], []]; const ASAMA = [];
{ const eski = window.__lsOlay; window.__lsOlay = (a) => { OLAY[0].push(a); if (eski) eski(a); }; }
// v109: ?sira=ters adımları ters sırada oynatır (donma katmandan mı, geçen süreden mi ayırmak için)
const TERS = /[?&]sira=ters(&|$)/.test(location.search);
const DONMA = [];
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
  sonSil = performance.now();
  L.olcumSil(n, kind, ILERLE);
}

function cihaz() {
  const ua = navigator.userAgent, a = /Android [\d.]+/.exec(ua), m = /; ([^;)]+) Build\//.exec(ua);
  const cv = document.getElementById('board');
  return [a ? a[0] : (/iPhone|iPad|Mac/.test(ua) ? 'Apple' : 'masaüstü'), m ? m[1] : '', 'DPR ' + devicePixelRatio,
    innerWidth + 'x' + innerHeight, 'tuval ' + cv.width + 'x' + cv.height, (navigator.hardwareConcurrency || '?') + ' çekirdek',
    navigator.deviceMemory ? navigator.deviceMemory + ' GB' : ''].filter(Boolean).join(' · ');
}

// Bir adım: ısınma + ölçüm. Kare aralıkları, çizim süresi, uzun görevler
// v107: ses adımları. muzik: zamanlayıcı durur (efektler çalar); ses: ses bağlamı tamamen askıya alınır (yankılar dahil)
function sesAyar(k) {
  const core = music.core(), ctx = core && core.ctx;
  if (k === 'muzik' || k === 'ses') music.pause();
  if (k === 'ses' && ctx) { try { ctx.suspend(); } catch (_) { /* yoksay */ } }
  return () => {
    if (k === 'ses' && ctx) { try { ctx.resume(); } catch (_) { /* yoksay */ } }
    if (k === 'muzik' || k === 'ses') music.resume();
  };
}
const yatay = () => innerWidth > innerHeight;
async function adim(ad, liste, opak, serit, no, ses) {
  if (opak) L.renderer.opakYap();
  const sesGeri = sesAyar(ses);
  oyunKapat(liste);
  if (ILERLE) { L.setLevel(SEVIYE); L.setRows(SEVIYE * 8 + 1); }
  else if (L.level !== SEVIYE) L.setLevel(SEVIYE);   // (ters sırada aşamalı adımlar önce gelirse)   // her aşamalı adım aynı yerden: İmparatorluk 2, 1. satır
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
  // bellek: 200 ms'de bir JS yığını (yalnız Chrome); 1 MB'tan büyük düşüş = bellek toplama
  const pm = performance.memory, bel = { gc: 0, mx: 0, son: 0, yan: false, sw: false }, TV = window.__lsTuval, kyp0 = TV ? TV.kayip : 0;
  const swKur = () => !!(swReg && swReg.installing);
  const belT = setInterval(() => {
    if (yatay()) bel.yan = true;
    if (olcuyor && swKur()) bel.sw = true;
    if (!olcuyor || !pm) return;
    const u = pm.usedJSHeapSize; if (bel.son && bel.son - u > 1048576) bel.gc++; bel.son = u; if (u > bel.mx) bel.mx = u;
  }, 200);
  let po = null; try { po = new PerformanceObserver((l) => { if (olcuyor) lt += l.getEntries().length; }); po.observe({ type: 'longtask' }); } catch (_) { /* yok */ }
  await new Promise((bitti) => {
    const tik = (t) => {
      const ge = t - t0;
      if (!olcuyor && ge >= ISIN) { olcuyor = true; ciz.t = 0; ciz.n = 0; son = 0; }
      if (olcuyor) {
        if (son) {
          const d = t - son; iv.push(d);
          if (ILERLE && d > 150) { const u = [...new Set([].concat(...OLAY))]; ASAMA.push([ad, (ge - ISIN) / 1000, d, u.join(' ') || '-']); }
          if (d > 500) DONMA.push([ad, (ge - ISIN) / 1000, d, sonSil ? t - d - sonSil : -1, swKur(), (t - d - bas0) / 1000]);
        }
        son = t;
      }
      OLAY = [[], OLAY[0], OLAY[1]];
      const kalan = Math.ceil((ISIN + OLC - ge) / 1000);
      if (serit.dataset.k !== String(kalan)) { serit.dataset.k = String(kalan); serit.textContent = 'Ölçüm ' + (no + 1) + '/' + ADIM.length + ' · ' + (liste.length ? (liste === OYUN_KATMAN ? 'hepsi kapalı' : ad + ' kapalı') : ad) + ' · ' + kalan + ' sn · telefonu bırakma, ekrana dokunma'; }
      if (ge >= ISIN + OLC) bitti(); else requestAnimationFrame(tik);
    };
    requestAnimationFrame(tik);
  });
  clearInterval(dongu); clearInterval(belT); r.draw = ciz0; if (po) po.disconnect(); sesGeri();
  document.removeEventListener('visibilitychange', gz);
  return { ad, iv, ciz: ciz.n ? ciz.t / ciz.n : 0, lt, gizli, gc: pm ? bel.gc : -1, mb: bel.mx / 1048576, yan: bel.yan, sw: bel.sw, kyp: TV ? TV.kayip - kyp0 : -1 };
}

function tablo(sonuc) {
  const tum = [].concat(...sonuc.map((s) => s.iv)).sort((a, b) => a - b);
  const hz = tum.length ? tum[Math.floor(tum.length * 0.1)] : 16.7;
  const satir = (s) => {
    const n = s.iv.length; if (!n) return null;
    const so = s.iv.slice().sort((a, b) => a - b), top = s.iv.reduce((a, b) => a + b, 0);
    return { fps: 1000 * n / top, p5: 1000 / so[Math.floor(n * 0.95)], tk: 100 * s.iv.filter((x) => x > hz * 1.5).length / n, uz: so[n - 1], dn: s.iv.filter((x) => x > 500).length };
  };
  const R = sonuc.map(satir);
  const tabanMi = (k) => { const a = sonuc[k].tanim; return !a[1].length && !a[2] && !a[3] && !a[4]; };
  const taban = R.filter((r, k) => r && tabanMi(k)), tk0 = taban.reduce((a, r) => a + r.tk, 0) / Math.max(1, taban.length);
  const pad = (v, w) => String(v).padStart(w);
  const pm = performance.memory, yanVar = sonuc.some((x) => x.yan);
  const L2 = ['Lex Stack ölçüm v116 · ' + new Date().toLocaleString('tr-TR'), 'Cihaz: ' + cihaz() + ' · ekran ~' + Math.round(1000 / hz) + ' Hz' +
    (pm ? ' · JS bellek sınırı ' + Math.round(pm.jsHeapSizeLimit / 1048576) + ' MB' : '')];
  if (TERS) L2.push('Sıra: TERS');
  if (yanVar) L2.push('UYARI: ölçüm sırasında telefon yan tutuldu (Y işaretli adımlar karşılaştırılamaz)');
  const TV = window.__lsTuval;
  L2.push(bellekSatiri());
  if (TV) L2.push('Tuval: ' + TV.n + ' oluşturuldu, canlı ~' + Math.round(TV.alan() * 4 / 1048576) + ' MB; bağlam kaybı ' + TV.kayip + ', geri ' + TV.geri);
  L2.push('', 'kapalı          fps  p5 tk%  enuzun çizim dnm kyp gc sw  fark');
  sonuc.forEach((s, k) => {
    const r = R[k]; if (!r) return;
    const fark = tabanMi(k) ? '' : (r.tk - tk0 >= 0 ? '+' : '') + (r.tk - tk0).toFixed(0);
    L2.push((s.ad + (s.gizli ? '*' : '') + (s.yan ? 'Y' : '')).padEnd(14) + pad(r.fps.toFixed(0), 5) + pad(r.p5.toFixed(0), 4) + pad(r.tk.toFixed(0), 4) +
      pad(r.uz.toFixed(0) + 'ms', 8) + pad(s.ciz.toFixed(1), 6) + pad(r.dn, 4) + pad(s.kyp < 0 ? '-' : s.kyp, 4) + pad(s.gc < 0 ? '-' : s.gc, 3) + pad(s.sw ? 'Y' : '-', 3) + pad(fark, 6));
  });
  if (DONMA.length) {
    L2.push('', 'Donmalar (>0,5 sn): adım @adımdaki sn (ölçüm başından sn): süre, son silmeden sonra, sw');
    for (const [a, at, d, ss, sw, top] of DONMA) L2.push('  ' + a + ' @' + at.toFixed(1) + ' (' + top.toFixed(0) + ' sn): ' + Math.round(d) + ' ms, silmeden +' + (ss < 0 ? '?' : Math.round(ss)) + ' ms' + (sw ? ', sw kuruluyor' : ''));
  }
  if (ASAMA.length) {
    L2.push('', 'Aşamalı adımlarda 150 ms\'den uzun kareler: adım @sn: süre, o anki olaylar (silN, aşama, seviye, sahneRengiN/sahneTabanN = pişirme ms, geçişBaşla, parlamaTuvali)');
    for (const [a, at, d, o] of ASAMA.slice(0, 40)) L2.push('  ' + a + ' @' + at.toFixed(1) + ': ' + Math.round(d) + ' ms · ' + o);
    if (ASAMA.length > 40) L2.push('  … +' + (ASAMA.length - 40));
  }
  L2.push('', 'tk% = takılan kare oranı; fark = "hepsi açık"a göre (eksi = iyileşme); çizim = kare başına tahta çizimi (ms)',
    'dnm = 0,5 sn\'den uzun donma; kyp = tuval bağlamı kaybı; gc = bellek toplama; sw = arka planda yeni sürüm dosyaları indiriliyordu; * = arka plana geçti');
  L2.push('Katmanlar: ' + Object.entries(ACIKLAMA).map(([k, v]) => k + '=' + v).join(', ') + ', müzik kapalı=yalnız efektler, ses kapalı=ses motoru durduruldu');
  return L2.join('\n');
}

// v110: toplam bellek tahmini: çözülmüş ses (AudioBuffer uzunluk × kanal × 4), canlı tuvaller, sahne görselleri (genişlik × yükseklik × 4)
export function bellekTahmini() {
  const gor = new Set(); let ses = 0;
  for (const T of window.__lsSesKay || []) {
    for (const e of (T instanceof Map ? T.values() : Object.values(T))) {
      const b = e && (e.b || e); if (b && b.length && !gor.has(b)) { gor.add(b); ses += b.length * b.numberOfChannels * 4; }
    }
  }
  const TV = window.__lsTuval, tuval = TV ? TV.alan() * 4 : 0;
  let gorsel = 0; const say = new Set();
  for (const e of performance.getEntriesByType('resource')) if (/\/img\/.*\.(webp|png|jpg)/.test(e.name)) say.add(e.name.replace(/\?.*/, ''));
  for (const i of document.images) if (i.complete && i.naturalWidth > 256) gorsel += i.naturalWidth * i.naturalHeight * 4;
  const core = music.core(), sr = core && core.ctx ? core.ctx.sampleRate : 0, M = 1048576;
  return { ses: ses / M, tuval: tuval / M, gorsel: gorsel / M, sr, az: !!window.__lsAzBellek, ornek: gor.size, dosya: say.size };
}
function bellekSatiri() {
  const b = bellekTahmini();
  return 'Bellek: düşük bellek kipi ' + (b.az ? 'AÇIK' : 'kapalı') + ' · ses ' + (b.sr || '?') + ' Hz, ' + b.ornek + ' örnek ~' + b.ses.toFixed(0) + ' MB · tuval ~' +
    b.tuval.toFixed(0) + ' MB · sayfadaki görseller ~' + b.gorsel.toFixed(0) + ' MB (+ sahne görselleri ~2×8 MB) · toplam ~' + (b.ses + b.tuval + b.gorsel + 16).toFixed(0) + ' MB';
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
  try { swReg = navigator.serviceWorker ? await navigator.serviceWorker.getRegistration() : null; } catch (_) { swReg = null; }
  L.start(); L.setLevel(SEVIYE);
  await bekle(600);   // sahne görseli yüklensin
  const sonuc = [];
  bas0 = performance.now();
  const SIRA = TERS ? ADIM.slice().reverse() : ADIM;
  for (let k = 0; k < SIRA.length; k++) { const [ad, liste, opak, ses, ilr] = SIRA[k]; ILERLE = !!ilr; const r = await adim(ad, liste, opak, serit, k, ses); ILERLE = false; r.tanim = SIRA[k]; sonuc.push(r); }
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
    Math.ceil(sure / 60) + ' dakika</b> sürer (' + sure + ' sn).</p><p>Telefonu <b>dik</b> tut (ekran döndürme kilitli olsun), masaya bırak, ekrana dokunma, uygulamadan çıkma. Ses açık kalsın.</p>' + (yatay() ? '<p style="color:#ffb0a0"><b>Telefon şu an yan duruyor.</b> Dik çevirip sayfayı yenile.</p>' : '') + '' +
    '<button type="button" data-k="bas">Başlat</button><button type="button" data-k="vaz" class="ol-alt">Vazgeç</button>');
  // yeni sürümün dosyaları (görsel + ~130 ses) arka planda iniyorsa uyar: zayıf telefonda ölçümü bozabilir
  let reg = null; try { reg = navigator.serviceWorker ? await navigator.serviceWorker.getRegistration() : null; } catch (_) { /* yok */ }
  const not = document.createElement('p'); el.querySelector('.ol-k').insertBefore(not, el.querySelector('button'));
  const swT = setInterval(() => {
    const k = !!(reg && reg.installing);
    not.innerHTML = k ? '<b style="color:#ffb0a0">Yeni sürümün dosyaları arka planda iniyor.</b> Bu yazı kaybolunca Başlat\'a bas.' : '';
  }, 500);
  el.onclick = (e) => {
    const k = e.target.dataset && e.target.dataset.k;
    if (k === 'bas') clearInterval(swT);
    if (k === 'bas') { el.onclick = null; calistir().catch((x) => { pencere('<h2>Ölçüm durdu</h2><pre></pre>').querySelector('pre').textContent = String(x && x.stack || x); }); }
    else if (k === 'vaz') location.href = location.pathname;
  };
}
export { KAPAT };
