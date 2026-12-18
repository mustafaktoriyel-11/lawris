// Lex Stack - v213 otomatik oyun (yalnız adreste ?oto=1): bot gerçek bir oyunu oyuncu hızında baştan sona oynar,
// Deneme modu oyunu kaydeder, oyun bitince Deneme raporu Kopyala / Paylaş düğmeleriyle ekrana gelir.
// Amaç: kullanıcı oynamadan gerçek cihazda performans raporu (telefonu masaya bırakır). Adres: ?oto=1&deneme=1
import { COLS, ROWS } from './board.js';
import { cellsOf } from './pieces.js';
import { buildReport } from './deneme.js';

const KARAR_MS = [900, 1700];   // düşürmeye başlamadan önce düşünme süresi; yumuşak düşüşle birlikte parça başına ~1,8 sn (oyuncu raporu)
const SERT = 0.65;              // sert bırakma oranı (oyuncunun 200 parçalık oyununda 137 sert); kalanı yumuşak düşüş (aşağı düğmesi)
const EN_COK_MS = 11 * 60 * 1000;   // bot ölmezse 11 dk sonra oyun bitirilir
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
let L = null;

function pencere(html) {
  let el = document.getElementById('olcum');
  if (!el) { el = document.createElement('div'); el.id = 'olcum'; document.body.appendChild(el); }
  el.innerHTML = '<div class="ol-k">' + html + '</div>';
  el.hidden = false;
  return el;
}

// Yerleşim değerlendirmesi (yükseklik toplamı, boşluk, pürüz, silinen satır): bilinen basit sezgisel ağırlıklar
function degerlendir(grid, type, rot, x, y0) {
  const cs = cellsOf(type, rot), g = grid.map((r) => r.map(Boolean));
  const carp = (yy) => cs.some(([cx, cy]) => { const bx = x + cx, by = yy + cy; return bx < 0 || bx >= COLS || by >= ROWS || (by >= 0 && g[by][bx]); });
  if (carp(y0)) return null;
  let y = y0; while (!carp(y + 1)) y++;
  for (const [cx, cy] of cs) { if (y + cy < 0) return null; g[y + cy][x + cx] = true; }
  let sil = 0;
  for (let r = ROWS - 1; r >= 0; r--) if (g[r].every(Boolean)) { g.splice(r, 1); g.unshift(Array(COLS).fill(false)); sil++; r++; }
  const h = []; let bos = 0;
  for (let q = 0; q < COLS; q++) {
    let t = ROWS; for (let r = 0; r < ROWS; r++) if (g[r][q]) { t = r; break; }
    h.push(ROWS - t);
    for (let r = t + 1; r < ROWS; r++) if (!g[r][q]) bos++;
  }
  let pur = 0; for (let q = 1; q < COLS; q++) pur += Math.abs(h[q] - h[q - 1]);
  const top = h.reduce((a, b) => a + b, 0), mx = Math.max(...h);
  return -0.51 * top + 0.76 * sil - 0.36 * bos - 0.18 * pur - (mx > 13 ? 2 * (mx - 13) : 0);
}
function enIyi(p) {
  let best = null;
  for (let rot = 0; rot < (p.type === 'kanun' ? 1 : 4); rot++) for (let x = -3; x < COLS; x++) {
    const v = degerlendir(L.board.grid, p.type, rot, x, Math.max(0, p.y));
    if (v !== null && (!best || v > best.v)) best = { v, rot, x };
  }
  return best;
}

