// Lex Stack - oyun mantığı
import { Board, COLS, ROWS, nextId } from './board.js';
import { TYPES, WEIGHTS, cellsOf, sizeOf, clearSpriteCache } from './pieces.js';
import { Renderer, oyunKapat } from './render.js';
import { CONCILIUM, status as sahneDurum } from './sahne.js';
import { setLevelColors, tickColors, cssYaz, hedefRenk } from './theme.js';
import { initInput } from './input.js';
import { music } from './music.js';
import { sfx, sfxHazirla, sfxYuklendi } from './sfx.js';
import { haptic, vibSupported } from './haptic.js';
import * as skor from './skor.js';
import { initRehber } from './rehber.js';
import { initLangSw } from './langsw.js';
import { t, onLang, getLang, fmtDate, courtLabel, isDefaultName, roman } from './i18n.js';
import { aslanHukum, aslanSeviye, aslanSoyle, kediSoyle, kediMenu, kediOver, maskotReset } from './maskot.js';
import * as gunluk from './gunluk.js';
import * as lib from './liberti.js';
import * as den from './denarius.js';
import { initMagaza, magazaAc, magazaYenile, deneBitir, reklamSaglayici, reklamYokMetni, vsAc } from './magaza.js';
import { magKart, sonucBlok, azatKart, albumAc, albumYenile, initAlbum, onYukle, atrium } from './album.js';
import './menuyigin.js';
import './menusoz.js';
import './acilis.js';
import './menupisir.js';
import './menusu.js';
import { deneme } from './deneme.js';
import { initAureus } from './aureus.js';

const DEBUG_LV = (() => { try { const v = +new URLSearchParams(location.search).get('seviye'); return v >= 1 && v <= 60 ? v | 0 : 0; } catch (_) { return 0; } })();
// 8 Roma mekânı (court.N.short/full/fact) + sonsuz mod (seviye >= 8): gizli 9. mekân Concilium Deorum (sahne 101), hep orada kalınır, hız artmaya devam eder.
// Her mekân 8 satır; 3 aşama (I: 0-2, II: 3-5, III: 6-7 satır). Yerçekimi: aşama başına açık tablo (ms/satır).
const PLACES = 8, PLACE_ROWS = 8;
// Acemi oyuncular için ilk mekânlar daha yavaş (kullanıcı geri bildirimi: oyun zor)
// v124 (12 Ara, insan benzeri bot ölçümü, kullanıcı: oyun kolay): eski tablo x 0,96^aşama; Forum aynı, Curia 435 → 267, Pantheon sonu 180 → 70 ms
const STAGE_MS = [1000, 902, 811, 725, 654, 587, 524, 470, 422, 377, 336, 300, 267, 238, 212, 187, 167, 147, 129, 115, 102, 89, 79, 70];
// Sonsuzda her aşamada x0,95 (v129, kullanıcı: Concilium'da yapabileceğin bir şey kalmıyordu; v124'te 0,90, v101'de 0,92, önce 0,96); alt sınır 17 ms (≈ her karede bir satır, artık ~Concilium X'da).
let ENDLESS_MUL = 0.95, GRAV_FLOOR = 17, STAGE_K = 1;   // test: __lexstack.zorluk({...})
const levelOf = (r) => Math.floor(r / PLACE_ROWS);
const stageOf = (r) => { const w = r % PLACE_ROWS; return w < 3 ? 0 : w < 6 ? 1 : 2; };
const stageIdx = (r) => levelOf(r) * 3 + stageOf(r);
const baseMs = (r) => { const i = stageIdx(r); return i < STAGE_MS.length ? Math.round(STAGE_MS[i] * Math.pow(STAGE_K, i)) : Math.max(GRAV_FLOOR, Math.round(STAGE_MS[STAGE_MS.length - 1] * Math.pow(STAGE_K, STAGE_MS.length - 1) * Math.pow(ENDLESS_MUL, i - STAGE_MS.length + 1))); };
const REDUCED_MOTION = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const LINE_SCORE = [0, 100, 300, 500, 800, 1200, 1800];
const HIZ_K = 2;   // çabukluk puanı katsayısı
const GOLD_TYPES = ['sutun', 'kanun'];   // yalnız Sütun ve Kanun altın olabilir
const GOLD_CHANCE = 0.4;     // bu iki türden gelen parçanın altın olma şansı
const GOLD_GUARANTEE = 6;    // 6 parçadır altın yoksa sıradaki Sütun/Kanun altın olur
// v124 kilit süresi seviyeye göre kısalır (erken mekânlar dokunmatik için cömert kalır; v101 kararı yalnız ileri mekânlarda değişti):
// Forum–Tabularium 700 ms/15 hak, Curia–Kapitol 600/12, Palatium–Pantheon 500/10, Concilium I–III 400/8, sonrası 300/6
const KILIT = (lv) => (lv <= 3 ? { ms: 700, hak: 15 } : lv <= 5 ? { ms: 600, hak: 12 } : lv <= 7 ? { ms: 500, hak: 10 } : { ms: 400, hak: 8 });   // v129: Concilium IV+ 300/6 kalktı, hep 400/8
let LOCK_FN = KILIT;   // test: __lexstack.zorluk({ kilit })   // yere değdikten sonra kayma/döndürme süresi (ms)
const $ = (id) => document.getElementById(id);

const board = new Board();
const canvas = $('board');
const renderer = new Renderer(canvas);
const prevCvs = [$('next'), $('next2'), $('next3')];
const holdCv = $('hold');
const QUEUE_LEN = 3;

let playMs = 0, sureSn = -1;
const fmtSure = (ms) => { const s = Math.floor(ms / 1000), m = Math.floor(s / 60); return (m < 10 ? '0' : '') + m + ':' + String(s % 60).padStart(2, '0'); };
let state = 'menu'; // menu | play | pause | over
let piece = null, queue = [], held = null, holdUsed = false;
let score = 0, rows = 0, level = 0, best = 0;
let lockMs = 0, resets = 0, lowestY = 0;
let flashInfo = null, pvMs = 0;
const bursts = [];
const burst = (o) => {
  bursts.push({ ...o, t0: performance.now() }); if (bursts.length > 8) bursts.shift();
  // arka plan: temizlenen satırlarda altın ışık süpürmesi (kalem satırı silmez)
  if (o.kind === 'kalem' && !o.clear) return;
  if (o.rows && o.rows.length) renderer.flashRows(Math.min(...o.rows), Math.max(...o.rows));
  else if (o.cols) renderer.flashRows(Math.max(0, o.from | 0), ROWS - 1);
};
// Roma'yı yeniden inşa: görsel seviye (seviye atlama parıltısı sürerken eski seviyede kalır) ve seviye içi ilerleme
let visLevel = 0, levelTimer = 0;
const sc = (l) => (daily ? daily.scene : l >= PLACES ? CONCILIUM : l);   // görsel sahne: Günlük Davada günün mekânı sabit, sonsuzda Concilium, normalde seviye
const scK = (l) => { const s = sc(l); return s >= 100 ? s : s % PLACES; };   // ek sahneler (>= 100) döngüye girmez
const syncProg = (instant) => renderer.setProgress(scK(visLevel), Math.min(8, Math.max(0, rows - visLevel * 8)), instant);
function resetReveal() { clearTimeout(levelTimer); levelTimer = 0; renderer.resetReveal(); visLevel = level; syncProg(true); }
const announced = new WeakSet();
let slowMs = 0, acc = 0, last = 0;

best = skor.enIyi();

// Torba: her torbada her tür bir kez, Kalem (3'lü) iki kez, Kılıç her üçüncü torbada; kıtlık/taşkın olmaz
let bag = [], bagN = 0, sinceGold = 0;
// Rastgelelik kaynağı: normal modda Math.random, Günlük Davada günün tohumuyla mulberry32 (torba sırası + altın kararları)
let rng = Math.random;
let daily = null;   // null = normal mod; Günlük Davada { key, no, seed, scene, done, mag (Liberti: günün kişisi ya da null) }
function nextType() {
  if (!bag.length) {
    bag = TYPES.filter((t) => t !== 'kilic');
    bag.push('kalem');
    if (bagN++ % 3 === 0) bag.push('kilic');
    for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
  }
  return bag.pop();
}
function newPiece() {
  const type = nextType();
  sinceGold++;
  const golden = GOLD_TYPES.includes(type) && (sinceGold >= GOLD_GUARANTEE || rng() < GOLD_CHANCE);
  if (golden) sinceGold = 0;
  return { type, rot: 0, x: 0, y: 0, golden, id: 0 };
}
function announce(p) {
  if (p && p.golden && !announced.has(p)) { announced.add(p); sfx.altin(level); }   // v210: gerçek çan örnekleri (eski music.chime osilatör tonları tiz/mekanikti)
}
function refill() {
  while (queue.length < QUEUE_LEN) queue.push(newPiece());
  queue.forEach(announce);
}
const hasGoldenView = () => queue.some((p) => p.golden) || (held && held.golden);
function drawQueue() {
  prevCvs.forEach((cv, i) => renderer.drawPreview(cv, queue[i]));
  renderer.drawPreview(holdCv, held, true);
  $('holdBox').classList.toggle('used', holdUsed);
  $('holdBox').classList.toggle('empty', !held);
}
// parçayı tepeye yerleştirir; sığmazsa oyun biter
function place(p) {
  piece = p;
  announce(piece);
  piece.id = nextId();
  piece.rot = 0; piece.rx = 0; piece.ry = 0;
  piece.x = Math.floor((COLS - sizeOf(piece.type, 0).w) / 2);
  piece.y = 0;
  acc = 0; lockMs = 0; resets = 0; lowestY = 0;
  drawQueue();
  deneme.spawn(piece);
  if (board.collides(piece)) olum();
}
function spawn() {
  refill();
  holdUsed = false;
  const p = queue.shift();
  refill();
  place(p);
}

const gravityMs = () => {
  let ms = baseMs(rows);
  if (slowMs > 0) ms *= 1.8;
  return ms;
};

let prevStage = 0;
// Yeni mekân: aslan balonunda tam ad + kısa bilgi (3,8 sn, oyunu engellemez)
function placeToast(lv) {
  let head, body;
  if (lv < PLACES) { head = t('court.' + lv + '.full'); body = t('court.' + lv + '.fact'); }
  else if (lv === PLACES) { head = t('court.end.era'); body = t('court.end.line'); }
  else { head = t('court.end.short') + ' ' + roman(lv - PLACES + 1); body = t('court.end.round'); }
  aslanSeviye(head, body);
}
// Aşama atlama: rakam hafifçe büyüyüp altına döner + yumuşak çınlama (büyük geri bildirim yalnız mekân değişiminde)
function stagePop() {
  sfx.stageUp();
  const sp = $('level').querySelector('.stg');
  if (sp && sp.animate && !REDUCED_MOTION) sp.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.75)', color: '#E6C45A', offset: 0.3 }, { transform: 'scale(1)' }], { duration: 700, easing: 'ease-out' });
}
function toast(text, gold) {
  if (state === 'play' && gold) { kediSoyle(text, 4200); return; }
  const el = $('toast');
  el.textContent = text;
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
}
// v99: Hüküm yazısı yalnız 3+ satırda (her silmede değil); silinen satırların hemen üstünde, satırı silen parçanın
// animasyonunu örtmeden; koyu kenarlı net altın. Yığın çok yüksekse parçaların doğduğu üst sıralara çıkmaz.
function flash(text, rows) {
  const el = $('flash');
  el.textContent = text;
  if (rows && rows.length) {
    const y = Math.max(3, Math.min(...rows) - 1.3);
    el.style.top = ($('board').offsetTop + renderer.rowCss(y)) + 'px';
  } else el.style.top = '';
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
}

