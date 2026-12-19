// Lex Stack - çizim
import { COLS, ROWS } from './board.js';
import { THEME as TH, levelFade, ZEMIN } from './theme.js';
import { getSprite, activeSprite, getMarbleSprite, marbleHazirla, marbleVarsa, getPlainMarble, MERMER, hasCell, sizeOf, cellsOf, COLORS as C, VIP, TAS_KENAR, TYPES } from './pieces.js';
import { makeBackdrop } from './roma.js';
import * as sahne from './sahne.js';
import { drawBurst, BURST_MS, shakeX, drawCalm } from './fx.js';
import { SIKKE as AUR_SVG } from './denarius.js';
const AUR_IMG = { img: null, hazir: false };   // v277: tahta sikkesi görseli

const TOP = 1.7;     // alınlık yüksekliği (hücre)
const BOTTOM = 0.5;  // kaide
const COLW = 1;      // sütun genişliği (hücre)
const DEBRIS_MS = 680;
// iki onaltılık rengi karıştır (k: 0 → a, 1 → b)
function mix(a, b, k) {
  const p = (h) => { if (h[0] === 'r') return h.match(/\d+/g).slice(0, 3).map(Number); h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
  const x = p(a), y = p(b);
  return 'rgb(' + x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',') + ')';
}
const REDUCED = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
const SWEEP_CYCLE = 1.8, SWEEP_DUR = 1.3, FLASH_MS = 400;
const SWEEP_MS = 900, SHIM_MS = 700;
// Oynanabilirlik katmanı: renkli sürüm alt satırlarda karartılır (yığın bölgesi); parçaların etrafında yumuşak koyu hale + gölge
const VEIL = ['rgb(8,22,52)', 'rgb(4,28,38)', 'rgb(52,16,8)', 'rgb(4,8,34)'], VEIL_A = 0.4, VEIL_FROM = 0.3;
const HALO_A = 0.5, HALO_FLASH = 0.35;
const HALO_G = (s) => [s * 0.7, 0, s * 0.08, 'rgba(6,10,28,0.85)'], DROP_G = (s) => [s * 0.14, s * 0.03, s * 0.07, 'rgba(0,0,0,0.6)'];   // gölge damgası: bulanıklık, dx, dy, renk
const TOD_MS = 1800;
const TOD_BASE = [[78, 96, 124], [46, 40, 34], [64, 40, 22]];   // sahnenin altındaki zemin: aşama başına nötr/ışığa uygun (mavi tema rengi sahneyi boyamasın)   // gün ışığı aşama geçişi çapraz solma süresi
const SCENE_A0 = 0.78, SCENE_A1 = 0.88;   // boyalı sahnenin oyun sırasındaki gücü: mekânda ilerledikçe (0..8 satır) netleşir; altında zemin (aşama) rengi görünür
const flashEnv = (f, now) => {
  const tt = now - f.t0, k = tt / f.dur; if (k < 0 || k >= 1) return 0;
  return f.amp * (f.shim ? (k < 0.45 ? 1 : 1 - smooth((k - 0.45) / 0.55)) : Math.min(smooth(tt / 100), 1 - smooth((tt - 330) / Math.max(1, f.dur - 330))));
};
const easeOut = (x) => 1 - Math.pow(1 - x, 3);
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

const GLOW = new WeakMap();
function goldGlow(sprite, b) {
  let o = GLOW.get(sprite); if (o && o.b === b && o.w === sprite.width && o.h === sprite.height) return o;
  const pad = Math.ceil(b * 1.5) + 2, cv = document.createElement('canvas'); cv.width = sprite.width + 2 * pad; cv.height = sprite.height + 2 * pad;
  const x = cv.getContext('2d'), OFF = cv.width + 50;
  x.shadowColor = 'rgb(255,215,110)'; x.shadowBlur = b; x.shadowOffsetX = OFF; x.drawImage(sprite, pad - OFF, pad);   // yalnız ışıma
  o = { cv, pad, b, w: sprite.width, h: sprite.height }; GLOW.set(sprite, o); return o;
}
// Altın parça: sprite çevresinde nabızlı ışıltı + hücre maskesine kırpılmış çapraz parıltı süpürmesi
export function goldFx(c, sprite, ox, oy, cells, s, t, blur) {
  const reduced = REDUCED.matches;
  const pulse = reduced ? 0.85 : 0.8 + 0.2 * Math.sin((t * Math.PI * 2) / 1.2);
  // v105: ışıma bir kez pişirilir (sprite/bulanıklık başına), nabız globalAlpha ile (her karede shadowBlur yok)
  const gl = goldGlow(sprite, blur * s), ga = c.globalAlpha;
  c.globalAlpha = ga * 0.75 * pulse; c.drawImage(gl.cv, ox - gl.pad, oy - gl.pad); c.globalAlpha = ga;
  c.drawImage(sprite, ox, oy);
  if (reduced) return;
  const ph = (t % SWEEP_CYCLE) / SWEEP_DUR;
  if (ph >= 1) return;
  const w = sprite.width, h = sprite.height, a = (38 * Math.PI) / 180;
  const dx = Math.cos(a), dy = Math.sin(a), bw = 0.6 * s;
  const ext = w * dx + h * dy, u = -ext / 2 - bw + ease(ph) * (ext + 2 * bw);
  const cx = ox + w / 2, cy = oy + h / 2;
  const g = c.createLinearGradient(cx + dx * (u - bw / 2), cy + dy * (u - bw / 2), cx + dx * (u + bw / 2), cy + dy * (u + bw / 2));
  g.addColorStop(0, 'rgba(255,244,200,0)'); g.addColorStop(0.5, 'rgba(255,247,215,0.55)'); g.addColorStop(1, 'rgba(255,244,200,0)');
  c.save();
  c.beginPath();
  for (const [x, y] of cells) c.rect(ox + x * s, oy + y * s, s, s);
  c.clip();
  c.fillStyle = g; c.fillRect(ox, oy, w, h);
  c.restore();
}
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

// v104 performans testi: oyun ekranı katmanlarını kapatma (yalnız adreste ?oyunkapat=… ya da ?olcum=1 otomatik ölçümü verirse; oyuncu görmez)
// sahne, izgara, golge, parca (parça gölge/parlaması), silme (kırıntı/imza/parlama/sarsıntı; ayrı ayrı: parlama, imza, kirinti), cerceve, zemin ve hud (CSS), opak (saydam olmayan tuval)
const AZ = !!window.__lsAzBellek;   // v111: düşük bellekli cihaz (00-android.js)
// v220 hafif kip: 2 GB telefonlarda çözünürlük 1x, yığının yumuşak halesi yok (ince sıkı gölge kalır). ?hafif=0 kapatır, ?hafif=1 açar
// v221: geri alındı (J8 v220 raporunda hiçbir fark yok, 100 ms+ ~4,3/dk aynı; kullanıcı kaldırılmasını istedi). Yalnız ?hafif=1 ile.
const HAFIF = (() => { try { return new URLSearchParams(location.search).get('hafif') === '1'; } catch (_) { return false; } })();
const DUSUK = () => !!window.__lsGrafikDusuk;   // v117: Ayarlar > Grafik (Düşük ya da Otomatik→Düşük)
// v211: katmanlı tahta Orta grafikte (J8); ?katman=1 her cihazda açar, ?katman=0 kapatır
const KATMAN_Q = (() => { try { return new URLSearchParams(location.search).get('katman'); } catch (_) { return null; } })();
const GOLGE_Q = (() => { try { return new URLSearchParams(location.search).get('golge'); } catch (_) { return null; } })();   // ?golge=blur: eski bulanıklaştırma
// v280: katmanlı tahta artık her grafik düzeyinde varsayılan (eskiden yalnız Düşük); ?katman=0 eski doğrudan çizim yolunu açar (karşılaştırma/teşhis)
const KATMAN = () => KATMAN_Q !== '0';
// v280: katmanlı kipte Düşük grafikte ilerleme anında / sahne doğrudan çizilir (v211/v217 davranışı); diğer cihazlarda yumuşak açılış ve eski çizimle aynı piksel korunur
const KT_DUSUK = () => KATMAN() && DUSUK();
const DYN_MS = 48;   // v281: zamana bağlı (geçiş sürerken) durağan katmanın en sık yenilenme aralığı (~20 Hz)
// v281: satır silme süpürmesi katmanlı yolda (_flashYol); ?flashkt=0 eski doğrudan çizimi açar (karşılaştırma/teşhis)
const FLASH_KT = (() => { try { return new URLSearchParams(location.search).get('flashkt') !== '0'; } catch (_) { return true; } })();
export const KAPAT = new Set();
export const OYUN_KATMAN = ['sahne', 'izgara', 'golge', 'parca', 'silme', 'cerceve', 'zemin', 'hud'];
export function oyunKapat(list) {
  KAPAT.clear(); for (const k of list) if (k) KAPAT.add(k);
  const h = document.documentElement;
  for (const k of OYUN_KATMAN) h.classList.toggle('ok-' + k, KAPAT.has(k));
}
try { const m = /[?&]oyunkapat=([a-z,]+)/.exec(location.search); if (m) { let k = m[1].split(','); if (k.includes('hepsi')) k = OYUN_KATMAN.concat(k); oyunKapat(k); } } catch (_) { /* yoksay */ }

export class Renderer {
  constructor(canvas) {
    this.cv = canvas; this.opak = KAPAT.has('opak'); this.ctx = canvas.getContext('2d', this.opak ? { alpha: false } : undefined);
    this.vz = { id: -1, lx: 0, ly: 0, la: 0, lf: 0, ly0: 0, X: { v0: 0, t0: 0, dur: 1 }, Y: { v0: 0, t0: 0, dur: 1 }, A: { v0: 0, t0: 0, dur: 1 } };
    this.pend = 0; this.trl = null; this.shk = 0; this.shkA = 1; this.shkD = 120;
    this.s = 20; this.dpr = 1; this.calm = 0; this.calmT = 0;
    // v279: mekân görseli açılışta indirilmez; oyun başlayınca ilk çizimde (draw -> want) şimdiki + sıradaki mekân istenir
    this.prog = {}; this.progT = {}; this.flashes = []; this.lastT = 0;   // Roma'yı yeniden inşa: seviye başına gösterilen/hedef ilerleme (0..8 satır)
  }

  // Seviye içi ilerleme (0..8 satır): renkli sürüm aşağıdan yukarı açılır
  setProgress(lv, n, instant) {
    this.progT[lv] = Math.max(0, Math.min(8, n));
    // v211: katmanlı tahtada (Orta grafik) mekânın netleşmesi yumuşak değil, anında (adım başına %1 opaklık; fark görünmez, durağan katman bozulmaz)
    if (instant || REDUCED.matches || this.prog[lv] === undefined || KT_DUSUK()) this.prog[lv] = this.progT[lv];
  }
  // Satır silme: temizlenen satır bandında altın ışık süpürmesi (row0..row1 dahil, tahta satır indeksi)
  flashRows(row0, row1) {
    if (REDUCED.matches) return;
    if (AZ && !window.__lsEfIsik) return;   // v232 efekt testinde 'ışık' kipinde çalışır. v208 (kullanıcı seçimi): 2 GB telefonlarda (J8) silmede ışık süpürmesi yok
    // Kullanıcı isteği: ışık bütün tahtadan geçer, yapı tümüyle renkli görünür (silinen satır sayısı kadar biraz daha uzun)
    const n = Math.abs(row1 - row0) + 1;
    this.flashes.push({ lv: levelFade().b, y0: 0, y1: ROWS - 1, fe: 0, dur: SWEEP_MS + 120 * Math.min(3, n - 1), t0: performance.now(), amp: 1.0 });
    if (this.flashes.length > 6) this.flashes.shift();
  }
  // Seviye tamamlanınca kısa tüm-sahne parıltısı
  shimmer() {
    if (REDUCED.matches || DUSUK()) return;   // v133: Orta grafikte mekân geçişindeki tam tahta parıltısı yok
    this.flashes.push({ lv: levelFade().b, y0: 0, y1: ROWS - 1, fe: 0, dur: SHIM_MS, t0: performance.now(), amp: 0.8, shim: true });
  }
  resetReveal() { this.tod = {}; this.todC = null; this.prog = {}; this.progT = {}; this.flashes.length = 0; }
  // v104 ölçüm: tahta tuvalini saydam olmayan yeni bir tuvalle değiştirir (bağlam seçeneği sonradan değişmez). Dokunma girdisi eski tuvalde kalır: yalnız ölçüm sonu için.
  opakYap() {
    const eski = this.cv, yeni = document.createElement('canvas');
    yeni.id = eski.id; yeni.className = eski.className; eski.replaceWith(yeni);
    this.cv = yeni; this.opak = true; this.ctx = yeni.getContext('2d', { alpha: false });
    this.cv.width = eski.width; this.cv.height = eski.height; this.cv.style.cssText = eski.style.cssText;
  }