async function oyna(p) {
  const t0 = performance.now(), karar = KARAR_MS[0] + Math.random() * (KARAR_MS[1] - KARAR_MS[0]);
  const hedef = enIyi(p);
  await bekle(180 + Math.random() * 200);   // tepki
  if (L.piece !== p || L.state !== 'play' || !hedef) return;
  for (let i = 0; i < 3 && p.rot !== hedef.rot; i++) { L.act.rotate(); await bekle(55); if (L.piece !== p) return; }
  for (let i = 0; i < 12 && p.x !== hedef.x; i++) {
    const ox = p.x; if (p.x < hedef.x) L.act.right(); else L.act.left();
    await bekle(45); if (L.piece !== p) return;
    if (p.x === ox) break;
  }
  const kalan = karar - (performance.now() - t0);
  if (kalan > 0) await bekle(kalan);
  if (L.piece !== p || L.state !== 'play') return;
  if (Math.random() < SERT) { L.act.drop(); return; }
  for (let i = 0; i < ROWS + 2 && L.piece === p && L.state === 'play'; i++) { L.act.down(); await bekle(32); }
}

async function calistir() {
  document.getElementById('olcum').hidden = true;
  let kilit = null; try { kilit = await navigator.wakeLock.request('screen'); } catch (_) { /* yok */ }
  L.start();
  for (let i = 0; i < 400 && L.state !== 'play'; i++) await bekle(50);   // v215: ilk oyunda kısa hazırlık perdesi olabilir
  const bas = performance.now(); let son = null;
  while (true) {
    await bekle(40);
    const st = L.state;
    if (st === 'temyiz') { const b = document.getElementById('tmVazgec'); if (b) b.click(); continue; }
    if (st === 'over' || st === 'menu') break;
    if (st === 'play' && performance.now() - bas > EN_COK_MS) { L.gameOver(); continue; }
    if (st === 'play' && L.piece && L.piece !== son) { son = L.piece; oyna(son); }
  }
  try { if (kilit) kilit.release(); } catch (_) { /* yoksay */ }
  await bekle(800);
  let metin = ''; try { metin = buildReport(); } catch (e) { metin = 'Rapor üretilemedi: ' + e; }
  const el = pencere('<h2>Otomatik oyun bitti</h2><p>Bu raporu bana gönder (Paylaş ya da Kopyala).</p><pre style="white-space:pre-wrap;font-size:11px"></pre>' +
    '<button type="button" data-k="pay">Paylaş</button><button type="button" data-k="kop" class="ol-alt">Kopyala</button><button type="button" data-k="kap" class="ol-alt">Kapat</button>');
  el.querySelector('pre').textContent = metin;
  el.onclick = async (e) => {
    const k = e.target.dataset && e.target.dataset.k; if (!k) return;
    if (k === 'kap') { location.href = location.pathname; return; }
    if (k === 'pay' && navigator.share) { try { await navigator.share({ text: metin }); return; } catch (_) { return; } }
    try { await navigator.clipboard.writeText(metin); e.target.textContent = 'Kopyalandı ✓'; }
    catch (_) { const r = document.createRange(); r.selectNodeContents(el.querySelector('pre')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); e.target.textContent = 'Seçildi: kopyala'; }
  };
}

export async function hazirla() {
  for (let i = 0; i < 100 && !(window.__lexstack && window.__lexstack.start); i++) await bekle(50);
  L = window.__lexstack;
  for (let i = 0; i < 500 && document.documentElement.classList.contains('acilis'); i++) await bekle(50);
  const el = pencere('<h2>Otomatik oyun</h2><p>Bir bot oyunu oyuncu hızında baştan sona oynayacak (yaklaşık <b>6–10 dakika</b>). ' +
    'Bitince Deneme raporu ekrana gelir.</p><p>Telefonu <b>dik</b> tut, masaya bırak, ekrana dokunma, uygulamadan çıkma. Ses açık kalabilir.</p>' +
    '<p style="opacity:.75">Başlat\'a basmadan önce menüde birkaç saniye bekle (oyun hazırlansın).</p>' +
    '<button type="button" data-k="bas">Başlat</button><button type="button" data-k="vaz" class="ol-alt">Vazgeç</button>');
  el.onclick = (e) => {
    const k = e.target.dataset && e.target.dataset.k;
    if (k === 'bas') { el.onclick = null; calistir(); }
    else if (k === 'vaz') { el.hidden = true; }
  };
}