// v122: çabukluk puanı silinen satırların altında küçük "+n" olarak yükselip söner
function bonusYaz(n, rows) {
  const el = $('bonus'); if (!el) return;
  el.textContent = '+' + gunluk.fmtNum(n, getLang());
  el.style.top = ($('board').offsetTop + renderer.rowCss(Math.min(ROWS - 1.2, Math.max(...rows) + 0.15))) + 'px';
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
}
// Uzun mekân adları (Tabularium II...) kutuya sığmazsa yazı biraz küçülür; tek satırda kalır
function fitLevel() {
  const el = $('level'); if (!el) return;
  el.style.whiteSpace = 'nowrap'; el.style.fontSize = '';
  const box = el.parentElement; if (!box || !box.clientWidth) return;
  let px = parseFloat(getComputedStyle(el).fontSize) || 14, n = 0;
  const room = () => box.clientWidth - parseFloat(getComputedStyle(box).paddingLeft || 0) - parseFloat(getComputedStyle(box).paddingRight || 0);
  // v218: oran tek adımda (eskiden %7'lik adımlarla en çok 12 kez; her adım zorunlu yerleşim hesabı: J8'de aşama/mekân değişiminde)
  const sw = el.scrollWidth, r = room();
  if (sw > r + 0.5 && sw > 0) { px = Math.max(px * 0.4, px * (r / sw) * 0.99); el.style.fontSize = px.toFixed(2) + 'px'; if (el.scrollWidth > room() + 0.5) el.style.fontSize = (px * 0.93).toFixed(2) + 'px'; }
  void n;
}
window.addEventListener('resize', () => { if ($('level')) fitLevel(); });
// v277: puan kutuya sığmazsa yazı küçülür (aureus sikkesi için sol tarafta yer açıldı; dar ekranda 7+ haneli puan taşıyordu)
function fitScore() {
  const e = $('score'); if (!e) return;
  e.style.fontSize = '';
  let fs = parseFloat(getComputedStyle(e).fontSize) || 16;
  for (let i = 0; i < 8 && e.scrollWidth > e.clientWidth + 1 && fs > 10; i++) { fs -= 1; e.style.fontSize = fs + 'px'; }
}
function hud() {
  { // Liberati: büyük sayı kalan borç (geriye akar), zincir kırılınca tazminat (ileri akar); altta oyunun puanı
    const lb = $('best').previousElementSibling, sl = $('score').previousElementSibling;
    if (daily && daily.mag) {
      const c = lib.canli(daily.mag, score - (daily.ofs || 0));
      sl.textContent = t(c.freed ? 'lib.hudComp' : 'lib.hudDebt');
      $('score').textContent = gunluk.fmtNum(c.freed ? c.comp : c.kalan, getLang());
      $('score').parentElement.classList.toggle('lib-free', c.freed);
      lb.textContent = t('lib.hudScore');
      $('best').textContent = gunluk.fmtNum(score, getLang());
      if (c.freed && !daily.mag.freedToday && state === 'play') azatAni();   // oyun sırasında borç bitti: oyun durur, azat
    } else {
      sl.textContent = t('hud.score'); lb.textContent = t('hud.best');
      $('score').textContent = score;
      $('best').textContent = daily ? gunluk.info(daily.key).best : best;
      $('score').parentElement.classList.remove('lib-free');
    }
  }
  fitScore();   // v277: uzun puan (7+ hane) dar ekranda kutuya sığsın
  $('menuBest').textContent = best;
  { // mekân adı + küçük aşama rakamı (sonsuzda: İmparatorluk + tur sayısı)
    const el = $('level'), end = level >= PLACES;
    const dn = !!daily, nm = dn ? t('court.' + daily.scene + '.short') : end ? t('court.end.short') : t('court.' + level + '.short'), nu = end && !dn ? roman(level - PLACES + 1) : roman(stageOf(rows) + 1);   // placeLabel() ile aynı biçim
    if (el.dataset.k !== nm + '|' + nu) {
      el.dataset.k = nm + '|' + nu; el.textContent = nm + ' ';
      const sp = document.createElement('span'); sp.className = 'stg'; sp.textContent = nu;
      sp.style.cssText = 'display:inline-block;font-size:.66em;font-variant:normal;opacity:.9;letter-spacing:.02em;transform-origin:50% 70%';
      el.appendChild(sp); fitLevel();
    }
  }
  $('status').textContent = (slowMs > 0 ? t('hud.slow', { n: Math.ceil(slowMs / 1000) }) : '');
  $('level').parentElement.classList.toggle('st', slowMs > 0);   // dar ekranda süre yerine durum görünür
}

function ghostY() {
  let y = piece.y;
  while (!board.collides(piece, piece.x, y + 1)) y++;
  return y;
}

function applyGolden(p) {
  const cells = cellsOf(p.type, p.rot);
  music.sfx(p.type);
  if (p.type === 'sutun') {
    const cols = new Map();
    for (const [cx, cy] of cells) cols.set(p.x + cx, Math.max(cols.get(p.x + cx) ?? -1, p.y + cy));
    for (const [x, y] of cols) board.fillPlain(x, y + 1);
    burst({ cols: [...cols.keys()], from: Math.min(...cols.values()) + 1, gold: true, kind: 'sutun' });
    toast(t('toast.sutun'), true);
  } else if (p.type === 'kanun') {
    // Kanun hükmü: en alttaki 2 dolu satırı siler, +100 puan
    const rs = [];
    for (let y = ROWS - 1; y >= 0 && rs.length < 2; y--) if (board.grid[y].some(Boolean)) rs.push(y);
    if (rs.length) { burst({ rows: rs, gold: true, kind: 'kanun', cells: rs.map((y) => board.grid[y].slice()) }); board.removeRows(rs); }
    score += 100;
    toast(t('toast.kanun'), true);
  }
}

// Müzik gerilimi: en yüksek dolu satırın yüksekliğine göre 0..1 (kilitlenme / satır silme / altın etki sonrası)
function updateTension() {
  const top = board.topRow(), height = top < 0 ? 0 : ROWS - top;
  music.setTension(Math.max(0, Math.min(1, (height - 0.45 * ROWS) / (0.4 * ROWS))));
}

const pcx = () => piece.x + sizeOf(piece.type, piece.rot).w / 2;   // ses konumu: parçanın yatay merkezi (hücre)
function lockPiece(hard) {
  if (window.__lsOlay) window.__lsOlay('kilit');   // v133: Deneme raporunda uzun karelerin nedeni
  const wasGold = piece.golden, ltype = piece.type;
  board.lock({ ...piece, golden: false });   // etkisini gösterince söner
  if (wasGold) { flashInfo = { id: piece.id, t0: performance.now() }; applyGolden(piece); }
  const full = board.fullRows();
  if (!full.length) { if (!hard) sfx.lock(ltype, pcx(), level); haptic[hard ? 'drop' : 'lock'](); }   // satır silinmiyorsa tok yerleşme sesi (hard: whoosh+thud ayrıca çalındı)
  if (full.length) {
    // satırı tamamlayan parçanın imzası + silinen taşların kırıntıları (oyun beklemez, yalnız görsel)
    burst({ rows: full, kind: ltype, clear: true, cells: full.map((y) => board.grid[y].slice()) });
    const sars = renderer.clearShake(full.length, ltype); if (sars) sfx.quake(full.length, ltype, pcx());
    board.removeRows(full);
    const n = full.length;
    let pts = (LINE_SCORE[Math.min(n, LINE_SCORE.length - 1)]) * (level + 1);
    // v122 çabukluk: düşürme tek başına puan getirmez; satır silen parçanın düşürüldüğü satırlar (yumuşak 1, sert 2) x (seviye + 1) x HIZ_K
    // v123: HIZ_K 2 (bot ölçümü: en hızlı oyuncuda çabukluk, satır puanının ~%40'ı; Concilium'da toplam ~%+20)
    const hiz = (piece.dp || 0) * (level + 1) * HIZ_K;
    if (hiz > 0) { pts += hiz; bonusYaz(hiz, full); }
    score += pts;
    if (n >= 3) flash(t(n >= 4 ? 'lion.4' : 'flash.verdict'), full);   // v99: 3 satır Hüküm!, 4 satır Emsal karar!; 1–2 satırda yazı yok
    sfx.lineClear(n, level, ltype, pcx()); if (sars) haptic.quake(n, ltype === 'tokmak'); else haptic.lines(n);
    ilerle(n);
  }
  deneme.lock(hard, wasGold, full.length);
  piece = null;
  updateTension();
  spawn();
  hud();
}
// Silinen n satırla ilerleme: aşama (gün ışığı) ve seviye (mekân) geçişi. v112: ölçüm de bunu kullanır (?olcum=1 aşamalı adımlar)
function ilerle(n) {
    rows += n;
    const nl = levelOf(rows), si = stageIdx(rows);
    const stageUp = si > prevStage; prevStage = si;
    if (window.__lsOlay) window.__lsOlay('sil' + n + (stageUp ? ' aşama' : '') + (nl > level ? ' seviye' : ''));   // v111: ?fps=1 donma günlüğü
    if (nl > level) {
      level = nl; music.setLevel(level); if (!daily) { if (window.__lsAzBellek) { const lv = level; setTimeout(() => { if (state === 'play' && level === lv) placeToast(lv); }, 480); } else placeToast(level); if (level === PLACES) setTimeout(() => { if (state === 'play') flash(t('court.end.full')); }, REDUCED_MOTION ? 0 : 750); const hd = den.seviye(level); if (hd) aslanSoyle(t('den.hediye', { n: hd }), 3200); } sfx.levelUp(level, 0.45);
      // 8. satır: eski mekân tamamen renklenir, kısa parıltı, ardından yeni mekâna geçiş
      clearTimeout(levelTimer);
      // v201 (kullanıcı seçimi): 2 GB telefonlarda (J8) mekân geçiş efekti yok: eski mekânın renklenip parlaması ve 0,7 sn bekleme atlanır, yeni mekân doğrudan gelir
      if (window.__lsAzBellek && !window.__lsEfGecis) {
        // v287: J8'de kalan takılmaların 16/20'si mekân geçişiydi (hepsi tek karede, ~250 ms). Silme bitince tahta, sonra sayfa rengi, sonra tomar; sıradaki çerçeve önceden hazır
        levelTimer = setTimeout(() => {
          levelTimer = 0; visLevel = level; setLevelColors(sc(level), true, true); renderer.setFrameTier(level, true); syncProg(true);
          setTimeout(cssYaz, 170); siradakiCerceve();
        }, 130);
      }
      else {
        const old = visLevel; renderer.setProgress(scK(old), 8); renderer.shimmer();
        levelTimer = setTimeout(() => { levelTimer = 0; visLevel = level; setLevelColors(sc(level)); renderer.setFrameTier(level); syncProg(true); }, REDUCED_MOTION ? 0 : 700);
      }
    } else { syncProg(); if (stageUp) stagePop(); }
}