  // Bir seviyenin arka planı: sönük sürüm + aşağıdan yukarı açılan / ışık süpürmesiyle açılan renkli sürüm
  paintLevel(c, lv, alpha, now) {
    const s = this.s, bw = COLS * s, bh = ROWS * s;
    // Boyalı sahne (img/sahne): hazırsa kullanılır, yüklenirken yalnız zemin rengi; görsel yüklenemezse eski çizim (yedek)
    const ss = sahne.status(lv);
    if (ss === 'load') { this._dyn = true; return; }
    // gün ışığı aşaması (I sabah / II öğle / III ikindi): mekândaki ilerlemeden; değişince eski ve yeni dereceler çapraz solar
    const pr = this.progT[lv] || 0, stg = Math.max(sahne.asamaTaban(lv), pr < 3 ? 0 : pr < 6 ? 1 : 2);
    const td = this.tod || (this.tod = {});
    let T = td[lv];
    if (!T) T = td[lv] = { cur: stg, from: stg, t0: -1e9 };
    // v113: düşük bellekli cihazda (J8) aşama geçişi anında: 1,8 sn çapraz solma her karede birkaç tam boy sahne çizimi demekti (ölçüm: takılma %30 → %65)
    else if (T.cur !== stg) { T.from = T.cur; T.cur = stg; T.t0 = REDUCED.matches || DUSUK() ? -1e9 : now; }
    const tk = Math.min(1, Math.max(0, (now - T.t0) / TOD_MS)), fading = tk < 1 && T.from !== T.cur;
    let sv = ss === 'ok' ? sahne.variants(lv, bw, bh, T.cur, fading ? [T.from] : null) : null;
    if (fading) this._dyn = true;
    // v113: düşük bellekli cihazda sıradaki aşamanın rengi (J8'de ~100 ms) aşama değiştikten 1,5 sn sonra, silmeden önce pişirilir;
    // son aşamada sıradaki mekânın ilk aşaması. Böylece 3+ satır silmeyle aynı karede pişirme olmaz (ses kesiliyordu).
    if ((AZ || DUSUK()) && sv && !fading && T.pis !== T.cur) {
      T.pis = T.cur; const cur = T.cur;
      clearTimeout(this._onPis);
      this._onPis = setTimeout(() => {
        if (T.cur !== cur || this.s !== s) return;
        const t0 = performance.now();
        let v = null, vl = lv;
        // v208: bekle = true: sıradaki mekânın görseli arka planda hazır değilse eşzamanlı kurulmaz; T.pis sıfırlanır, bir sonraki karede yeniden planlanır
        if (cur < 2) v = sahne.variants(lv, bw, bh, cur + 1, [cur], true);
        else if (sahne.nextOf(lv) >= 0 && sahne.status(sahne.nextOf(lv)) === 'ok') { vl = sahne.nextOf(lv); v = sahne.variants(vl, bw, bh, 0, null, true); }
        else if (sahne.nextOf(lv) < 0) v = sahne.variants(lv, bw, bh, 0, [2], true);   // ek sahne (Concilium): yeni turun sabahı aynı sahnede
        if (!v && T.cur === cur) T.pis = null;
        if (window.__lsOlay) window.__lsOlay('önPişirme' + Math.round(performance.now() - t0));
        // silme parlamasının tuvali de hazır olsun; v133: ayrı bir boş anda (tek parçada J8'de ~200 ms takılma)
        // v217: 2 GB'de silme ışığı yok (flashRows) → renkli örtü tuvali gereksiz (J8 raporunda 'önPişirme' kareleri)
        if (v && v.col && (!AZ || window.__lsEfIsik)) setTimeout(() => { if (this.s === s) { const t1 = performance.now(); this._colVeil(vl, v.col, bw, bh); if (window.__lsOlay) window.__lsOlay('önPişirme' + Math.round(performance.now() - t1)); } }, 400);
      }, 1500);
    }
    if (sv && fading) {
      const ov = sahne.variants(lv, bw, bh, T.from, [T.cur]), e = smooth(tk);
      if (ov) {
        const sc = this.todC || (this.todC = {});
        if (!sc.m || sc.m.width !== bw || sc.m.height !== bh) { const mk = () => Object.assign(document.createElement('canvas'), { width: bw, height: bh }); sc.m = mk(); sc.c = mk(); if (window.__lsOlay) window.__lsOlay('geçişBaşla'); }
        const mix = (dst, a, b) => { const x = dst.getContext('2d'); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.drawImage(a, 0, 0); x.globalAlpha = e; x.drawImage(b, 0, 0); x.globalAlpha = 1; };
        mix(sc.m, ov.mut, sv.mut);
        // v102: renkli sürüm yalnız satır silme parlamasında gerekir; her karede iki tam tuval karıştırılmasın
        const svc = sv.col; let cHazir = false;
        sv = { mut: sc.m, get col() { if (!cHazir) { mix(sc.c, ov.col, svc); cHazir = true; } return sc.c; } };
      }
    }
    if (!fading && this.todC) this.todC = null;
    let mut, str = 1;
    if (sv) { mut = sv.mut; str = SCENE_A0 + (SCENE_A1 - SCENE_A0) * Math.min(1, (this.prog[lv] || 0) / 8); }
    else mut = this.bdrop[lv] || (this.bdrop[lv] = makeBackdrop(lv, bw, bh, false));
    if (sv) {   // tema (mavi) zemini yerine aşamaya uygun nötr zemin
      const e = fading ? smooth(tk) : 1, A = TOD_BASE[T.from], B = TOD_BASE[T.cur];
      const zc = 'rgb(' + [0, 1, 2].map((i) => Math.round(A[i] + (B[i] - A[i]) * e)).join(',') + ')';
      // v105: tam opaklıkta zemin + sahne tek pişmiş tuvalden (güç 0,01 adımla; gün ışığı geçişinde ve seviye çapraz solmasında eski yol)
      // v217: katmanlı tahtada ayrı birleşik tuval (_sp) yok: zemin + sahne doğrudan durağan katmana çizilir (aynı sonuç).
      // _sp anahtarındaki sahne gücü (sq) her silinen satırla değişiyordu → her silmede tam tahta boyu bir ara tuval daha çiziliyordu.
      if (alpha === 1 && !fading && KT_DUSUK()) {
        c.globalAlpha = 1; c.fillStyle = zc; c.fillRect(this.bx, this.by, bw, bh);
        c.globalAlpha = Math.round(str * 100) / 100; c.drawImage(mut, this.bx, this.by); c.globalAlpha = 1;
        mut = null;
      } else if (alpha === 1 && !fading) {
        const sq = Math.round(str * 100) / 100, pk = this._sp || (this._sp = {});
        let e2 = pk[lv];
        if (!e2 || e2.mut !== mut || e2.zc !== zc || e2.sq !== sq || e2.cv.width !== bw || e2.cv.height !== bh) {
          const cv = e2 && e2.cv.width === bw && e2.cv.height === bh ? e2.cv : Object.assign(document.createElement('canvas'), { width: bw, height: bh });
          const x = cv.getContext('2d'); x.globalAlpha = 1; x.fillStyle = zc; x.fillRect(0, 0, bw, bh); x.globalAlpha = sq; x.drawImage(mut, 0, 0); x.globalAlpha = 1;
          e2 = pk[lv] = { cv, mut, zc, sq };
        }
        c.drawImage(e2.cv, this.bx, this.by);
        mut = null;
      } else { c.globalAlpha = alpha; c.fillStyle = zc; c.fillRect(this.bx, this.by, bw, bh); }
    }
    if (mut) { c.globalAlpha = alpha * str; c.drawImage(mut, this.bx, this.by); c.globalAlpha = 1; }
    // Kullanıcı kararı: arka plan adım adım açılmaz; yalnız satır silinince anlık parlama
    const fl = this.flashes.filter((f) => f.lv === lv);
    if (!fl.length) return;
    // v105 parlama: renkli sürüm (+ alt satırlarda koyu örtü) seviye/aşama başına bir kez pişirilir; her karede maske/bant tuvalleri
    // yerine soldan sağa açılan bölge dikey şeritler hâlinde kopyalanır (şerit genişliği hücrenin 1/4'ü, ön kenar yumuşak).
    // Eskiden kare başına ~10 tam boy tuval işlemi yapılıyordu (Android 10'da silme efektleri takılmanın ana kaynağı).
    const colSrc = sv ? (fading ? null : sv.col) : (this.bdrop[lv + 'c'] || (this.bdrop[lv + 'c'] = makeBackdrop(lv, bw, bh, true)));
    const colV = this._colVeil(lv, colSrc || sv.col, bw, bh, !colSrc);
    // v281: katmanlı satır silme yolunda (_flashYol) taban sahne önbellekli katmana çizilir; süpürme şeritleri her karede ayrıca basılır
    if (this._fSkip) { (this._fCap || (this._fCap = [])).push({ lv, alpha, colV }); return; }
    this._flashSerit(c, lv, alpha, colV, now);
  }
  // Silme parlaması süpürmesi: renkli sürüm dikey şeritler hâlinde soldan sağa açılır + ön kenarda altın ışık şeridi (c: tahta sınırına kırpılmış olmalı)
  _flashSerit(c, lv, alpha, colV, now) {
    const s = this.s, bw = COLS * s, bh = ROWS * s;
    const fl = this.flashes.filter((f) => f.lv === lv);
    const hf = 1.6 * s, prof = fl.map((f) => {
      const k = (now - f.t0) / f.dur; if (k < 0 || k >= 1) return null;
      const tt = now - f.t0, sweepK = f.shim ? k : Math.min(1, tt / 420);
      return { f, k, front: easeOut(sweepK) * (bw + hf * 1.5), a: f.amp * flashEnv({ ...f, amp: 1 }, now) };
    }).filter(Boolean);
    if (prof.length) {
      const sw = Math.max(2, Math.round(s / 4)), at = (x) => {   // x'teki maske değeri: Σ amp·zarf·rampa (en çok 1)
        let v = 0; for (const p of prof) v += p.a * (x <= p.front - hf ? 1 : x >= p.front ? 0 : (p.front - x) / hf); return Math.min(1, v);
      };
      let x0 = 0, a0 = at(sw / 2);
      for (let x = sw; x <= bw; x += sw) {
        const son = x + sw > bw, a1 = son ? -1 : at(x + sw / 2);
        if (son || Math.abs(a1 - a0) > 0.002) {
          const x1 = son ? bw : x;
          if (a0 > 0.002) { c.globalAlpha = alpha * a0; c.drawImage(colV, x0, 0, x1 - x0, bh, this.bx + x0, this.by, x1 - x0, bh); }
          x0 = x1; a0 = a1;
        }
      }
      c.globalAlpha = 1;
      // altın ışık şeridi (ön kenarda) ve seviye parıltısında hafif altın örtü
      for (const p of prof) {
        const fx0 = this.bx + p.front - 0.7 * s, fx1 = this.bx + p.front + 0.25 * s;
        const g = c.createLinearGradient(fx0, 0, fx1, 0); g.addColorStop(0, 'rgba(255,214,108,0)'); g.addColorStop(0.8, 'rgba(255,214,108,1)'); g.addColorStop(1, 'rgba(255,214,108,0)');
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = alpha * 0.4; c.fillStyle = g;
        const l = Math.max(this.bx, fx0), r = Math.min(this.bx + bw, fx1); if (r > l) c.fillRect(l, this.by, r - l, bh);
        c.globalCompositeOperation = 'source-over';
        if (p.f.shim) { c.globalAlpha = alpha * 0.14 * Math.sin(Math.PI * p.k); c.fillStyle = '#FFE6A0'; c.fillRect(this.bx, this.by, bw, bh); }
      }
    }
    c.globalAlpha = 1;
  }
  // Renkli sahne + alt satırlarda koyu örtü (yığın bölgesinde fresko soluklaşır), kaynak tuval başına önbellekli
  _colVeil(lv, col, bw, bh, gecici) {
    const m = this._cv || (this._cv = new WeakMap());
    let e = gecici ? null : m.get(col);
    if (e && e.lv === lv && e.cv.width === bw && e.cv.height === bh) return e.cv;
    const cv = gecici && this._cvTmp && this._cvTmp.width === bw && this._cvTmp.height === bh ? this._cvTmp : Object.assign(document.createElement('canvas'), { width: bw, height: bh });
    if (gecici) this._cvTmp = cv;
    const cc = cv.getContext('2d');
    cc.globalCompositeOperation = 'source-over'; cc.globalAlpha = 1; cc.clearRect(0, 0, bw, bh); cc.drawImage(col, 0, 0);
    cc.globalCompositeOperation = 'source-atop';
    const vg = cc.createLinearGradient(0, bh * VEIL_FROM, 0, bh), vc = VEIL[lv] || VEIL[0];
    vg.addColorStop(0, vc.replace('rgb', 'rgba').replace(')', ',0)')); vg.addColorStop(1, vc.replace('rgb', 'rgba').replace(')', ',' + VEIL_A + ')'));
    cc.fillStyle = vg; cc.fillRect(0, 0, bw, bh);
    cc.globalCompositeOperation = 'source-over';
    if (!gecici) m.set(col, { lv, cv });
    if (window.__lsOlay) window.__lsOlay('parlamaTuvali');
    return cv;
  }

