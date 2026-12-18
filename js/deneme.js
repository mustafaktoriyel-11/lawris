// Lex Stack - gizli "Deneme modu": oyun/zorluk ve performans kaydı + paylaşılabilir metin raporu.
// Veri yalnız cihazda (localStorage) tutulur; ağ çağrısı yoktur. Rapor yalnız kullanıcı "Rapor"a basınca paylaşılır.
import { DICT, t } from './i18n.js';
import { music } from './music.js';

const VERSION = '1.0.0';   // VERSION dosyasıyla aynı tutulur
const KEY_ON = 'lexstack.deneme', KEY_LOG = 'lexstack.deneme.log', KEY_SAAT = 'lexstack.saatTest';
const MAX_GAMES = 20, SAMPLE_MS = 2000, HI_ROWS = 12, ROMAN = ['I', 'II', 'III'];
const $ = (id) => document.getElementById(id);

// v235: ÖLÇÜM ANAHTARI (kullanıcı, 15 Ara: ölçümler en son yapılacak; kapat ama silme). false iken menüdeki "Otomatik oyun…" test düğmeleri çıkmaz,
// kare süresi / uzun kare kaydı tutulmaz. Yeniden açmak için yalnız bu satırı true yap. Web'de ?oto=1 ile açılan otomatik oyun ölçmeye devam eder.
const OTO = typeof location !== 'undefined' && /[?&]oto=1(&|$)/.test(location.search);
// v293: Deneme modu açıkken elle oynanan oyun da ölçülür (fps, takılma, ses kesintisi); eski beş test düğmesi TEST_DUGME ile kapalı kalır
const OLCUM_ACIK = OTO || (() => { try { return /[?&]deneme=1(&|$)/.test(location.search) || localStorage.getItem('lexstack.deneme') === '1'; } catch (_) { return false; } })();
const TEST_DUGME = false;
let on = false, cfg = null, cur = null, log = [];
const OLCUM = typeof location !== 'undefined' && /[?&]olcum=1(&|$)/.test(location.search);
let pt = 0, spawnPt = 0, keep = false, lastRaf = 0, wasPlaying = false, sampAcc = 0;
let hist = null, perf = null;
// v130: uzun karelerin (100 ms+) nedeni: kareden önceki 1,2 sn içindeki son olay işareti (main/render/sahne'nin ?fps=1 işaretleri)
// öncelik: sahne pişirme (300 ms içinde) > satır silme (1,2 sn) > diğer işaretler (1,2 sn) > olaysız
const sonOlay = { pis: null, sil: null, diger: null };
if (OLCUM_ACIK) { const eski = window.__lsOlay; window.__lsOlay = (a) => { a = String(a); const k = /^(sil\d)/.test(a) ? 'sil' : /^(önPişirme|sahneRengi|sahneTaban)/.test(a) ? 'pis' : 'diger'; sonOlay[k] = [performance.now(), a]; if (eski) eski(a); }; }
const olayEtiket = (a) => (a.startsWith('sil') ? a.split(' ')[0] + (a.includes('seviye') ? ' mekân' : a.includes('aşama') ? ' aşama' : '') : a.replace(/\d+$/, ''));
// v133: uzun karede ana iş parçacığı payı (Long Tasks API: JS + stil + yerleşim + boyama); kalanı GPU/raster ya da bekleme
const uzunIs = [], bekleyen = [];
if (OLCUM_ACIK) try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { uzunIs.push([e.startTime, e.duration]); if (uzunIs.length > 40) uzunIs.shift(); } }).observe({ type: 'longtask' }); } catch (_) { /* desteklenmiyor */ }
function anaIs(t0, t1) { let s = 0; for (const [a, d] of uzunIs) s += Math.max(0, Math.min(t1, a + d) - Math.max(t0, a)); return s; }
function olayBul(now) {
  const o = sonOlay, yakin = (e, ms) => e && now - e[0] < ms;
  const e = yakin(o.pis, 300) ? o.pis : yakin(o.sil, 1200) ? o.sil : yakin(o.diger, 1200) ? o.diger : null;
  return e ? olayEtiket(e[1]) : 'olaysız';
}

const ls = {
  get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (_) { /* yoksay */ } },
  del(k) { try { localStorage.removeItem(k); } catch (_) { /* yoksay */ } },
};

// ---- tahta ölçüleri ----
function boardStats() {
  const g = cfg.board.grid, R = g.length, C = g[0].length;
  let top = R, holes = 0;
  for (let x = 0; x < C; x++) {
    let seen = false;
    for (let y = 0; y < R; y++) {
      if (g[y][x]) { seen = true; if (y < top) top = y; } else if (seen) holes++;
    }
  }
  return { height: top === R ? 0 : R - top, holes };
}
const snap = () => { const s = cfg.snap(), b = boardStats(); return { ...s, height: b.height, holes: b.holes }; };