// v287: düşük bellekli telefonda sıradaki mekânın çerçevesi, geçişten 3 sn sonra boş bir anda hazırlanır
let cerTm = 0;
function siradakiCerceve() {
  clearTimeout(cerTm); if (!window.__lsAzBellek || daily) return;
  cerTm = setTimeout(() => { const is = () => { if (state === 'play') renderer.cerceveHazirla(hedefRenk(sc(level + 1)).bg, level + 1); }; if (window.requestIdleCallback) requestIdleCallback(is, { timeout: 4000 }); else is(); }, 3000);
}
const grounded = () => board.collides(piece, piece.x, piece.y + 1);
function fell() {
  // Yalnız gerçekten daha aşağı inince kilit sayacı ve yenileme hakkı sıfırlanır
  if (piece.y > lowestY) { lowestY = piece.y; resets = 0; lockMs = 0; }
}
function stepDown() {
  if (!grounded()) { piece.y++; fell(); }
}
// Yerdeyken yapılan başarılı hareket kilit süresini yeniler (sınırlı sayıda; havadaki hareket hak harcamaz)
function moved() {
  if (grounded() && resets < LOCK_FN(level).hak) { lockMs = 0; resets++; }
}

const act = {
  left() { if (state === 'play' && !board.collides(piece, piece.x - 1, piece.y)) { piece.x--; moved(); sfx.move(); renderer.kick(1); } },
  right() { if (state === 'play' && !board.collides(piece, piece.x + 1, piece.y)) { piece.x++; moved(); sfx.move(); renderer.kick(1); } },
  down() {
    if (state !== 'play') return;
    if (!grounded()) { piece.y++; fell(); piece.dp = (piece.dp || 0) + 1; acc = 0; deneme.soft(); renderer.kick(2); }
  },
  rotate() {
    if (state !== 'play') return;
    // v134: kanun (LEX) 2x2 kare: döndürmek biçimi değiştirmez; eskiden yine de kilit süresini yeniliyor, ses/sarsıntı veriyordu (kullanıcı kararı: dönmesin)
    if (piece.type === 'kanun') return;
    const nr = (piece.rot + 1) & 3;
    // Parça kendi merkezi etrafında döner. Yarım hücrelik kayma rx/ry'de saklanır,
    // böylece 4 dönüşte parça başladığı yere döner (yukarı/sola tırmanmaz).
    const o = sizeOf(piece.type, piece.rot), n = sizeOf(piece.type, nr);
    const ex = piece.x + (piece.rx || 0) + (o.w - n.w) / 2, ey = piece.y + (piece.ry || 0) + (o.h - n.h) / 2;
    const bx = Math.round(ex), by = Math.round(ey), rx = ex - bx, ry = ey - by;
    // Önce yerinde, sonra yanlara, sonra aşağı; yukarı itme en son çare
    // Fiziksel olarak geçemeyeceği aralıklardan geçmesin: aşağı itme yok, yana en çok 1 hücre, yukarı en çok 1 hücre.
    // Uzun parçalar (sütun, kalem) duvar kenarında dönebilsin diye 2 hücre yana/yukarı istisnası var.
    const uzun = piece.type === 'sutun' || piece.type === 'kalem';
    const kicks = [[0, 0], [-1, 0], [1, 0], [0, -1], [-1, -1], [1, -1]].concat(uzun ? [[-2, 0], [2, 0], [0, -2]] : []);
    for (const [dx, dy] of kicks) {
      const x = bx + dx, y = by + dy;
      if (y >= 0 && !board.collides(piece, x, y, nr)) { piece.x = x; piece.y = y; piece.rot = nr; piece.rx = rx; piece.ry = ry; moved(); sfx.rotate(); renderer.kick(4); return; }
    }
  },
  drop() {
    if (state !== 'play') return;
    let n = 0; const y0 = piece.y;
    while (!board.collides(piece, piece.x, piece.y + 1)) { piece.y++; n++; }
    if (n > 0) renderer.hardDropFx(piece, y0, piece.y);
    piece.dp = (piece.dp || 0) + n * 2;
    sfx.hardDrop(piece.type, n, pcx(), level);
    lockPiece(true);
  },
  hold() {
    if (state !== 'play' || !piece || holdUsed) return;
    const cur = { type: piece.type, golden: piece.golden };
    if (announced.has(piece)) announced.add(cur);
    let nx;
    if (held) nx = held;
    else { refill(); nx = queue.shift(); refill(); }
    held = cur; holdUsed = true; deneme.hold(piece, cur);
    sfx.hold();
    place(nx);
  },
  pause() {
    if (state === 'play') { state = 'pause'; $('pause').hidden = false; music.pause(); }
    else if (state === 'pause') { state = 'play'; $('pause').hidden = true; last = performance.now(); music.resume(); }
  },
};

function start() { hazirlaBasla(() => startGame(null)); }
// Günlük Dava verisi: Liberti sırasında günün kişisinin mekânı oynanır (hepsi kurtarıldıysa eski dönüşüm)
function dailyData() {
  const key = gunluk.dayKey(), b = lib.bugun(key);
  return { key, no: gunluk.caseNo(key), seed: gunluk.seedOf(key), scene: b ? lib.MEKAN : gunluk.sceneOf(key), done: false, mag: b };
}
function startDaily() { hazirlaBasla(() => startGame(dailyData())); }
// Menüden: önce mağdur kartı (portre, hikâye, kalan borç), sonra duruşma
function openDaily() {
  const d = dailyData();
  if (!d.mag) { startDaily(); return; }
  magKart(d.mag, d.no, t('court.' + d.scene + '.full'));
  $('mag').hidden = false;
  $('magBasla').focus({ preventScroll: true });
}
function startGame(d) {
  sonKayit = null;
  if (d || daily) { bag = []; bagN = 0; sinceGold = 0; }   // günlük dizi hep aynı noktadan başlar; normal moda dönünce de temiz başlangıç
  daily = d;
  rng = d ? gunluk.mulberry32(d.seed) : Math.random;
  document.documentElement.classList.toggle('daily-mode', !!d);
  playMs = 0; sureSn = -1; if (window.__lsEfektTest) efKip('kapalı');   // v232: önceki oyunun kipi yeni oyuna taşınmasın
  $('sure').textContent = d && !d.mag ? fmtSure(gunluk.DURATION_MS) : '00:00';   // Liberati'de süre sınırı yok
  $('sure').classList.remove('tl');
  maskotReset();
  music.init();
  music.start();
  music.setTension(0);
  board.reset(); aureus.sifirla();   // v277
  score = 0; rows = 0; level = d ? 0 : DEBUG_LV; slowMs = 0; hakNo = 0;
  if (level) rows = level * PLACE_ROWS;
  prevStage = stageIdx(rows);
  setLevelColors(sc(level), true); renderer.setFrameTier(level, true); resetReveal(); siradakiCerceve();
  queue = []; held = null; holdUsed = false; piece = null;
  for (const id of ['menu', 'over', 'pause', 'rehber', 'mag', 'album', 'azat', 'temyiz']) $(id).hidden = true;
  atrium(false);
  state = 'play';
  deneme.start();
  spawn();
  hud();
  last = performance.now();
  if (d && d.mag) { const nm = lib.kisi(d.mag.idx).ad; aslanSoyle(d.mag.freedToday ? t('lib.lionFree', { name: nm }) : t('lib.lion', { name: nm, n: gunluk.fmtNum(d.mag.kalan, getLang()) }), 4000); }
  else if (d) aslanSoyle(t('daily.lion', { place: t('court.' + d.scene + '.full') }), 3600);
}

// ---- Şeref kürsüsü ----
let sonKayit = null, kursuOnceki = null, temizOnay = 0;

function kayitHazirla() {
  $('kayitSonuc').hidden = true; $('kayitSonuc').classList.remove('yeni');
  const f = $('kayit');
  f.hidden = !!daily || !skor.sigarMi(score);   // günlük puanlar Şeref kürsüsüne girmez
  if (!f.hidden) $('adIn').value = skor.sonAd();
}
function kayitEt(e) {
  e.preventDefault();
  if ($('kayit').hidden) return;
  const ad = skor.temizAd($('adIn').value);
  const sira = skor.ekle(ad, score, level < PLACES ? 'p' + level : 'e' + (level - PLACES + 1), rows);
  sonKayit = { ad, puan: score };
  best = Math.max(best, skor.enIyi());
  hud(); $('finalBest').textContent = best;
  $('kayit').hidden = true;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  const r = $('kayitSonuc');
  r.textContent = t('kayit.saved', { n: sira });
  r.dataset.sira = sira;
  r.hidden = false; r.classList.remove('yeni'); void r.offsetWidth; r.classList.add('yeni');
}
function kursuCiz() {
  const ol = $('kursuList'), l = skor.liste();
  ol.textContent = '';
  l.forEach((e, i) => {
    const li = document.createElement('li');
    if (i < 3) li.classList.add('r' + (i + 1));
    if (sonKayit && sonKayit.ad === e.ad && sonKayit.puan === e.puan) li.classList.add('yeni');
    const mk = (cls, t) => { const s = document.createElement('span'); s.className = cls; s.textContent = t; li.appendChild(s); };
    mk('rk', String(i + 1));
    mk('nm', isDefaultName(e.ad) ? t('kayit.defaultName') : e.ad);
    mk('pn', String(e.puan));
    mk('mt', [courtLabel(e.mahkeme), fmtDate(e.tarih)].filter(Boolean).join(' · '));
    ol.appendChild(li);
  });
  { // son 7 günün Günlük Dava puanları (ayrı liste)
    const g = gunluk.recent(7), ul = $('kursuGunList');
    ul.textContent = '';
    g.forEach((e) => { const li = document.createElement('li'); li.textContent = '#' + e.no + ' · ' + gunluk.fmtNum(e.best, getLang()); ul.appendChild(li); });
    $('kursuGun').hidden = g.length === 0;
  }
  $('kursuBos').hidden = l.length > 0;
  ol.hidden = l.length === 0;
  $('kursuTemizle').hidden = l.length === 0;
  temizOnay = 0; $('kursuTemizle').textContent = t('kursu.clear');
}
function kursuAc(opener) {
  kursuOnceki = opener || null;
  kursuCiz();
  $('kursu').hidden = false;
  $('kursuKapat').focus({ preventScroll: true });
}
function kursuKapat() {
  $('kursu').hidden = true;
  if (kursuOnceki && !kursuOnceki.closest('[hidden]')) kursuOnceki.focus({ preventScroll: true });
  kursuOnceki = null;
}
$('kursuBtn').addEventListener('click', (e) => kursuAc(e.currentTarget));
$('overKursu').addEventListener('click', (e) => kursuAc(e.currentTarget));
$('kursuKapat').addEventListener('click', kursuKapat);
$('kursuTemizle').addEventListener('click', () => {
  const b = $('kursuTemizle');
  if (!temizOnay) {
    temizOnay = 1; b.textContent = t('kursu.confirm');
    setTimeout(() => { if (temizOnay) { temizOnay = 0; b.textContent = t('kursu.clear'); } }, 4000);
    return;
  }
  skor.temizle(); sonKayit = null;
  kursuCiz();
  $('menuBest').textContent = best;
});
$('kayit').addEventListener('submit', kayitEt);
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('kursu').hidden) kursuKapat(); });

