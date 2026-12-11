// Lex Stack - çizim
import { COLS, ROWS } from './board.js';
import { THEME as TH, levelFade, ZEMIN } from './theme.js';
import { getSprite, activeSprite, getMarbleSprite, getPlainMarble, MERMER, hasCell, sizeOf, cellsOf, COLORS as C } from './pieces.js';
import { makeBackdrop } from './roma.js';
import * as sahne from './sahne.js';
import { drawBurst, BURST_MS, shakeX, drawCalm } from './fx.js';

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
const PERSIST = 0.55;       // renkli sürümün kalıcı opaklığı (açığa çıkan bölgede)
const FEATHER = 1.2;       // kalıcı bölgenin üst kenar yumuşatması (hücre)
const SWEEP_MS = 900, SHIM_MS = 700, BAND_FEATHER = 1.5;
// Oynanabilirlik katmanı: renkli sürüm alt satırlarda karartılır (yığın bölgesi); parçaların etrafında yumuşak koyu hale + gölge
const VEIL = ['rgb(8,22,52)', 'rgb(4,28,38)', 'rgb(52,16,8)', 'rgb(4,8,34)'], VEIL_A = 0.4, VEIL_FROM = 0.3;
const HALO_A = 0.5, HALO_FLASH = 0.35;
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