// ---- kayıt ----
function newGame(partial) {
  const s = snap();
  hist = new Uint32Array(201); perf = { n: 0, sum: 0, long: 0, worst: 0, heap0: 0, heapMax: 0 };
  pt = 0; spawnPt = 0; keep = false; sampAcc = 0; wasPlaying = false;
  cur = {
    t0: Date.now(), m: s.daily ? 'g' : 'n', pa: partial ? 1 : 0,
    cl: [0, 0, 0, 0], pc: 0, go: 0, gu: 0, hl: 0, hd: 0, sd: 0, dec: [], hmax: 0, hi: 0, hs: 0, hsum: 0, hn: 0, hmx: 0,
    ch: [[0, s.place, s.stage, Math.round(s.speed)]], mk: [], p0: s.place * 3 + s.stage,
  };
  syncFlag();
}
function sample() {
  const b = boardStats();
  cur.hs++; cur.hsum += b.holes; if (b.holes > cur.hmx) cur.hmx = b.holes;
  if (b.height > cur.hmax) cur.hmax = b.height;
  if (b.height >= HI_ROWS) cur.hi += SAMPLE_MS;
  const m = performance && performance.memory;
  if (m) { perf.heapMax = Math.max(perf.heapMax, m.usedJSHeapSize); if (!perf.heap0) perf.heap0 = m.usedJSHeapSize; }
}
const pctl = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
function histP(p) {   // histogramdan p. yüzdelik (ms)
  let acc = 0, goal = perf.n * p;
  for (let i = 0; i < hist.length; i++) { acc += hist[i]; if (acc >= goal) return i; }
  return hist.length - 1;
}
function finish(cause) {
  if (!cur) return;
  const s = snap(), c = cur; cur = null;
  const dec = c.dec;
  const g = {
    t0: c.t0, d: Math.round(pt / 1000), m: c.m, pa: c.pa || undefined, sc: s.score, pl: s.place, st: s.stage, r: s.rows, cl: c.cl, pc: c.pc,
    go: c.go, gu: c.gu, hl: c.hl, hd: c.hd, sd: c.sd,
    dv: dec.length ? Math.round(dec.reduce((a, b) => a + b, 0) / dec.length) : 0, d9: Math.round(pctl(dec, 0.9)),
    hm: c.hmax, hi: Math.round(c.hi / 1000), hh: c.hs ? +(c.hsum / c.hs).toFixed(1) : 0, hx: c.hmx,
    ch: c.ch, mk: c.mk, tm: c.tm, ov: { c: cause, pl: s.place, st: s.stage, sp: Math.round(s.speed), sk: s.height, ho: s.holes },
  };
  if (c.ses) g.ses = c.ses; if (c.uk) g.uk = c.uk; if (c.um) g.um = c.um; if (c.uh) g.uh = c.uh; if (c.ul) g.ul = c.ul; if (c.kt) g.kt = c.kt;
  if (perf.n > 30) {
    g.pf = { fps: Math.round(1000 / (perf.sum / perf.n)), p5: Math.round(1000 / Math.max(1, histP(0.95))), lg: perf.long, w: Math.round(perf.worst), hp: perf.heapMax ? Math.round(perf.heapMax / 1048576) : 0, k30: window.__lsKare30 ? 1 : 0, dus: window.__lsGrafikDusuk ? 1 : 0 };
  }
  if (g.d < 3 && g.pc < 2) return;   // anlamsız (hemen çıkılan) oyun
  log.push(g); if (log.length > MAX_GAMES) log = log.slice(-MAX_GAMES);
  ls.set(KEY_LOG, JSON.stringify(log));
}