const placeLabel = (lv, st) => (daily ? t('court.' + daily.scene + '.short') + ' ' + roman(st + 1) : lv >= PLACES ? t('court.end.short') + ' ' + roman(lv - PLACES + 1) : t('court.' + lv + '.short') + ' ' + roman(st + 1));
// Günlük Dava: deneme sonucu bir kez kaydedilir (seri, en iyi, ilk deneme)
function dailyFinish() {
  if (!daily || daily.done) return;
  daily.done = true;
  daily.res = gunluk.record(score, daily.key);
  if (daily.mag) daily.lib = lib.uygula(score - (daily.ofs || 0), daily.key, { devam: !!daily.ofs });
  daily.score = score; daily.lv = level; daily.st = stageOf(rows);
  dailyMenu();
}
function dailyOverRender() {
  const r = daily.res, f = (n) => gunluk.fmtNum(n, getLang());
  $('over').classList.add('daily');
  $('over').querySelector('h2').textContent = t('daily.over.title', { n: daily.no });
  $('finalBest').previousElementSibling.textContent = t('daily.over.best');
  $('final').textContent = daily.score;
  $('finalBest').textContent = r.best;
  $('dailyPlace').textContent = t('daily.over.place', { place: t('court.' + daily.scene + '.full') });
  const fi = $('dailyFirst');
  fi.hidden = r.first === daily.score;
  fi.textContent = t('daily.over.first', { n: f(r.first) });
  $('dailyStreak').textContent = t('daily.streak', { n: r.streak }) + (r.bestStreak > r.streak ? ' · ' + t('daily.streakBest', { n: r.bestStreak }) : '');
  $('dailyEnd').hidden = false;
  if (daily.mag) sonucBlok(daily.lib); else $('libEnd').hidden = true;
  $('over').querySelector('.sure-son').hidden = true;
  $('again').textContent = t('daily.again');
}
function dailyOverReset() {
  $('over').classList.remove('daily', 'kedisiz');
  $('over').querySelector('h2').textContent = t('over.title');
  $('finalBest').previousElementSibling.textContent = t('over.best');
  $('dailyEnd').hidden = true;
  $('libEnd').hidden = true;
  $('over').querySelector('.sure-son').hidden = false;
  $('again').textContent = t('over.again');
}
function dailyShareText() {
  const r = daily.res, f = (n) => gunluk.fmtNum(n, getLang());
  const lines = [t('daily.share.title', { n: daily.no, place: t('court.' + daily.scene + '.full') }), t('daily.share.line', { score: f(daily.score), place: placeLabel(daily.lv, daily.st) })];
  if (daily.lib) { const nm = lib.kisi(daily.lib.idx).ad; lines.push(daily.lib.freedToday ? t('lib.shareFree', { name: nm, n: f(daily.lib.comp) }) : t('lib.share', { name: nm, n: f(daily.lib.kalan) })); }
  if (r.streak >= 2) lines.push(t('daily.share.streak', { n: r.streak }));
  lines.push(gunluk.SHARE_URL);
  return lines.join('\n');
}
let shareTm = 0;
function shareToast(text) {
  const el = $('shareToast');
  el.textContent = text; el.classList.add('show');
  clearTimeout(shareTm); shareTm = setTimeout(() => el.classList.remove('show'), 1800);
}
$('shareBtn').addEventListener('click', async () => {
  if (!daily || !daily.res) return;
  const r = await gunluk.share(dailyShareText());
  if (r === 'copied') shareToast(t('daily.copied'));
  else if (r === 'fail') shareToast(t('daily.copyFail'));
});
// Menü: Günlük Dava madalyonu (bugünün gün numarası, oynanmadıysa nabız atan kırmızı nokta) + tamamlanan dosya sayısı
function dailyMenu() {
  const key = gunluk.dayKey(), i = gunluk.info(key);
  $('dailyDay').textContent = key % 100;
  $('dailyDot').hidden = i.played;
  $('dailyBtn').classList.toggle('done', i.played);
  const b = lib.bugun(key);
  $('dailyBtn').setAttribute('aria-label', t('daily.btn', { n: gunluk.caseNo(key) }) + ' · ' + (b ? lib.metin(b.idx, getLang()).unvan + ' · ' + t('court.' + lib.MEKAN + '.full') : t('court.' + gunluk.sceneOf(key) + '.full')));
  $('menuCases').textContent = lib.kurtarilan() + '/' + lib.SAYI;
  $('menuDen').textContent = gunluk.fmtNum(den.bakiye(), getLang());
  onYukle(key);
}

// Azat anı: borç oyun sırasında kapandı. Kayıt hemen yazılır (uygulama kapansa da kişi özgür), oyun durur,
// kutlama kartı açılır; oyuncu devam ederse bu oyunun bundan sonraki puanı tazminat olur.
function azatAni() {
  state = 'azat';
  const r = lib.uygula(score, daily.key);
  daily.ofs = score;
  daily.mag = lib.bugun(daily.key);   // artık freedToday: HUD tazminatı gösterir
  music.pause();
  sfx.levelUp(0, 0.15); haptic.quake && haptic.quake(3);
  maskotReset();
  azatKart(r.idx, r.comp);
  atrium(true);
  $('azat').hidden = false;
  $('azatDevam').focus({ preventScroll: true });
  dailyMenu(); hud();
}
$('azatDevam').addEventListener('click', () => { $('azat').hidden = true; atrium(false); state = 'play'; last = performance.now(); music.resume(); hud(); });
$('azatBitir').addEventListener('click', () => { $('azat').hidden = true; atrium(false); state = 'play'; gameOver(); });
// Kurtuluş günü kedi teselli etmez, kutlar
function kediLib() {
  // Liberati'de kedi yalnız kurtuluş gününde çıkar (kutlar); diğer günlerde sonuç kartı sade kalır
  const lb = !!(daily && daily.mag), kutla = lb && daily.lib && daily.lib.freedToday;
  $('over').classList.toggle('kedisiz', lb && !kutla);
  if (kutla) $('overBubble').textContent = t('lib.kedi');
}
// v125 Temyiz → v127 üç kanun yolu: yanınca sırayla İstinaf (◎10 ya da reklam), Temyiz (◎20 ya da reklam),
// Yargılamanın yenilenmesi (◎30, yalnız aureus). Etki hep aynı (v126): yığının üstü silinir, en çok TM_KALAN satır kalır, TM_YAVAS ms yavaş.
// İlk kart yalnız oyun değdiyse (TM_ESIK_MS ya da Tabularium'a ulaşıldıysa); oyuncunun hayatındaki ilk istinaf ücretsiz.
// Reklamla devamda günlük sınır yok (oyun başına en çok 2). Günlük Dava / Liberati / ölçümde yok.
let hakNo = 0, tmReklamSuruyor = false;
const TM_KALAN = 6, TM_YAVAS = 10000, TM_ESIK_MS = 90000, TM_ESIK_LV = 3, TM_HEDIYE = 'lexstack.istinafHediye';
const hakAl = () => den.HAKLAR[hakNo];
const hediyeVar = () => { if (hakNo !== 0) return false; try { return !localStorage.getItem(TM_HEDIYE); } catch (_) { return false; } };
function olum() {
  const deger = hakNo > 0 || playMs >= TM_ESIK_MS || level >= TM_ESIK_LV;
  if (daily || OLCUM_ADRES || state !== 'play' || hakNo >= den.HAKLAR.length || !deger) { gameOver(); return; }
  state = 'temyiz';
  music.pause();
  haptic.drop();
  maskotReset();
  temyizCiz();
  deneme.temyiz(hakAl().id, 'red');
  $('temyiz').hidden = false;
  $('tmOde').focus({ preventScroll: true });
}
function temyizCiz() {
  if (window.__lsOlay) window.__lsOlay('kanunYolu');   // v149: Deneme raporunda uzun kare nedeni
  const h = hakAl(), bal = den.bakiye(), hediye = hediyeVar(), yeter = hediye || bal >= h.fiyat, f = (n) => gunluk.fmtNum(n, getLang());
  $('tmBaslik').textContent = t('tm.' + h.id);
  $('tmAsama').textContent = t('tm.asama', { n: hakNo + 1, m: den.HAKLAR.length });
  $('tmNeden').textContent = t('tm.' + h.id + '.tx');
  $('tmEtki').textContent = t('tm.etki');
  $('tmRekor').textContent = best > 0 && score > best ? t('tm.yeniRekor', { n: f(score) }) : best > 0 ? t('tm.rekorKalan', { n: f(best - score) }) : t('tm.puan', { n: f(score) });
  $('tmRekor').classList.toggle('rekor', best > 0 && score > best);
  $('tmBakiye').innerHTML = den.SIKKE + ' ' + t('tm.bakiye', { n: f(bal) });
  $('tmOde').innerHTML = hediye ? t('tm.hediye') : t('tm.ode') + ' <span class="dn-fiyat">' + den.SIKKE + h.fiyat + '</span>';
  $('tmOde').disabled = !yeter;
  $('tmHediyeNot').hidden = !hediye;
  const rb = $('tmReklam'), sag = reklamSaglayici();
  rb.hidden = !h.reklam || hediye;
  if (!tmReklamSuruyor) { rb.disabled = !sag; rb.textContent = sag ? t('tm.reklam') : reklamYokMetni(); }
}
function temyizEt() {
  const h = hakAl();
  hakNo++;
  $('temyiz').hidden = true;
  // yığının alttaki TM_KALAN satırı kalır, üstündeki dolu satırlar (yanmaya yol açan karışık kısım) silinir
  const rs = []; for (let y = 0; y < ROWS - TM_KALAN; y++) if (board.grid[y].some(Boolean)) rs.push(y);
  if (rs.length) { burst({ rows: rs, gold: true, kind: 'kanun', clear: true, cells: rs.map((y) => board.grid[y].slice()) }); board.removeRows(rs); }
  slowMs = TM_YAVAS;
  state = 'play'; last = performance.now(); acc = 0; lockMs = 0;
  music.resume();
  sfx.lineClear(4, level, 'kanun', COLS / 2); haptic.lines(4);
  flash(t('tm.' + h.id + '.flash'));
  updateTension(); hud();
}
$('tmOde').addEventListener('click', () => {
  if (state !== 'temyiz') return;
  const h = hakAl();
  if (hediyeVar()) {
    try { localStorage.setItem(TM_HEDIYE, '1'); } catch (_) { /* yoksay */ }
    deneme.temyiz(h.id, 'hediye');
  } else {
    if (!den.harca(h.fiyat)) { temyizCiz(); return; }
    deneme.temyiz(h.id, 'aureus');
    sfx.sikke(); haptic.sikke && haptic.sikke(); magazaYenile();
  }
  temyizEt();
});
$('tmReklam').addEventListener('click', async () => {
  const sag = reklamSaglayici(), h = hakAl();
  if (state !== 'temyiz' || !sag || !h.reklam || tmReklamSuruyor) return;
  tmReklamSuruyor = true; $('tmReklam').disabled = true;
  let ok = false;
  try { ok = await sag($('tmReklam')); } catch (_) { ok = false; }
  tmReklamSuruyor = false;
  if (ok && state === 'temyiz') { deneme.temyiz(h.id, 'reklam'); temyizEt(); } else temyizCiz();
});
$('tmVazgec').addEventListener('click', () => { if (state !== 'temyiz') return; $('temyiz').hidden = true; state = 'play'; gameOver(); });