  // Kilitli hücrelerin silüetinden halo + gölge katmanları (tahta değişince bir kez kurulur)
  // v140: kilitli taşların mermer/çini görüntüsü (buildMarble: piksel döngüsü, J8'de parça başına onlarca ms) boşta önceden hazırlanır;
  // eskiden her tür/yön ilk kez yerleşince o karede üretiliyordu (Deneme raporu: 'kilit' kareleri).
  _isit(s) {
    const is = []; for (const t of TYPES) for (let r = 0; r < (t === 'kanun' ? 1 : 4); r++) is.push([t, r]);
    let bitti; this.mermerP = new Promise((r) => { bitti = r; });   // v289: yükleme ekranı bunu bekler
    // v198: zorlamalı zaman aşımı yok: yalnız gerçek boş anda ve en az 12 ms boş süre varsa (J8'de oyun ortasında 'ısıtma' 667 ms takılma)
    // v200: piksel işi işçide olduğundan ana iş payı küçük: yine zaman aşımlı (J8 oyunda hiç boş kalmıyor, ısıtma yetişmiyordu)
    const bosta = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 400 }) : (f) => setTimeout(f, 150);
    const bos = (f) => (!document.documentElement.classList.contains('ac-yuk') ? bosta(f) : window.__lsYukle ? setTimeout(f, 0) : setTimeout(() => bos(f), 120));   // v291: logo düşerken bekler
    // v199: piksel hesabı işçide (pieces.js marbleHazirla): ana iş parçacığında yalnız okuma/yazma kalır; sırayla, biri bitince sıradaki
    const adim = (dl) => {
      if (this.s !== s || !is.length) { bitti(); return; }
      
      const [t, r] = is.shift(); const t0 = performance.now();
      let p; try { p = marbleHazirla(t, r, s); } catch (_) { p = Promise.resolve(); }
      if (window.__lsOlay && performance.now() - t0 > 30) window.__lsOlay('ısıtma');
      p.then(() => bos(adim), () => bos(adim));
    };
    bos(adim);
  }
  // tek hücrenin bulanık gölgesi (boyut/ölçek/renk başına bir kez); pad: damganın hücre köşesine göre kayması
  // cl verilirse taşın kendi hücre görüntüsünün biçimi (sütun gibi saydam kenarlı taşlarda gölge siluete uysun); yoksa tam kare
  _damga(s, k, blur, col, cl) {
    const m = this._dmg || (this._dmg = new Map()), key = [s, k, blur, col, cl ? cl.type + cl.rot + '.' + cl.lx + '.' + cl.ly + (cl.golden ? 'g' : '') : ''].join('|');
    let o = m.get(key); if (o) return o;
    const b = blur * k, pad = Math.ceil(b * 1.5) + 2, cs = s * k, w = Math.ceil(cs + 2 * pad);
    const cv = Object.assign(document.createElement('canvas'), { width: w, height: w }), x = cv.getContext('2d'), OFF = w + 50;
    x.shadowColor = col; x.shadowBlur = b; x.shadowOffsetX = OFF;
    if (cl) x.drawImage(getSprite(cl.type, cl.rot, cl.golden, s), cl.lx * s, cl.ly * s, s, s, pad - OFF, pad, cs, cs);   // yalnız gölgesi düşer
    else { x.fillStyle = '#000'; x.fillRect(pad - OFF, pad, cs, cs); }
    o = { cv, pad }; if (m.size > 400) m.clear(); m.set(key, o); return o;
  }
  _shadowLayers(board, s) {
    let h = s | 0, n = 0;
    for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) { const cl = board.grid[r][q]; if (cl) { n++; h = (Math.imul(h, 31) + cl.id * 7 + q * 3 + r * 5 + cl.lx * 11 + cl.ly * 13 + (cl.type.charCodeAt(0) | 0)) | 0; } }
    const bw = COLS * s, bh = ROWS * s;
    if (!n) { if (this._seen) this._seen.clear(); if (this._sh) this._sh.snap = null; return null; }
    let L = this._sh;
    if (L && L.h === h && L.bw === bw) return L;
    // v140: Orta grafikte hale yarım çözünürlükte bulanıklaştırılır (J8: her yerleşimde 'kilit' kareleri 300 ms'ye varıyordu, ana iş %71)
    // v281: Orta grafikte de düşük çözünürlük: hale (bulanıklık yarıçapı ~0,7 hücre) 1/4, sıkı gölge 1/2 boyda bulanıklaştırılır, birleştirirken büyütülür
    // (her yerleşimde/silmede iki tam çözünürlüklü shadowBlur geçişi ~60–80 ms'ydi). ?golge=tam: eski tam çözünürlük (karşılaştırma)
    const tamG = GOLGE_Q === 'tam', hk = DUSUK() ? 0.5 : tamG ? 1 : 0.25, dk = DUSUK() || tamG ? 1 : 0.5;
    if (!L || L.bw !== bw || L.bh !== bh || L.hk !== hk || L.dk !== dk) {
      const mk = (k) => Object.assign(document.createElement('canvas'), { width: Math.round(bw * k), height: Math.round(bh * k) });
      L = this._sh = { halo: mk(hk), drop: mk(dk), bw, bh, h: 0, hk, dk, snap: null };
    }
    L.h = h;
    // v106: siluet bir kez ayrı tuvale çizilir, her katman tek bulanıklaştırmayla (eskiden her hücre için ayrı shadowBlur: 162 × 2 çağrı → yerleşimde 200–300 ms'lik kareler)
    // v211: Orta grafikte bulanıklaştırma yok: tek hücrenin bulanık gölgesi bir kez hazırlanır, her hücreye 'lighter' ile basılır.
    // Bulanıklaştırma doğrusal ve hücreler üst üste binmediği için toplam = bütün siluetin bulanığı (taş köşelerindeki küçük saydamlık dışında).
    // J8: her yerleşmede/silmede iki tam tahta shadowBlur GPU'da ('kilit' x15, 'sil1' x16, ana iş %0).
    if (DUSUK() && !KAPAT.has('eskigolge') && GOLGE_Q !== 'blur') {
      // v211: önceki tahtadaki her taş yerinde duruyorsa (yalnız yeni taş eklendi: sıradan yerleşme) yalnız yeniler basılır;
      // toplama ('lighter') sırası değişmez sonucu, yani tam yeniden kurmayla aynı. Satır silinince/başka değişimde baştan.
      const snap = new Int32Array(ROWS * COLS); let ekle = !!L.snap && L.snapS === s;
      for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) {
        const cl = board.grid[r][q], i = r * COLS + q, v = cl ? ((cl.id * 4 + cl.lx) * 4 + cl.ly) * 2 + 1 : 0;
        snap[i] = v; if (ekle && L.snap[i] && L.snap[i] !== v) ekle = false;
      }
      const bas = (cv, blur, dx, dy, col) => {
        const x = cv.getContext('2d'), k = cv.width / bw, st = this._damga(s, k, blur, col);
        if (!ekle) x.clearRect(0, 0, cv.width, cv.height);
        x.globalCompositeOperation = 'lighter';
        for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) {
          const cl = board.grid[r][q]; if (!cl || (ekle && L.snap[r * COLS + q])) continue;
          const d = cl.type === 'plain' ? st : this._damga(s, k, blur, col, cl);
          x.drawImage(d.cv, (q * s + dx) * k - d.pad, (r * s + dy) * k - d.pad);
        }
        x.globalCompositeOperation = 'source-over';
      };
      if (!HAFIF) bas(L.halo, ...HALO_G(s));
      bas(L.drop, ...DROP_G(s));
      L.snap = snap; L.snapS = s;
      return L;
    }
    L.snap = null;
    if (!KAPAT.has('eskigolge')) {
      // v281: siluet tuvali bulanıklaştırma tuvalinin en büyüğü boyunda (1/2 ya da tam); sprite'lar bu boyda çizilir
      const sk = Math.max(L.hk, L.dk), sw = Math.round(bw * sk), sh2 = Math.round(bh * sk);
      const sil = this._sil && this._sil.width === sw && this._sil.height === sh2 ? this._sil : (this._sil = Object.assign(document.createElement('canvas'), { width: sw, height: sh2 }));
      const t = sil.getContext('2d'); t.clearRect(0, 0, sw, sh2);
      const sc = sw / bw; t.save(); t.scale(sc, sc);
      for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) {
        const cl = board.grid[r][q]; if (!cl) continue;
        if (cl.type === 'plain') t.fillRect(q * s, r * s, s, s);
        else t.drawImage(getSprite(cl.type, cl.rot, cl.golden, s), cl.lx * s, cl.ly * s, s, s, q * s, r * s, s, s);
      }
      t.restore();
      const OFF2 = bw + 200, tek = (cv, blur, dx, dy, col) => {
        const x = cv.getContext('2d'), k = cv.width / bw; x.clearRect(0, 0, cv.width, cv.height);
        x.shadowColor = col; x.shadowBlur = blur * k; x.shadowOffsetX = (OFF2 + dx) * k; x.shadowOffsetY = dy * k;
        x.drawImage(sil, 0, 0, sw, sh2, -OFF2 * k, 0, bw * k, bh * k);
        x.shadowColor = 'rgba(0,0,0,0)'; x.shadowBlur = 0; x.shadowOffsetX = 0; x.shadowOffsetY = 0;
      };
      tek(L.halo, s * 0.7, 0, s * 0.08, 'rgba(6,10,28,0.85)');
      tek(L.drop, s * 0.14, s * 0.03, s * 0.07, 'rgba(0,0,0,0.6)');
      return L;
    }
    const OFF = 3 * bw + 200, pen = (cv, blur, dx, dy, col) => {
      const x = cv.getContext('2d'); x.clearRect(0, 0, bw, bh);
      x.shadowColor = col; x.shadowBlur = blur; x.shadowOffsetX = OFF + dx; x.shadowOffsetY = dy;
      for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) {
        const cl = board.grid[r][q]; if (!cl) continue;
        if (cl.type === 'plain') x.fillRect(q * s - OFF, r * s, s, s);
        else x.drawImage(getSprite(cl.type, cl.rot, cl.golden, s), cl.lx * s, cl.ly * s, s, s, q * s - OFF, r * s, s, s);
      }
    };
    pen(L.halo, s * 0.7, 0, s * 0.08, 'rgba(6,10,28,0.85)');
    pen(L.drop, s * 0.14, s * 0.03, s * 0.07, 'rgba(0,0,0,0.6)');
    return L;
  }

  resize(wCss, hCss) {
    // v102: çözünürlük en çok 2x. DPR 2,6 telefonda tahta tuvali 1034×1899 (2 M piksel) her kare yeniden çiziliyordu (45 fps, p5 20);
    // 2x'te 781×1434 (%43 daha az piksel), görsel fark gözle seçilmiyor.
    // v115: düşük bellekli cihazda (J8, DPR 1,75) en çok 1,25x: boyanan piksel ~%49 az (J8 ölçümü: takılma dolgu kaynaklı), görüntü biraz yumuşar
    // v220 hafif kip (kullanıcı onayı, 14 Ara): 2 GB telefonlarda en çok 1x (J8: ekran kartı sınırı; 1,25x'e göre ~%36 az piksel)
    this.dpr = Math.min(HAFIF ? 1 : DUSUK() ? 1.25 : 2, window.devicePixelRatio || 1);
    const aw = wCss * this.dpr, ah = hCss * this.dpr;
    this.s = Math.max(8, Math.floor(Math.min(aw / (COLS + 2 * COLW), ah / (ROWS + TOP + BOTTOM))));
    if (MERMER && this._isitS !== this.s) { this._isitS = this.s; this._isit(this.s); }
    sahne.hedefAyarla(COLS * this.s, ROWS * this.s);   // v200: mekân görselleri ilk çizimden önce arka planda tahta boyuna hazırlansın
    this.cv.width = Math.round(this.s * (COLS + 2 * COLW));
    this.cv.height = Math.round(this.s * (ROWS + TOP + BOTTOM));
    this.cv.style.width = this.cv.width / this.dpr + 'px';
    this.cv.style.height = this.cv.height / this.dpr + 'px';
    this.bx = this.s * COLW; this.by = this.s * TOP;
    this.bdrop = {}; this._sp = null; this._cvTmp = null;   // arka plan önbelleği (seviye başına), boyut değişince yeniden kurulur
  }
  // görsel yumuşatma yardımcıları: 1=yatay, 2=yumuşak iniş, 4=dönüş (mantık değiştikten sonra main çağırır)
  kick(bits) { this.pend |= bits; }
  anim(a, clk) { const u = (clk - a.t0) / a.dur; if (!(u < 1)) return 0; if (u <= 0) return a.v0; const q = 1 - u; return a.v0 * q * q * q; }
  hardDropFx(p, y0, y1) {
    if (REDUCED.matches) return;
    const cs = cellsOf(p.type, p.rot), t = [];
    for (const [cx, cy] of cs) {
      let e = t.find((k) => k[0] === cx);
      if (!e) t.push(e = [cx, cy, cy]); else { e[1] = Math.min(e[1], cy); e[2] = Math.max(e[2], cy); }
    }
    this.trl = { t0: performance.now(), x: p.x, y0, y1, cols: t };
    this.shk = performance.now(); this.shkA = 1; this.shkD = 120;
  }
  // Satır silme sarsıntısı: 3+ satırda dikey sarsıntı (tokmakta 2+ satırdan itibaren, daha güçlü); tokmağın yatay sarsıntısı fx.shakeX'te
  clearShake(n, kind) {
    const tk = kind === 'tokmak';
    if (n < (tk ? 2 : 3)) return false;
    if (REDUCED.matches || (AZ && !window.__lsEfIsik)) return true;   // v232 efekt testi 'ışık' kipinde sarsar. görüntü sarsılmaz, ses yine çalar (v208: 2 GB telefonlarda da sarsıntı yok)
    this.shk = performance.now(); this.shkA = (tk ? 1.6 : 1.1) * (1 + 0.3 * (n - 2)); this.shkD = 160 + 40 * n;
    return true;
  }
  drawTrail(c, s, now) {
    const tr = this.trl; if (!tr) return;
    const age = now - tr.t0;
    if (age >= 150 || REDUCED.matches) { this.trl = null; return; }
    const a = 1 - age / 150;
    for (const [cx, top, bot] of tr.cols) {
      const x = this.bx + (tr.x + cx) * s + s * 0.14, w = s * 0.72;
      const ya = this.by + (tr.y0 + top) * s, yb = this.by + (tr.y1 + bot + 1) * s;
      const gr = c.createLinearGradient(0, ya, 0, yb);
      gr.addColorStop(0, 'rgba(255,225,140,0)'); gr.addColorStop(1, 'rgba(255,246,214,' + (0.6 * a).toFixed(3) + ')');
      c.fillStyle = gr; c.fillRect(x, ya, w, yb - ya);
    }
  }
  // v211: menüde önceden hazırlama: doğuş yönündeki hareketli parça görüntüsü + gölge/ışıma katmanları
  isitParca(type) { const s = this.s; getSprite(type, 0, false, s); this._parcaFx(activeSprite(type, 0, false, s), s); }
  // v211: oyun başındaki ilk kez üretimler (J8: ilk dakikada uzun kareler): her biri küçük iş, menüde boş anlarda sırayla çalışır.
  // Parça görüntüleri (her yön, altın), hareketli parça gölgesi/ışıması, önizleme boyları, gölge damgaları.
  isitIsleri(onizBoy, altinTur) {
    const s = this.s, is = [], tmp = Object.assign(document.createElement('canvas'), { width: 4, height: 4 }), tc = tmp.getContext('2d');
    for (const type of TYPES) for (const golden of [false, true]) {
      if (golden && altinTur && !altinTur.includes(type)) continue;   // yalnız altın olabilen türler
      for (let rot = 0; rot < (type === 'kanun' ? 1 : 4); rot++) is.push(() => {
        if (this.s !== s) return;
        const sp = getSprite(type, rot, golden, s), as = activeSprite(type, rot, golden, s); this._parcaFx(as, s);
        if (golden) goldFx(tc, sp, 0, 0, cellsOf(type, rot), s, 0, 0.35);
      });
      for (const [w, h] of onizBoy) is.push(() => {
        const cv = Object.assign(document.createElement('canvas'), { width: w, height: h });
        this.drawPreview(cv, { type, golden });
      });
    }
    if (DUSUK() && GOLGE_Q !== 'blur') {
      const bw = COLS * s, hk = 0.5;
      for (const type of TYPES) for (let rot = 0; rot < (type === 'kanun' ? 1 : 4); rot++) is.push(() => {
        if (this.s !== s) return;
        for (const [lx, ly] of cellsOf(type, rot)) {
          const cl = { type, rot, lx, ly, golden: false };
          if (!HAFIF) this._damga(s, Math.round(bw * hk) / bw, ...HALO_G(s).slice(0, 1), HALO_G(s)[3], cl);
          this._damga(s, 1, DROP_G(s)[0], DROP_G(s)[3], cl);
        }
      });
    }
    // v216: ekran kartı ısınması: J8 raporunda ilk silmeler (0:08–0:11 sil1 333/300/150/133, ana iş %0) ve oyunun ilk kareleri
    // (ucus 400) yalnız ilk kez uzun: tuval çizim türlerinin GPU programları ilk kullanımda derleniyor. Sahte bir tahta
    // (kesik kenarlı taşlar, düşen/altın parça, hayalet, her türün silme imzası, altın sütun, terazi ışıması) gerçek tuvale
    // birkaç yaşta çizilir, getImageData ile hemen yürütülür. Sonraki gerçek kare her şeyi baştan kurar (anahtar değişir).
    // v285: tek parçada A35'te menüde ~500 ms donma oluyordu (DONMALAR: 'ucus sahneTabanB1'); artık her efekt ayrı küçük iş
    is.push(...this.isitGpuIsleri());
    return is;
  }
  isitGpuIsleri() {
    const s = this.s, grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null)); let id = -1000;
    const koy = (type, rot, x, y, golden) => { for (const [lx, ly] of cellsOf(type, rot)) { const gx = x + lx, gy = y + ly; if (gx >= 0 && gx < COLS && gy >= 0 && gy < ROWS) grid[gy][gx] = { type, rot, lx, ly, id, golden: !!golden }; } id--; };
    let x = 0, y = ROWS - 3;
    for (const type of TYPES) { koy(type, type === 'kanun' ? 0 : 1, x, y); x += 3; if (x > COLS - 3) { x = 0; y -= 3; } }
    for (let q = 0; q < COLS; q++) if (!grid[ROWS - 1][q]) grid[ROWS - 1][q] = { type: 'plain', rot: 0, lx: 0, ly: 0, id: id--, golden: false };
    grid[ROWS - 2][1] = null; grid[ROWS - 3][4] = null;   // kesik kenarlar
    const board = { grid }, satir = [grid[ROWS - 1].slice()];
    const ciz = (i, imza) => () => {
      if (this.s !== s) return;
      const now = performance.now(), calm = this.calm, p = { type: TYPES[i % TYPES.length], rot: 0, x: 3, y: 2, id: -1 - i, golden: i === 1 };
      this.draw({ board, piece: p, ghostY: 6, flash: { id: -1000, t0: now - 100 }, bursts: imza ? [60, 260, 520].map((age) => ({ ...imza, t0: now - age })) : [], slow: true, clock: 60 + i, f: 0.5 });
      // Çizimi hemen yürüt: tahtanın kendisinden getImageData ile okumak yerine atılan küçük bir tuvale kopyalayıp oradan okunur
      // (Chrome'un bazı sürümleri geri okunan tuvali ekran kartından alıp işlemciye çiziyor: oyun boyunca fazladan yük ve ısınma riski)
      try { const t = Object.assign(document.createElement('canvas'), { width: 260, height: 260 }).getContext('2d'); t.drawImage(this.cv, 0, 0, 260, 260); t.getImageData(0, 0, 1, 1); } catch (_) { /* yoksay */ }
      this.calm = calm; this.trl = null; this.shk = 0; this.vz.id = -1;
    };
    return [null, null, ...TYPES.map((kind) => ({ rows: [ROWS - 1], kind, clear: true, cells: satir })),
      { cols: [2, 3], from: ROWS - 6, gold: true, kind: 'sutun' }, { rows: [ROWS - 2], gold: true, kind: 'kanun', clear: true, cells: satir }].map((im, i) => ciz(i, im));
  }
  // v285: çerçeve tek başına (ilk tahta çiziminin en ağır parçası)
  isitCerceve() { this.drawFrame(Object.assign(document.createElement('canvas'), { width: 4, height: 4 }).getContext('2d'), this.s, this.cv.width, this.cv.height); }
  get cellCss() { return this.s / this.dpr; }
  // v99: satır y'sinin (ya da tahtanın üstünün) tuval içindeki CSS konumu (Hüküm yazısını yerleştirmek için)
  rowCss(y) { return (this.by + (y + 0.5) * this.s) / this.dpr; }

  draw(g) {
    const c = this.ctx, s = this.s, W = this.cv.width, H = this.cv.height;
    // v222 teşhis: tahta hiç çizilmez (tek seferlik koyu zemin); takılma sürerse sorun çizimde değil
    if (KAPAT.has('tahta')) { if (this._tkW !== W + 'x' + H) { this._tkW = W + 'x' + H; c.fillStyle = '#120a0c'; c.fillRect(0, 0, W, H); } return; }
    if (ZEMIN && !this.opak) c.clearRect(0, 0, W, H); else { c.fillStyle = TH.bg; c.fillRect(0, 0, W, H); }
    const K = KAPAT, kSil = K.has('silme');
    if (kSil || K.has('parlama')) this.flashes.length = 0;
    if (kSil) this.shk = 0;
    const nowT = performance.now(), sx = !kSil && g.bursts && g.bursts.length ? shakeX(g.bursts, nowT, s) : 0;
    let sy = 0; if (this.shk) { const u = (nowT - this.shk) / this.shkD; if (u >= 1 || REDUCED.matches) this.shk = 0; else sy = Math.sin(u * Math.PI * 3) * (1 - u) * 0.09 * s * this.shkA; }
    c.save(); if (sx || sy) c.translate(sx, sy);
    // v211: katmanlı tahta: çerçeve + mekân + gölge + ızgara + yerleşmiş taşlar animasyon yokken bir kez ayrı tuvale çizilir,
    // her karede tek kopya (J8: ileri seviyelerde yüksek yığın her karede baştan çiziliyordu; uzun kareler ana iş %0 = GPU).
    // Bir animasyon sürerken (mermere dönüş, aşama/mekân geçişi, ilerleme açılması, ışık, kademe) eski yol: doğrudan çizim.
    {   // her karede güncellenen durum (durağan katman kopyalansa da ilerler)
      const f = levelFade(), dt = this.lastT ? Math.min(100, nowT - this.lastT) : 0; this.lastT = nowT;
      for (const k in this.progT) {   // gösterilen ilerleme hedefe yumuşakça yaklaşır
        const d = this.progT[k] - (this.prog[k] || 0);
        this.prog[k] = Math.abs(d) < 0.004 ? this.progT[k] : (this.prog[k] || 0) + d * (1 - Math.exp(-dt / 260));
      }
      for (let i = this.flashes.length - 1; i >= 0; i--) if (nowT - this.flashes[i].t0 >= this.flashes[i].dur) this.flashes.splice(i, 1);
      if (this._wl !== f.b) { this._wl = f.b; sahne.want(f.b, [f.a]); }
    }
    if (KATMAN()) this._katmanli(c, g, s, W, H, nowT);
    else this._statik(c, g, s, W, H, nowT);
    this.flashAge = g.flash ? performance.now() - g.flash.t0 : Infinity;
    this.flashId = g.flash ? g.flash.id : 0;
    if (!K.has('dinamik')) this._dinamik(c, g, s, nowT, kSil);
    c.restore();
  }

  // v281: sahne gücünün (paintLevel: str) 0,01'e yuvarlanmış değeri. İlerleme animasyonu (prog, ~1 sn) katman anahtarına ham değerle girmiyordu:
  // her kare yeniden kurulum + doğrudan çizim demekti; oysa çizilen güç zaten 0,01 adımlı (8 satırda ~10 adım). Son değer aynı → son görüntü piksel aynı.
  _sahneQ(lv) { return Math.round((SCENE_A0 + (SCENE_A1 - SCENE_A0) * Math.min(1, (this.prog[lv] || 0) / 8)) * 100); }
  // durağan katmanın anahtarı: değişirse yeniden çizilir (animasyonlar ayrıca _dyn ile işaretlenir)
  _katmanAnahtar(g, s, W, H) {
    const b = g.board.grid; let h = 0;
    for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) { const cl = b[r][q]; h = (Math.imul(h, 31) + (cl ? cl.id * 7 + cl.lx * 11 + cl.ly * 13 + cl.rot * 17 + (cl.golden ? 5 : 0) + (cl.type.charCodeAt(0) | 0) + 1 : 0)) | 0; }
    const f = levelFade();
    // v281: anahtar iki parça: tahta/boyut (_kM: değişince hemen yeniden kurulur) + geçiş parçası (seviye solması, tema renkleri, sahne gücü, çerçeve kademesi: her karede değişebilir,
    // yeniden kurulum en çok ~20 Hz; eskiden tema/renk geçişi sürerken her kare tam yeniden kurulum)
    this._kM = [h, g.board.version | 0, s, W, H, f.a, f.b, KAPAT.size].join('|');
    return this._kM + '#' + [f.e, TH.f, TH.fD, TH.bg, TH.band, TH.grid, this._sahneQ(f.b), f.a !== f.b ? this._sahneQ(f.a) : 0, this._frmK].join('|');
  }
  // v281: satır silme süpürmesi sürerken (900+ ms) eskiden her karede çerçeve + sahne + gölge + tüm taşlar doğrudan baştan çiziliyordu, sonra katman bir de yeniden kuruluyordu.
  // Şimdi: altı (çerçeve + taban sahne) ve üstü (yalnız kilitli taşlar) ayrı önbellek tuvallerine çizilir; her karede alt tuval + süpürme şeritleri + gölge (parlamayla
  // güçlenen hale) + taş tuvali basılır. Sıra ve parametreler eski çizimle aynı (piksel farkı ≤1). Alt tuval zamana bağlıysa (aşama/seviye geçişi, yükleme) en çok ~20 Hz yenilenir.
  _flashYol(c, g, s, W, H, nowT) {
    const key = this._katmanAnahtar(g, s, W, H), bw = COLS * s, bh = ROWS * s, bx = Math.floor(this.bx), by = Math.floor(this.by);
    const F = this._fk || (this._fk = { key: '', ok: false, U: null, O: null, ayri: [], cap: [], t: 0 });
    const cvOk = F.U && F.U.width === W && F.U.height === H && F.O.width === bw + 2 && F.O.height === bh + 2;
    const km = this._kM, yeni = F.km !== km || !cvOk;
    if (yeni || ((F.key !== key || !F.ok) && nowT - F.t >= DYN_MS)) {
      if (!cvOk) { F.U = Object.assign(document.createElement('canvas'), { width: W, height: H }); F.O = Object.assign(document.createElement('canvas'), { width: bw + 2, height: bh + 2 }); }   // +2: tahta konumu kesirliyse son satır/sütun kırpılmasın
      const mk = (cv, w, h) => { const x = cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, w, h); return x; };
      let dyn = true;
      this._fSkip = true; this._fCap = [];
      try {
        this._dyn = false; this._statikAlt(mk(F.U, W, H), g, s, W, H, nowT); dyn = this._dyn;
        F.cap = this._fCap;
      } finally { this._fSkip = false; this._fCap = null; }
      if (yeni) {
        const xo = mk(F.O, bw + 2, bh + 2); xo.translate(-bx, -by);
        F.ayri = []; this._ayir = { liste: F.ayri, flash: g.flash && performance.now() - g.flash.t0 < FLASH_MS ? g.flash.id : -1 };
        try { this._statikUst(xo, g, s); } finally { this._ayir = null; }
      }
      F.key = key; F.km = km; F.t = nowT; F.ok = !dyn;
    }
    c.drawImage(F.U, 0, 0);
    if (F.cap.length) { c.save(); c.beginPath(); c.rect(this.bx, this.by, bw, bh); c.clip(); for (const k of F.cap) this._flashSerit(c, k.lv, k.alpha, k.colV, nowT); c.restore(); }
    this._golgeCiz(c, g, s, nowT);
    c.drawImage(F.O, bx, by);
    this._ayriCiz(c, g, F.ayri);
    return true;
  }
  _katmanli(c, g, s, W, H, nowT) {
    if (this.flashes.length && FLASH_KT && !KAPAT.size && this._flashYol(c, g, s, W, H, nowT)) return;
    const key = this._katmanAnahtar(g, s, W, H), km = this._kM, L = this._ktm || (this._ktm = { key: '', km: '', ok: false, cv: null, ayri: [], t: 0 });
    const cvOk = L.cv && L.cv.width === W && L.cv.height === H;
    if (L.key === key && L.ok && cvOk) { if (!KAPAT.has('kopya')) c.drawImage(L.cv, 0, 0); this._ayriCiz(c, g, L.ayri); return; }
    // v281: süpürme bittiğinde katman, süpürme sırasında hazırlanan alt/üst tuvallerden birleştirilir (baştan çizim yok)
    const F = this._fk;
    if (L.km !== km && cvOk && F && F.ok && F.key === key && F.km === km && F.U.width === W && F.U.height === H && !this.flashes.length) {
      const x = L.cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H);
      x.drawImage(F.U, 0, 0); this._golgeCiz(x, g, s, nowT); x.drawImage(F.O, Math.floor(this.bx), Math.floor(this.by));
      L.ayri = F.ayri.slice(); L.key = key; L.km = km; L.ok = true; L.t = nowT;
      c.drawImage(L.cv, 0, 0); this._ayriCiz(c, g, L.ayri);
      return;
    }
    // v281: aynı tahta ama zamana bağlı bir şey sürüyor (mekân yükleniyor, aşama/mekân/tema geçişi, 1,8 sn'lik gün ışığı çapraz solması...):
    // eskiden her karede doğrudan tam çizim; şimdi katman en çok ~20 Hz yeniden kurulur, aradaki karelerde önbellekten basılır
    if (L.km === km && cvOk && nowT - L.t < DYN_MS) { c.drawImage(L.cv, 0, 0); this._ayriCiz(c, g, L.ayri); return; }
    if (!cvOk) L.cv = Object.assign(document.createElement('canvas'), { width: W, height: H });   // durağan tuvali kur: o an mermere dönen / altın ışıklı taşlar ayrı (her karede üstte çizilir)
    const x = L.cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H);
    L.ayri = []; this._ayir = { liste: L.ayri, flash: g.flash && performance.now() - g.flash.t0 < FLASH_MS ? g.flash.id : -1 };
    let dyn = true; try { dyn = this._statik(x, g, s, W, H, nowT); } finally { this._ayir = null; }
    L.key = key; L.km = km; L.ok = !dyn; L.t = nowT;
    c.drawImage(L.cv, 0, 0); this._ayriCiz(c, g, L.ayri);
  }
  _ayriCiz(c, g, liste) {
    for (const [q, r] of liste) { const cell = g.board.grid[r][q]; if (cell) this.drawCell(c, g.board, cell, q, r); }
  }
  // taş şu an zamana bağlı mı çiziliyor (mermere dönüş, mermer henüz hazır değil, altın ışık)
  _hucreAnim(cell, flashId) {
    if (cell.id === flashId || (cell.id === this.flashId && this.flashAge < FLASH_MS)) return true;
    if (!MERMER || cell.type === 'plain') return false;
    const t0 = this._seen && this._seen.get(cell.id);
    return t0 === undefined || performance.now() - t0 < 250 || !marbleVarsa(cell.type, cell.rot, this.s);
  }

  // çerçeve + mekân + gölge + ızgara + yerleşmiş taşlar; döner: bu karede zamana bağlı bir şey çizildi mi
  // v281: part: 'alt' = yalnız çerçeve + sahne (silme şeritleri yok, _fCap'a toplanır), 'ust' = yalnız kilitli hücreler; yoksa hepsi (eski davranış)
  _statik(c, g, s, W, H, nowT, part) {
    this._dyn = false;
    if (part !== 'ust') this._statikAlt(c, g, s, W, H, nowT);
    if (!part) this._golgeCiz(c, g, s, nowT);
    if (part !== 'alt') this._statikUst(c, g, s);
    return this._dyn;
  }
  // çerçeve + mekân sahnesi (+ silme parlaması süpürmesi: part 'alt'ta yalnız _fCap'a toplanır)
  _statikAlt(c, g, s, W, H, nowT) {
    const K = KAPAT;
    if (!K.has('cerceve')) this.drawFrame(c, s, W, H);
    // Roma mekân arka planı (ızgaranın arkasında; seviye geçişinde çapraz solma; renkli sürüm ilerlemeye göre açılır)
    const f = levelFade(), bw = COLS * s, bh = ROWS * s;
    if (f.e < 1 && f.a !== f.b) this._dyn = true;
    if (this.flashes.length && !this._fSkip) this._dyn = true;
    // v281: ilerleme animasyonu artık _dyn sayılmaz (anahtardaki _sahneQ değişince katman bir kez yeniden kurulur)
    c.save(); c.beginPath(); c.rect(this.bx, this.by, bw, bh); c.clip();
    if (!K.has('sahne')) {
      if (f.e < 1 && f.a !== f.b) this.paintLevel(c, f.a, 1 - f.e, nowT);
      this.paintLevel(c, f.b, f.a !== f.b ? f.e : 1, nowT);
    }
    c.restore();
  }
  // yığının etrafında yumuşak koyu hale (satır silme ışığında biraz güçlenir) + sıkı gölge: siluetler her zeminde okunur
  _golgeCiz(c, g, s, nowT) {
    const K = KAPAT;
    let fe = 0; for (const fl of this.flashes) fe = Math.max(fe, flashEnv(fl, nowT));
    const kG = K.has('golge'), sh = kG ? null : this._shadowLayers(g.board, s);
    if (sh && fe <= 0.001) {   // v105: sütun gölgesi + hale + sıkı gölge tek pişmiş katmandan (yığın değişince yeniden)
      if (!sh.comb || sh.combH !== sh.h || sh.comb.width !== sh.bw || sh.comb.height !== sh.bh) {
        const cv = sh.comb && sh.comb.width === sh.bw && sh.comb.height === sh.bh ? sh.comb : Object.assign(document.createElement('canvas'), { width: sh.bw, height: sh.bh });
        const x = cv.getContext('2d'); x.clearRect(0, 0, sh.bw, sh.bh);
        x.save(); x.translate(-this.bx, -this.by); this.drawFrameShade(x, s); x.restore();
        if (!HAFIF) { x.globalAlpha = HALO_A; x.drawImage(sh.halo, 0, 0, sh.bw, sh.bh); } x.globalAlpha = 1; x.drawImage(sh.drop, 0, 0, sh.bw, sh.bh);
        sh.comb = cv; sh.combH = sh.h;
      }
      c.drawImage(sh.comb, this.bx, this.by);
    } else {
      if (!kG) this.drawFrameShade(c, s);
      if (sh) { if (!HAFIF) { c.globalAlpha = Math.min(1, HALO_A + HALO_FLASH * fe); c.drawImage(sh.halo, this.bx, this.by, sh.bw, sh.bh); } c.globalAlpha = 1; c.drawImage(sh.drop, this.bx, this.by, sh.bw, sh.bh); }
    }
  }
  _statikUst(c, g, s) {
    const K = KAPAT;
    // ızgara
    // iki tonlu çizgi: koyu çizgi + yanında ince açık çizgi + tema rengi; hem açık hem koyu fresko üzerinde görünür
    // v242 (kullanıcı, 15 Ara 21:13): oyun tahtasında ızgara yok; tahta yine 9x18. Eski çizimi denemek için ?izgara=1
    if (/[?&]izgara=1/.test(location.search) && !K.has('izgara')) for (const [col, off] of [[TH.grid, 0.5], ['rgba(255,255,255,0.14)', 0.5], ['rgba(6,12,38,0.30)', 1.5]]) {
      c.strokeStyle = col; c.lineWidth = 1; c.beginPath();
      for (let x = 0; x <= COLS; x++) { c.moveTo(this.bx + x * s + off, this.by); c.lineTo(this.bx + x * s + off, this.by + ROWS * s); }
      for (let y = 0; y <= ROWS; y++) { c.moveTo(this.bx, this.by + y * s + off); c.lineTo(this.bx + COLS * s, this.by + y * s + off); }
      c.stroke();
    }
    // kilitli hücreler
    for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) {
      const cell = g.board.grid[r][q];
      if (!cell) continue;
      if (this._ayir && this._hucreAnim(cell, this._ayir.flash)) { this._ayir.liste.push([q, r]); continue; }
      this.drawCell(c, g.board, cell, q, r);
    }
    if (!this._ayir && (this.flashAge < FLASH_MS || (g.flash && performance.now() - g.flash.t0 < FLASH_MS))) this._dyn = true;
  }

  // her karede: hayalet, aktif parça, iz, kırıntılar, terazi ışıması
  _dinamik(c, g, s, nowT, kSil) {
    const K = KAPAT;
    if (g.aureus) this._aureusCiz(c, g.aureus, s, nowT);   // v277: tahtadaki aureus sikkesi (kilitli taşın üstünde, aktif parçanın altında)
    // hayalet + aktif parça
    const p = g.piece;
    if (p) {
      const sz = sizeOf(p.type, p.rot);
      if (g.ghostY > p.y) this.drawGhost(c, p, g.ghostY, s);
      const sp = getSprite(p.type, p.rot, p.golden, s), cs = cellsOf(p.type, p.rot);
      // görsel yumuşatma: mantık tamsayı ızgarada kalır; yalnızca çizim konumu/açısı zamanla yumuşar
      let mx = 0, my = 0;
      for (let i = 0; i < cs.length; i++) { mx += cs[i][0] + 0.5; my += cs[i][1] + 0.5; }
      mx /= cs.length; my /= cs.length;
      const v = this.vz, clk = g.clock || 0, f = REDUCED.matches ? 0 : (g.f || 0);
      const tx = p.x + mx, ty = p.y + my + f;
      if (v.id !== p.id) { v.id = p.id; v.X.v0 = v.Y.v0 = v.A.v0 = 0; v.lf = 0; v.ly0 = p.y; this.pend = 0; }
      const pd = this.pend; this.pend = 0;
      if (!REDUCED.matches) {
        if (pd & 4) {
          v.X.v0 = v.lx - tx; v.X.t0 = clk; v.X.dur = 85; v.Y.v0 = v.ly - ty; v.Y.t0 = clk; v.Y.dur = 85;
          v.A.v0 = Math.max(-Math.PI, v.la - Math.PI / 2); v.A.t0 = clk; v.A.dur = 85;
        }
        if (pd & 1) { v.X.v0 = v.lx - tx; v.X.t0 = clk; v.X.dur = 70; }
        if (pd & 2) { v.Y.v0 = v.ly - ty; v.Y.t0 = clk; v.Y.dur = 45; }
        else if (!(pd & 4) && f === 0 && v.lf > 0 && p.y === v.ly0) { v.Y.v0 = v.ly - ty; v.Y.t0 = clk; v.Y.dur = 60; }   // yere oturdu: sıçramadan yumuşakça otur
      }
      const ax = this.anim(v.X, clk), ay = this.anim(v.Y, clk), ang = this.anim(v.A, clk);
      const vx = tx + ax, vy = ty + ay;
      v.lx = vx; v.ly = vy; v.la = ang; v.lf = f; v.ly0 = p.y;
      c.save(); c.translate(this.bx + vx * s, this.by + vy * s);
      if (Math.abs(ang) > 1e-4) c.rotate(ang);
      const dx = -mx * s, dy = -my * s;
      const as = activeSprite(p.type, p.rot, p.golden, s), pls = 0.5 + 0.5 * Math.sin(performance.now() / 260);
      if (K.has('parca')) c.drawImage(as.ring, dx - as.pad, dy - as.pad);
      else {   // v105: koyu gölge ve nabızlı altın ışıma önceden pişirilir (her karede iki shadowBlur yerine üç kopya)
        const pf = this._parcaFx(as, s);
        c.drawImage(pf.dark, dx - as.pad - pf.pad, dy - as.pad - pf.pad);   // bronz dış hat + koyu gölge
        c.globalAlpha = 0.35 + 0.3 * pls; c.drawImage(pf.glow, dx - as.pad - pf.pad, dy - as.pad - pf.pad); c.globalAlpha = 1;   // soluk nabız parlaması
        c.drawImage(as.ring, dx - as.pad, dy - as.pad);
      }
      if (p.golden) goldFx(c, sp, dx, dy, cs, s, performance.now() / 1000, 0.35);
      else c.drawImage(as.body, dx, dy);
      c.restore();
    }
    this.drawTrail(c, s, nowT);
    // (altın parça etkisinin kilit hücrelerindeki sönmesi: flashAge/flashId draw'da güncellenir)
    if (g.bursts && g.bursts.length && !kSil) this.drawBursts(c, g.bursts);
    // Terazi: yavaşlama süresince sakin ışıma; bitince 0.5 sn'de söner
    const dtc = this.calmT ? Math.min(100, nowT - this.calmT) : 0; this.calmT = nowT;
    this.calm = Math.max(0, Math.min(1, this.calm + (g.slow ? dtc : -dtc) / 500));
    drawCalm(c, { bx: this.bx, by: this.by, cols: COLS, rows: ROWS, s }, this.calm, nowT / 1000);
  }

  // v277: aureus sikkesi: SIKKE svg'si bir kez Image'a çizilir; yumuşak nabız atan altın hale + hafif ölçek nabzı
  _aureusCiz(c, a, s, nowT) {
    if (!AUR_IMG.hazir) { if (!AUR_IMG.img) { const im = new Image(); im.onload = () => { AUR_IMG.hazir = true; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(AUR_SVG.replace('<svg class="dn-ic"', '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" class="dn-ic"')); AUR_IMG.img = im; } return; }
    const cx = this.bx + (a.x + 0.5) * s, cy = this.by + (a.y + 0.5) * s, ph = 0.5 + 0.5 * Math.sin(nowT / 320), k = 1 + 0.05 * ph, r = s * 0.42 * k;
    const gr = c.createRadialGradient(cx, cy, r * 0.5, cx, cy, r * 2.1);
    gr.addColorStop(0, 'rgba(255,226,130,' + (0.45 + 0.3 * ph).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,200,70,0)');
    c.save(); c.fillStyle = gr; c.beginPath(); c.arc(cx, cy, r * 2.1, 0, Math.PI * 2); c.fill();
    c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = s * 0.1; c.shadowOffsetY = s * 0.04;
    c.drawImage(AUR_IMG.img, cx - r, cy - r, r * 2, r * 2); c.restore();
  }

  // Aktif parçanın gölge/ışıma katmanları: shadowBlur bir kez, parça/boyut başına (koyu gölge + halka, yalnız altın ışıma; ışıma opaklığı kare başına globalAlpha ile)
  _parcaFx(as, s) {
    const m = this._pfx || (this._pfx = new WeakMap());
    let o = m.get(as); if (o && o.s === s) return o;
    const r = as.ring, pad = Math.ceil(s * 0.2 * 1.5 + s * 0.06) + 2, w = r.width + 2 * pad, h = r.height + 2 * pad;
    const mk = () => Object.assign(document.createElement('canvas'), { width: w, height: h });
    const dark = mk(), d = dark.getContext('2d');
    d.shadowColor = 'rgba(0,0,0,0.6)'; d.shadowBlur = s * 0.2; d.shadowOffsetY = s * 0.06; d.drawImage(r, pad, pad);
    const glow = mk(), g = glow.getContext('2d'), OFF = w + 50;
    g.shadowColor = 'rgb(255,196,80)'; g.shadowBlur = s * 0.16; g.shadowOffsetX = OFF; g.drawImage(r, pad - OFF, pad);   // yalnız gölgesi düşer
    o = { dark, glow, pad, s }; m.set(as, o); return o;
  }

  // Satır silme / altın etki ışığı: ortak ışık şeridi + parçaya özgü imza (fx.js)
  // Hayalet: parçanın gerçek hücreleri (yarı saydam dolgu + birleşik şeklin dış hattı)
  ghostColor(type) {
    this._gc = this._gc || {};
    if (this._gc[type]) return this._gc[type];
    let col = '243,235,211';
    try {   // en doygun (ve opak) pikseli al: ortalama gri-donuk çıkıyordu
      const sp = getSprite(type, 0, false, 32), N = 12, k = document.createElement('canvas'); k.width = k.height = N;
      const x = k.getContext('2d'); x.drawImage(sp, 0, 0, N, N);
      const d = x.getImageData(0, 0, N, N).data, hist = new Map(); let best = 0, bc = null;
      for (let i = 0; i < d.length; i += 4) {   // en sık görülen (kaba kovalı) orta tonlu renk: parçanın gövde rengi
        if (d[i + 3] < 200) continue;
        const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
        if (mx < 50 || (mn > 215 && mx - mn < 30)) continue;
        const key = (d[i] >> 5) * 64 + (d[i + 1] >> 5) * 8 + (d[i + 2] >> 5), e = hist.get(key) || { n: 0, r: 0, g: 0, b: 0 };
        e.n++; e.r += d[i]; e.g += d[i + 1]; e.b += d[i + 2]; hist.set(key, e);
        if (e.n > best) { best = e.n; bc = [Math.round(e.r / e.n), Math.round(e.g / e.n), Math.round(e.b / e.n)]; }
      }
      if (bc) col = bc.map((v) => Math.min(255, Math.round(v + (255 - v) * 0.12))).join(',');
    } catch (_) { /* varsayılan açık renk */ }
    return (this._gc[type] = col);
  }
  // v280: hayalet parça/yön/boyut başına bir kez ayrı tuvale çizilir; her karede tek drawImage (eskiden ~12 çizim çağrısı). bx/by/s tamsayı: birebir aynı piksel
  drawGhost(c, p, gy, s) {
    const m = this._gh || (this._gh = new Map()), key = p.type + p.rot + '|' + s;
    let e = m.get(key);
    if (!e) {
      const cs = cellsOf(p.type, p.rot), pad = Math.ceil(Math.max(4, s * 0.1)) + 2, sz = sizeOf(p.type, p.rot);
      const cv = Object.assign(document.createElement('canvas'), { width: Math.ceil(sz.w * s) + 2 * pad, height: Math.ceil(sz.h * s) + 2 * pad });
      this._ghostDraw(cv.getContext('2d'), p, pad, pad, s);
      e = { cv, pad }; m.set(key, e); if (m.size > 40) m.delete(m.keys().next().value);
    }
    c.drawImage(e.cv, this.bx + p.x * s - e.pad, this.by + gy * s - e.pad);
  }
  _ghostDraw(c, p, ox, oy, s) {
    const cells = cellsOf(p.type, p.rot), has = new Set(cells.map((q) => q[0] + ',' + q[1]));
    const rgb = this.ghostColor(p.type);
    const lt = rgb.split(',').map((v) => Math.round(+v + (255 - v) * 0.55)).join(',');   // parça renginin açık tonu: dış hat
    c.save();
    // iç dolgu: parça renginde belirgin yarı saydam dolgu + üstte ince açık parıltı (gerçek parçadan farkı: mat, içi boş, kesikli hat)
    c.fillStyle = 'rgba(' + rgb + ',0.42)';
    for (const [cx, cy] of cells) c.fillRect(ox + cx * s, oy + cy * s, s, s);
    c.fillStyle = 'rgba(255,255,255,0.10)';
    for (const [cx, cy] of cells) c.fillRect(ox + cx * s + s * 0.12, oy + cy * s + s * 0.12, s * 0.76, s * 0.76);
    c.beginPath();
    for (const [cx, cy] of cells) {
      const x0 = ox + cx * s, y0 = oy + cy * s, x1 = x0 + s, y1 = y0 + s;
      if (!has.has(cx + ',' + (cy - 1))) { c.moveTo(x0, y0); c.lineTo(x1, y0); }
      if (!has.has(cx + ',' + (cy + 1))) { c.moveTo(x0, y1); c.lineTo(x1, y1); }
      if (!has.has((cx - 1) + ',' + cy)) { c.moveTo(x0, y0); c.lineTo(x0, y1); }
      if (!has.has((cx + 1) + ',' + cy)) { c.moveTo(x1, y0); c.lineTo(x1, y1); }
    }
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = Math.max(4, s * 0.1); c.stroke();   // koyu alt çizgi: açık zeminde de seçilir
    c.strokeStyle = 'rgba(' + lt + ',1)'; c.lineWidth = Math.max(2.4, s * 0.06); c.stroke();
    c.restore();
  }
  // Boş Talik kutusunda soluk ⇄ simgesi
  drawHoldIcon(c, w, h) {
    const u = Math.min(w, h), cx = w / 2, cy = h / 2, a = u * 0.3, hd = u * 0.12;
    c.save();
    c.strokeStyle = 'rgba(240,217,138,0.42)'; c.lineWidth = Math.max(1.5, u * 0.07); c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(cx - a, cy - u * 0.1); c.lineTo(cx + a, cy - u * 0.1); c.moveTo(cx + a - hd, cy - u * 0.1 - hd); c.lineTo(cx + a, cy - u * 0.1); c.lineTo(cx + a - hd, cy - u * 0.1 + hd);
    c.moveTo(cx + a, cy + u * 0.1); c.lineTo(cx - a, cy + u * 0.1); c.moveTo(cx - a + hd, cy + u * 0.1 - hd); c.lineTo(cx - a, cy + u * 0.1); c.lineTo(cx - a + hd, cy + u * 0.1 + hd);
    c.stroke(); c.restore();
  }
  drawBursts(c, list) {
    const now = performance.now(), geo = { bx: this.bx, by: this.by, cols: COLS, rows: ROWS, s: this.s };
    for (let i = list.length - 1; i >= 0; i--) {
      const b = list[i], age = now - b.t0;
      if (age >= BURST_MS) { list.splice(i, 1); continue; }
      if (b.cells && !REDUCED.matches && !DUSUK() && !KAPAT.has('kirinti')) this.drawDebris(c, b, age);   // v114: düşük bellekli cihazda kırıntı yok
      if (!KAPAT.has('imza')) drawBurst(c, b, geo, age, !KAPAT.has('eskiimza'));
    }
  }

  // Silinen satır taşları: her hücre 4 parçaya ayrılıp savrulur, döner, yerçekimiyle düşer ve söner.
  // Kılıç: taşlar satır boyunca ikiye kesilir (üst yarı yukarı-sola, alt yarı aşağı-sağa kayar).
  // Tokmak: vuruş merkezinden daha güçlü saçılma. Kalem: hafif, yavaş süzülen kırıntılar.
  drawDebris(c, b, age) {
    const T = DEBRIS_MS; if (age >= T) return;
    const s = this.s, t = age / 1000, kind = b.kind, sh = this._shards || (this._shards = new WeakMap());
    let list = sh.get(b);
    if (!list) {
      list = []; let seed = (b.t0 * 1000) | 0;
      const R = () => { seed = (seed * 1664525 + 1013904223) | 0; return ((seed >>> 8) & 0xffff) / 0x10000; };
      const pow = kind === 'tokmak' ? 1.5 : kind === 'kalem' ? 0.55 : 1;
      b.rows.forEach((y, ri) => b.cells[ri].forEach((cell, x) => {
        if (!cell) return;
        const dx = (x + 0.5 - COLS / 2) / (COLS / 2);   // -1..1, tahta ortasına göre
        // v111: düşük bellekli cihazda (J8) hücre bölünmez: 4 kat az dönen parça
        const pcs = DUSUK() ? [[0, 0, 1, 1]] : kind === 'kilic' ? [[0, 0, 1, 0.5], [0, 0.5, 1, 0.5]] : [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]];
        for (const [u, v, w, h] of pcs) {
          let vx, vy, vr;
          if (kind === 'kilic') { const up = v === 0; vx = (up ? -1 : 1) * s * (2.2 + R() * 1.2); vy = (up ? -1.4 : 0.6) * s * (1 + R() * 0.5); vr = (up ? -1 : 1) * (0.6 + R() * 0.8); }
          else { vx = s * pow * (dx * 3.2 + (u - 0.25) * 4 + (R() - 0.5) * 2.4); vy = -s * pow * (2.6 + R() * 3.2) * (v ? 0.75 : 1); vr = (R() - 0.5) * 9 * pow; }
          list.push({ src: this.cellImg(cell), x0: this.bx + (x + u) * s, y0: this.by + (y + v) * s, u, v, w, h, vx, vy, vr, d: R() * 0.06 });   // v281: kaynak görüntü bir kez (eskiden her parça her karede cellImg)
        }
      }));
      sh.set(b, list);
    }
    const grav = s * (kind === 'kalem' ? 14 : 30), fade = age < T * 0.45 ? 1 : 1 - (age - T * 0.45) / (T * 0.55);
    c.save(); c.beginPath(); c.rect(this.bx, this.by, COLS * s, ROWS * s); c.clip();
    c.globalAlpha = Math.max(0, fade);
    // v281: parça başına save/translate/rotate/scale/restore yerine tek setTransform (sarsıntı ofseti dışında doğrusal dönüşüm yoksa); tahsis yok
    const M = c.getTransform(), duz = M.a === 1 && M.d === 1 && !M.b && !M.c, ex = M.e, ey = M.f;
    for (const p of list) {
      const tt = Math.max(0, t - p.d), px = p.x0 + p.vx * tt, py = p.y0 + p.vy * tt + 0.5 * grav * tt * tt;
      const src = p.src, sw = p.w * s, shh = p.h * s, k = 1 - 0.25 * Math.min(1, tt * 2.5);
      if (duz) { const a = p.vr * tt, co = Math.cos(a) * k, si = Math.sin(a) * k; c.setTransform(co, si, -si, co, ex + px + sw / 2, ey + py + shh / 2); }
      else { c.save(); c.translate(px + sw / 2, py + shh / 2); c.rotate(p.vr * tt); c.scale(k, k); }
      c.drawImage(src.img, src.sx + p.u * s, src.sy + p.v * s, sw, shh, -sw / 2, -shh / 2, sw, shh);
      if (!duz) c.restore();
    }
    c.restore();
  }
  cellImg(cell) {
    const s = this.s;
    if (cell.type === 'plain') return { img: getPlainMarble(s, cell.id), sx: 0, sy: 0 };
    const img = MERMER ? (marbleVarsa(cell.type, cell.rot, s) || getSprite(cell.type, cell.rot, cell.golden, s)) : getSprite(cell.type, cell.rot, cell.golden, s);
    return { img, sx: cell.lx * s, sy: cell.ly * s };
  }

  drawCell(c, board, cell, q, r) {
    const s = this.s, x = this.bx + q * s, y = this.by + r * s;
    if (cell.type === 'plain') {
      if (MERMER) c.drawImage(getPlainMarble(s, cell.id), x, y);
      else {
        c.fillStyle = C.marble; c.fillRect(x, y, s, s);
        c.strokeStyle = C.marbleD; c.lineWidth = Math.max(1, s * 0.06); c.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
        c.beginPath(); c.moveTo(x + s * 0.2, y + s * 0.7); c.lineTo(x + s * 0.5, y + s * 0.45); c.lineTo(x + s * 0.8, y + s * 0.3); c.stroke();
      }
      return;
    }
    const col = getSprite(cell.type, cell.rot, cell.golden, s);
    if (MERMER) {
      // kilitlenince renkli -> mermer çapraz geçiş (~250 ms)
      const seen = this._seen || (this._seen = new Map()), now = performance.now();
      let t0 = seen.get(cell.id); if (t0 === undefined) { t0 = now; seen.set(cell.id, t0); if (seen.size > 300) for (const k of seen.keys()) { seen.delete(k); if (seen.size < 150) break; } }
      // v200: mermer henüz hazır değilse (işçide) taş renkli kalır; hazır olunca geçiş o andan başlar
      const m = marbleVarsa(cell.type, cell.rot, s);
      const k = m ? Math.min(1, (now - t0) / 250) : 0;
      if (!m || k < 1) this._dyn = true;
      if (!m) { seen.set(cell.id, now); c.drawImage(col, cell.lx * s, cell.ly * s, s, s, x, y, s, s); }
      else if (k < 1 && !REDUCED.matches) {
        c.drawImage(col, cell.lx * s, cell.ly * s, s, s, x, y, s, s);
        c.globalAlpha = k * k * (3 - 2 * k); c.drawImage(m, cell.lx * s, cell.ly * s, s, s, x, y, s, s); c.globalAlpha = 1;
      } else c.drawImage(m, cell.lx * s, cell.ly * s, s, s, x, y, s, s);
    } else c.drawImage(col, cell.lx * s, cell.ly * s, s, s, x, y, s, s);
    if (cell.id === this.flashId && this.flashAge < FLASH_MS) {
      c.fillStyle = 'rgba(255,214,102,' + (0.65 * (1 - this.flashAge / FLASH_MS)).toFixed(3) + ')'; c.fillRect(x, y, s, s);
    }
    // kesilen kenarlar: parçanın özgün hücresi var ama tahtada yok -> düz kesilmiş taş kenarı (diğer dış kenarlarla aynı çizgi + pah)
    for (let d = 0; d < 4; d++) {
      const [dx, dy] = DIRS[d];
      if (!hasCell(cell.type, cell.rot, cell.lx + dx, cell.ly + dy)) continue;
      const nr = r + dy, nq = q + dx;
      const n = nr >= 0 && nr < ROWS && nq >= 0 && nq < COLS ? board.grid[nr][nq] : null;
      if (n && n.id === cell.id) continue;
      this.cutEdge(c, x, y, s, d);
    }
  }

  cutEdge(c, x, y, s, d) {
    const t = Math.max(1, s * 0.055), m = MERMER;
    // d: 0=üst 1=sağ 2=alt 3=sol; şerit (kenardan içeri) verilen kalınlıkta
    const strip = (o, th) => {
      if (d === 0) c.fillRect(x, y + o, s, th); else if (d === 2) c.fillRect(x, y + s - o - th, s, th);
      else if (d === 3) c.fillRect(x + o, y, th, s); else c.fillRect(x + s - o - th, y, th, s);
    };
    c.save(); c.beginPath(); c.rect(x, y, s, s); c.clip();
    if (m) { c.fillStyle = 'rgba(250,247,238,0.5)'; strip(t, 1.2); c.fillStyle = TAS_KENAR; strip(0, t); }
    else { c.fillStyle = 'rgba(6,8,22,0.85)'; strip(0, t); }
    c.restore();
  }

  // Çerçeve (alınlık + iki sütun + basamaklı kaide): taş hacmi gradyan, gölge ve ışık kenarıyla verilir.
  // Kod çizimi pahalı olduğu için boyuta/temaya göre bir kez ayrı tuvale çizilir, her karede kopyalanır.
  _cerceveK(s, W, H, bg, g, m) { return [s, W, H, TH.f, TH.fD, bg, TH.band, g.toFixed(3), m.toFixed(3)].join('|'); }
  // v287: sıradaki mekânın çerçevesini (alınlık rengi + yaldız kademesi) boş anda ayrı tuvale çizer; geçiş anında yalnız tuvaller yer değiştirir
  cerceveHazirla(bg, level) {
    const s = this.s, W = this.cv.width, H = this.cv.height, g = level >= 4 ? 1 : 0, m = level >= 8 ? 1 : 0, key = this._cerceveK(s, W, H, bg, g, m);
    if (this._frmK === key || (this._frmN && this._frmN.key === key)) return;
    const cv = (this._frmN && this._frmN.cv) || document.createElement('canvas'), eski = TH.bg; cv.width = W; cv.height = H;
    const x = cv.getContext('2d'); x.clearRect(0, 0, W, H);
    try { TH.bg = bg; this._paintFrame(x, s, W, H, g, m); } finally { TH.bg = eski; }
    this._frmN = { cv, key };
  }
  drawFrame(c, s, W, H) {
    // kademe geçişi (yaldız g, metal m) ~1,5 sn'de yumuşakça ilerler
    const ft = this.ftier || (this.ftier = { g: 0, m: 0, tg: 0, tm: 0, t0: 0 }), now = performance.now();
    if (ft.g !== ft.tg || ft.m !== ft.tm) {
      const dt = ft.last ? Math.min(100, now - ft.last) : 16, st = dt / 1500;
      const step = (v, to) => (Math.abs(to - v) <= st ? to : v + Math.sign(to - v) * st);
      ft.g = step(ft.g, ft.tg); ft.m = step(ft.m, ft.tm);
    }
    ft.last = now;
    if (ft.g !== ft.tg || ft.m !== ft.tm || ft.glint) this._dyn = true;
    const key = this._cerceveK(s, W, H, TH.bg, ft.g, ft.m), N = this._frmN;
    if (this._frm && this._frmK !== key && N && N.key === key) { const e = this._frm; this._frm = N.cv; this._frmK = key; this._frmN = { cv: e, key: '' }; }   // v287: sıradaki mekânın çerçevesi önceden hazırdı
    if (!this._frm || this._frmK !== key) {
      const cv = this._frm || (this._frm = document.createElement('canvas'));
      cv.width = W; cv.height = H; this._frmK = key;
      const g = cv.getContext('2d'); g.clearRect(0, 0, W, H);
      this._paintFrame(g, s, W, H, ft.g, ft.m);
    }
    // v105: tahtanın içi sahneyle tamamen örtülüyor; yalnız çerçeve şeritleri kopyalanır (üst, iki yan, alt; üst üste binmeden)
    const f = this._frm, yT = Math.min(H, Math.ceil(this.by) + 1), yB = Math.max(yT, Math.floor(this.by + ROWS * s) - 1);
    const xL = Math.min(W, Math.ceil(this.bx) + 1), xR = Math.max(xL, Math.floor(this.bx + COLS * s) - 1);
    const kopya = (x, y, w, h) => { if (w > 0 && h > 0) c.drawImage(f, x, y, w, h, x, y, w, h); };
    kopya(0, 0, W, yT); kopya(0, yT, xL, yB - yT); kopya(xR, yT, W - xR, yB - yT); kopya(0, yB, W, H - yB);
    if (ft.glint) this._frameGlint(c, s, W, H, now);
  }

  // Çerçeve kademesi seviyeye göre: 0–3 mermer, 4–7 yaldızlı mermer, 8+ (8 mekân bitti, sonsuz bölüm) bronz-altın
  setFrameTier(level, instant) {
    const ft = this.ftier || (this.ftier = { g: 0, m: 0, tg: 0, tm: 0, t0: 0 });
    const tier = level >= 8 ? 2 : level >= 4 ? 1 : 0;
    const tg = tier ? 1 : 0, tm = tier === 2 ? 1 : 0, up = tier > (ft.tier || 0);
    ft.tier = tier; ft.tg = tg; ft.tm = tm;
    // v133: Orta grafikte anında ve parıltısız: 1,5 sn'lik geçişte çerçeve her karede baştan çiziliyordu (J8: sütun efekti takılması)
    if (instant || REDUCED.matches || DUSUK()) { ft.g = tg; ft.m = tm; ft.glint = 0; return; }
    if (up) ft.glint = performance.now();
  }

  // kademe atlarken sütunlardan bir kez süzülen ışık
  _frameGlint(c, s, W, H, now) {
    const ft = this.ftier, u = (now - ft.glint) / 1600;
    if (u >= 1) { ft.glint = 0; return; }
    const colH = H - this.by - BOTTOM * s, y = this.by - s + u * (colH + 2 * s), a = Math.sin(u * Math.PI);
    c.save(); c.beginPath();
    for (const cx of [0, W - COLW * s]) c.rect(cx, this.by, COLW * s, colH);
    c.clip(); c.globalCompositeOperation = 'lighter';
    const gr = c.createLinearGradient(0, y - 1.2 * s, 0, y + 1.2 * s);
    gr.addColorStop(0, 'rgba(255,214,120,0)'); gr.addColorStop(0.5, 'rgba(255,226,150,' + (0.55 * a).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,214,120,0)');
    c.fillStyle = gr; c.fillRect(0, y - 1.2 * s, W, 2.4 * s);
    c.restore();
  }

  _paintFrame(c, s, W, H, g = 0, m = 0) {
    const colH = H - this.by - BOTTOM * s;
    // taş tonları: tema rengi biraz sıcak mermere çekilir; ışık beyaza, gölge sıcak kahveye karışır.
    // m: mermer → bronz (mat, parlak altın parçalardan ayrı dursun), g: başlık/kaide halkalarına yaldız
    const F = null;   // v253: bütün temalarda klasik çerçeve (mermer → bronz); tema malzemeleri (VIP.frame) kullanılmıyor
    const base = F ? mix(F.base, F.mBase, m) : mix(mix(TH.f, '#DCCBA8', 0.3), '#9C7742', m);
    const L0 = F ? mix(F.L0, F.mL0, m) : mix('#FFFBF0', '#FFE3A0', m), D0 = F ? mix(F.D0, F.mD0, m) : mix('#3B2C1C', '#23150A', m);
    const mot = F ? mix(F.motif, F.mMotif, m) : null;
    // çerçeve deseni temadan (F.desen); yeni malzeme = yeni desen dalı
    const BIZANS = !!F && F.desen === 'bizans';   // v234 Constantinopolis: yeşil Tesalya mermeri sütun, sepet başlık, altın mozaik friz, omphalion kakmaları
    // Tesalya mermeri (verde antico): koyu yeşil zeminde açık yeşil, beyaz ve siyaha çalan köşeli kırıklar (sabit tohum)
    const tesalya = (L, T, w, h, tohum) => {
      let t = tohum; const R = () => { t = (t * 16807) % 2147483647; return (t - 1) / 2147483646; };
      const G = mix(F.sutun, F.mBase, m * 0.25);
      c.fillStyle = G; c.fillRect(L, T, w, h);
      const n = Math.round((w * h) / (s * s) * 34);
      for (let i = 0; i < n; i++) {
        const x = L + R() * w, y = T + R() * h, v = R(), r = s * (v < 0.06 ? 0.05 + R() * 0.05 : 0.025 + R() * 0.07), k = 4 + ((R() * 3) | 0), a0 = R() * 6.3;
        c.fillStyle = v < 0.06 ? 'rgba(214,228,216,0.62)' : v < 0.45 ? 'rgba(130,172,146,0.5)' : v < 0.8 ? 'rgba(14,38,32,0.5)' : 'rgba(84,130,106,0.6)';
        c.beginPath();
        for (let j = 0; j < k; j++) { const a = a0 + j / k * 6.283, q = r * (0.6 + R() * 0.5); j ? c.lineTo(x + Math.cos(a) * q * 0.8, y + Math.sin(a) * q * 1.3) : c.moveTo(x + Math.cos(a) * q * 0.8, y + Math.sin(a) * q * 1.3); }
        c.closePath(); c.fill();
      }
    };
    // altın mozaik şeridi: küçük cam küpler, küpten küpe ton farkı; aralıklarla porfir baklava
    const mozaik = (x0, x1, y, h) => {
      let t = 97; const R = () => { t = (t * 16807) % 2147483647; return (t - 1) / 2147483646; };
      const sr = Math.max(2, Math.round(h / Math.max(2.4, s * 0.05))), q = h / sr, ara = Math.max(0.5, q * 0.14), adim = sr * 3 + 1;
      c.fillStyle = 'rgba(' + F.shade + ',0.85)'; c.fillRect(x0, y, x1 - x0, h);
      for (let i = 0; x0 + i * q < x1; i++) for (let j = 0; j < sr; j++) {
        const v = R(), bx = Math.abs((i % adim) - (adim >> 1)), by = Math.abs(j - (sr - 1) / 2);
        c.fillStyle = bx + by <= sr / 2 - 0.2 ? (v < 0.5 ? '#7A2A3C' : '#93394A') : v < 0.3 ? '#B98A34' : v < 0.62 ? '#CFA24A' : v < 0.9 ? '#DDB75F' : '#F2DC9A';
        c.fillRect(x0 + i * q, y + j * q, q - ara, q - ara);
      }
    };
    // omphalion: mermer zeminde sırayla porfir ve yeşil yuvarlaklar, çevreleri ince açık halka, aralarda küçük noktalar
    const omphalion = (x0, x1, y, h) => {
      const r = h * 0.44, n = Math.max(3, Math.round((x1 - x0) / (r * 3.3)) | 1), st = (x1 - x0) / n, cy = y + h / 2;
      for (let i = 0; i < n; i++) {
        const cx = x0 + st * (i + 0.5);
        c.fillStyle = 'rgba(' + F.shade + ',0.4)'; c.beginPath(); c.arc(cx, cy, r, 0, 6.283); c.fill();
        c.fillStyle = i % 2 ? F.dot : mot; c.beginPath(); c.arc(cx, cy, r * 0.82, 0, 6.283); c.fill();
        c.strokeStyle = 'rgba(255,253,250,0.5)'; c.lineWidth = Math.max(0.8, px * 0.7); c.beginPath(); c.arc(cx, cy, r * 0.46, 0, 6.283); c.stroke();
        if (i) { c.fillStyle = i % 2 ? mot : F.dot; c.beginPath(); c.arc(cx - st / 2, cy, r * 0.2, 0, 6.283); c.fill(); }
      }
    };
    const MEANDER = !!F && F.desen === 'meander';   // v158 Ephesus: İon başlık + meander (Grek anahtarı) friz
    // meander şeridi: üst/alt sınır çizgisi + her birimde içe kıvrılan kanca; oyma görünümü için önce açık (ışık) sonra koyu çizgi
    // v233 Efes (karakter dosyası): frizde Asya gümrük kanunu yazıtını (Monumentum Ephesenum, Efes, MS 62) andıran oyma Yunanca satır;
    // sütun gövdelerinde Celsus cephesindeki gibi nişler ve içlerinde dört erdemin (Sophia, Arete, Ennoia, Episteme) heykel silueti
    const yazit = (x0, x1, y, h) => {
      const fs = Math.max(6, Math.round(h * 0.92)), satir = 'ΝΟΜΟΣ ΤΕΛΟΥΣ ΑΣΙΑΣ · ';
      c.save(); c.beginPath(); c.rect(x0, y, x1 - x0, h); c.clip();
      c.font = fs + 'px Georgia, serif'; c.textBaseline = 'middle'; c.textAlign = 'left';
      const w = c.measureText(satir).width, yy = y + h * 0.54;
      for (let x = x0 - w * 0.37; x < x1; x += w) {
        c.fillStyle = 'rgba(255,252,240,0.55)'; c.fillText(satir, x + px * 0.6, yy + px * 0.6);   // oymanın alt kenarına vuran ışık
        c.fillStyle = 'rgba(' + F.shade + ',0.85)'; c.fillText(satir, x, yy);                     // oyuk
      }
      c.restore();
    };
    const nis = (cx, cy, w, h, k) => {   // yuvarlak kemerli niş + içinde ayakta, uzun giysili erdem heykeli
      const l = cx - w / 2, t = cy - h / 2;
      c.fillStyle = 'rgba(' + F.shade + ',0.55)';
      c.beginPath(); c.moveTo(l, t + h); c.lineTo(l, t + w / 2); c.arc(cx, t + w / 2, w / 2, Math.PI, 0); c.lineTo(l + w, t + h); c.closePath(); c.fill();
      c.fillStyle = vgrad(t, t + h, [[0, 'rgba(' + F.shade + ',0.35)'], [1, 'rgba(' + F.shade + ',0.1)']]);
      c.beginPath(); c.moveTo(l + px, t + h); c.lineTo(l + px, t + w / 2); c.arc(cx, t + w / 2, w / 2 - px, Math.PI, 0); c.lineTo(l + w - px, t + h); c.closePath(); c.fill();
      // heykel: küçük baş, omuzlar, belde hafif daralan ve ayakta genişleyen uzun giysi; bir yanı himation örtüsüyle gölgeli; erdeme göre duruş (ağırlık bir bacakta)
      const by = t + h - h * 0.08, top0 = t + h * 0.14, fh = by - top0, hr = w * 0.12, sx = [0.03, -0.03, 0.02, -0.02][k % 4] * w, yon = k % 2 ? -1 : 1;
      const X = (u) => cx + sx * (1 - (u + 1) / 2) + u * w, Y = (v) => top0 + v * fh;
      c.fillStyle = gl(0.55);
      c.beginPath(); c.arc(cx + sx, top0 + hr, hr, 0, Math.PI * 2); c.fill();                                    // baş
      c.beginPath();
      const nv = (2 * hr * 0.92) / fh;                                                                              // boyun başın hemen altında
      c.moveTo(X(-0.06), Y(nv)); c.lineTo(X(0.06), Y(nv));
      c.quadraticCurveTo(X(0.26), Y(nv + 0.02), X(0.28), Y(nv + 0.1));                                              // sağ omuz
      c.lineTo(X(0.21), Y(0.56)); c.lineTo(X(0.3), Y(1));                                                          // bel, etek
      c.lineTo(X(-0.3), Y(1)); c.lineTo(X(-0.21), Y(0.56));
      c.lineTo(X(-0.28), Y(nv + 0.1)); c.quadraticCurveTo(X(-0.26), Y(nv + 0.02), X(-0.06), Y(nv)); c.closePath(); c.fill();
      c.fillStyle = 'rgba(' + F.shade + ',0.28)';                                                                   // himation: omuzdan karşı kalçaya inen örtü gölgesi
      c.beginPath(); c.moveTo(X(0.28 * yon), Y(0.32)); c.lineTo(X(-0.21 * yon), Y(0.62)); c.lineTo(X(-0.25 * yon), Y(0.8)); c.lineTo(X(0.25 * yon), Y(0.46)); c.closePath(); c.fill();
      c.fillRect(X(0.04 * yon), Y(0.62), Math.max(1, px * 0.7), fh * 0.36);                                       // dikey kıvrım
      c.fillStyle = gk(0.2); c.fillRect(cx - w * 0.26, by, w * 0.52, h * 0.06);                             // kaide
    };
    const meander = (x0, x1, y, h) => {
      const u = h * 0.25, lw = Math.max(1, h * 0.11), uw = u * 4.4;
      const yol = (ox, oy) => {
        c.beginPath(); c.moveTo(x0, y + oy); c.lineTo(x1, y + oy); c.moveTo(x0, y + h + oy); c.lineTo(x1, y + h + oy);
        for (let x = x0 + u * 0.6 + ox; x + uw * 0.8 < x1; x += uw) {
          c.moveTo(x, y + h + oy); c.lineTo(x, y + u * 0.7 + oy); c.lineTo(x + u * 3, y + u * 0.7 + oy); c.lineTo(x + u * 3, y + u * 3.2 + oy);
          c.lineTo(x + u * 1.2, y + u * 3.2 + oy); c.lineTo(x + u * 1.2, y + u * 1.8 + oy); c.lineTo(x + u * 2, y + u * 1.8 + oy);
        }
      };
      c.lineJoin = 'miter'; c.lineCap = 'butt'; c.lineWidth = lw;
      c.strokeStyle = 'rgba(255,250,236,0.45)'; yol(lw * 0.5, lw * 0.5); c.stroke();
      c.strokeStyle = mot; yol(0, 0); c.stroke();
    };
    const MERCAN = !!F && F.desen === 'mercan';   // v169 Atlantis: dalga (Vitruvius) frizi, sütunlara sarılan mercan, başlıkta tarak kabuğu
    // dalga şeridi: alt çizgi + birbirini izleyen kıvrılan dalgalar (her birim tepe yapıp içe sarmal döner); önce açık (ışık) sonra koyu
    const dalga = (x0, x1, y, h) => {
      const uw = h * 1.7, lw = Math.max(1, h * 0.12);
      const yol = (ox, oy) => {
        c.beginPath(); c.moveTo(x0, y + h + oy); c.lineTo(x1, y + h + oy);
        for (let x = x0 + ox; x < x1; x += uw) {
          const cx0 = x + uw * 0.62, cy0 = y + h * 0.46 + oy, r = h * 0.3;
          c.moveTo(x, y + h * 0.92 + oy);
          c.bezierCurveTo(x + uw * 0.25, y + h * 0.9 + oy, x + uw * 0.3, y + h * 0.1 + oy, cx0, y + h * 0.12 + oy);
          c.arc(cx0, cy0, r * 1.12, -Math.PI / 2, Math.PI * 0.55, false);
          c.arc(cx0 - r * 0.2, cy0 - r * 0.05, r * 0.5, Math.PI * 0.6, Math.PI * 1.9, false);
        }
      };
      c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = lw;
      c.strokeStyle = 'rgba(255,255,250,0.45)'; yol(lw * 0.5, lw * 0.5); c.stroke();
      c.strokeStyle = mot; yol(0, 0); c.stroke();
    };
    const NEBATI = !!F && F.desen === 'nebati';   // v180 Petra: basamaklı mazgal (Nebati "kuzgun basamağı") frizi, tabakalı kumtaşı sütun, boynuzlu başlık
    // basamaklı mazgal şeridi: yan yana iki basamaklı küçük piramitler (Nebati mezar cephelerinin tepesindeki gibi); önce ışık kenarı sonra koyu dolgu
    const basamak = (x0, x1, y, h) => {
      const q = h * 0.42, uw = q * 4, ara = q * 0.9;
      const yol = (ox, oy) => {
        c.beginPath();
        for (let x = x0 + ara * 0.5 + ox; x + uw <= x1 + ox; x += uw + ara) {
          c.moveTo(x, y + h + oy); c.lineTo(x, y + h * 0.5 + oy); c.lineTo(x + q, y + h * 0.5 + oy); c.lineTo(x + q, y + oy);
          c.lineTo(x + 3 * q, y + oy); c.lineTo(x + 3 * q, y + h * 0.5 + oy); c.lineTo(x + 4 * q, y + h * 0.5 + oy); c.lineTo(x + 4 * q, y + h + oy); c.closePath();
        }
      };
      c.fillStyle = 'rgba(255,244,232,0.5)'; yol(-Math.max(1, h * 0.08), -Math.max(1, h * 0.08)); c.fill();
      c.fillStyle = mot; yol(0, 0); c.fill();
      c.fillStyle = 'rgba(' + F.shade + ',0.35)'; c.fillRect(x0, y + h, x1 - x0, Math.max(1, h * 0.1));
    };
    // kumtaşı tabakaları (sütun gövdesi): hafif eğik dalgalı bantlar, sabit tohum
    const tabaka = (L, T, w, h, tohum) => {
      let t = tohum; const R = () => { t = (t * 16807) % 2147483647; return (t - 1) / 2147483646; };
      const renk = [F.motif, F.dot, L0, mix(F.motif, D0, 0.3)], st = Math.max(2, w / 6);
      for (let y = T - w * 0.3, i = 0; y < T + h; i++) {
        const th = w * (0.12 + R() * 0.32), p = R() * 6.3, a = (R() - 0.5) * 0.25;
        const kn = (x, y0) => y0 + a * (x - L) + Math.sin((x - L) / w * 3.2 + p) * w * 0.07;
        c.beginPath(); c.moveTo(L, kn(L, y));
        for (let x = L; x <= L + w + st; x += st) c.lineTo(x, kn(x, y));
        for (let x = L + w + st; x >= L; x -= st) c.lineTo(x, kn(x, y + th));
        c.closePath(); c.globalAlpha = 0.16 + R() * 0.16; c.fillStyle = renk[i % renk.length]; c.fill();
        y += th + w * (0.04 + R() * 0.16);
      }
      c.globalAlpha = 1;
    };
    // mercan dalı: kökten yukarı dallanan, uçları yuvarlak; sabit tohumla (her çizimde aynı)
    const mercanDal = (x, y, boy, aci, kal, tohum) => {
      let t = tohum;
      const R = () => { t = (t * 16807) % 2147483647; return (t - 1) / 2147483646; };
      const dal = (x, y, boy, aci, kal, d) => {
        const x2 = x + Math.sin(aci) * boy, y2 = y - Math.cos(aci) * boy;
        c.lineWidth = kal; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.sin(aci + 0.4) * boy * 0.5, y - Math.cos(aci + 0.4) * boy * 0.5, x2, y2); c.stroke();
        c.beginPath(); c.arc(x2, y2, kal * 0.55, 0, Math.PI * 2); c.fill();
        if (d < 3) { dal(x2, y2, boy * (0.6 + R() * 0.2), aci - 0.3 - R() * 0.2, kal * 0.72, d + 1); if (R() < 0.85) dal(x2, y2, boy * (0.55 + R() * 0.2), aci + 0.3 + R() * 0.2, kal * 0.72, d + 1); }
      };
      dal(x, y, boy, aci, kal, 0);
    };
    // tarak kabuğu: yelpaze, ışınsal oluklar, altta küçük kulakçıklar
    const kabuk = (cx0, cy0, r) => {
      c.fillStyle = mix(F.kabuk, L0, 0.2); c.strokeStyle = mix(mot, D0, 0.3); c.lineWidth = Math.max(1, r * 0.09);
      c.beginPath(); c.moveTo(cx0, cy0 + r * 0.35);
      for (let k = 0; k <= 7; k++) { const a = Math.PI * (1.08 + k / 7 * 0.84), a2 = Math.PI * (1.08 + (k + 0.5) / 7 * 0.84); c.quadraticCurveTo(cx0 + Math.cos(a2) * r * 1.15, cy0 + Math.sin(a2) * r * 1.15, cx0 + Math.cos(a + Math.PI * 0.84 / 7) * r, cy0 + Math.sin(a + Math.PI * 0.84 / 7) * r); if (k === 6) break; }
      c.closePath(); c.fill(); c.stroke();
      c.lineWidth = Math.max(0.8, r * 0.06);
      for (let k = 1; k < 7; k++) { const a = Math.PI * (1.08 + k / 7 * 0.84); c.beginPath(); c.moveTo(cx0, cy0 + r * 0.3); c.lineTo(cx0 + Math.cos(a) * r * 0.92, cy0 + Math.sin(a) * r * 0.92); c.stroke(); }
      c.fillStyle = mix(F.kabuk, D0, 0.15); c.fillRect(cx0 - r * 0.32, cy0 + r * 0.22, r * 0.64, r * 0.2);
    };
    const MUDEJAR = !!F && F.desen === 'mudejar';   // Segovia: Mudéjar tuğla örgü, sırlı yıldız geçme (lacería) frizi, başlıkta testere dişi tuğla
    // sekiz köşeli yıldız (iki kare üst üste, 45° dönük): sırlı yeşil, açık kenar, ortada beyaz sır nokta
    const yildiz = (cx0, cy0, r) => {
      const yol = () => { c.beginPath(); for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8 - Math.PI / 2, q = k % 2 ? r * 0.72 : r; k ? c.lineTo(cx0 + Math.cos(a) * q, cy0 + Math.sin(a) * q) : c.moveTo(cx0 + Math.cos(a) * q, cy0 + Math.sin(a) * q); } c.closePath(); };
      c.fillStyle = 'rgba(' + F.shade + ',0.45)'; c.save(); c.translate(px, px); yol(); c.fill(); c.restore();
      c.fillStyle = mot; yol(); c.fill();
      c.strokeStyle = F.dot; c.lineWidth = Math.max(1, r * 0.13); c.stroke();
      c.fillStyle = F.dot; c.beginPath(); c.arc(cx0, cy0, r * 0.22, 0, Math.PI * 2); c.fill();
    };
    // geçme (lacería) şeridi: üstte/altta beyaz sır bant, aralarında yıldızlar; yıldızları zikzak kayışlar bağlar
    const geceme = (x0, x1, y, h) => {
      const r = h * 0.42, st = r * 3, cy0 = y + h / 2, lw = Math.max(1, h * 0.09);
      c.fillStyle = 'rgba(' + F.shade + ',0.22)'; c.fillRect(x0, y, x1 - x0, h);
      c.strokeStyle = F.dot; c.lineWidth = lw; c.lineJoin = 'miter';
      c.beginPath(); c.moveTo(x0, y + lw / 2); c.lineTo(x1, y + lw / 2); c.moveTo(x0, y + h - lw / 2); c.lineTo(x1, y + h - lw / 2);
      for (let x = x0 + st / 2; x - st / 2 < x1; x += st) { c.moveTo(x + r * 0.7, cy0); c.lineTo(x + st / 2, y + lw); c.lineTo(x + st - r * 0.7, cy0); c.moveTo(x + r * 0.7, cy0); c.lineTo(x + st / 2, y + h - lw); c.lineTo(x + st - r * 0.7, cy0); }
      c.stroke();
      for (let x = x0 + st / 2; x - r < x1; x += st) yildiz(x, cy0, r);
    };
    // tuğla örgü: harç çizgileri, şaşırtmalı derzler, tuğla başına hafif ton farkı (sabit tohum)
    const tugla = (L, T, w, h, tohum) => {
      let t = tohum; const R = () => { t = (t * 16807) % 2147483647; return (t - 1) / 2147483646; };
      const sh = Math.max(3, s * 0.17), bw = Math.max(6, s * 0.42), lw = Math.max(1, s * 0.03);
      for (let y = T, i = 0; y < T + h; y += sh, i++) {
        for (let x = L - (i % 2 ? bw / 2 : 0); x < L + w; x += bw) {
          const v = R(); c.fillStyle = v < 0.5 ? 'rgba(' + F.shade + ',' + (0.05 + v * 0.18).toFixed(3) + ')' : 'rgba(255,236,214,' + ((v - 0.5) * 0.22).toFixed(3) + ')';
          c.fillRect(x, y, bw, sh);
          c.fillStyle = F.harc; c.fillRect(x, y, lw, sh);
        }
        c.fillStyle = F.harc; c.fillRect(L, y, w, lw);
      }
    };
    // testere dişi (dientes de sierra): 45° dizilmiş tuğla uçları, açık yüz + gölgeli yüz
    const testere = (x0, x1, y, h) => {
      const uw = h * 1.1;
      for (let x = x0; x < x1; x += uw) {
        c.fillStyle = gl(0.35); c.beginPath(); c.moveTo(x, y); c.lineTo(x + uw / 2, y + h); c.lineTo(x + uw / 2, y); c.closePath(); c.fill();
        c.fillStyle = gk(0.4); c.beginPath(); c.moveTo(x + uw / 2, y); c.lineTo(x + uw / 2, y + h); c.lineTo(x + uw, y); c.closePath(); c.fill();
      }
    };
    const lt = (k) => mix(base, L0, k), dk = (k) => mix(base, D0, k);
    const gl = (k) => mix(lt(k), '#F2CF72', 0.75 * g), gk = (k) => mix(dk(k), '#8A6414', 0.75 * g), gb = mix(base, '#D4AC45', 0.75 * g);
    const vgrad = (y0, y1, stops) => { const gr = c.createLinearGradient(0, y0, 0, y1); for (const [o, col] of stops) gr.addColorStop(o, col); return gr; };
    const hgrad = (x0, x1, stops) => { const gr = c.createLinearGradient(x0, 0, x1, 0); for (const [o, col] of stops) gr.addColorStop(o, col); return gr; };
    const line = (x0, y0, x1, y1, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
    const px = Math.max(1, s * 0.03);

    // ---- alınlık ----
    const apex = 0.05 * s, eave = 1.25 * s;
    c.fillStyle = vgrad(apex, eave, [[0, lt(0.35)], [1, dk(0.08)]]);
    c.beginPath(); c.moveTo(0, eave); c.lineTo(W / 2, apex); c.lineTo(W, eave); c.closePath(); c.fill();
    // üst eğik korniş: ışık kenarı + altında gölge
    line(0, eave - px, W / 2, apex + px * 0.5, lt(0.7), px * 1.4);
    // timpanon (iç üçgen) + kornişin üzerine düşen iç gölge
    const ti = { l: 0.9 * s, r: W - 0.9 * s, y: 1.15 * s, t: 0.38 * s };
    c.fillStyle = TH.bg;
    c.beginPath(); c.moveTo(ti.l, ti.y); c.lineTo(W / 2, ti.t); c.lineTo(ti.r, ti.y); c.closePath(); c.fill();
    c.save(); c.beginPath(); c.moveTo(ti.l, ti.y); c.lineTo(W / 2, ti.t); c.lineTo(ti.r, ti.y); c.closePath(); c.clip();
    c.fillStyle = vgrad(ti.t, ti.y, [[0, 'rgba(0,0,0,0.45)'], [0.45, 'rgba(0,0,0,0.12)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(ti.l, ti.t, ti.r - ti.l, ti.y - ti.t);
    c.lineJoin = 'round';
    c.strokeStyle = 'rgba(30,18,8,0.55)'; c.lineWidth = s * 0.12;
    c.beginPath(); c.moveTo(ti.l, ti.y); c.lineTo(W / 2, ti.t); c.lineTo(ti.r, ti.y); c.stroke();
    c.restore();
    // timpanon kenar pervazı (ince açık hat)
    c.strokeStyle = lt(0.5); c.lineWidth = px;
    c.beginPath(); c.moveTo(ti.l - px, ti.y + px); c.lineTo(W / 2, ti.t - px * 1.2); c.lineTo(ti.r + px, ti.y + px); c.stroke();

    // ---- saçaklık (korniş + dişler + frizi + arşitrav) ----
    const eY = eave, eH = 0.45 * s;
    c.fillStyle = vgrad(eY, eY + 0.14 * s, [[0, lt(0.55)], [1, base]]); c.fillRect(0, eY, W, 0.14 * s);          // korniş
    c.fillStyle = 'rgba(40,25,10,0.35)'; c.fillRect(0, eY + 0.14 * s, W, px * 1.5);                              // korniş altı gölge
    { // diş sırası
      const dy = eY + 0.14 * s + px * 1.5, dh = 0.1 * s, dw = 0.11 * s, gap = 0.08 * s;
      c.fillStyle = dk(0.25); c.fillRect(0, dy, W, dh);
      c.fillStyle = vgrad(dy, dy + dh, [[0, lt(0.3)], [1, dk(0.05)]]);
      for (let x = gap / 2; x < W; x += dw + gap) c.fillRect(x, dy, dw, dh);
    }
    const fy = eY + 0.27 * s, fh = eH - 0.27 * s;   // arşitrav
    c.fillStyle = vgrad(fy, fy + fh, [[0, base], [0.5, lt(0.15)], [1, dk(0.18)]]); c.fillRect(0, fy, W, fh);
    if (BIZANS) mozaik(0, W, fy + fh * 0.08, fh * 0.84);
    else if (MEANDER) { const yb = TH.band ? 1.62 * s : fy + fh; yazit(0, W, fy + px * 0.5, yb - fy - px * 0.5); }   // v240: yazı altın şeridin üstünde kalır (önce alt yarısı şeridin altındaydı)
    else if (MERCAN) dalga(0, W, fy + fh * 0.14, fh * 0.7);
    else if (NEBATI) basamak(0, W, fy + fh * 0.08, fh * 0.8);
    else if (MUDEJAR) geceme(0, W, fy + fh * 0.06, fh * 0.88);
    else line(0, fy + fh * 0.5, W, fy + fh * 0.5, 'rgba(40,25,10,0.22)', px);
    if (TH.band) { c.fillStyle = vgrad(1.62 * s, 1.68 * s, [[0, mix(TH.band, '#FFF2C0', 0.4)], [1, mix(TH.band, '#3B2C1C', 0.3)]]); c.fillRect(0, 1.62 * s, W, 0.06 * s); }
    c.fillStyle = 'rgba(30,18,8,0.4)'; c.fillRect(0, eY + eH, W, px * 1.2);   // saçaklığın altına düşen gölge

    // alınlık yazısı: timpanonun içine, alt kenardan ve eğik kenarlardan pay bırakarak sığdırılır; oyma etkisi
    {
      const txt = 'L E X   S T A C K', yb = ti.y - 0.13 * s, halfBase = W / 2 - ti.l, mg = 0.12 * s;
      let fs = Math.round(s * 0.56);
      for (; fs > 6; fs--) {
        c.font = 'bold ' + fs + 'px Georgia, serif';
        const capTop = yb - fs * 0.7;   // büyük harf yüksekliği ≈ 0,7 em
        const hw = (capTop - ti.t) / (ti.y - ti.t) * halfBase - mg;   // o yükseklikte üçgenin yarı genişliği
        if (c.measureText(txt).width / 2 <= hw) break;
      }
      c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillText(txt, W / 2 - px, yb - px);
      c.fillStyle = C.gold; c.fillText(txt, W / 2, yb);
      c.save(); c.globalAlpha = 0.45; c.fillStyle = '#FFF1BE'; c.beginPath(); c.rect(0, yb - fs * 0.75, W, fs * 0.25); c.clip(); c.fillText(txt, W / 2, yb); c.restore();
    }

    // ---- sütunlar ----
    for (const cx of [0, W - COLW * s]) {
      const L = cx + 0.15 * s, R = cx + 0.85 * s, top = this.by, bot = this.by + colH;
      const capH = 0.32 * s, baseH = 0.3 * s, sy0 = top + capH, sy1 = bot - baseH;
      // gövde: soldan ışık alan silindir
      c.fillStyle = hgrad(L, R, [[0, dk(0.35)], [0.22, lt(0.35)], [0.42, lt(0.15)], [0.75, dk(0.12)], [1, dk(0.45)]]);
      c.fillRect(L, sy0, R - L, sy1 - sy0);
      if (BIZANS) { // tek parça yeşil Tesalya mermeri gövde, cilalı: dar parlak çizgi + silindir gölgesi
        c.save(); c.beginPath(); c.rect(L, sy0, R - L, sy1 - sy0); c.clip();
        tesalya(L, sy0, R - L, sy1 - sy0, cx === 0 ? 23 : 61);
        c.fillStyle = hgrad(L, R, [[0, 'rgba(6,18,16,0.55)'], [0.2, 'rgba(255,255,255,0.12)'], [0.29, 'rgba(255,255,255,0.42)'], [0.38, 'rgba(255,255,255,0.06)'], [0.72, 'rgba(6,18,16,0.14)'], [1, 'rgba(6,18,16,0.62)']]);
        c.fillRect(L, sy0, R - L, sy1 - sy0);
        if (g > 0) { c.strokeStyle = 'rgba(226,186,84,' + (0.7 * g).toFixed(3) + ')'; c.lineWidth = px; c.strokeRect(L + px, sy0, R - L - 2 * px, sy1 - sy0); }
        c.restore();
      }
      // oluklar: her oluğun solunda gölge, sağında ışık; kenarlara doğru daralır
      if (NEBATI) { // kayaya oyulmuş gövde: oluk yok, kumtaşı tabakaları, üstüne silindir gölgesi
        c.save(); c.beginPath(); c.rect(L, sy0, R - L, sy1 - sy0); c.clip();
        tabaka(L, sy0, R - L, sy1 - sy0, cx === 0 ? 23 : 61);
        c.fillStyle = hgrad(L, R, [[0, 'rgba(' + F.shade + ',0.38)'], [0.22, 'rgba(255,255,255,0.14)'], [0.45, 'rgba(255,255,255,0)'], [0.78, 'rgba(' + F.shade + ',0.1)'], [1, 'rgba(' + F.shade + ',0.44)']]);
        c.fillRect(L, sy0, R - L, sy1 - sy0);
        c.restore();
      }
      if (MUDEJAR) { // tuğla örgülü gövde; aralıklarla gömme sırlı yıldız panosu; üstüne silindir gölgesi
        c.save(); c.beginPath(); c.rect(L, sy0, R - L, sy1 - sy0); c.clip();
        tugla(L, sy0, R - L, sy1 - sy0, cx === 0 ? 23 : 61);
        const pa = 3.2 * s, pn = Math.max(1, Math.floor((sy1 - sy0) / pa)), pw = (R - L) * 0.78;
        for (let k = 0; k < pn; k++) {
          const py = sy0 + (sy1 - sy0) * (k + 0.5) / pn, pxm = (L + R) / 2;
          c.fillStyle = 'rgba(' + F.shade + ',0.5)'; c.fillRect(pxm - pw / 2, py - pw / 2, pw, pw);
          c.fillStyle = F.dot; c.fillRect(pxm - pw / 2 + px, py - pw / 2 + px, pw - 2 * px, pw - 2 * px);
          yildiz(pxm, py, pw * 0.4);
        }
        c.fillStyle = hgrad(L, R, [[0, 'rgba(' + F.shade + ',0.4)'], [0.22, 'rgba(255,255,255,0.14)'], [0.45, 'rgba(255,255,255,0)'], [0.78, 'rgba(' + F.shade + ',0.1)'], [1, 'rgba(' + F.shade + ',0.46)']]);
        c.fillRect(L, sy0, R - L, sy1 - sy0);
        c.restore();
      }
      const n = BIZANS || NEBATI || MUDEJAR ? 0 : 5;
      const fl = MEANDER ? sy1 - 0.07 * s - 1.4 * s - 0.1 * s - (sy0 + 0.06 * s) : sy1 - sy0 - 0.12 * s;   // MEANDER: oluklar oymalı kasnağın üstünde biter
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n, x = L + u * (R - L), edge = Math.sin(u * Math.PI);
        const fw = Math.max(1, s * 0.055 * edge);
        c.fillStyle = 'rgba(45,30,15,' + (0.32 * edge + 0.1).toFixed(3) + ')'; c.fillRect(x - fw / 2, sy0 + 0.06 * s, fw * 0.6, fl);
        c.fillStyle = 'rgba(255,250,235,' + (0.35 * edge).toFixed(3) + ')'; c.fillRect(x + fw * 0.1, sy0 + 0.06 * s, Math.max(1, fw * 0.4), fl);
        if (g > 0) { c.fillStyle = 'rgba(226,186,84,' + (0.55 * g * edge).toFixed(3) + ')'; c.fillRect(x - fw * 0.2, sy0 + 0.06 * s, Math.max(1, fw * 0.3), fl); }
      }
      if (MEANDER) { // Columna caelata: Artemision'un oymalı alt kasnağı, 3 örtülü figür alçak kabartma
        const bB = sy1 - 0.07 * s, bT = bB - 1.4 * s, bw = R - L, mx = (L + R) / 2;
        c.save(); c.beginPath(); c.rect(L, bT, bw, bB - bT); c.clip();
        c.fillStyle = hgrad(L, R, [[0, dk(0.3)], [0.25, lt(0.1)], [0.5, base], [1, dk(0.35)]]); c.fillRect(L, bT, bw, bB - bT);   // düz kasnak zemini (oluksuz)
        c.fillStyle = 'rgba(' + F.shade + ',0.16)'; c.fillRect(L, bT, bw, bB - bT);   // zemin biraz çukur
        const fw = bw / 3, fh = (bB - bT) * 0.82, fb = bB - (bB - bT) * 0.07;
        for (let k = 0; k < 3; k++) {
          const fx = L + fw * (k + 0.5), hw = fw * 0.42, hr = fh * 0.075, hy = fb - fh + hr, sh = hy + hr * 1.7, wy = fb - fh * 0.45;
          const siluet = (ox, oy) => {
            c.beginPath();
            c.arc(fx + ox, hy + oy, hr, 0, 6.283); c.moveTo(fx + ox - hr * 0.4, hy + hr * 0.8 + oy);
            c.lineTo(fx + ox - hw * 0.62, sh + oy); c.quadraticCurveTo(fx + ox - hw * 0.95, wy + oy, fx + ox - hw, fb + oy);
            c.lineTo(fx + ox + hw, fb + oy); c.quadraticCurveTo(fx + ox + hw * 0.95, wy + oy, fx + ox + hw * 0.62, sh + oy);
            c.lineTo(fx + ox + hr * 0.4, hy + hr * 0.8 + oy); c.closePath();
          };
          c.fillStyle = 'rgba(' + F.shade + ',0.42)'; siluet(px * 1.4, px * 1.2); c.fill();   // sağ-alt gölge: figür zeminden yükselir
          c.fillStyle = hgrad(fx - hw, fx + hw, [[0, lt(0.3)], [0.5, lt(0.12)], [1, base]]); siluet(0, 0); c.fill();
          c.strokeStyle = lt(0.6); c.lineWidth = px; c.beginPath(); c.moveTo(fx - hw * 0.62, sh); c.quadraticCurveTo(fx - hw * 0.95, wy, fx - hw, fb); c.stroke();   // sol kenar ışığı
          // himation: omuzdan çapraz bir kıvrım, kolu göğüste tutan örtü
          const ks = k % 2 ? -1 : 1;
          c.fillStyle = 'rgba(' + F.shade + ',0.26)';
          c.beginPath(); c.moveTo(fx - ks * hw * 0.7, sh + fh * 0.02); c.quadraticCurveTo(fx + ks * hw * 0.2, sh + fh * 0.12, fx + ks * hw * 0.85, wy - fh * 0.04);
          c.lineTo(fx + ks * hw * 0.7, wy + fh * 0.07); c.quadraticCurveTo(fx, sh + fh * 0.2, fx - ks * hw * 0.8, sh + fh * 0.1); c.closePath(); c.fill();
          c.strokeStyle = 'rgba(' + F.shade + ',0.55)'; c.lineWidth = px; c.beginPath(); c.moveTo(fx - ks * hw * 0.7, sh + fh * 0.1); c.quadraticCurveTo(fx, sh + fh * 0.2, fx + ks * hw * 0.7, wy + fh * 0.07); c.stroke();
          for (let j = -1; j <= 1; j++) {   // etek kıvrımları
            const gx = fx + j * hw * 0.5;
            c.strokeStyle = 'rgba(' + F.shade + ',0.32)'; c.lineWidth = px; c.beginPath(); c.moveTo(gx * 0.9 + fx * 0.1, wy + fh * 0.1); c.quadraticCurveTo(gx + hw * 0.05, fb - fh * 0.2, gx * 1.04 - fx * 0.04, fb - px); c.stroke();
            c.strokeStyle = lt(0.5); c.beginPath(); c.moveTo(gx * 0.9 + fx * 0.1 + px * 1.2, wy + fh * 0.1); c.quadraticCurveTo(gx + hw * 0.05 + px * 1.2, fb - fh * 0.2, gx * 1.04 - fx * 0.04 + px * 1.2, fb - px); c.stroke();
          }
          c.fillStyle = 'rgba(' + F.shade + ',0.22)'; c.beginPath(); c.arc(fx + hr * 0.45, hy + hr * 0.15, hr * 0.62, -1.2, 2.2); c.fill();   // baş gölgesi
        }
        // silindir gölgesi: oymalı kasnak yuvarlak okunur
        c.fillStyle = hgrad(L, R, [[0, 'rgba(' + F.shade + ',0.5)'], [0.22, 'rgba(255,255,255,0.14)'], [0.42, 'rgba(255,255,255,0)'], [0.75, 'rgba(' + F.shade + ',0.16)'], [1, 'rgba(' + F.shade + ',0.55)']]);
        c.fillRect(L, bT, bw, bB - bT);
        c.restore();
        // astragal: alt ve üst pervaz (boncuk dizisi)
        for (const yy of [bT - 0.07 * s, bB]) {
          c.fillStyle = hgrad(L, R, [[0, dk(0.35)], [0.25, lt(0.4)], [0.6, base], [1, dk(0.45)]]); c.fillRect(L - 0.015 * s, yy, bw + 0.03 * s, 0.07 * s);
          c.fillStyle = 'rgba(' + F.shade + ',0.45)'; for (let q = 0; q < 6; q++) { c.beginPath(); c.arc(L + bw * (q + 0.5) / 6, yy + 0.035 * s, 0.014 * s, 0, 6.283); c.fill(); }
          c.fillStyle = 'rgba(30,18,8,0.4)'; c.fillRect(L - 0.015 * s, yy + 0.07 * s, bw + 0.03 * s, px);
        }
      }
      if (MERCAN) { // sütunun dibinden yukarı tırmanan mercan dalları (iki öbek: dipte büyük, ortada küçük), hafif gölgeli
        const ko = (L + R) / 2, kal = Math.max(1.4, s * 0.09);
        c.save(); c.beginPath(); c.rect(L, sy0, R - L, sy1 - sy0); c.clip(); c.lineCap = 'round';
        for (const [y, b, k, td] of [[sy1, 0.64 * s, 1, cx === 0 ? 17 : 29], [sy0 + (sy1 - sy0) * 0.5, 0.46 * s, 0.75, cx === 0 ? 41 : 53]]) {
          c.strokeStyle = 'rgba(' + F.shade + ',0.4)'; c.fillStyle = c.strokeStyle; mercanDal(ko + px * 1.5, y + px, b, 0, kal * k, td);
          c.strokeStyle = mix(F.dot, '#E0B040', 0.5 * m); c.fillStyle = c.strokeStyle; mercanDal(ko, y, b, 0, kal * k, td);
        }
        c.restore();
      }
      // olukların yuvarlak uçları için hafif gölge bandı
      c.fillStyle = vgrad(sy0, sy0 + 0.25 * s, [[0, 'rgba(30,18,8,0.35)'], [1, 'rgba(30,18,8,0)']]); c.fillRect(L, sy0, R - L, 0.25 * s);
      // başlık: boyun halkası + yuvarlak ekinus + abakus levhası
      const ax = cx + 0.03 * s, aw = 0.94 * s;
      c.fillStyle = hgrad(L, R, [[0, gk(0.3)], [0.25, gl(0.4)], [1, gk(0.35)]]); c.fillRect(L - 0.02 * s, sy0 - 0.06 * s, R - L + 0.04 * s, 0.06 * s);   // halka
      c.fillStyle = hgrad(ax + 0.05 * s, ax + aw - 0.05 * s, [[0, gk(0.25)], [0.3, gl(0.45)], [1, gk(0.35)]]);
      c.beginPath(); c.moveTo(L - 0.02 * s, sy0 - 0.06 * s); c.quadraticCurveTo(ax + 0.02 * s, top + 0.2 * s, ax + 0.06 * s, top + 0.13 * s);
      c.lineTo(ax + aw - 0.06 * s, top + 0.13 * s); c.quadraticCurveTo(ax + aw - 0.02 * s, top + 0.2 * s, R + 0.02 * s, sy0 - 0.06 * s); c.closePath(); c.fill();
      c.fillStyle = vgrad(top, top + 0.13 * s, [[0, gl(0.55)], [1, gk(0.1)]]); c.fillRect(ax, top, aw, 0.13 * s);   // abakus
      if (MEANDER) { // İon başlık: iki yanda sarmal (volüt), ekinusun üstünde
        const vr = 0.13 * s, vy = top + 0.2 * s;
        for (const [vx, yon] of [[ax + vr * 0.75, -1], [ax + aw - vr * 0.75, 1]]) {
          c.fillStyle = gl(0.35); c.beginPath(); c.arc(vx, vy, vr, 0, Math.PI * 2); c.fill();
          c.strokeStyle = mix(mot, D0, 0.25); c.lineWidth = Math.max(1, s * 0.022); c.beginPath();
          for (let k = 0; k <= 36; k++) { const a = k / 36 * Math.PI * 4.2 * yon, r = vr * (0.92 - k / 36 * 0.8); const X = vx + Math.cos(a - Math.PI / 2) * r, Y = vy + Math.sin(a - Math.PI / 2) * r; k ? c.lineTo(X, Y) : c.moveTo(X, Y); }
          c.stroke();
          c.fillStyle = mot; c.beginPath(); c.arc(vx, vy, vr * 0.16, 0, Math.PI * 2); c.fill();
        }
      }
      if (BIZANS) { // sepet başlık: matkapla delinmiş dantel örgü (koyu oyuklar arasında mermer yapraklar), iki köşede küçük volüt
        const y0 = top + 0.13 * s, y1 = sy0 - 0.06 * s, sat = 3, hh = (y1 - y0) / sat;
        for (let r = 0; r < sat; r++) {
          const u = (r + 0.5) / sat, yy = y0 + hh * (r + 0.5), yar = (0.44 - 0.1 * u) * s, k = 6 - (r % 2), dx = yar * 2 / k;
          for (let i = 0; i < k; i++) { c.fillStyle = 'rgba(' + F.shade + ',0.72)'; c.beginPath(); c.ellipse(ax + aw / 2 - yar + dx * (i + 0.5), yy, dx * 0.27, hh * 0.36, 0, 0, 6.283); c.fill(); }
        }
        for (const vx of [ax + 0.07 * s, ax + aw - 0.07 * s]) {
          c.fillStyle = gl(0.5); c.beginPath(); c.arc(vx, y0 + 0.05 * s, 0.065 * s, 0, 6.283); c.fill();
          c.fillStyle = mot; c.beginPath(); c.arc(vx, y0 + 0.05 * s, 0.026 * s, 0, 6.283); c.fill();
        }
      }
      if (MERCAN) kabuk(ax + aw / 2, top + 0.24 * s, 0.2 * s);   // başlıkta tarak kabuğu
      if (MUDEJAR) testere(ax, ax + aw, top + 0.13 * s, 0.1 * s);   // abakusun altında testere dişi tuğla sırası
      if (NEBATI) { // Nebati boynuzlu başlık: abakusun iki köşesinden dışa ve yukarı kıvrılan sade boynuzlar
        const hy = top + 0.13 * s, hl = 0.17 * s;
        for (const [x0, yon] of [[ax + 0.04 * s, -1], [ax + aw - 0.04 * s, 1]]) {
          c.fillStyle = gl(0.4); c.strokeStyle = mix(mot, D0, 0.35); c.lineWidth = Math.max(1, s * 0.02);
          c.beginPath(); c.moveTo(x0, hy + 0.08 * s); c.quadraticCurveTo(x0 + yon * hl * 0.9, hy + 0.07 * s, x0 + yon * hl, hy - 0.11 * s);
          c.quadraticCurveTo(x0 + yon * hl * 0.25, hy - 0.01 * s, x0 - yon * 0.05 * s, hy + 0.02 * s); c.closePath(); c.fill(); c.stroke();
        }
      }
      c.fillStyle = 'rgba(30,18,8,0.4)'; c.fillRect(ax, top + 0.13 * s, aw, px);
      if (TH.band) { c.fillStyle = TH.band; c.fillRect(ax, top + 0.13 * s - px * 1.5, aw, px * 1.5); }
      // kaide: iki yuvarlak halka (torus) + plint
      const torus = (y, h, x0, x1) => { c.fillStyle = vgrad(y, y + h, [[0, gl(0.5)], [0.45, gb], [1, gk(0.35)]]); c.fillRect(x0, y, x1 - x0, h); c.fillStyle = hgrad(x0, x1, [[0, 'rgba(30,18,8,0.35)'], [0.25, 'rgba(255,255,255,0.12)'], [0.75, 'rgba(0,0,0,0)'], [1, 'rgba(30,18,8,0.4)']]); c.fillRect(x0, y, x1 - x0, h); };
      torus(sy1, 0.08 * s, L - 0.03 * s, R + 0.03 * s);
      c.fillStyle = gk(0.3); c.fillRect(L, sy1 + 0.08 * s, R - L, 0.03 * s);   // skotia
      torus(sy1 + 0.11 * s, 0.1 * s, L - 0.07 * s, R + 0.07 * s);
      c.fillStyle = vgrad(bot - 0.09 * s, bot, [[0, gl(0.3)], [1, gk(0.2)]]); c.fillRect(cx + 0.05 * s, bot - 0.09 * s, 0.9 * s, 0.09 * s);   // plint
      if (TH.band) { c.fillStyle = TH.band; c.fillRect(cx + 0.05 * s, bot - 0.09 * s, 0.9 * s, px * 1.5); }
    }

    // ---- basamaklı kaide (stilobat) ----
    const ky = this.by + colH, kh = BOTTOM * s;
    c.fillStyle = vgrad(ky, ky + kh * 0.45, [[0, lt(0.5)], [0.25, base], [1, dk(0.2)]]); c.fillRect(0, ky, W, kh * 0.45);
    c.fillStyle = 'rgba(30,18,8,0.45)'; c.fillRect(0, ky + kh * 0.45, W, px);
    c.fillStyle = vgrad(ky + kh * 0.45, ky + kh, [[0, lt(0.25)], [0.2, dk(0.05)], [1, dk(0.4)]]); c.fillRect(0, ky + kh * 0.45 + px, W, kh * 0.55 - px);
    // taş derzleri
    c.strokeStyle = 'rgba(40,25,10,0.25)'; c.lineWidth = px;
    for (let x = s * 1.5, i = 0; x < W; x += s * 1.8, i++) { line(x, ky + 0.05 * s, x, ky + kh * 0.45, 'rgba(40,25,10,0.22)', px); line(x + s * 0.9, ky + kh * 0.45 + px, x + s * 0.9, ky + kh, 'rgba(40,25,10,0.22)', px); }
    if (MERCAN) dalga(0, W, ky + kh * 0.45 * 0.16, kh * 0.45 * 0.66);   // stilobat üst basamağında dalga
    if (MEANDER) meander(0, W, ky + kh * 0.45 * 0.2, kh * 0.45 * 0.6);   // stilobat üst basamağında meander
    if (NEBATI) basamak(0, W, ky + kh * 0.45 * 0.12, kh * 0.45 * 0.72);   // stilobat üst basamağında basamaklı mazgal
    if (MUDEJAR) geceme(0, W, ky + kh * 0.45 * 0.1, kh * 0.45 * 0.8);   // stilobat üst basamağında yıldız geçme
    if (BIZANS) omphalion(0, W, ky + kh * 0.45 * 0.12, kh * 0.45 * 0.76);   // stilobat üst basamağında porfir/yeşil yuvarlak kakmalar
    c.fillStyle = C.goldD; c.fillRect(this.bx, this.by - 0.05 * s, COLS * s, 0.05 * s);
  }

  // sütunların ve saçaklığın tahtaya düşen yumuşak gölgesi (arka plandan sonra, ızgaradan önce)
  drawFrameShade(c, s) {
    const bw = COLS * s, bh = ROWS * s, d = 0.45 * s;
    let gr = c.createLinearGradient(this.bx, 0, this.bx + d, 0); gr.addColorStop(0, 'rgba(20,12,4,0.38)'); gr.addColorStop(1, 'rgba(20,12,4,0)');
    c.fillStyle = gr; c.fillRect(this.bx, this.by, d, bh);
    gr = c.createLinearGradient(this.bx + bw, 0, this.bx + bw - d * 0.6, 0); gr.addColorStop(0, 'rgba(20,12,4,0.28)'); gr.addColorStop(1, 'rgba(20,12,4,0)');
    c.fillStyle = gr; c.fillRect(this.bx + bw - d * 0.6, this.by, d * 0.6, bh);
    gr = c.createLinearGradient(0, this.by, 0, this.by + d); gr.addColorStop(0, 'rgba(20,12,4,0.4)'); gr.addColorStop(1, 'rgba(20,12,4,0)');
    c.fillStyle = gr; c.fillRect(this.bx, this.by, bw, d);
  }

  drawPreview(cv, piece, emptyIcon) {
    const c = cv.getContext('2d');
    c.clearRect(0, 0, cv.width, cv.height);
    if (!piece) { if (emptyIcon) this.drawHoldIcon(c, cv.width, cv.height); return; }
    const sz = sizeOf(piece.type, 0);
    const s = Math.max(2, Math.floor(Math.min(cv.width / sz.w, cv.height / sz.h, cv.width / 3.4) * (piece.golden ? 0.8 : 0.94)));
    const img = getSprite(piece.type, 0, piece.golden, s);
    const ox = Math.round((cv.width - sz.w * s) / 2), oy = Math.round((cv.height - sz.h * s) / 2);
    if (piece.golden) goldFx(c, img, ox, oy, cellsOf(piece.type, 0), s, performance.now() / 1000, 0.3);
    else c.drawImage(img, ox, oy);
  }
}