// ---- main.js kancaları (açık değilken hepsi hemen döner) ----
export const deneme = {
  isOn: () => on,
  init(c) {
    cfg = c;
    on = ls.get(KEY_ON) === '1';
    // yedek açma yolu: adreste ?deneme=1 (aç) / ?deneme=0 (kapat); seçim kalıcıdır
    try { const q = new URLSearchParams(location.search).get('deneme'); if (q === '1' || q === '0') { on = q === '1'; ls.set(KEY_ON, q); } } catch (_) { /* yoksay */ }
    try { log = JSON.parse(ls.get(KEY_LOG) || '[]'); if (!Array.isArray(log)) log = []; } catch (_) { log = []; }
    setupUi();
    if (on) enableUi();
  },
  start() { if (on && !OLCUM) newGame(false); },   // v116: otomatik ölçümün (?olcum=1) oyunları rapora girmez (ölümler İmparatorluk 3 I ×15 gibi sayılıyordu)
  spawn(p) {
    if (!on || !cur) return;
    if (keep) { keep = false; return; }   // talik: karar süresi kesilmez
    spawnPt = pt; cur.pc++;
    if (p && p.golden && !p._dn) { p._dn = 1; cur.go++; }
  },
  hold(old, copy) { if (!on || !cur) return; cur.hl++; keep = true; if (old && old._dn && copy) copy._dn = 1; },
  soft() { if (on && cur) cur.sd++; },
  // v126/v127 kanun yolları: her kart açılışında durum + seçim (hediye / aureus / reklam / red); oyun sonunda kaç sn daha yaşadığı hesaplanır
  temyiz(hak, secim) {
    if (!on || !cur) return;
    const tl = cur.tm || (cur.tm = []), son = tl[tl.length - 1];
    if (son && son.h === hak && secim !== 'red') { son.s = secim; return; }
    const s = snap();
    tl.push({ h: hak, t: Math.round(pt / 1000), pl: s.place, st: s.stage, sp: Math.round(s.speed), sk: s.height, ho: s.holes, s: secim });
  },
  lock(hard, gold, n) {
    if (!on || !cur) return;
    cur.dec.push(Math.min(60000, Math.round(pt - spawnPt)));
    if (cur.dec.length > 400) cur.dec.splice(0, 1);
    if (hard) cur.hd++;
    if (gold) cur.gu++;
    if (n >= 1 && n <= 4) cur.cl[n - 1]++; else if (n > 4) cur.cl[3]++;
    const s = snap(), i = s.place * 3 + s.stage;
    if (i !== cur.p0) { cur.p0 = i; cur.ch.push([Math.round(pt / 1000), s.place, s.stage, Math.round(s.speed)]); }
  },
  end(cause) {
    if (!on || !cur) return;
    const s = cfg.snap();
    finish(cause === 'over' ? (s.daily && s.timeUp ? 'süre' : 'tepe') : 'çıkış');
    syncFlag();
  },
  frame(t, playing) {
    if (!on || !cur) { lastRaf = t; return; }
    const dt = t - lastRaf; lastRaf = t;
    if (!playing) { wasPlaying = false; return; }
    if (!wasPlaying) { wasPlaying = true; return; }   // duraklatmadan dönüşteki ilk kare sayılmaz
    if (dt > 1000) return;
    pt += Math.min(100, dt);
    if (OLCUM_ACIK) kareOlc(t, dt);
    sampAcc += dt;
    if (sampAcc >= SAMPLE_MS) { sampAcc -= SAMPLE_MS; sample(); }
  },
};

// v289: ses kesintisi: ses saati gerçek zamanın gerisinde kalırsa (tampon boşaldı) duyulan takılmadır. Tarayıcı destekliyorsa kendi sayacı da (playbackStats)
// v290: ses saati tampon tampon (85 ms'ye varan adımlarla) ilerlediği için tek okuma yanıltır: 4 sn'lik pencerenin EN KÜÇÜK farkı bir öncekine göre büyüdüyse gerçekten geride kalınmıştır
let sesW = null;
function sesOlc() {
  try {
    const k = music.core(), c = k && k.ctx; if (!c || c.state !== 'running' || document.hidden) { sesW = null; return; }
    const n = performance.now(), f = n - c.currentTime * 1000, S = cur.ses || (cur.ses = [0, 0, 0, null]);
    if (!sesW) sesW = { t: n, min: f, once: null };
    if (f < sesW.min) sesW.min = f;
    if (n - sesW.t >= 4000) {
      if (sesW.once !== null) { const g = sesW.min - sesW.once; if (g > 12) { S[0]++; S[1] += Math.round(g); S[2] = Math.max(S[2], Math.round(g)); } }
      sesW = { t: n, min: f, once: sesW.min };
    }
    const p = c.playbackStats; if (p) { const e = p.underrunEvents, d = p.underrunDuration * 1000; if (!S[3]) S[3] = [e, d, 0, 0]; S[3][2] = e - S[3][0]; S[3][3] = Math.round(d - S[3][1]); }
  } catch (_) { /* yoksay */ }
}

// kare süresi ölçümü (yalnız OLCUM_ACIK iken)
function kareOlc(t, dt) {
    sesOlc();
    if (window.__lsKtMod) { const kt = cur.kt || (cur.kt = {}), e = kt[window.__lsKtMod] || (kt[window.__lsKtMod] = [0, 0, 0]); e[0] += Math.min(100, dt); if (dt > 100) e[1]++; if (dt > 50) e[2] = (e[2] || 0) + 1; }   // v223 kare testi
    perf.n++; perf.sum += dt; if (dt > 50) perf.long++; if (dt > perf.worst) perf.worst = dt;
    if (dt > 100) {
      const k = (window.__lsEfektTest && window.__lsKtMod ? window.__lsKtMod + ': ' : '') + olayBul(performance.now());   // v231: efekt testinde olaylar kipe göre
      const u = (cur.uk || (cur.uk = {}))[k] || (cur.uk[k] = [0, 0, 0, 0]); u[0]++; u[1] = Math.max(u[1], Math.round(dt));
      bekleyen.push([t - dt, t, u]);
      // v211: uzun karenin mekânı ve yığın yüksekliği (sorunun hangi seviyede başladığı)
      try {
        const sn = cfg.snap(), h = boardStats().height, um = cur.um || (cur.um = {}), uh = cur.uh || (cur.uh = [[0, 0], [0, 0], [0, 0]]);
        const m = um[sn.place] || (um[sn.place] = [0, 0]); m[0]++; m[1] += Math.round(dt);
        const b = uh[h >= 12 ? 2 : h >= 6 ? 1 : 0]; b[0]++; b[1] += Math.round(dt);
        const ul = cur.ul || (cur.ul = []); if (ul.length < 16) ul.push([Math.round(pt / 1000), Math.round(dt), k]);   // v215: ilk 16 uzun kare: oyun saniyesi, süre, olay
      } catch (_) { /* yoksay */ }   // ana iş payı uzun görev kayıtları gelince (~300 ms sonra) eklenir
    }
    while (bekleyen.length && t - bekleyen[0][1] > 300) {
      const [a, b, u] = bekleyen.shift(); u[2] = (u[2] || 0) + (b - a); u[3] = (u[3] || 0) + anaIs(a, b);
    }
    hist[Math.min(200, Math.round(dt))]++;
}