function gameOver() {
  if (state === 'over') return;
  state = 'over'; aureus.sifirla();   // v277: toplanmayan sikke ödülsüz kaybolur
  deneme.end('over');
  music.fadeOut(1.0); music.setTension(0);
  sfx.gameOver(level);
  music.startMenu(2800);   // sting bitince menü müziği (Tekrar oyna başlatırsa iptal olur)
  if (!daily && score > best) {
    best = score;
    try { localStorage.setItem('lexstack.best', String(best)); } catch (_) { /* yoksay */ }
  }
  kayitHazirla();
  $('final').textContent = score;
  $('finalBest').textContent = best;
  $('finalSure').textContent = fmtSure(playMs);
  if (daily) { dailyFinish(); dailyOverRender(); } else dailyOverReset();
  $('over').hidden = false;
  maskotReset();
  kediOver(); kediLib();
  hud();
}

const menuEl = document.getElementById('menu');
// v117: grafik ayarı. Otomatik'te, oyun en az 40 sn oynanınca karelerin %30'undan fazlası geç geldiyse bir kez Düşük'e geçer
// (kayıt lexstack.grafikOto; Yüksek'e kendiliğinden dönmez). Çözünürlük değişikliği oyun sırasında değil, oyun bitince uygulanır.
const OLCUM_ADRES = /[?&]olcum=1(&|$)/.test(location.search);
const grf = { n: 0, gec: 0, bekle: false };
function grafikIzle(dt) {
  if (OLCUM_ADRES || window.__lsGrafikSecim !== 'oto' || window.__lsGrafikOtoDusuk || dt >= 100) return;
  grf.n++; if (dt > 25) grf.gec++;
  if (grf.n >= 2400) {   // ~40 sn oyun (60 Hz)
    if (grf.gec / grf.n > 0.3) window.__lsGrafikAyarla(null, 'dusuk');
    grf.n = 0; grf.gec = 0;
  }
}
// Ayarlar > Grafik satırı
function grafikGoster() {
  const sec = window.__lsGrafikSecim || 'oto';
  for (const b of document.querySelectorAll('[data-gf]')) b.setAttribute('aria-checked', String(b.dataset.gf === sec));
  const not = $('grafikNot');
  if (not) not.textContent = sec === 'oto' ? t('set.gfxNow', { v: t(window.__lsGrafikDusuk ? 'set.gfxLow' : 'set.gfxHigh').toLocaleLowerCase(document.documentElement.lang || undefined) }) : '';
}
for (const b of document.querySelectorAll('[data-gf]')) b.addEventListener('click', () => { window.__lsGrafikAyarla(b.dataset.gf); haptic.lock(); });
window.addEventListener('lex-grafik', grafikGoster);
onLang(grafikGoster);
grafikGoster();
window.addEventListener('lex-grafik', (e) => { if (e.detail && e.detail.degisti) { if (state === 'play') grf.bekle = true; else layoutSoon(); } });
let cizMs = 0;
const KARE_Q = new URLSearchParams(location.search).get('kare');
// v218: katmanlı tahtadan sonra bir kare çok ucuz → Orta grafikte de 60 kare (A35 gibi akıcı). Telefon taşıyamazsa
// (oyunda ~3 sn'lik pencerede karelerin %35'inden çoğu kaçarsa) oturumun geri kalanında 30'a döner (window.__lsKare30).
const kare60 = { n: 0, kac: 0, kotu: 0, t30: 0, dus: 0 };
// v219: J8 raporu (14:55): 60 karede taşınamadı (100 ms+ kare 36 → 93, p5 15 fps) → Orta grafikte yine 30 kare (v197 davranışı)
// v230: aslan düzeltmesinden (v228) sonra J8 kare testi: 60 karede 100 ms+ 1,9/dk, 30'da 2,1/dk, ort. 59 fps → Orta grafikte de 60;
// oyunda taşınamazsa kareIzle oturum boyu 30'a düşürür.
// v232 efekt testi kipleri (2 GB'de kapalı efektler tek tek açılır)
const EF_KIPLER = ['kapalı', 'ışık', 'geçiş', 'tomar'];
function efKip(md) {
  window.__lsEfIsik = md === 'ışık'; window.__lsEfGecis = md === 'geçiş';
  document.documentElement.classList.toggle('ef-tomar', md === 'tomar');
  window.__lsKtMod = md;
}
const KARE30 = () => (KARE_Q === '60' ? false : KARE_Q === '30' ? true : !!window.__lsGrafikDusuk && !!window.__lsKare30);
// v286: J8 raporu (18 Ara): oyunun ilk dakikasındaki geçici yoğunluk (yeni sürümün dosyaları inerken) 30'a düşürüyor ve bütün oturum 30'da kalıyordu.
// Artık üst üste iki kötü pencere gerekir; 45 sn sonra 60 yeniden denenir. Üçüncü düşüşte oturum boyu 30.
function kareIzle(dt) {
  if (KARE_Q || window.__lsKareTest || !window.__lsGrafikDusuk || dt >= 100) return;   // v230: yeniden açık
  if (window.__lsKare30) {
    if (kare60.dus < 3 && (kare60.t30 += dt) > 45000) { window.__lsKare30 = false; kare60.n = kare60.kac = kare60.kotu = kare60.t30 = 0; if (window.__lsOlay) window.__lsOlay('kare60'); }
    return;
  }
  kare60.n++; if (dt > 24) kare60.kac++;
  if (kare60.n >= 180) {
    kare60.kotu = kare60.kac / kare60.n > 0.35 ? kare60.kotu + 1 : 0;
    if (kare60.kotu >= 2) { window.__lsKare30 = true; kare60.dus++; kare60.kotu = 0; kare60.t30 = 0; if (window.__lsOlay) window.__lsOlay('kare30'); }
    kare60.n = 0; kare60.kac = 0;
  }
}
let sembolDur = false, menuBos = false, sembolMs = 0;   // v283
let aslanDur = false, pauseCizildi = false;
for (const ad of ['lex-tema', 'lex-grafik', 'lex-dil']) addEventListener(ad, () => { pauseCizildi = false; });   // v279
function frame(t) {
  const dt = Math.min(100, t - last); last = t;
  // v226: oyunda aslan görünmez ama #mf-aslan sembolündeki CSS animasyonları (nefes, kuyruk, göz, hale) her karede bütün <use>
  // kopyalarını geçersiz kılıp sayfanın kök katmanını (üst çubuk dahil) yeniden boyatıyordu (benzetim: 2 sn'de 121 → 3 boyama).
  // J8'de olay anı takılmalarının asıl kaynağı (üst bilgi gizlenince 5,8 → 0,9/dk). Oyun sürerken animasyonlar duraklatılır.
  // v228: <use> kopyalarının gölge ağacında html sınıfı görünmez; sembollerdeki .ls-lion grubuna 'dur' sınıfı konur (kopyalara geçer).
  // 2 GB / Düşük grafikte oyun boyunca; güçlü cihazlarda oyunda, ama aslan tomarı (.pop) açıkken canlı.
  { const d = state === 'play' && (!!window.__lsGrafikDusuk || !document.querySelector('#stage .pop'));
    if (d !== aslanDur) { aslanDur = d; document.documentElement.classList.toggle('aslan-dur', d); }
    // v283: menüde de: menü aslanı ayrı katmanlarda (menucanli.js aslanKatman), sembol kopyaları yalnız pencerelerde / balonda görünür; hiçbiri açık değilken semboller durur
    if (state === 'menu') { if (t - sembolMs > 150) { sembolMs = t; menuBos = !!document.querySelector('.mm-lion .lk-nefes') && !document.querySelector('#stage > .overlay:not(#menu):not([hidden]), #stage .pop, #gecis:not([hidden])'); } } else { menuBos = false; sembolMs = 0; }
    const sd = d || menuBos; if (sd !== sembolDur) { sembolDur = sd; for (const g of document.querySelectorAll('symbol .ls-lion')) g.classList.toggle('dur', sd); } }
  if (state === 'play' && piece) { grafikIzle(dt); kareIzle(dt); }
  else if (grf.bekle) { grf.bekle = false; layoutSoon(); }
  tickColors(dt);
  deneme.frame(t, state === 'play' && !!piece);
  if (state === 'play' && piece) {
    playMs += dt;
    aureus.tick(playMs, level);   // v277
    if (daily && !daily.mag) {   // Günlük Dava (Liberati bittikten sonra): 2 dakikalık geri sayım; son 10 sn vurgulu
      const D = gunluk.DURATION_MS;
      if (playMs > D) playMs = D;
      const sn = Math.ceil((D - playMs) / 1000);
      if (sn !== sureSn) { sureSn = sn; $('sure').textContent = fmtSure(sn * 1000); $('sure').classList.toggle('tl', sn <= 10); }
      if (playMs >= D) gameOver();
    } else {
      const sn = Math.floor(playMs / 1000);
      if (sn !== sureSn) { sureSn = sn; $('sure').textContent = fmtSure(playMs); }
    }
  }
  if (state === 'play' && piece) {
    if (slowMs > 0) { slowMs = Math.max(0, slowMs - dt); }
    if (grounded()) {
      acc = 0; lockMs += dt;
      if (lockMs >= LOCK_FN(level).ms) lockPiece();
    } else {
      // Döndürme parçayı bir anlığına zeminden kaldırsa bile kilit süresi sıfırlanmaz (sonsuz döndürme olmasın)
      acc += dt;
      const g = gravityMs();
      while (acc >= g && state === 'play' && !grounded()) { acc -= g; stepDown(); }
    }
    if ($('status').textContent !== '' || slowMs > 0) hud();
  }
  // v81: ana menü açıkken tahta tamamen örtülü; her karede sahne + çerçeve çizmek tablette menüyü ~15 fps'e düşürüyordu
  if (state === 'menu' && menuEl && !menuEl.hidden) { requestAnimationFrame(frame); return; }
  // v197: Orta grafikte (J8 vb.) çizim sabit ~30 kare: oyun mantığı/girdi her karede, tahta iki karede bir çizilir.
  // J8'de takılmaların kaynağı JS değil ekran kartı (her kare tam tahta); yük yarıya iner, ani yükler (yerleşme, silme) payın içinde kalır.
  // Test: ?kare=60 sınırı kapatır, ?kare=30 her cihazda açar.
  // v223 kare testi (Deneme > Otomatik oyun (kare testi)): oyun süresince 45 sn'de bir 30 ⇄ 15 kare; takılma kare sayısıyla mı artıyor
  // v229: kare testi artık 60 ⇄ 30 (aslan düzeltmesinden sonra J8 60 kareyi taşıyor mu)
  const kt = window.__lsKareTest ? (Math.floor(playMs / 45000) % 2 ? 30 : 60) : 0; if (kt) window.__lsKtMod = kt;
  // v224 arka plan testi: 45 sn'de bir normal ⇄ arka plansız (çerçeve, mekân, gölge, ızgara çizilmez; yalnız taşlar): olay anı takılmaları nereden
  if (window.__lsArkaTest && state === 'play') {
    const md = Math.floor(playMs / 45000) % 2 ? 'arkasız' : 'normal';
    if (window.__lsKtMod !== md) { oyunKapat(md === 'arkasız' ? ['cerceve', 'sahne', 'golge', 'izgara'] : []); window.__lsKtMod = md; }
  }
  // v225 üst bilgi / efekt testi: 45 sn'de bir normal → hudsuz (üst çubuk gizli) → efektsiz (silme imzası/ışığı/sarsıntı yok)
  if (window.__lsHudTest && state === 'play') {
    const md = ['normal', 'hudsuz', 'efektsiz'][Math.floor(playMs / 45000) % 3];
    if (window.__lsKtMod !== md) { oyunKapat(md === 'hudsuz' ? ['hud'] : md === 'efektsiz' ? ['silme', 'parlama'] : []); window.__lsKtMod = md; }
  }
  // v232 efekt testi: 45 sn'de bir kapalı → ışık (silme ışığı + sarsıntı, v208) → geçiş (mekân geçişi, v201) → tomar (makara, v228)
  if (window.__lsEfektTest && state === 'play') {
    const md = EF_KIPLER[Math.floor(playMs / 45000) % EF_KIPLER.length];
    if (window.__lsKtMod !== md) efKip(md);
  }
  // v279: sekme gizliyken çizme; duraklatmada tahta bir kez çizilir (sonraki kareler atlanır; yeniden boyutlanınca ya da devam edince tazelenir)
  if (document.hidden) { requestAnimationFrame(frame); return; }
  if (state === 'pause') { if (pauseCizildi) { requestAnimationFrame(frame); return; } pauseCizildi = true; } else pauseCizildi = false;
  if ((kt ? kt === 30 : KARE30()) && t - cizMs < 28) { if (state === 'pause') pauseCizildi = false; requestAnimationFrame(frame); return; }
  cizMs = t;
  if (state !== 'menu' && hasGoldenView() && t - pvMs > 33) { pvMs = t; drawQueue(); }
  renderer.draw({ board, piece: state === 'menu' ? null : piece, ghostY: piece ? ghostY() : 0, flash: flashInfo, bursts, slow: slowMs > 0, aureus: state === 'menu' ? null : aureus.coin,
    clock: playMs, f: piece && state !== 'menu' && !grounded() ? Math.min(1, acc / gravityMs()) : 0 });
  requestAnimationFrame(frame);
}