// Altın parça: sprite çevresinde nabızlı ışıltı + hücre maskesine kırpılmış çapraz parıltı süpürmesi
export function goldFx(c, sprite, ox, oy, cells, s, t, blur) {
  const reduced = REDUCED.matches;
  const pulse = reduced ? 0.85 : 0.8 + 0.2 * Math.sin((t * Math.PI * 2) / 1.2);
  c.save();
  c.shadowColor = 'rgba(255,215,110,' + (0.75 * pulse).toFixed(3) + ')';
  c.shadowBlur = blur * s;
  c.drawImage(sprite, ox, oy);
  c.restore();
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
// sahne, izgara, golge, parca (parça gölge/parlaması), silme (kırıntı/imza/parlama/sarsıntı), cerceve, zemin ve hud (CSS), opak (saydam olmayan tuval)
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
    sahne.want(0);
    this.prog = {}; this.progT = {}; this.flashes = []; this.lastT = 0;   // Roma'yı yeniden inşa: seviye başına gösterilen/hedef ilerleme (0..8 satır)
  }

  // Seviye içi ilerleme (0..8 satır): renkli sürüm aşağıdan yukarı açılır
  setProgress(lv, n, instant) {
    this.progT[lv] = Math.max(0, Math.min(8, n));
    if (instant || REDUCED.matches || this.prog[lv] === undefined) this.prog[lv] = this.progT[lv];
  }
  // Satır silme: temizlenen satır bandında altın ışık süpürmesi (row0..row1 dahil, tahta satır indeksi)
  flashRows(row0, row1) {
    if (REDUCED.matches) return;
    // Kullanıcı isteği: ışık bütün tahtadan geçer, yapı tümüyle renkli görünür (silinen satır sayısı kadar biraz daha uzun)
    const n = Math.abs(row1 - row0) + 1;
    this.flashes.push({ lv: levelFade().b, y0: 0, y1: ROWS - 1, fe: 0, dur: SWEEP_MS + 120 * Math.min(3, n - 1), t0: performance.now(), amp: 1.0 });
    if (this.flashes.length > 6) this.flashes.shift();
  }
  // Seviye tamamlanınca kısa tüm-sahne parıltısı
  shimmer() {
    if (REDUCED.matches) return;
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

  _canvases(bw, bh) {
    if (!this.mask || this.mask.width !== bw || this.mask.height !== bh) {
      const mk = () => { const cv = document.createElement('canvas'); cv.width = bw; cv.height = bh; return cv; };
      this.mask = mk(); this.band = mk(); this.mctx = this.mask.getContext('2d'); this.bctx = this.band.getContext('2d'); this.comp = {};
    }
  }
  // Bir seviyenin arka planı: sönük sürüm + aşağıdan yukarı açılan / ışık süpürmesiyle açılan renkli sürüm
  paintLevel(c, lv, alpha, now) {
    const s = this.s, bw = COLS * s, bh = ROWS * s;
    // Boyalı sahne (img/sahne): hazırsa kullanılır, yüklenirken yalnız zemin rengi; görsel yüklenemezse eski çizim (yedek)
    const ss = sahne.status(lv);
    if (ss === 'load') return;
    // gün ışığı aşaması (I sabah / II öğle / III ikindi): mekândaki ilerlemeden; değişince eski ve yeni dereceler çapraz solar
    const pr = this.progT[lv] || 0, stg = pr < 3 ? 0 : pr < 6 ? 1 : 2;
    const td = this.tod || (this.tod = {});
    let T = td[lv];
    if (!T) T = td[lv] = { cur: stg, from: stg, t0: -1e9 };
    else if (T.cur !== stg) { T.from = T.cur; T.cur = stg; T.t0 = REDUCED.matches ? -1e9 : now; }
    const tk = Math.min(1, Math.max(0, (now - T.t0) / TOD_MS)), fading = tk < 1 && T.from !== T.cur;
    let sv = ss === 'ok' ? sahne.variants(lv, bw, bh, T.cur, fading ? [T.from] : null) : null;
    if (sv && fading) {
      const ov = sahne.variants(lv, bw, bh, T.from, [T.cur]), e = smooth(tk);
      if (ov) {
        const sc = this.todC || (this.todC = {});
        if (!sc.m || sc.m.width !== bw || sc.m.height !== bh) { const mk = () => Object.assign(document.createElement('canvas'), { width: bw, height: bh }); sc.m = mk(); sc.c = mk(); }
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
      c.globalAlpha = alpha; c.fillStyle = 'rgb(' + [0, 1, 2].map((i) => Math.round(A[i] + (B[i] - A[i]) * e)).join(',') + ')'; c.fillRect(this.bx, this.by, bw, bh);
    }
    c.globalAlpha = alpha * str; c.drawImage(mut, this.bx, this.by); c.globalAlpha = 1;
    // Kullanıcı kararı: arka plan adım adım açılmaz; yalnız satır silinince anlık parlama (p = 0)
    const p = 0, fl = this.flashes.filter((f) => f.lv === lv);
    if (p <= 0.002 && !fl.length) return;
    this._canvases(bw, bh);
    const key = bw + 'x' + bh + '|' + p.toFixed(4);
    let ent = this.comp[lv];
    if (!ent) ent = this.comp[lv] = { cv: Object.assign(document.createElement('canvas'), { width: bw, height: bh }), key: '' };
    const streaks = [];
    if (fl.length || ent.key !== key) {
      const col = sv ? sv.col : (this.bdrop[lv + 'c'] || (this.bdrop[lv + 'c'] = makeBackdrop(lv, bw, bh, true)));
      const m = this.mctx; m.globalCompositeOperation = 'source-over'; m.globalAlpha = 1; m.clearRect(0, 0, bw, bh);
      if (p > 0.002) {   // kalıcı bölge: alt p kadarı, yumuşak üst kenar
        const yTop = bh * (1 - p), fh = FEATHER * s, g = m.createLinearGradient(0, yTop - fh / 2, 0, yTop + fh / 2);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + PERSIST + ')');
        m.fillStyle = g; m.fillRect(0, Math.max(0, yTop - fh / 2), bw, bh);
      }
      m.globalCompositeOperation = 'lighter';
      const t = this.bctx;
      for (const f of fl) {
        const k = (now - f.t0) / f.dur; if (k < 0 || k >= 1) continue;
        const fe = f.fe * s, y0 = f.y0 * s - fe, y1 = (f.y1 + 1) * s + fe, hf = 1.6 * s; const tt = now - f.t0, sweepK = f.shim ? k : Math.min(1, tt / 420), front = easeOut(sweepK) * (bw + hf * 1.5);
        // tam renk: ~120ms yumuşak giriş, ~350ms tam opak bekleme, sonra yumuşak çıkış
        const env = flashEnv({ ...f, amp: 1 }, now);
        const shape = () => {   // dikey bant (yumuşak üst/alt)
          t.globalCompositeOperation = 'source-over'; t.globalAlpha = 1; t.clearRect(0, 0, bw, bh);
          if (fe > 0) { const g = t.createLinearGradient(0, y0, 0, y1), q = fe / (y1 - y0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(q, '#000'); g.addColorStop(1 - q, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); t.fillStyle = g; } else t.fillStyle = '#000';
          t.fillRect(0, y0, bw, y1 - y0);
          t.globalCompositeOperation = 'destination-in';
        };
        shape();   // 0..front arası açığa çıkar (ön kenar yumuşak)
        { const g = t.createLinearGradient(front - hf, 0, front, 0); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); t.fillStyle = g; t.fillRect(0, 0, bw, bh); }
        m.globalAlpha = f.amp * env; m.drawImage(this.band, 0, 0);
        streaks.push([f, k, front, hf, shape]);
      }
      m.globalAlpha = 1; m.globalCompositeOperation = 'source-over';
      const cc = ent.cv.getContext('2d');
      cc.globalCompositeOperation = 'source-over'; cc.clearRect(0, 0, bw, bh); cc.drawImage(col, 0, 0);
      cc.globalCompositeOperation = 'destination-in'; cc.drawImage(this.mask, 0, 0);
      { // alt satırlarda koyu örtü: yığın bölgesinde renkli freskonun parlaklığı/doygunluğu düşer (üst kısım tam renkli kalır)
        cc.globalCompositeOperation = 'source-atop';
        const vg = cc.createLinearGradient(0, bh * VEIL_FROM, 0, bh), vc = VEIL[lv] || VEIL[0];
        vg.addColorStop(0, vc.replace('rgb', 'rgba').replace(')', ',0)')); vg.addColorStop(1, vc.replace('rgb', 'rgba').replace(')', ',' + VEIL_A + ')'));
        cc.fillStyle = vg; cc.fillRect(0, 0, bw, bh);
      }
      cc.globalCompositeOperation = 'source-over';
      ent.key = fl.length ? '' : key;
    }
    c.globalAlpha = alpha; c.drawImage(ent.cv, this.bx, this.by);
    // altın ışık şeridi (ön kenarda) ve seviye parıltısında hafif altın örtü
    if (streaks.length) {
      const t = this.bctx;
      for (const [f, k, front, hf, shape] of streaks) {
        shape();
        const g = t.createLinearGradient(front - 0.7 * s, 0, front + 0.25 * s, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.8, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); t.fillStyle = g; t.fillRect(0, 0, bw, bh);
        t.globalCompositeOperation = 'source-in'; t.fillStyle = 'rgb(255,214,108)'; t.fillRect(0, 0, bw, bh);
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = alpha * 0.4; c.drawImage(this.band, this.bx, this.by); c.globalCompositeOperation = 'source-over';
        if (f.shim) { c.globalAlpha = alpha * 0.14 * Math.sin(Math.PI * k); c.fillStyle = '#FFE6A0'; c.fillRect(this.bx, this.by, bw, bh); }
      }
    }
    c.globalAlpha = 1;
  }

  // Kilitli hücrelerin silüetinden halo + gölge katmanları (tahta değişince bir kez kurulur)
  _shadowLayers(board, s) {
    let h = s | 0, n = 0;
    for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) { const cl = board.grid[r][q]; if (cl) { n++; h = (Math.imul(h, 31) + cl.id * 7 + q * 3 + r * 5 + cl.lx * 11 + cl.ly * 13 + (cl.type.charCodeAt(0) | 0)) | 0; } }
    const bw = COLS * s, bh = ROWS * s;
    if (!n) { if (this._seen) this._seen.clear(); return null; }
    let L = this._sh;
    if (L && L.h === h && L.bw === bw) return L;
    if (!L || L.bw !== bw || L.bh !== bh) {
      const mk = () => Object.assign(document.createElement('canvas'), { width: bw, height: bh });
      L = this._sh = { halo: mk(), drop: mk(), bw, bh, h: 0 };
    }
    L.h = h;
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
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    const aw = wCss * this.dpr, ah = hCss * this.dpr;
    this.s = Math.max(8, Math.floor(Math.min(aw / (COLS + 2 * COLW), ah / (ROWS + TOP + BOTTOM))));
    this.cv.width = Math.round(this.s * (COLS + 2 * COLW));
    this.cv.height = Math.round(this.s * (ROWS + TOP + BOTTOM));
    this.cv.style.width = this.cv.width / this.dpr + 'px';
    this.cv.style.height = this.cv.height / this.dpr + 'px';
    this.bx = this.s * COLW; this.by = this.s * TOP;
    this.bdrop = {}; this.comp = {}; this.mask = null;   // arka plan önbelleği (seviye başına), boyut değişince yeniden kurulur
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
    if (REDUCED.matches) return true;   // görüntü sarsılmaz, ses yine çalar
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
  get cellCss() { return this.s / this.dpr; }
  // v99: satır y'sinin (ya da tahtanın üstünün) tuval içindeki CSS konumu (Hüküm yazısını yerleştirmek için)
  rowCss(y) { return (this.by + (y + 0.5) * this.s) / this.dpr; }

  draw(g) {
    const c = this.ctx, s = this.s, W = this.cv.width, H = this.cv.height;
    if (ZEMIN && !this.opak) c.clearRect(0, 0, W, H); else { c.fillStyle = TH.bg; c.fillRect(0, 0, W, H); }
    const K = KAPAT, kSil = K.has('silme');
    if (kSil) { this.flashes.length = 0; this.shk = 0; }
    const nowT = performance.now(), sx = !kSil && g.bursts && g.bursts.length ? shakeX(g.bursts, nowT, s) : 0;
    let sy = 0; if (this.shk) { const u = (nowT - this.shk) / this.shkD; if (u >= 1 || REDUCED.matches) this.shk = 0; else sy = Math.sin(u * Math.PI * 3) * (1 - u) * 0.09 * s * this.shkA; }
    c.save(); if (sx || sy) c.translate(sx, sy);
    if (!K.has('cerceve')) this.drawFrame(c, s, W, H);
    // Roma mekân arka planı (ızgaranın arkasında; seviye geçişinde çapraz solma; renkli sürüm ilerlemeye göre açılır)
    {
      const f = levelFade(), bw = COLS * s, bh = ROWS * s, dt = this.lastT ? Math.min(100, nowT - this.lastT) : 0; this.lastT = nowT;
      for (const k in this.progT) {   // gösterilen ilerleme hedefe yumuşakça yaklaşır
        const d = this.progT[k] - (this.prog[k] || 0);
        this.prog[k] = Math.abs(d) < 0.004 ? this.progT[k] : (this.prog[k] || 0) + d * (1 - Math.exp(-dt / 260));
      }
      for (let i = this.flashes.length - 1; i >= 0; i--) if (nowT - this.flashes[i].t0 >= this.flashes[i].dur) this.flashes.splice(i, 1);
      if (this._wl !== f.b) { this._wl = f.b; sahne.want(f.b, [f.a]); }
      c.save(); c.beginPath(); c.rect(this.bx, this.by, bw, bh); c.clip();
      if (!K.has('sahne')) {
        if (f.e < 1 && f.a !== f.b) this.paintLevel(c, f.a, 1 - f.e, nowT);
        this.paintLevel(c, f.b, f.a !== f.b ? f.e : 1, nowT);
      }
      c.restore();
      // yığının etrafında yumuşak koyu hale (satır silme ışığında biraz güçlenir) + sıkı gölge: siluetler her zeminde okunur
      let fe = 0; for (const fl of this.flashes) fe = Math.max(fe, flashEnv(fl, nowT));
      const kG = K.has('golge'), sh = kG ? null : this._shadowLayers(g.board, s);
      if (!kG) this.drawFrameShade(c, s);
      if (sh) { c.globalAlpha = Math.min(1, HALO_A + HALO_FLASH * fe); c.drawImage(sh.halo, this.bx, this.by); c.globalAlpha = 1; c.drawImage(sh.drop, this.bx, this.by); }
    }
    // ızgara
    // iki tonlu çizgi: koyu çizgi + yanında ince açık çizgi + tema rengi; hem açık hem koyu fresko üzerinde görünür
    if (!K.has('izgara')) for (const [col, off] of [[TH.grid, 0.5], ['rgba(255,255,255,0.14)', 0.5], ['rgba(6,12,38,0.30)', 1.5]]) {
      c.strokeStyle = col; c.lineWidth = 1; c.beginPath();
      for (let x = 0; x <= COLS; x++) { c.moveTo(this.bx + x * s + off, this.by); c.lineTo(this.bx + x * s + off, this.by + ROWS * s); }
      for (let y = 0; y <= ROWS; y++) { c.moveTo(this.bx, this.by + y * s + off); c.lineTo(this.bx + COLS * s, this.by + y * s + off); }
      c.stroke();
    }
    // kilitli hücreler
    for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) {
      const cell = g.board.grid[r][q];
      if (cell) this.drawCell(c, g.board, cell, q, r);
    }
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
      if (K.has('parca')) c.drawImage(as.ring, dx - as.pad, dy - as.pad); else {
      c.save(); c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = s * 0.2; c.shadowOffsetY = s * 0.06; c.drawImage(as.ring, dx - as.pad, dy - as.pad); c.restore();   // bronz dis hat + koyu gölge
      c.save(); c.shadowColor = 'rgba(255,196,80,' + (0.35 + 0.3 * pls).toFixed(2) + ')'; c.shadowBlur = s * 0.16; c.drawImage(as.ring, dx - as.pad, dy - as.pad); c.restore();   // soluk nabiz parlamasi
      }
      if (p.golden) goldFx(c, sp, dx, dy, cs, s, performance.now() / 1000, 0.35);
      else c.drawImage(as.body, dx, dy);
      c.restore();
    }
    this.drawTrail(c, s, nowT);
    // altın parça etkisini gösterince: kilit hücrelerinde kısa altın sönme
    this.flashAge = g.flash ? performance.now() - g.flash.t0 : Infinity;
    this.flashId = g.flash ? g.flash.id : 0;
    if (g.bursts && g.bursts.length && !kSil) this.drawBursts(c, g.bursts);
    // Terazi: yavaşlama süresince sakin ışıma; bitince 0.5 sn'de söner
    const dtc = this.calmT ? Math.min(100, nowT - this.calmT) : 0; this.calmT = nowT;
    this.calm = Math.max(0, Math.min(1, this.calm + (g.slow ? dtc : -dtc) / 500));
    drawCalm(c, { bx: this.bx, by: this.by, cols: COLS, rows: ROWS, s }, this.calm, nowT / 1000);
    c.restore();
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
  drawGhost(c, p, gy, s) {
    const cells = cellsOf(p.type, p.rot), has = new Set(cells.map((q) => q[0] + ',' + q[1]));
    const ox = this.bx + p.x * s, oy = this.by + gy * s, rgb = this.ghostColor(p.type);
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
      if (b.cells && !REDUCED.matches) this.drawDebris(c, b, age);
      drawBurst(c, b, geo, age);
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
        const pcs = kind === 'kilic' ? [[0, 0, 1, 0.5], [0, 0.5, 1, 0.5]] : [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]];
        for (const [u, v, w, h] of pcs) {
          let vx, vy, vr;
          if (kind === 'kilic') { const up = v === 0; vx = (up ? -1 : 1) * s * (2.2 + R() * 1.2); vy = (up ? -1.4 : 0.6) * s * (1 + R() * 0.5); vr = (up ? -1 : 1) * (0.6 + R() * 0.8); }
          else { vx = s * pow * (dx * 3.2 + (u - 0.25) * 4 + (R() - 0.5) * 2.4); vy = -s * pow * (2.6 + R() * 3.2) * (v ? 0.75 : 1); vr = (R() - 0.5) * 9 * pow; }
          list.push({ cell, x0: this.bx + (x + u) * s, y0: this.by + (y + v) * s, u, v, w, h, vx, vy, vr, d: R() * 0.06 });
        }
      }));
      sh.set(b, list);
    }
    const grav = s * (kind === 'kalem' ? 14 : 30), fade = age < T * 0.45 ? 1 : 1 - (age - T * 0.45) / (T * 0.55);
    c.save(); c.beginPath(); c.rect(this.bx, this.by, COLS * s, ROWS * s); c.clip();
    c.globalAlpha = Math.max(0, fade);
    for (const p of list) {
      const tt = Math.max(0, t - p.d), px = p.x0 + p.vx * tt, py = p.y0 + p.vy * tt + 0.5 * grav * tt * tt;
      const src = this.cellImg(p.cell), sw = p.w * s, shh = p.h * s, k = 1 - 0.25 * Math.min(1, tt * 2.5);
      c.save(); c.translate(px + sw / 2, py + shh / 2); c.rotate(p.vr * tt); c.scale(k, k);
      c.drawImage(src.img, src.sx + p.u * s, src.sy + p.v * s, sw, shh, -sw / 2, -shh / 2, sw, shh);
      c.restore();
    }
    c.restore();
  }
  cellImg(cell) {
    const s = this.s;
    if (cell.type === 'plain') return { img: getPlainMarble(s, cell.id), sx: 0, sy: 0 };
    const img = MERMER ? getMarbleSprite(cell.type, cell.rot, s) : getSprite(cell.type, cell.rot, cell.golden, s);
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
      const k = Math.min(1, (now - t0) / 250), m = getMarbleSprite(cell.type, cell.rot, s);
      if (k < 1 && !REDUCED.matches) {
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
    if (m) { c.fillStyle = 'rgba(250,247,238,0.5)'; strip(t, 1.2); c.fillStyle = '#7A7263'; strip(0, t); }
    else { c.fillStyle = 'rgba(6,8,22,0.85)'; strip(0, t); }
    c.restore();
  }

  // Çerçeve (alınlık + iki sütun + basamaklı kaide): taş hacmi gradyan, gölge ve ışık kenarıyla verilir.
  // Kod çizimi pahalı olduğu için boyuta/temaya göre bir kez ayrı tuvale çizilir, her karede kopyalanır.
  drawFrame(c, s, W, H) {
    // kademe geçişi (yaldız g, metal m) ~1,5 sn'de yumuşakça ilerler
    const ft = this.ftier || (this.ftier = { g: 0, m: 0, tg: 0, tm: 0, t0: 0 }), now = performance.now();
    if (ft.g !== ft.tg || ft.m !== ft.tm) {
      const dt = ft.last ? Math.min(100, now - ft.last) : 16, st = dt / 1500;
      const step = (v, to) => (Math.abs(to - v) <= st ? to : v + Math.sign(to - v) * st);
      ft.g = step(ft.g, ft.tg); ft.m = step(ft.m, ft.tm);
    }
    ft.last = now;
    const key = [s, W, H, TH.f, TH.fD, TH.bg, TH.band, ft.g.toFixed(3), ft.m.toFixed(3)].join('|');
    if (!this._frm || this._frmK !== key) {
      const cv = this._frm || (this._frm = document.createElement('canvas'));
      cv.width = W; cv.height = H; this._frmK = key;
      const g = cv.getContext('2d'); g.clearRect(0, 0, W, H);
      this._paintFrame(g, s, W, H, ft.g, ft.m);
    }
    c.drawImage(this._frm, 0, 0);
    if (ft.glint) this._frameGlint(c, s, W, H, now);
  }

  // Çerçeve kademesi seviyeye göre: 0–3 mermer, 4–7 yaldızlı mermer, 8+ (8 mekân bitti, sonsuz bölüm) bronz-altın
  setFrameTier(level, instant) {
    const ft = this.ftier || (this.ftier = { g: 0, m: 0, tg: 0, tm: 0, t0: 0 });
    const tier = level >= 8 ? 2 : level >= 4 ? 1 : 0;
    const tg = tier ? 1 : 0, tm = tier === 2 ? 1 : 0, up = tier > (ft.tier || 0);
    ft.tier = tier; ft.tg = tg; ft.tm = tm;
    if (instant || REDUCED.matches) { ft.g = tg; ft.m = tm; ft.glint = 0; return; }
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
    const base = mix(mix(TH.f, '#DCCBA8', 0.3), '#9C7742', m);
    const L0 = mix('#FFFBF0', '#FFE3A0', m), D0 = mix('#3B2C1C', '#23150A', m);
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
    line(0, fy + fh * 0.5, W, fy + fh * 0.5, 'rgba(40,25,10,0.22)', px);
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
      // oluklar: her oluğun solunda gölge, sağında ışık; kenarlara doğru daralır
      const n = 5;
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n, x = L + u * (R - L), edge = Math.sin(u * Math.PI);
        const fw = Math.max(1, s * 0.055 * edge);
        c.fillStyle = 'rgba(45,30,15,' + (0.32 * edge + 0.1).toFixed(3) + ')'; c.fillRect(x - fw / 2, sy0 + 0.06 * s, fw * 0.6, sy1 - sy0 - 0.12 * s);
        c.fillStyle = 'rgba(255,250,235,' + (0.35 * edge).toFixed(3) + ')'; c.fillRect(x + fw * 0.1, sy0 + 0.06 * s, Math.max(1, fw * 0.4), sy1 - sy0 - 0.12 * s);
        if (g > 0) { c.fillStyle = 'rgba(226,186,84,' + (0.55 * g * edge).toFixed(3) + ')'; c.fillRect(x - fw * 0.2, sy0 + 0.06 * s, Math.max(1, fw * 0.3), sy1 - sy0 - 0.12 * s); }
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