// ---- açma/kapama (7 dokunuş) ----
let tapT = [];
function tap7(el) {
  el.addEventListener('click', () => {
    const now = performance.now();
    tapT = tapT.filter((x) => now - x < 3000); tapT.push(now);
    if (tapT.length >= 7) { tapT = []; toggle(); }
  });
}
function toast(text) {
  const el = $('shareToast'); if (!el) return;
  el.textContent = text; el.classList.add('show');
  clearTimeout(toast.tm); toast.tm = setTimeout(() => el.classList.remove('show'), 1800);
}
function toggle() {
  on = !on;
  ls.set(KEY_ON, on ? '1' : '0');
  if (on) {
    enableUi();
    const s = cfg.snap();
    if (s.state === 'play' || s.state === 'pause') newGame(true);
  } else { cur = null; disableUi(); }
  toast(t(on ? 'deneme.on' : 'deneme.off'));
}

// ---- arayüz ----
let flagBtn = null;
function setupUi() {
  const ver = $('mmVer'); if (ver) { ver.textContent = 'v' + VERSION; tap7(ver); }
  const h = document.querySelector('#pause h2'); if (h) tap7(h);
}
function syncFlag() { if (flagBtn) flagBtn.hidden = !(on && cur); }
function mkBtn(cls, key, fn) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = cls + ' deneme-ui'; b.dataset.i18n = key; b.textContent = t(key);
  b.addEventListener('click', fn); return b;
}
function enableUi() {
  document.documentElement.classList.add('deneme-on');
  const stage = $('stage');
  if (stage && !flagBtn) {
    flagBtn = document.createElement('button');
    flagBtn.type = 'button'; flagBtn.id = 'denemeFlag'; flagBtn.textContent = '⚑';
    flagBtn.setAttribute('aria-label', t('deneme.flag'));
    flagBtn.addEventListener('pointerdown', (e) => e.preventDefault());   // odak / kaydırma almasın
    flagBtn.addEventListener('click', (e) => { e.stopPropagation(); mark(); });
    stage.appendChild(flagBtn);
  }
  for (const id of ['pause', 'over']) {
    const box = $(id); if (!box || box.querySelector('.deneme-ui')) continue;
    const wrap = document.createElement('div'); wrap.className = 'deneme-ui deneme-row';
    wrap.appendChild(mkBtn('alt', 'deneme.report', () => report()));
    wrap.appendChild(mkBtn('alt', 'deneme.clear', function () { clearLog(this); }));
    box.insertBefore(wrap, id === 'pause' ? $('vibBtn') : $('overMenu'));
  }
  // v237: menüde Gündüz / Gece / Otomatik düğmesi: temaların iki halini saati beklemeden görmek için (yalnız Deneme modu açıkken geçerli)
  if ($('menu') && !$('denemeSaat')) {
    const d = document.createElement('button'), AD = { gun: '☀ Gündüz', gece: '☾ Gece', oto: '◷ Otomatik saat' }, SIRA = { oto: 'gun', gun: 'gece', gece: 'oto' };
    const al = () => { const z = ls.get(KEY_SAAT); return z === 'gun' || z === 'gece' ? z : 'oto'; };
    const yaz = () => { d.textContent = AD[al()]; };
    d.type = 'button'; d.id = 'denemeSaat'; d.className = 'deneme-ui';
    d.addEventListener('click', (e) => { e.stopPropagation(); const y = SIRA[al()]; if (y === 'oto') ls.del(KEY_SAAT); else ls.set(KEY_SAAT, y); yaz(); saatUygula(); });
    yaz(); $('menu').appendChild(d); saatUygula();
  }
  // v288: uygulamada (APK) adres yazılamaz: Deneme modu açıkken menüde tek düğme, web'deki ?oto=1&deneme=1 ile aynı ölçümü açar (bitince Kapat normal açılışa döner)
  if (window.Capacitor && !OTO && $('menu') && !$('denemeApk')) {
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'denemeApk'; b.className = 'deneme-ui'; b.textContent = 'Otomatik oyun (ölçüm)';
    b.style.cssText = 'position:absolute;left:50%;top:calc(96px + env(safe-area-inset-top));transform:translateX(-50%);z-index:5;font:600 14px system-ui,sans-serif;padding:10px 18px;border-radius:18px;border:1px solid #c9a227;background:rgba(40,14,18,.92);color:#f3e6c4';
    b.addEventListener('click', (e) => { e.stopPropagation(); location.href = location.pathname + '?oto=1&deneme=1'; });
    $('menu').appendChild(b);
  }
  // v213: menüde "Otomatik oyun" (uygulamada adres parametresi verilemiyor): bot oynar, sonunda rapor (otobot.js)
  const menu = $('menu');
  if (TEST_DUGME && menu && !$('denemeOto')) {
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'denemeOto'; b.className = 'deneme-ui'; b.textContent = 'Otomatik oyun';
    b.style.cssText = 'position:absolute;left:50%;bottom:calc(6px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:5;font:12px system-ui,sans-serif;padding:6px 12px;border-radius:14px;border:1px solid #c9a227;background:rgba(40,14,18,.85);color:#f3e6c4';
    b.addEventListener('click', (e) => { e.stopPropagation(); import('./otobot.js').then((m) => m.hazirla()).catch(() => { /* yoksay */ }); });
    menu.appendChild(b);
    // v222: teşhis: bot aynı oynar ama tahta ve üst bilgi çizilmez (sorun çizimde mi, telefonda mı)
    const t = document.createElement('button');
    t.type = 'button'; t.id = 'denemeOtoT'; t.className = 'deneme-ui'; t.textContent = 'Otomatik oyun (teşhis)';
    t.style.cssText = b.style.cssText; t.style.bottom = 'calc(40px + env(safe-area-inset-bottom))';
    t.addEventListener('click', (e) => {
      e.stopPropagation();
      import('./render.js').then((r) => { r.oyunKapat(['tahta', 'hud']); window.__lsTeshis = true; return import('./otobot.js'); })
        .then((m) => m.hazirla()).catch(() => { /* yoksay */ });
    });
    menu.appendChild(t);
    // v223: kare testi (v229: 60 ⇄ 30); rapor iki kipin 100 ms+ karelerini ayrı sayar
    const q = document.createElement('button');
    q.type = 'button'; q.id = 'denemeOtoK'; q.className = 'deneme-ui'; q.textContent = 'Otomatik oyun (kare testi)';
    q.style.cssText = b.style.cssText; q.style.bottom = 'calc(74px + env(safe-area-inset-bottom))';
    q.addEventListener('click', (e) => { e.stopPropagation(); window.__lsKareTest = true; import('./otobot.js').then((m) => m.hazirla()).catch(() => { /* yoksay */ }); });
    menu.appendChild(q);
    // v224: arka plan testi: 45 sn'de bir normal ⇄ arka plansız (yalnız taşlar); rapor iki kipin 100 ms+ karelerini ayrı sayar
    const a = document.createElement('button');
    a.type = 'button'; a.id = 'denemeOtoA'; a.className = 'deneme-ui'; a.textContent = 'Otomatik oyun (arka plan testi)';
    a.style.cssText = b.style.cssText; a.style.bottom = 'calc(108px + env(safe-area-inset-bottom))';
    a.addEventListener('click', (e) => { e.stopPropagation(); window.__lsArkaTest = true; import('./otobot.js').then((m) => m.hazirla()).catch(() => { /* yoksay */ }); });
    menu.appendChild(a);
    // v225: üst bilgi / efekt testi: normal → hudsuz → efektsiz (45'er sn, döner)
    const h = document.createElement('button');
    h.type = 'button'; h.id = 'denemeOtoH'; h.className = 'deneme-ui'; h.textContent = 'Otomatik oyun (üst bilgi/efekt testi)';
    h.style.cssText = b.style.cssText; h.style.bottom = 'calc(142px + env(safe-area-inset-bottom))';
    h.addEventListener('click', (e) => { e.stopPropagation(); window.__lsHudTest = true; import('./otobot.js').then((m) => m.hazirla()).catch(() => { /* yoksay */ }); });
    menu.appendChild(h);
    // v231: efekt testi: 2 GB'de kapatılan üç efekt 45 sn'de bir kapalı ⇄ açık
    const ef = document.createElement('button');
    ef.type = 'button'; ef.id = 'denemeOtoE'; ef.className = 'deneme-ui'; ef.textContent = 'Otomatik oyun (efekt testi)';
    ef.style.cssText = b.style.cssText; ef.style.bottom = 'calc(176px + env(safe-area-inset-bottom))';
    ef.addEventListener('click', (e) => { e.stopPropagation(); window.__lsEfektTest = true; import('./otobot.js').then((m) => m.hazirla()).catch(() => { /* yoksay */ }); });
    menu.appendChild(ef);
  }
  syncFlag();
}
function saatUygula() { if (window.__lsSaat) window.__lsSaat(); dispatchEvent(new Event('ls-saat')); }
function disableUi() {
  { const b = $('denemeSaat'); if (b) b.remove(); }
  saatUygula();   // anahtar kapalıyken gerçek saate döner
  { const b = $('denemeOto'); if (b) b.remove(); }
  { const b = $('denemeOtoT'); if (b) b.remove(); }
  { const b = $('denemeOtoK'); if (b) b.remove(); }
  { const b = $('denemeOtoA'); if (b) b.remove(); }
  { const b = $('denemeOtoH'); if (b) b.remove(); }
  { const b = $('denemeOtoE'); if (b) b.remove(); }
  document.documentElement.classList.remove('deneme-on');
  document.querySelectorAll('.deneme-row').forEach((e) => e.remove());
  if (flagBtn) { flagBtn.remove(); flagBtn = null; }
}
function mark() {
  if (!on || !cur) return;
  const s = snap();
  cur.mk.push([Math.round(pt / 1000), s.place, s.stage, Math.round(s.speed), s.height, s.holes, s.score]);
  if (cur.mk.length > 30) cur.mk.shift();
  flagBtn.classList.remove('hit'); void flagBtn.offsetWidth; flagBtn.classList.add('hit');
}
function clearLog(btn) {
  if (!btn.dataset.ok) {
    btn.dataset.ok = '1'; btn.textContent = t('deneme.confirm');
    setTimeout(() => { delete btn.dataset.ok; btn.textContent = t('deneme.clear'); }, 3500);
    return;
  }
  delete btn.dataset.ok; btn.textContent = t('deneme.clear');
  log = []; ls.del(KEY_LOG);
  toast(t('deneme.cleared'));
}