let lastKey = '';
// Dikey ekranda yan raylar: Talik + puan solda, Sıradaki + düğmeler sağda.
// Kural: tahta tam genişlikteyken hücre boyutu (cF) ile raylar için yer ayrılınca (cR) karşılaştırılır;
// genişlik artıyorsa (tahta yükseklikle sınırlı) ya da hücre en çok %10 küçülüyorsa raylar kullanılır.
const RAIL_GAP = 8, BOARD_CW = COLS + 2, BOARD_CH = ROWS + 2.2;
// raylar telefonda >= 92 px; tablette (>= 600 px) ekran genişliğiyle büyür ki üst bilgiler ve düğmeler tablette de okunaklı olsun
const railMin = () => (window.innerWidth >= 600 ? Math.min(190, Math.round(window.innerWidth * 0.15)) : 92);
function railsWanted(w) {
  const root = document.documentElement;
  if (!root.classList.contains('ui-mix')) return false;
  if (window.innerWidth / window.innerHeight >= 1.1 || window.innerWidth < 340) return false;
  const had = root.classList.contains('rails');
  root.classList.remove('rails'); const fw = w.clientWidth, fh = w.clientHeight;
  root.classList.add('rails'); const rw = w.clientWidth, rh = w.clientHeight;
  if (!had) root.classList.remove('rails');
  const cF = Math.min(fw / BOARD_CW, fh / BOARD_CH);
  const cR = Math.min((rw - 2 * (railMin() + RAIL_GAP)) / BOARD_CW, rh / BOARD_CH);
  return cR >= cF * (window.innerWidth >= 600 ? 0.78 : 0.9);
}
function layout() {
  const w = $('stage');
  if (!w.clientWidth || !w.clientHeight) return;
  const rails = railsWanted(w);
  document.documentElement.classList.toggle('rails', rails);
  const cw = w.clientWidth, ch = w.clientHeight;
  if (!cw || !ch) return;
  renderer.resize(rails ? cw - 2 * (railMin() + RAIL_GAP) : cw, ch);
  pauseCizildi = false;   // v279: tuval silindi, duraklatmada bir kez daha çiz
  const d = renderer.dpr;   // v102: tahtayla aynı sınır (en çok 2x)
  const rs = document.documentElement.style;
  rs.setProperty('--cell', renderer.cellCss + 'px');
  rs.setProperty('--stw', canvas.getBoundingClientRect().width + 'px');
  // hücre boyutu ya da çözünürlük değişmediyse sprite önbelleği korunur
  const key = renderer.s + '@' + d;
  if (key !== lastKey) { clearSpriteCache(); lastKey = key; }
  for (const cv of [...prevCvs, holdCv]) {
    const px = cv.clientWidth || Number(cv.dataset.px);
    const n = Math.round(px * d);
    if (cv.width !== n) cv.width = cv.height = n;
  }
  // balon, uyarı ve bildirimler görünüm penceresine değil tahta dikdörtgenine göre konumlanır
  const st = w.style;
  st.setProperty('--bx', canvas.offsetLeft + 'px'); st.setProperty('--by', canvas.offsetTop + 'px');
  st.setProperty('--bw', canvas.offsetWidth + 'px'); st.setProperty('--bh', canvas.offsetHeight + 'px');
  drawQueue();
  if (state === 'menu') oyunIsit();
}
let layoutTm = 0;
// v211: menü → oyun geçişi (J8 raporu: oyuna girerken 417–817 ms'lik kare). Menüde boş bir anda boş tahta bir kez çizilir
// (çerçeve, mekân görseli, durağan katman hazır olur) ve parçaların hareketli görüntüleri/hayalet renkleri hazırlanır.
// Menüde de seviye 0 renkleri ve çerçeve kademesi kullanılıyor (toMenu), ilk oyun karesi bunları yeniden kullanır.
let isitTm = 0, isitKalan = [];
// v215: Oyna'ya menüdeki hazırlık bitmeden basılırsa kalanlar oyun başlamadan (geçiş anında) bitirilir: J8 otomatik oyun raporu
// (14 Ara 13:34): 100 ms+ karelerin 13/37'si Forum'da (ilk dakika). Geçişte bir kez beklemek oyun içinde takılmaktan iyidir.
let hazirlaniyor = false;
// kalan hazırlık işleri varsa önce perde + işler (kare başına ~30 ms dilim, perde canlı kalır), sonra oyun
function hazirlaBasla(fn) {
  const l = isitKalan;
  if (!l.length || hazirlaniyor) { if (!hazirlaniyor) fn(); return; }
  hazirlaniyor = true;
  const p = document.createElement('div');
  p.id = 'hazirPerde'; p.textContent = t('oyun.hazir');
  p.style.cssText = 'position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(10,6,8,.72);color:#f3e6c4;font:600 17px/1.3 serif;letter-spacing:.04em';
  document.body.appendChild(p);
  const dilim = () => {
    const t0 = performance.now();
    while (l.length && performance.now() - t0 < 30) { try { l.shift()(); } catch (_) { /* yoksay */ } }
    if (l.length) { setTimeout(dilim, 0); return; }
    isitKalan = []; hazirlaniyor = false;
    try { fn(); } finally { p.remove(); }
  };
  requestAnimationFrame(() => requestAnimationFrame(dilim));   // önce perde görünsün
}
const ISIT = !/[?&]isit=0(&|$)/.test(location.search);   // ?isit=0: kapalı (ölçüm)
let isitS = '';
// v285/v289: oyun tahtasının bütün ön hazırlığı, küçük işler listesi
function isitListe() {
  const bosTahta = () => renderer.draw({ board, piece: null, ghostY: 0, flash: null, bursts: [], slow: false, clock: 0, f: 0 });
  const ilk = [() => renderer.isitCerceve(), bosTahta, ...TYPES.map((t) => () => renderer.ghostColor(t)), bosTahta];   // ikinci bosTahta: o sırada inen mekân görseli pişer
  const boy = [...new Set([...prevCvs, holdCv].map((cv) => cv.width + 'x' + cv.height))].map((k) => k.split('x').map(Number)).filter(([w, h]) => w > 0 && h > 0);
  return { ilk, isler: ilk.concat(renderer.isitIsleri(boy, GOLD_TYPES)) };
}
window.__lsDususSesi = () => { music.init(); sfxHazirla(); return sfxYuklendi(); };   // v291: logo düşerken yalnız efekt örnekleri hazır olsun
// v289: yükleme ekranındaki işler (js/acilis.js bekler). ilerle(0..1); sure: en çok ms
window.__lsHazirla = async (ilerle, sure) => {
  const t0 = performance.now(), kalan = () => sure - (performance.now() - t0), bek = (ms) => new Promise((r) => setTimeout(r, ms));
  const sinirli = (p, ms) => Promise.race([Promise.resolve(p).catch(() => {}), bek(Math.max(0, ms))]);
  const cubuk = { ses: 0, is: 0, son: 0 }, yaz = () => ilerle(0.25 * cubuk.ses + 0.65 * cubuk.is + 0.1 * cubuk.son);
  music.init(); sfxHazirla();
  const ses = Promise.all([music.yukle(), sfxYuklendi()]).then(() => { cubuk.ses = 1; yaz(); }, () => {});
  layout();
  renderer.draw({ board, piece: null, ghostY: 0, flash: null, bursts: [], slow: false, clock: 0, f: 0 });   // ilk mekân görselini ister
  if (window.__menuPisir) await sinirli(window.__menuPisir.pisir(), 3000);
  for (let i = 0; i < 60 && sahneDurum(0) === 'load' && kalan() > 2500; i++) await bek(50);
  const { isler } = isitListe(), l = isler.concat(window.__lsMenuIsleri ? window.__lsMenuIsleri() : []), n = l.length; isitS = renderer.s + '|' + renderer.dpr;
  while (l.length && kalan() > 300) {
    const a = performance.now();
    while (l.length && performance.now() - a < 40) { try { l.shift()(); } catch (_) { /* yoksay */ } }
    cubuk.is = 1 - l.length / n; yaz(); await bek(0);
  }
  if (l.length) { isitKalan = l; }   // yetişmeyen: ilk Oyna'da kısa perde arkasında biter
  await sinirli(renderer.mermerP, kalan());
  await sinirli(ses, kalan());
  cubuk.son = 1; yaz();
  // menü perdenin arkasında bir kez çizilsin: logo düşerken ve menü açılırken ilk boyama yapılmasın
  document.documentElement.classList.add('ac-on');
  await new Promise((r) => { let k = 0; const f = () => (++k < 4 ? requestAnimationFrame(f) : r()); requestAnimationFrame(f); });
};
function oyunIsit() {
  if (!ISIT) return;
  clearTimeout(isitTm);
  if (document.documentElement.classList.contains('ac-yuk') || isitS === renderer.s + '|' + renderer.dpr) return;   // v289: yükleme ekranında __lsHazirla yapar; aynı boyda bir kez
  isitTm = setTimeout(() => {
    const is = () => {
      if (state !== 'menu' || level !== 0) return;
      isitS = renderer.s + '|' + renderer.dpr;
      const { ilk, isler } = isitListe(), dur = window.__lsAzBellek ? isler.length - ilk.length : 0; isitKalan = isler;
      // v215: 2 GB telefonlarda menüde dağıtılmaz (iş başına ~40 ms × 100+ iş menü animasyonunu takıltıyordu; boş an da hiç yok):
      // ilk Oyna'da kısa "Duruşma hazırlanıyor…" perdesi arkasında bitirilir (hazirlaBasla). Güçlü cihazlarda menünün boş anlarında.
      const adim = (dl) => {
        while (isler.length > dur && state === 'menu') { try { isler.shift()(); } catch (_) { /* yoksay */ } if (!dl || dl.timeRemaining() < 6) break; }
        if (isler.length > dur && state === 'menu') bos(adim);
      };
      bos(adim);
    };
    const bos = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 1500 }) : (f) => setTimeout(f, 50);
    // v222: açılış sürerken bekle: ilk tahta çizimi (~80 ms, A35) menünün netleştiği ana denk gelip açılışta takılma yapıyordu
    if (document.documentElement.classList.contains('acilis')) {
      if (!oyunIsit.bekliyor) { oyunIsit.bekliyor = true; addEventListener('lex-acilis', () => { oyunIsit.bekliyor = false; isitTm = setTimeout(() => bos(is), 1500); }, { once: true }); }
      return;
    }
    bos(is);
  }, 2500);
}
function layoutSoon() { clearTimeout(layoutTm); layoutTm = setTimeout(layout, 60); }

