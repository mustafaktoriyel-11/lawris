// Lex Stack - Denarius: oyun içi para (gem). Kayıt yalnız cihazda.
// Plan (11 Ara, DEVIR.md): mevcut 30 kişiyle; açmak yalnız portre + hikâye, kurtarma sırası değişmez.
// Kazanma: hoş geldin hediyesi + normal oyunda bir mekâna İLK kez ulaşınca hediye. İleride ödüllü reklam ve paket (Play gerekli).
const KEY = 'lexstack.denarius';

export const FIYAT = 10;          // bir dosyayı açma bedeli (sabit; fiyat kararı açık)
export const HOSGELDIN = 10;      // ilk açılışta bir kez
// Seviye (mekân) eşiği -> hediye. Eşiği ilk kez geçince verilir; rekor seviyesi saklanır.
const HEDIYE = { 2: 5, 4: 10, 6: 10, 8: 15 };
const SONRA = 10;                 // 8'den sonraki her yeni mekân

function read() {
  let o = null;
  try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { o = null; }
  const yeni = !o || typeof o !== 'object';
  if (yeni) o = { bal: HOSGELDIN, lv: 0, acik: [] };
  o.bal = Math.max(0, Math.floor(+o.bal) || 0);
  o.lv = Math.max(0, Math.floor(+o.lv) || 0);
  if (!Array.isArray(o.acik)) o.acik = [];
  o.acik = o.acik.filter((i) => Number.isInteger(i) && i >= 0);
  if (yeni) write(o);
  return o;
}
function write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (_) { /* yoksay */ } }

export const bakiye = () => read().bal;
export const acikMi = (i) => read().acik.includes(i);

// Normal oyunda yeni seviyeye geçince çağrılır. Dönüş: verilen hediye (0 = yok)
export function seviye(lv) {
  const o = read();
  if (lv <= o.lv) return 0;
  let n = 0;
  for (let l = o.lv + 1; l <= lv; l++) n += HEDIYE[l] || (l > 8 ? SONRA : 0);
  o.lv = lv; o.bal += n;
  write(o);
  return n;
}

// Bir kapalı dosyayı aç. Dönüş: true = açıldı
export function ac(i) {
  const o = read();
  if (o.acik.includes(i)) return true;
  if (o.bal < FIYAT) return false;
  o.bal -= FIYAT; o.acik.push(i);
  write(o);
  return true;
}

// İleride: ödüllü reklam / satın alma buradan ekler
export function ekle(n) { const o = read(); o.bal += Math.max(0, Math.floor(n) || 0); write(o); return o.bal; }

// Test/geliştirici
export function _sifirla() { try { localStorage.removeItem(KEY); } catch (_) { /* yoksay */ } }