// ---- rapor ----
const TR = DICT.tr;
const placeName = (pl) => (pl >= 8 ? TR['court.end.short'] + ' ' + (pl - 7) : TR['court.' + pl + '.short']);
const pStage = (pl, st) => placeName(pl) + ' ' + ROMAN[st];
const mmss = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const median = (a) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
function deviceInfo() {
  const n = navigator, cap = window.Capacitor, native = !!(cap && (cap.isNativePlatform ? cap.isNativePlatform() : cap.platform && cap.platform !== 'web'));
  let ua = n.userAgent || '';
  const m = /Android [\d.]+;?[^)]*/.exec(ua); const m2 = /\(([^)]+)\)/.exec(ua); ua = m ? m[0] : m2 ? m2[1] : ua;
  return `${native ? 'Capacitor/yerel' : 'web'} · ${ua.slice(0, 70)} · DPR ${window.devicePixelRatio || 1} · ${innerWidth}x${innerHeight} · ${n.hardwareConcurrency || '?'} çekirdek · ${n.deviceMemory ? n.deviceMemory + ' GB' : 'bellek ?'}`;
}
function imgInfo() {
  try {
    const r = performance.getEntriesByType('resource').filter((e) => /\/img\/.*\.(webp|png|jpg)/.test(e.name));
    if (!r.length) return '';
    const tot = r.reduce((a, e) => a + e.duration, 0), mx = r.reduce((a, e) => (e.duration > a.duration ? e : a), r[0]);
    return `Görseller: ${r.length} dosya, toplam yükleme ${Math.round(tot)} ms, en yavaş ${Math.round(mx.duration)} ms (${mx.name.split('/').pop().split('?')[0]})`;
  } catch (_) { return ''; }
}
const tmList = (g) => (!g.tm ? [] : Array.isArray(g.tm) ? g.tm : [g.tm]);   // v126 tek nesne, v127 dizi
function gameLine(g, i) {
  const d = new Date(g.t0), hh = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  const rpm = g.d > 0 ? (g.r / (g.d / 60)).toFixed(1) : '0';
  let s = `#${i} ${d.getDate()}.${d.getMonth() + 1} ${hh} ${g.m === 'g' ? 'GÜNLÜK' : 'normal'}${g.pa ? '(kısmi)' : ''} ${mmss(g.d)} ${g.sc}p ${pStage(g.ov.pl, g.ov.st)} ${g.r}sat ${rpm}/dk`;
  s += ` | temizleme 1/2/3/4=${g.cl.join('/')} parça ${g.pc} altın ${g.go}/${g.gu} talik ${g.hl} sert/yumuşak ${g.hd}/${g.sd}`;
  s += ` | karar ort ${(g.dv / 1000).toFixed(1)}s p90 ${(g.d9 / 1000).toFixed(1)}s | yığın maks ${g.hm}/18 >=12: ${g.hi}s boşluk ort ${g.hh} maks ${g.hx}`;
  s += ` | son: ${g.ov.c} hız ${g.ov.sp}ms yığın ${g.ov.sk} boşluk ${g.ov.ho}`;
  if (g.ch && g.ch.length > 1) s += ` | geçişler: ` + g.ch.slice(1).map((c) => `${mmss(c[0])} ${pStage(c[1], c[2])} ${c[3]}ms`).join(', ');
  if (g.kt) s += (window.__lsEfektTest ? ' | EFEKT TESTİ: ' : window.__lsHudTest ? ' | ÜST BİLGİ/EFEKT TESTİ: ' : window.__lsArkaTest ? ' | ARKA PLAN TESTİ: ' : ' | KARE TESTİ: ') + Object.entries(g.kt).map(([k, v]) => `${k}${/^\d+$/.test(k) ? ' kare' : ''} ${mmss(Math.round(v[0] / 1000))} ${v[1]} uzun (${(v[1] / Math.max(0.1, v[0] / 60000)).toFixed(1)}/dk)${v[2] != null ? `, 50ms+ ${v[2]}` : ''}`).join(', ');
  if (g.pf) s += ` | perf ${g.pf.fps}fps p5 ${g.pf.p5}fps uzun ${g.pf.lg} en kötü ${g.pf.w}ms${g.pf.hp ? ' heap ' + g.pf.hp + 'MB' : ''}${g.pf.dus ? (g.pf.k30 ? ' çizim 30 (60 taşınamadı)' : ' çizim 60') : ''}`;
  if (g.ses) s += ` | SES kesintisi: ${g.ses[0]} bölümde (4 sn), toplam ${g.ses[1]}ms, en uzun ${g.ses[2]}ms${g.ses[3] ? `, tarayıcı sayacı ${g.ses[3][2]} kez ${g.ses[3][3]}ms` : ''}`;
  if (g.uk) s += ' | 100ms+ kareler: ' + Object.entries(g.uk).sort((a, b) => b[1][0] - a[1][0]).map(([k, v]) => `${k} x${v[0]} (en kötü ${v[1]}${v[2] ? ', ana iş %' + Math.round(100 * (v[3] || 0) / v[2]) : ''})`).join(', ');
  if (g.um) s += ' | uzun kare mekânda (adet/toplam ms): ' + Object.entries(g.um).sort((a, b) => a[0] - b[0]).map(([p, v]) => `${placeName(+p)} ${v[0]}/${v[1]}`).join(', ');
  if (g.uh) s += ' | yığına göre 0-5/6-11/12+: ' + g.uh.map((v) => `${v[0]}/${v[1]}`).join(', ');
  if (g.ul) s += ' | ilk uzun kareler: ' + g.ul.map((v) => `${mmss(v[0])} ${v[1]} ${v[2]}`).join(', ');
  const tl = tmList(g);
  tl.forEach((m, k) => { const sonraki = tl[k + 1]; s += ` | ${m.h || 'temyiz'} ${mmss(m.t)} ${pStage(m.pl, m.st)} ${m.sp}ms yığın ${m.sk} boşluk ${m.ho} → ${m.s}${m.s !== 'red' ? ', sonra ' + mmss(Math.max(0, (sonraki ? sonraki.t : g.d) - m.t)) + ' yaşadı' : ''}`; });
  if (g.mk && g.mk.length) s += ` | ⚑ ` + g.mk.map((k) => `${mmss(k[0])} ${pStage(k[1], k[2])} ${k[3]}ms yığın ${k[4]} boşluk ${k[5]} ${k[6]}p`).join('; ');
  return s;
}
export function buildReport() {
  const hepsi = [...log];
  const L = [];
  const dt = new Date();
  L.push(`Lex Stack deneme raporu v${VERSION} · ${dt.getDate()}.${dt.getMonth() + 1}.${dt.getFullYear()} ${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`);
  L.push('Cihaz: ' + deviceInfo());
  if (window.__lsEfektTest) L.push('EFEKT TESTİ: 45 sn\'de bir kapalı → ışık (silme ışığı + sarsıntı) → geçiş (mekân geçişi) → tomar (makara); 50ms+ ve 100ms+ kipe göre');
  if (window.__lsHudTest) L.push('ÜST BİLGİ/EFEKT TESTİ: 45 sn\'de bir normal → hudsuz (üst çubuk, bildirim, aslan gizli) → efektsiz (silme efektleri yok)');
  if (window.__lsArkaTest) L.push('ARKA PLAN TESTİ: oyun 45 sn\'de bir normal ⇄ arka plansız (çerçeve, mekân, gölge, ızgara yok) çizildi');
  if (window.__lsKareTest) L.push('KARE TESTİ: oyun 45 sn\'de bir 60 ⇄ 30 kare çizildi');
  if (window.__lsTeshis) L.push('TEŞHİS: tahta ve üst bilgi çizilmedi (oyun mantığı, ses, bot aynı)');
  const img = imgInfo(); if (img) L.push(img);
  if (cur) L.push('(devam eden oyun rapora dahil değil)');
  if (!hepsi.length) { L.push('Kayıtlı oyun yok.'); return L.join('\n'); }
  const full = hepsi.slice(-6), old = hepsi.slice(0, -6);
  L.push('', `Oyunlar (son ${full.length}, ayrıntılı):`);
  full.forEach((g, i) => L.push(gameLine(g, old.length + i + 1)));
  if (old.length) {
    L.push('', `Eski ${old.length} oyun (özet):`);
    old.forEach((g, i) => L.push(`#${i + 1} ${g.m === 'g' ? 'G' : 'N'} ${mmss(g.d)} ${g.sc}p ${pStage(g.ov.pl, g.ov.st)} ${g.r}sat ${g.ov.c} hız ${g.ov.sp}ms yığın ${g.ov.sk}${g.mk && g.mk.length ? ' ⚑' + g.mk.length : ''}`));
  }
  // toplu: v126 menüye çıkışla biten ve 15 sn'den kısa oyunlar (eski ölçüm oyunları dahil) özete katılmaz
  const games = hepsi.filter((g) => g.ov.c !== 'çıkış' && g.d >= 15);
  const disari = hepsi.length - games.length;
  if (!games.length) { L.push('', 'Toplu: özete uygun oyun yok (' + disari + ' kısa/çıkış oyun dışarıda).'); return L.join('\n'); }
  const idx = games.map((g) => g.ov.pl * 3 + g.ov.st), avgI = idx.reduce((a, b) => a + b, 0) / idx.length;
  const av = Math.floor(avgI / 3), avSt = Math.round(avgI - av * 3);
  L.push('', 'Toplu:' + (disari ? ` (${disari} kısa/çıkış oyun dışarıda)` : ''));
  L.push(`${games.length} oyun · ort. ulaşılan yer ${pStage(av, Math.min(2, avSt))} (${(avgI / 3 + 1).toFixed(1)}. mekân) · ortanca süre ${mmss(Math.round(median(games.map((g) => g.d))))} · ort. puan ${Math.round(games.reduce((a, g) => a + g.sc, 0) / games.length)} · ort. satır/dk ${(games.reduce((a, g) => a + (g.d ? g.r / (g.d / 60) : 0), 0) / games.length).toFixed(1)}`);
  const cnt = {}; games.forEach((g) => { const k = pStage(g.ov.pl, g.ov.st); cnt[k] = (cnt[k] || 0) + 1; });
  L.push('Ölümler: ' + Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} x${v}`).join(', '));
  const sp = games.map((g) => g.ov.sp);
  L.push(`Ölüm hızı ortanca ${Math.round(median(sp))} ms/satır · ölümde ort. yığın ${(games.reduce((a, g) => a + g.ov.sk, 0) / games.length).toFixed(1)}/18 · ort. karar ${(games.reduce((a, g) => a + g.dv, 0) / games.length / 1000).toFixed(1)} s`);
  const kart = []; games.forEach((g) => tmList(g).forEach((m) => kart.push(m)));
  if (kart.length) { const sec = {}; kart.forEach((m) => { const k = (m.h || 'temyiz') + ' ' + m.s; sec[k] = (sec[k] || 0) + 1; }); L.push(`Kanun yolları: ${kart.length} kart · ` + Object.entries(sec).map(([k, v]) => `${k} x${v}`).join(', ')); }
  const mks = games.reduce((a, g) => a + (g.mk ? g.mk.length : 0), 0);
  if (mks) { const mc = {}; games.forEach((g) => (g.mk || []).forEach((k) => { const q = pStage(k[1], k[2]); mc[q] = (mc[q] || 0) + 1; })); L.push(`⚑ Zorlandım: ${mks} işaret · ` + Object.entries(mc).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} x${v}`).join(', ')); }
  const pf = games.filter((g) => g.pf);
  if (pf.length) L.push(`Performans: ort. ${Math.round(pf.reduce((a, g) => a + g.pf.fps, 0) / pf.length)} fps · en düşük p5 ${Math.min(...pf.map((g) => g.pf.p5))} fps · uzun kare toplam ${pf.reduce((a, g) => a + g.pf.lg, 0)} · en kötü ${Math.max(...pf.map((g) => g.pf.w))} ms`);
  let s = L.join('\n');
  // 6000 karakteri aşarsa ayrıntılı satırlar kısalır
  if (s.length > 6000) {
    const keepN = Math.max(1, full.length - Math.ceil((s.length - 6000) / 450));
    return buildShort(L, full, keepN);
  }
  return s;
}
function buildShort(L, full, keepN) {
  const i0 = L.findIndex((x) => x.startsWith('Oyunlar'));
  const drop = full.length - keepN;
  const out = L.slice();
  out.splice(i0 + 1, drop);
  let s = out.join('\n');
  return s.length > 6200 ? s.slice(0, 6150) + '\n…(kısaltıldı)' : s;
}
async function report() {
  const text = buildReport();
  try {
    if (navigator.share) { await navigator.share({ text }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text); toast(t('deneme.copied')); }
  catch (_) {
    const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (_) { /* yoksay */ }
    ta.remove(); toast(t(ok ? 'deneme.copied' : 'deneme.copyFail'));
  }
}