const azHareketMi = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
// v93: Oyna fiziksel tuş gibi: parmak değer değmez gömülür + kısa titreşim; oyun, gömülme görünsün diye 150 ms sonra açılır.
// v94: hızlı dokunuşta da görünsün: basılı görünüm en az BAS_MIN ms kalır (mobil Chrome kısa dokunuşta :active'i göstermiyor).
// Diğer menü düğmeleri (sikke, dişli, levhalar, aureus) aynı yolla en az BAS_MIN ms basılı görünür.
{
  const BAS_MIN = 140;
  const basKur = (b, ozel) => {
    let t0 = 0, tm = 0;
    b.addEventListener('pointerdown', (e) => {
      if (e.button > 0 || (ozel && ozel.mesgul())) return;
      clearTimeout(tm); t0 = performance.now(); b.classList.add('basili');
      if (ozel) ozel.bas();
    });
    const birak = () => {
      if (!t0 || (ozel && ozel.mesgul())) return;
      const k = Math.max(0, BAS_MIN - (performance.now() - t0)); t0 = 0;
      tm = setTimeout(() => { if (!(ozel && ozel.mesgul())) b.classList.remove('basili'); }, k);
    };
    b.addEventListener('pointerup', birak); b.addEventListener('pointercancel', birak); b.addEventListener('pointerleave', birak);
    return { iptal: () => clearTimeout(tm) };
  };
  const pb = $('play'); let basildi = false, acilis = 0;
  const pk = basKur(pb, { mesgul: () => !!acilis, bas: () => { basildi = haptic.dugme(); } });
  pb.addEventListener('click', () => {
    if (acilis) return;
    if (!basildi) haptic.dugme();   // klavye / erişilebilirlik ile basıldı ya da ilk dokunuşta pointerdown titreşimi engellendi (v95)
    basildi = false; pk.iptal(); pb.classList.add('basili');
    acilis = setTimeout(() => { acilis = 0; pb.classList.remove('basili'); start(); }, azHareketMi() ? 0 : 150);
  });
  for (const b of $('menu').querySelectorAll('.mm-coin, .mm-gear, .mm-stat, .mm-den')) basKur(b);
}
$('again').addEventListener('click', () => { if (daily) startDaily(); else start(); });
$('dailyBtn').addEventListener('click', openDaily);
$('magBasla').addEventListener('click', () => { haptic.dugme(); startDaily(); });
// v98: Deneme modunda sürüm yazısının yanında web derleme numarası (telefonda hangi sürüm çalışıyor, görülsün)
{ const m = (document.querySelector('script[src*="oyun.js?v="]') || {}).src; const w = m && m.match(/v=(\d+)/); if (w) $('mmVer').dataset.w = w[1]; }
$('magMenu').addEventListener('click', () => { $('mag').hidden = true; $('dailyBtn').focus({ preventScroll: true }); });
$('magAlbum').addEventListener('click', (e) => albumAc(e.currentTarget));
$('casesBox').addEventListener('click', (e) => albumAc(e.currentTarget));
$('mmDenIc').innerHTML = den.SIKKE;
// v277: sabit aureus sayacı (#aurChip) + tahtadaki aureus sikkesi (3. mekândan itibaren mekân başına bir kez)
const aureus = initAureus({ board, renderer, canvas, yaz: () => { $('menuDen').textContent = gunluk.fmtNum(den.bakiye(), getLang()); }, onCollect: () => { try { sfx.sikke(); haptic.sikke && haptic.sikke(); } catch (_) { /* yoksay */ } } });
$('mmDen').addEventListener('click', (e) => magazaAc('kazan', e.currentTarget));
$('mmVest').addEventListener('click', (e) => vsAc('tema', e.currentTarget));   // v150 Vestiarium
// Deneme modu test cüzdanı: aç = yedekle + 5000 denarius; kapat = denarius ve Liberati kaydı birebir geri gelir
// v131: Deneme modunda VIP tema anahtarı (Klasik → Constantinopolis → …); parça ve çerçeve malzemesi yüklenirken okunduğu için sayfa yenilenir
{
  const b = $('dnVipBtn'), V = window.__lsVipler || [], AD = (v) => t('tema.' + (v || 'klasik'));
  if (b) {
    const v = window.__lsVip || '';
    b.textContent = AD(v); b.classList.toggle('on', !!v); b.setAttribute('aria-pressed', v ? 'true' : 'false');
    b.addEventListener('click', () => {
      const liste = ['', ...V], yeni = liste[(liste.indexOf(window.__lsVip || '') + 1) % liste.length];
      try { localStorage.setItem('lexstack.vipTest', yeni || 'klasik'); } catch (_) { /* yoksay */ }
      location.replace(location.pathname + location.search.replace(/([?&])vip=[^&]*&?/, '$1').replace(/[?&]$/, '') + location.hash);
    });
  }
}
// v168 Deneme: menüde doğrudan yapım aşamasındaki tema ⇄ Klasik (Tema dene anahtarıyla aynı kayıt); v179: Atlantis bitti, düğme Petra'ya geçti; v194: Segovia
{
  const b = $('mmPtr');
  if (b) {
    const on = window.__lsVip === 'segovia';
    b.textContent = on ? t('tema.klasik') : t('tema.segovia');
    b.addEventListener('click', () => {
      try { localStorage.setItem('lexstack.vipTest', on ? 'klasik' : 'segovia'); } catch (_) { /* yoksay */ }
      location.replace(location.pathname + location.search.replace(/([?&])vip=[^&]*&?/, '$1').replace(/[?&]$/, '') + location.hash);
    });
  }
}
function dnTestSync() { const b = $('dnTestBtn'), on = den.testAcik(); b.textContent = t(on ? 'den.testKapat' : 'den.testAc', { n: gunluk.fmtNum(den.TEST_BAKIYE, getLang()) }); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
$('dnTestBtn').addEventListener('click', () => {
  if (den.testAcik()) den.testKapat(); else { den.testAc(); sfx.sikke(); }
  dnTestSync(); dailyMenu(); albumYenile(); magazaYenile();
});
// Deneme modu kapanınca test cüzdanı da kapanır (gerçek kayıtlar geri gelir)
new MutationObserver(() => { if (!document.documentElement.classList.contains('deneme-on') && den.testAcik()) { den.testKapat(); dnTestSync(); dailyMenu(); albumYenile(); } })
  .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
dnTestSync();
// Hazine (v71): sikkeye dokununca aureus mağazası (kazanma yolları + temalar). Bakiye değişince (test cüzdanı vb.) tema kararı tazelenir.
initMagaza();
new MutationObserver(() => { if (window.__lsMevsim) { const k = document.documentElement.classList.contains('yilbasi'); window.__lsMevsim(); if (document.documentElement.classList.contains('yilbasi') !== k) dispatchEvent(new Event('lex-tema')); } })
  .observe($('menuDen'), { childList: true, characterData: true, subtree: true });
// Denarius'la 'bugün bir dava daha' alındı: mağdur kartını sıradaki kişiyle yeniden aç
window.addEventListener('lex-ekstra', () => { dailyMenu(); openDaily(); });
initAlbum();
// Ana menüye dönüş
function toMenu() {
  deneme.end('quit');
  if (daily && !daily.done && state === 'pause') dailyFinish();   // yarıda bırakılan deneme de sayılır
  state = 'menu'; piece = null;
  if (daily) { daily = null; rng = Math.random; document.documentElement.classList.remove('daily-mode'); $('sure').classList.remove('tl'); }
  dailyMenu();
  deneBitir(false);
  for (const id of ['over', 'pause', 'kursu', 'rehber', 'mag', 'album', 'azat', 'magaza', 'vestiarium', 'temyiz']) { const el = $(id); if (el) el.hidden = true; }
  atrium(false);
  board.reset(); aureus.sifirla(); setLevelColors(0, true); renderer.setFrameTier(0, true); level = 0; rows = 0; prevStage = 0; resetReveal();
  music.startMenu(); music.setTension(0); maskotReset(); kediMenu();
  $('menuBest').textContent = best;
  $('mmSettings').hidden = true;
  $('menu').hidden = false;
  oyunIsit();
}
$('overMenu').addEventListener('click', toMenu);
$('pauseMenu').addEventListener('click', toMenu);
$('resume').addEventListener('click', () => act.pause());
$('pauseBtn').addEventListener('click', () => act.pause());
// Müzik / efekt düğmeleri (HUD + açılış ekranı); durum localStorage'da (music.js)
function showSnd() {
  const mm = music.isMuted(), sm = music.isSfxMuted();
  document.querySelectorAll('[data-snd]').forEach((b) => {
    const isMusic = b.dataset.snd === 'music', off = isMusic ? mm : sm;
    b.classList.toggle('off', off);
    b.setAttribute('aria-pressed', String(!off));
    b.setAttribute('aria-label', t(isMusic ? (off ? 'aria.musicOn' : 'aria.musicOff') : (off ? 'aria.sfxOn' : 'aria.sfxOff')));
  });
}
document.querySelectorAll('[data-snd]').forEach((b) => b.addEventListener('click', () => {
  if (b.dataset.snd === 'music') music.setMuted(!music.isMuted());
  else { music.setSfxMuted(!music.isSfxMuted()); if (!music.isSfxMuted()) sfx.ui(); }
  showSnd();
}));
showSnd();
// Titreşim düğmesi (duraklatma kartı); yalnız titreşim desteklenen cihazlarda görünür
const vibBtn = $('vibBtn'), menuVibBtn = $('menuVibBtn'), psVibBtn = $('psVibBtn');
// Titreşim: duraklatma kartında yazılı düğme (tablet), menüde ve telefonun duraklatma kartında müzik/efektle aynı tip simge anahtarı
function showVib() {
  const on = haptic.isOn(), lbl = t(on ? 'vib.on' : 'vib.off');
  for (const b of [vibBtn, menuVibBtn, psVibBtn]) {
    b.classList.toggle('off', !on);
    b.setAttribute('aria-pressed', String(on));
    if (b === vibBtn) b.textContent = lbl; else b.setAttribute('aria-label', lbl);
  }
  vibBtn.hidden = psVibBtn.hidden = !vibSupported();
  $('menuVibRow').hidden = !vibSupported();
}
for (const b of [vibBtn, menuVibBtn, psVibBtn]) b.addEventListener('click', () => { haptic.setOn(!haptic.isOn()); showVib(); });
// Menü ayar paneli (dişli): dil, müzik, efekt, titreşim, gizlilik
{
  const gear = $('mmGear'), pan = $('mmSettings');
  const setOpen = (v) => { pan.hidden = !v; gear.setAttribute('aria-expanded', String(v)); if (v) $('mmSetX').focus({ preventScroll: true }); };
  gear.addEventListener('click', () => setOpen(pan.hidden));
  $('mmSetX').addEventListener('click', () => { setOpen(false); gear.focus({ preventScroll: true }); });
  document.addEventListener('pointerdown', (e) => { if (!pan.hidden && !e.target.closest('#mmSettings, #mmGear')) setOpen(false); }, true);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pan.hidden && !document.querySelector('.lang-pop:not([hidden])')) setOpen(false); });
}
showVib();
// Dil düğmeleri (açılış ekranı + duraklatma kartı) ve canlı yenileme
initLangSw();
onLang(() => {
  dnTestSync(); magazaYenile();
  showSnd(); showVib(); hud(); dailyMenu();
  if (!$('over').hidden && daily && daily.res) dailyOverRender();
  if (!$('kursu').hidden) kursuCiz();
  albumYenile();
  if (!$('mag').hidden) { const d = dailyData(); if (d.mag) magKart(d.mag, d.no, t('court.' + d.scene + '.full')); }
  const r = $('kayitSonuc');
  if (!r.hidden && r.dataset.sira) r.textContent = t('kayit.saved', { n: r.dataset.sira });
  kediMenu(); if (!$('over').hidden) { kediOver(true); kediLib(); }
});
// Müziği mümkün olan en erken anda başlat:
//  - Önce sayfa açılır açılmaz denenir (yüklü uygulama / Android sarmalayıcı / sık ziyaret edilen sitede tarayıcı izin verir).
//  - İzin yoksa ilk dokunuşta başlar. Mobilde "kullanıcı etkinleşmesi" sayılan olaylar touchend/pointerup/click/keydown'dır
//    (touchstart ve pointerdown sayılmaz); ses bağlamı gerçekten çalışana kadar dinlemeye devam edilir.
const GESTURE_EVENTS = ['touchend', 'pointerup', 'click', 'keydown', 'pointerdown', 'touchstart'];
function sesCalisiyor() { try { const k = music.core(); const c = k && (k.ctx || k); return !!(c && c.state === 'running'); } catch (_) { return false; } }
function firstGesture(e) {
  music.init(); sfxHazirla();
  // v211: ilk dokunuş Oyna'ysa menü müziği (ve yankısı) kurulmaz: 150 ms sonra oyun müziğine geçilecek (J8: geçişte ek yük)
  const oyna = !!(e && e.target && e.target.closest && e.target.closest('#play'));
  if (state === 'menu' && !oyna && !document.documentElement.classList.contains('ac-yuk')) music.startMenu();   // v289: yükleme ekranında müzik başlamaz
  setTimeout(() => {
    if (sesCalisiyor()) GESTURE_EVENTS.forEach((ev) => window.removeEventListener(ev, firstGesture, true));
  }, 60);
}
GESTURE_EVENTS.forEach((ev) => window.addEventListener(ev, firstGesture, true));
// Açılışta otomatik deneme
const muzikBaslat = () => { try { music.init(); sfxHazirla(); setTimeout(() => { if (sesCalisiyor() && state === 'menu') music.startMenu(); }, 80); } catch (_) { /* yoksay */ } };
if (document.documentElement.classList.contains('ac-yuk')) addEventListener('lex-basla', muzikBaslat, { once: true }); else setTimeout(muzikBaslat, 0);   // v289: sesler yüklenip logo düşerken başlar
// Arayüz tıkı: tek belge dinleyicisi (yakalama evresi; oyun içi hareket düğmeleri kendi sesini çalar)
document.addEventListener('click', (e) => {
  const el = e.target.closest && e.target.closest('button, [role="button"], .chip');
  if (!el || el.disabled || el.hasAttribute('data-act')) return;
  sfx.ui();
}, true);
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') act.pause(); else if (!document.hidden && state === 'menu') dailyMenu(); music.setHidden(document.hidden); });
window.addEventListener('resize', layoutSoon);
window.addEventListener('orientationchange', () => { layoutSoon(); setTimeout(layout, 300); });
if (typeof ResizeObserver === 'function') new ResizeObserver(layoutSoon).observe($('stage'));
// Üst çubuk düğmeleri odakta kalmasın (Boşluk tuşu düşürme olarak çalışsın)
document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('#hud button, #hud [data-act]'); if (b && b.blur) b.blur(); });

deneme.init({ board, snap: () => ({ state, daily: !!daily, timeUp: !!daily && !daily.mag && playMs >= gunluk.DURATION_MS, place: level, stage: stageOf(rows), speed: gravityMs(), score, rows }) });
initInput(act, canvas, () => renderer.cellCss);
initRehber({ onStart: start });
$('best').textContent = best;
$('menuBest').textContent = best;
kediMenu();
dailyMenu();
layout();
requestAnimationFrame((t) => { last = t; frame(t); });
dispatchEvent(new Event('lex-modul'));   // v289: açılış yükleme ekranı işleri isteyebilir
// v213 otomatik oyun (?oto=1): bot gerçek oyunu oynar, sonunda Deneme raporu
if (/[?&]oto=1(&|$)/.test(location.search)) import('./otobot.js').then((m) => m.hazirla()).catch((e) => console.error('oto', e));
if (/[?&]olcum=1(&|$)/.test(location.search)) import('./olcum.js').then((m) => m.hazirla()).catch((e) => console.error('olcum', e));
// v104 otomatik ölçüm (?olcum=1): satır silmeyi oyundakiyle aynı görsel/ses yoluyla tetikler (puan/seviye değişmez, titreşim yok)
function olcumSil(n, kind, ilerlet) {
  const full = []; for (let y = ROWS - n; y < ROWS; y++) full.push(y);
  burst({ rows: full, kind, clear: true, cells: full.map((y) => board.grid[y].slice()) });
  const sars = renderer.clearShake(n, kind); if (sars) sfx.quake(n, kind, COLS / 2);
  board.removeRows(full);
  if (n >= 3) flash(t(n >= 4 ? 'lion.4' : 'flash.verdict'), full);
  sfx.lineClear(n, level, kind, COLS / 2);
  if (ilerlet) { ilerle(n); hud(); }   // v112: gerçek oyundaki gibi aşama/seviye geçişi
}
window.__lexstack = { zorluk(o) { if ('mul' in o) ENDLESS_MUL = o.mul; if ('k' in o) STAGE_K = o.k; if ('taban' in o) GRAV_FLOOR = o.taban; if ('kilit' in o) LOCK_FN = o.kilit; }, start, olcumSil, startDaily, openDaily, liberti: lib, denarius: den, setGun(v) { const k = gunluk.setOverride(v); dailyMenu(); return k; }, gunluk, get daily() { return daily; }, get level() { return level; }, get rows() { return rows; }, get playMs() { return playMs; }, gameOver, board, act, applyGolden, lockPiece, get state() { return state; }, get piece() { return piece; }, get held() { return held; }, get queue() { return queue; }, get holdUsed() { return holdUsed; }, get score() { return score; }, setLevel(n) { level = n; rows = n * PLACE_ROWS; prevStage = stageIdx(rows); setLevelColors(sc(n)); renderer.setFrameTier(n); resetReveal(); music.setLevel(n); hud(); }, setRows(r) { rows = r; level = levelOf(r); prevStage = stageIdx(r); setLevelColors(sc(level)); renderer.setFrameTier(level); resetReveal(); hud(); }, setProgress(n) { rows = level * PLACE_ROWS + n; renderer.setProgress(scK(visLevel), n, true); }, gravityMs, baseMs, stageOf, renderer, burst, aureusTest() { return aureus.test(); }, get aureus() { return aureus.coin; } };

// Çevrimdışı çalışma ve her açılışta güncel sürüm
// Android uygulamasında (Capacitor) dosyalar zaten telefonda: service worker gerekmez
if ('serviceWorker' in navigator && !window.Capacitor && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  // v282: yeni sürümün indirilmesi (~4 MB) açılış animasyonuyla yarışmasın: menü görünüp 3 sn geçince (açılış olayı gelmezse en geç 12 sn)
  let kayitli = false; const kaydet = () => { if (kayitli) return; kayitli = true; navigator.serviceWorker.register('sw.js').catch(() => {}); };
  if (document.documentElement.classList.contains('acilis')) window.addEventListener('lex-acilis', () => setTimeout(kaydet, 3000), { once: true }); else setTimeout(kaydet, 3000);
  setTimeout(kaydet, 12000);
}

// v195: açık pencerenin arkasına görünmez perde. Kartlar (ui-mix) tam ekran değil; karartma yalnız gölgeydi, arkadaki düğmeler (Oyna, sikkeler, oyun düğmeleri)
// basılabiliyordu. Perde en üstteki açık pencerenin hemen altına yerleşir, dokunuşu yutar; kapatılabilir pencerelerde dışarı dokunmak Kapat'a basmak gibidir
// (karar pencereleri: duraklatma, oyun sonu, temyiz, azat dışarı dokunmayla kapanmaz).
{
  const KAPAT = { album: 'albumKapat', magaza: 'magazaKapat', vestiarium: 'vsKapat', kursu: 'kursuKapat', rehber: 'rehberX', mag: 'magMenu' };
  const ovs = [...document.querySelectorAll('#stage > .overlay:not(#menu)')];
  const perde = document.createElement('div'); perde.id = 'perde'; perde.hidden = true; perde.setAttribute('aria-hidden', 'true');
  let ust = null;
  const guncelle = () => {
    const acik = ovs.filter((o) => !o.hidden);
    ust = acik.length ? acik[acik.length - 1] : null;
    if (!ust) { if (!perde.hidden) perde.hidden = true; return; }   // aynı değeri yeniden yazmak da 'hidden' değişimi sayılır: gözlemci kendini tetiklemesin
    if (perde.nextElementSibling !== ust) ust.before(perde);
    const z = parseInt(getComputedStyle(ust).zIndex, 10);   // pencerelerin z-index'i farklı (ör. Taberna 30): perde aynı katta, DOM sırasıyla hemen altında
    perde.style.zIndex = Number.isFinite(z) ? String(z) : '5';
    if (perde.hidden) perde.hidden = false;
  };
  new MutationObserver(guncelle).observe($('stage'), { subtree: true, attributes: true, attributeFilter: ['hidden'] });
  perde.addEventListener('pointerdown', (e) => e.preventDefault());
  perde.addEventListener('click', (e) => {
    e.stopPropagation();
    const b = ust && KAPAT[ust.id] && $(KAPAT[ust.id]);
    if (b && !b.hidden && !b.disabled) b.click();
  });
  guncelle();
}
